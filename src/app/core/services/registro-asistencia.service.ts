import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';
interface GrupoApiResponse {
  id:         number;
  nombre:     string;
  sedeNombre: string;
}

// ── Tipos públicos ────────────────────────────────────────────────────────────

/** 1=Asistió  2=Faltó  3=Cancelado  4=Excusa  5=Tarde */
export type EstadoRegistro = 1 | 2 | 3 | 4 | 5 | null;

export interface DeportistaRegistro {
  id:               number;
  nombres:          string;
  apellidos:        string;
  mensualidadAlDia: boolean;
  estado:           EstadoRegistro;
}

export interface MaestroRegistro {
  id:        number;
  nombres:   string;
  apellidos: string;
  sede:      string;
  estado:    EstadoRegistro;
}

export interface GrupoOpcion {
  id:     number;
  nombre: string;
  sede:   string;
}

/** Filtros que el componente padre pasa a los tabs de contenido.
 *  grupoId null = "Todos los grupos" (solo tiene efecto en el tab Maestros). */
export interface RegistroFiltros {
  grupoId: number | null;
  fecha:   Date;
}

// ── Payloads de escritura ─────────────────────────────────────────────────────

export interface RegistroDeportistaPayload {
  deportistaId: number;
  estado:       EstadoRegistro;
  observacion?: string;
}

export interface RegistroProfesorPayload {
  usuarioId:    number;
  estado:       EstadoRegistro;
  observacion?: string;
}

// ── Servicio ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class RegistroAsistenciaService {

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

  private toIsoDate(date: Date): string {
    const y  = date.getFullYear();
    const m  = String(date.getMonth() + 1).padStart(2, '0');
    const d  = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // ── Grupos (para el filtro del padre) ────────────────────────────────────

  /** Carga todos los grupos del club para poblar el selector de filtros. */
  getGrupos(): Observable<GrupoOpcion[]> {
    return this.http
      .get<GrupoApiResponse[]>(`${environment.apiUrl}/clubes/${this.clubId}/grupos`)
      .pipe(
        map(grupos => grupos.map(g => ({
          id:     g.id,
          nombre: g.nombre,
          sede:   g.sedeNombre ?? '',
        }))),
        catchError(e => this.handleError(e)),
      );
  }

  // ── Asistencia deportistas ────────────────────────────────────────────────

  /**
   * Obtiene los deportistas del grupo con su estado de asistencia para la fecha.
   */
  getDeportistas(grupoId: number, fecha: Date): Observable<DeportistaRegistro[]> {
    const fechaStr = this.toIsoDate(fecha);
    return this.http
      .get<{ deportistas: DeportistaRegistro[] }>(
        `${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/asistencia?fecha=${fechaStr}`,
      )
      .pipe(
        map(res => res.deportistas.map((d: DeportistaRegistro & { estadoId?: unknown }) => ({
          ...d,
          estado: toEstadoId(d.estadoId ?? d.estado),
        }))),
        catchError(e => this.handleError(e)),
      );
  }

  /**
   * Guarda el batch completo de asistencia de deportistas.
   */
  guardarAsistenciaDeportistas(
    grupoId:   number,
    fecha:     Date,
    registros: RegistroDeportistaPayload[],
  ): Observable<{ mensaje: string; total: number }> {
    return this.http
      .post<{ mensaje: string; total: number }>(
        `${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/asistencia`,
        { fecha: this.toIsoDate(fecha), registros },
      )
      .pipe(catchError(e => this.handleError(e)));
  }

  // ── Asistencia profesores ─────────────────────────────────────────────────

  /**
   * Obtiene los maestros del grupo con su estado de asistencia para la fecha.
   */
  getMaestros(grupoId: number, fecha: Date): Observable<MaestroRegistro[]> {
    const fechaStr = this.toIsoDate(fecha);
    return this.http
      .get<{ profesores: MaestroRegistro[] }>(
        `${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/asistencia-profesores?fecha=${fechaStr}`,
      )
      .pipe(
        map(res => res.profesores.map((m: MaestroRegistro & { estadoId?: unknown }) => ({
          ...m,
          estado: toEstadoId(m.estadoId ?? m.estado),
        }))),
        catchError(e => this.handleError(e)),
      );
  }

  /**
   * Obtiene TODOS los maestros del club para una fecha (sin filtrar por grupo).
   * Se usa cuando se selecciona "Todos los grupos".
   */
  getMaestrosTodos(fecha: Date): Observable<MaestroRegistro[]> {
    const fechaStr = this.toIsoDate(fecha);
    return this.http
      .get<{ profesores: MaestroRegistro[] }>(
        `${environment.apiUrl}/clubes/${this.clubId}/asistencia-profesores?fecha=${fechaStr}`,
      )
      .pipe(
        map(res => res.profesores.map((m: MaestroRegistro & { estadoId?: unknown }) => ({
          ...m,
          estado: toEstadoId(m.estadoId ?? m.estado),
        }))),
        catchError(e => this.handleError(e)),
      );
  }

  /**
   * Guarda el batch de asistencia de profesores de un grupo específico.
   */
  guardarAsistenciaProfesores(
    grupoId:   number,
    fecha:     Date,
    registros: RegistroProfesorPayload[],
  ): Observable<{ mensaje: string; total: number }> {
    return this.http
      .post<{ mensaje: string; total: number }>(
        `${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/asistencia-profesores`,
        { fecha: this.toIsoDate(fecha), registros },
      )
      .pipe(catchError(e => this.handleError(e)));
  }

  /**
   * Guarda el batch de asistencia de TODOS los maestros del club.
   * Se usa cuando "Todos los grupos" está seleccionado en el tab de Maestros.
   */
  guardarAsistenciaTodosProfesores(
    fecha:     Date,
    registros: RegistroProfesorPayload[],
  ): Observable<{ mensaje: string; total: number }> {
    return this.http
      .post<{ mensaje: string; total: number }>(
        `${environment.apiUrl}/clubes/${this.clubId}/asistencia-profesores`,
        { fecha: this.toIsoDate(fecha), registros },
      )
      .pipe(catchError(e => this.handleError(e)));
  }
}

// ── Normalización: convierte strings legados O números crudos a EstadoRegistro ──

const STRING_TO_ID: Record<string, EstadoRegistro> = {
  asistio:         1,
  falto:           2,
  falta:           2,
  cancelado:       3,
  cancela_entreno: 3,
  excusa:          4,
  incapacidad:     4,
  tarde:           5,
};

function toEstadoId(raw: unknown): EstadoRegistro {
  if (raw == null)               return null;
  if (typeof raw === 'number')   return (raw >= 1 && raw <= 5 ? raw : null) as EstadoRegistro;
  if (typeof raw === 'string')   return STRING_TO_ID[raw.toLowerCase()] ?? null;
  return null;
}
