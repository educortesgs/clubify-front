import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { SnackbarService } from '../../shared/services/snackbar.service';

// ── Tipos ──────────────────────────────────────────────────────────────────

export type PeriodoSuscripcion = 'mensual' | 'anual';
export type EstadoSuscripcion  = 'activo' | 'cancelado' | 'expirado' | 'pendiente' | 'prueba';

export interface Plan {
  id:             number;
  nombre:         string;
  codigo:         string;
  descripcion:    string;
  precioMensual:  number;
  precioAnual:    number;
  maxDeportistas: number;
  maxSedes:       number;
  maxUsuarios:    number;
  activo:         boolean;
}

export interface Suscripcion {
  id:                number;
  clubId:            string;
  clubNombre:        string;
  planId:            number;
  planNombre:        string;
  periodo:           PeriodoSuscripcion;
  estado:            EstadoSuscripcion;
  fechaInicio:       string;
  fechaFin:          string;
  precioPagado:      number;
  metodoPago:        string;
  referenciaPago:    string | null;
  activo:            boolean;
  canceladoEn:       string | null;
  motivoCancelacion: string | null;
  createdAt:         string;
}

export interface SuscripcionesListResponse {
  suscripciones: Suscripcion[];
  total:         number;
  pagina:        number;
  porPagina:     number;
  totalPaginas:  number;
}

export interface SuscripcionesFiltros {
  estado?:    EstadoSuscripcion | null;
  planId?:    number | null;
  busqueda?:  string | null;
  pagina:     number;
  porPagina:  number;
}

export interface CrearSuscripcionPayload {
  planId:          number;
  periodo:         PeriodoSuscripcion;
  fechaInicio?:    string;
  precioPagado?:   number;
  metodoPago?:     string;
  referenciaPago?: string;
}

// ── Servicio ─────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class AdminSuscripcionesService {
  private readonly http     = inject(HttpClient);
  private readonly snackbar = inject(SnackbarService);

  private get base(): string { return `${environment.apiUrl}/admin`; }

  private handleError(err: HttpErrorResponse): Observable<never> {
    const raw = err.error?.message ?? err.error?.error ?? 'Error inesperado';
    const msg = typeof raw === 'string' ? raw : 'Error inesperado';
    this.snackbar.error(msg);
    return throwError(() => err);
  }

  listarPlanes(): Observable<Plan[]> {
    return this.http
      .get<Plan[]>(`${this.base}/planes`)
      .pipe(catchError(e => this.handleError(e)));
  }

  listar(filtros: SuscripcionesFiltros): Observable<SuscripcionesListResponse> {
    let params = new HttpParams()
      .set('pagina',    filtros.pagina.toString())
      .set('porPagina', filtros.porPagina.toString());
    if (filtros.estado)         params = params.set('estado', filtros.estado);
    if (filtros.planId != null) params = params.set('planId', filtros.planId.toString());
    if (filtros.busqueda?.trim()) params = params.set('busqueda', filtros.busqueda.trim());

    return this.http
      .get<SuscripcionesListResponse>(`${this.base}/suscripciones`, { params })
      .pipe(catchError(e => this.handleError(e)));
  }

  historialClub(clubId: string): Observable<Suscripcion[]> {
    return this.http
      .get<Suscripcion[]>(`${this.base}/clubes/${clubId}/suscripciones`)
      .pipe(catchError(e => this.handleError(e)));
  }

  crear(clubId: string, payload: CrearSuscripcionPayload): Observable<Suscripcion> {
    return this.http
      .post<Suscripcion>(`${this.base}/clubes/${clubId}/suscripciones`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  cancelar(id: number, motivo?: string): Observable<Suscripcion> {
    const body = motivo ? { motivo } : {};
    return this.http
      .patch<Suscripcion>(`${this.base}/suscripciones/${id}/cancelar`, body)
      .pipe(catchError(e => this.handleError(e)));
  }
}
