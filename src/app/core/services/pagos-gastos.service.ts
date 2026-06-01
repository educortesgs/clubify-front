import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';

// ── Tipos públicos ────────────────────────────────────────────────────────────

export type EstadoPago = 'pagado' | 'parcial' | 'pendiente' | 'anulado';
export type MetodoPagoMensualidad = 'Efectivo' | 'Transferencia' | 'Otro';

/** Estado de mensualidad de un deportista para un mes/año. */
export interface MensualidadEstado {
  deportistaId:    number;
  nombres:         string;
  apellidos:       string;
  documentoNumero: string;
  grupoId:         number;
  grupoNombre:     string;
  sedeId:          number;
  sedeNombre:      string;
  pagado:          boolean;
  pago: {
    pagoId:      number;
    valorPagado: number;
    metodoPago:  string;
    fechaPago:   string;
  } | null;
}

/** Mensualidad sugerida para un deportista (endpoint fresco al abrir popup). */
export interface MensualidadSugerida {
  tipoId:        number;
  nombre:        string;
  valorSugerido: number;
  duracionMeses: number | null;
  mesesPagados:  number;
  esDefault:     boolean;
}

/** Payload para registrar pago de mensualidad. */
export interface PagoMensualidadPayload {
  deportistaId: number;
  mes:          number;
  anio:         number;
  valorPagado:  number;
  metodoPago:   string;
  fechaPago:    string;
}

/** Respuesta del registro de pago de mensualidad. */
export interface PagoMensualidadResponse {
  pagoId:          number;
  deportistaId:    number;
  mes:             number;
  anio:            number;
  valorPagado:     number;
  metodoPago:      string;
  fechaPago:       string;
  tipoActualizado: boolean;
  nuevoTipo: { tipoId: number; nombre: string; valorSugerido: number; } | null;
}

/** Item de la pestaña "Pagos": pago registrado individualmente. */
export interface Pago {
  id:               number;
  concepto:         { id: number; nombre: string; esExterno: number; esMensualidad: number; };
  sede:             { id: number; nombre: string; };
  deportista?:      { id: number; nombres: string; apellidos: string; documentoNumero?: string; } | null;
  mesCorresponde?:  number | null;
  anioCorresponde?: number | null;
  valorEsperado?:   number;
  valorPagado:      number;
  estado:           EstadoPago;
  fechaPago:        string;   // ISO yyyy-mm-dd
  metodoPago:       string;
  referencia?:      string | null;
  observacion?:     string | null;
  motivoAnulacion?: string | null;
  registradoPor?:   { id: number; nombres: string; apellidos: string; } | null;
  anuladoPor?:      { id: number; nombres: string; apellidos: string; } | null;
  anuladoAt?:       string | null;
}

/** Respuesta del listado de pagos. */
export interface PagosListResponse {
  pagos: Pago[];
}

/** Payload para crear un pago. */
export interface PagoPayload {
  conceptoId:        number;
  sedeId:            number;
  fechaPago:         string;
  valorPagado:       number;
  metodoPago:        string;
  deportistaId?:     number | null;
  mesCorresponde?:   number | null;
  anioCorresponde?:  number | null;
  referencia?:       string | null;
  observacion?:      string | null;
}

/** Payload para editar un pago (solo campos transaccionales). */
export interface EditarPagoPayload {
  fechaPago:    string;
  valorPagado:  number;
  metodoPago:   string;
  referencia?:  string | null;
  observacion?: string | null;
}

/** Filtros aplicables a la pestaña "Pagos". */
export interface FiltrosPagos {
  mes:       number;
  anio:      number;
  busqueda:  string;
  sedeId?:   number | null;
  estado:    EstadoPago | 'todos';
}

// ── Gastos ───────────────────────────────────────────────────────────────────

/** Item devuelto por la API de gastos. */
export interface Gasto {
  id:              number;
  concepto:        { id: number; nombre: string; };
  sede:            { id: number; nombre: string; };
  fecha:           string;          // ISO yyyy-mm-dd
  mes:             number;
  anio:            number;
  valor:           number;
  observacion?:    string;
  registradoPor?:  { id: number; nombres: string; apellidos: string; };
}

/** Respuesta del listado de gastos. */
export interface GastoListResponse {
  gastos:       Gasto[];
  totalPeriodo: number;
}

/** Payload para crear o editar un gasto. */
export interface GastoPayload {
  conceptoId:   number;
  sedeId:       number;
  fecha:        string;
  valor:        number;
  observacion?: string;
}

/** Filtros del listado de gastos (mapean a query params). */
export interface FiltrosGastos {
  mes:        number;
  anio:       number;
  sedeId?:    number | null;
  conceptoId?: number | null;
}

// ── Servicio ─────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class PagosGastosService {

  private readonly http     = inject(HttpClient);
  private readonly auth     = inject(AuthService);
  private readonly snackbar = inject(SnackbarService);

  readonly METODOS_PAGO_MENSUALIDAD: MetodoPagoMensualidad[] = ['Efectivo', 'Transferencia', 'Otro'];

  private get clubId(): string { return this.auth.getUuid() ?? ''; }

  private handleError(err: HttpErrorResponse): Observable<never> {
    const raw = err.error?.message ?? err.error?.error ?? 'Error inesperado';
    const msg = typeof raw === 'string' ? raw : 'Error inesperado';
    this.snackbar.error(msg);
    return throwError(() => err);
  }

  // ── API pública — Mensualidades ───────────────────────────────────

  listarMensualidades(mes: number, anio: number, sedeId?: number | null, busqueda?: string): Observable<MensualidadEstado[]> {
    const params = [`mes=${mes}`, `anio=${anio}`];
    if (sedeId != null)       params.push(`sedeId=${sedeId}`);
    if (busqueda?.trim())     params.push(`busqueda=${encodeURIComponent(busqueda.trim())}`);
    return this.http
      .get<MensualidadEstado[]>(`${environment.apiUrl}/clubes/${this.clubId}/pagos/mensualidades?${params.join('&')}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getMensualidadSugerida(deportistaId: number): Observable<MensualidadSugerida> {
    return this.http
      .get<MensualidadSugerida>(`${environment.apiUrl}/clubes/${this.clubId}/deportistas/${deportistaId}/mensualidad-sugerida`)
      .pipe(catchError(e => this.handleError(e)));
  }

  registrarPagoMensualidad(payload: PagoMensualidadPayload): Observable<PagoMensualidadResponse> {
    return this.http
      .post<PagoMensualidadResponse>(`${environment.apiUrl}/clubes/${this.clubId}/pagos/mensualidades`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  // ── API pública — Pagos (HTTP real) ───────────────────────────────

  listarPagos(filtros: FiltrosPagos): Observable<Pago[]> {
    const params: string[] = [`mes=${filtros.mes}`, `anio=${filtros.anio}`];
    if (filtros.busqueda.trim()) params.push(`deportista=${encodeURIComponent(filtros.busqueda.trim())}`);
    if (filtros.sedeId != null)  params.push(`sedeId=${filtros.sedeId}`);
    if (filtros.estado !== 'todos') params.push(`estado=${filtros.estado}`);
    const q = `?${params.join('&')}`;
    return this.http
      .get<PagosListResponse>(`${environment.apiUrl}/clubes/${this.clubId}/pagos${q}`)
      .pipe(
        map(res => res.pagos),
        catchError(e => this.handleError(e)),
      );
  }

  crearPago(payload: PagoPayload): Observable<Pago> {
    return this.http
      .post<Pago>(`${environment.apiUrl}/clubes/${this.clubId}/pagos`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  editarPago(id: number, payload: EditarPagoPayload): Observable<Pago> {
    return this.http
      .put<Pago>(`${environment.apiUrl}/clubes/${this.clubId}/pagos/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  eliminarPago(id: number): Observable<void> {
    return this.http
      .delete<void>(`${environment.apiUrl}/clubes/${this.clubId}/pagos/${id}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  // ── API pública — Gastos (HTTP real) ──────────────────────────────

  listarGastos(filtros: FiltrosGastos): Observable<GastoListResponse> {
    const params: string[] = [`mes=${filtros.mes}`, `anio=${filtros.anio}`];
    if (filtros.sedeId    != null) params.push(`sedeId=${filtros.sedeId}`);
    if (filtros.conceptoId != null) params.push(`conceptoId=${filtros.conceptoId}`);
    const q = `?${params.join('&')}`;
    return this.http
      .get<GastoListResponse>(`${environment.apiUrl}/clubes/${this.clubId}/gastos${q}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  crearGasto(payload: GastoPayload): Observable<Gasto> {
    return this.http
      .post<Gasto>(`${environment.apiUrl}/clubes/${this.clubId}/gastos`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  actualizarGasto(id: number, payload: GastoPayload): Observable<Gasto> {
    return this.http
      .put<Gasto>(`${environment.apiUrl}/clubes/${this.clubId}/gastos/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  eliminarGasto(id: number): Observable<void> {
    return this.http
      .delete<void>(`${environment.apiUrl}/clubes/${this.clubId}/gastos/${id}`)
      .pipe(catchError(e => this.handleError(e)));
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const dd   = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

