import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';

// ── Tipos públicos ────────────────────────────────────────────────────────────

export type EstadoAsistencia = 'asistio' | 'falta' | 'tarde' | 'incapacidad' | 'cancela_entreno';

export interface ClaseDelMes {
  dia:       number;   // día del mes (e.g. 2)
  diaSemana: string;   // 'lu' | 'ma' | 'mi' | 'ju' | 'vi' | 'sa' | 'do'
  fecha:     string;   // ISO "2026-05-02"
}

export interface RegistroDeportista {
  id:              number;
  nombres:         string;
  apellidos:       string;
  grupoNombre:     string;
  mensualidadAlDia: boolean;
  /** clave: fecha ISO "2026-05-02", valor: estado */
  registros:       Record<string, EstadoAsistencia>;
  asistidos:       number;
  totalClases:     number;
  faltas:          number;
  porcentaje:      number;
}

export interface HistorialAsistencia {
  porcentajeGeneral: number;
  asistidosHoy:      number;
  totalHoy:          number;
  clases:            ClaseDelMes[];
  deportistas:       RegistroDeportista[];
}

export interface FiltrosHistorial {
  mes:       number;
  anio:      number;
  sedeId?:   number | null;
  grupoId?:  number | null;
  busqueda?: string;
}

// ── Tipos internos de la API ──────────────────────────────────────────────────

interface AsistenciaApi { fecha: string; estadoId: number; }

interface DeportistaApi {
  id:                   number;
  nombres:              string;
  apellidos:            string;
  documentoNumero:      string;
  grupoId:              number;
  grupoNombre:          string;
  mensualidadAlDia:     boolean;
  asistencias:          AsistenciaApi[];
  totalClasesAsistidas: number;
  totalClasesDadas:     number;
  totalFaltas:          number;
  porcentajeAsistencia: number;
}

interface HistorialApi {
  mes:         number;
  anio:        number;
  fechasClase: { fecha: string; diaNombre: string }[];
  deportistas: DeportistaApi[];
}

// ── Servicio ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class AsistenciaService {
  private readonly http     = inject(HttpClient);
  private readonly auth     = inject(AuthService);
  private readonly snackbar = inject(SnackbarService);

  private get clubId(): string { return this.auth.getUuid() ?? ''; }

  private handleError(err: HttpErrorResponse): Observable<never> {
    const raw = err.error?.message ?? err.error?.error ?? 'Error inesperado';
    const msg = typeof raw === 'string' ? raw : 'Error inesperado';
    this.snackbar.error(msg);
    return throwError(() => err);
  }

  getHistorial(filtros: FiltrosHistorial): Observable<HistorialAsistencia> {
    const params: string[] = [`mes=${filtros.mes}`, `anio=${filtros.anio}`];
    if (filtros.sedeId  != null)    params.push(`sedeId=${filtros.sedeId}`);
    if (filtros.grupoId != null)    params.push(`grupoId=${filtros.grupoId}`);
    if (filtros.busqueda?.trim())   params.push(`busqueda=${encodeURIComponent(filtros.busqueda.trim())}`);

    return this.http
      .get<HistorialApi>(
        `${environment.apiUrl}/clubes/${this.clubId}/asistencia/mensual?${params.join('&')}`,
      )
      .pipe(
        map(api => mapHistorial(api)),
        catchError(e => this.handleError(e)),
      );
  }
}

// ── Mapeo API → modelo interno ────────────────────────────────────────────────

function mapHistorial(api: HistorialApi): HistorialAsistencia {
  const fechasClase = api.fechasClase ?? [];
  const apiDeportistas = api.deportistas ?? [];

  const clases: ClaseDelMes[] = fechasClase.map(f => ({
    dia:       +f.fecha.split('-')[2],
    diaSemana: f.diaNombre,
    fecha:     f.fecha,
  }));

  const deportistas: RegistroDeportista[] = apiDeportistas.map(d => {
    const registros: Record<string, EstadoAsistencia> = {};
    (d.asistencias ?? []).forEach(a => {
      registros[a.fecha] = estadoIdStr(a.estadoId);
    });
    return {
      id:              d.id,
      nombres:         d.nombres,
      apellidos:       d.apellidos,
      grupoNombre:     d.grupoNombre,
      mensualidadAlDia: d.mensualidadAlDia,
      registros,
      asistidos:   d.totalClasesAsistidas,
      totalClases: d.totalClasesDadas,
      faltas:      d.totalFaltas,
      porcentaje:  d.porcentajeAsistencia,
    };
  });

  const porcentajeGeneral = deportistas.length
    ? Math.round(apiDeportistas.reduce((s, d) => s + (d.porcentajeAsistencia ?? 0), 0) / deportistas.length)
    : 0;

  const todayStr = new Date().toISOString().split('T')[0];
  let asistidosHoy = 0, totalHoy = 0;
  apiDeportistas.forEach(d => {
    const rec = (d.asistencias ?? []).find(a => a.fecha === todayStr);
    if (rec) {
      totalHoy++;
      if (rec.estadoId === 1 || rec.estadoId === 5) asistidosHoy++;
    }
  });

  return { porcentajeGeneral, asistidosHoy, totalHoy, clases, deportistas };
}

function estadoIdStr(id: number): EstadoAsistencia {
  switch (id) {
    case 1:  return 'asistio';
    case 2:  return 'falta';
    case 3:  return 'cancela_entreno';
    case 4:  return 'incapacidad';
    case 5:  return 'tarde';
    default: return 'asistio';
  }
}
