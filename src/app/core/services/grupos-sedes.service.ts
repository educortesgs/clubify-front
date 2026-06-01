import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';

// ── Interfaces ────────────────────────────────────────────────────

export interface Sede {
  id:                  number;
  nombre:              string;
  direccion?:          string;
  telefono?:           string;
  ciudad:              string;
  activo:              boolean;
  cantidadGrupos:      number;
  cantidadDeportistas: number;
}

export interface SedePayload {
  nombre:     string;
  direccion?: string;
  telefono?:  string;
  ciudad?:    string;
}

export interface GrupoMaestro {
  id:        number;
  nombres:   string;
  apellidos: string;
}

export interface Grupo {
  id:                  number;
  nombre:              string;
  sedeId:              number;
  sedeNombre:          string;
  horarioDescripcion?: string;
  diasSemana:          string[];
  horaInicio?:         string;
  horaFin?:            string;
  cupoMaximo:          number;
  activo:              boolean;
  cantidadDeportistas: number;
  maestros?:           GrupoMaestro[];
}

export interface GrupoPayload {
  nombre:              string;
  sedeId:              number;
  horarioDescripcion?: string;
  diasSemana?:         string[];
  horaInicio?:         string;
  horaFin?:            string;
  cupoMaximo?:         number;
  usuarioIds?:         number[];
}

export interface MaestroClub {
  id:        number;
  nombres:   string;
  apellidos: string;
  email:     string;
  rolNombre: string;
}

export interface MaestroGrupo {
  id:        number;
  nombres:   string;
  apellidos: string;
  email:     string;
  rolNombre: string;
  asignado:  boolean;
}

export interface DeportistaGrupo {
  id:                number;
  nombres:           string;
  apellidos:         string;
  documentoNumero:   string;
  activo:            boolean;
  grupoActualId:     number | null;
  grupoActualNombre: string | null;
  asignado:          boolean;
}

// ── Service ───────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class GruposSedesService {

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

  // ── SEDES ──────────────────────────────────────────────────────

  getSedes(incluirInactivos = true): Observable<Sede[]> {
    const q = incluirInactivos ? '?incluirInactivos=true' : '';
    return this.http
      .get<Sede[]>(`${environment.apiUrl}/clubes/${this.clubId}/sedes${q}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  crearSede(payload: SedePayload): Observable<Sede> {
    return this.http
      .post<Sede>(`${environment.apiUrl}/clubes/${this.clubId}/sedes`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  actualizarSede(id: number, payload: SedePayload): Observable<Sede> {
    return this.http
      .put<Sede>(`${environment.apiUrl}/clubes/${this.clubId}/sedes/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  toggleEstadoSede(id: number, activo: boolean): Observable<Sede> {
    return this.http
      .patch<Sede>(`${environment.apiUrl}/clubes/${this.clubId}/sedes/${id}/estado`, { activo })
      .pipe(catchError(e => this.handleError(e)));
  }

  // ── GRUPOS ─────────────────────────────────────────────────────

  getGrupos(sedeId?: number | null, incluirInactivos = true): Observable<Grupo[]> {
    const params: string[] = [];
    if (sedeId != null) params.push(`sedeId=${sedeId}`);
    if (incluirInactivos) params.push('incluirInactivos=true');
    const q = params.length ? `?${params.join('&')}` : '';
    return this.http
      .get<Grupo[]>(`${environment.apiUrl}/clubes/${this.clubId}/grupos${q}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  crearGrupo(payload: GrupoPayload): Observable<Grupo> {
    return this.http
      .post<Grupo>(`${environment.apiUrl}/clubes/${this.clubId}/grupos`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  actualizarGrupo(id: number, payload: GrupoPayload): Observable<Grupo> {
    return this.http
      .put<Grupo>(`${environment.apiUrl}/clubes/${this.clubId}/grupos/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  toggleEstadoGrupo(id: number, activo: boolean): Observable<Grupo> {
    return this.http
      .patch<Grupo>(`${environment.apiUrl}/clubes/${this.clubId}/grupos/${id}/estado`, { activo })
      .pipe(catchError(e => this.handleError(e)));
  }

  // ── ASIGNACIONES DE GRUPO ──────────────────────────────────────

  getMaestrosClub(): Observable<MaestroClub[]> {
    return this.http
      .get<MaestroClub[]>(`${environment.apiUrl}/clubes/${this.clubId}/usuarios?incluirInactivos=true`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getMaestrosGrupo(grupoId: number): Observable<MaestroGrupo[]> {
    return this.http
      .get<MaestroGrupo[]>(`${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/maestros`)
      .pipe(catchError(e => this.handleError(e)));
  }

  updateMaestrosGrupo(grupoId: number, usuarioIds: number[]): Observable<void> {
    return this.http
      .put<void>(`${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/maestros`, { usuarioIds })
      .pipe(catchError(e => this.handleError(e)));
  }

  getDeportistasGrupo(grupoId: number): Observable<DeportistaGrupo[]> {
    return this.http
      .get<DeportistaGrupo[]>(`${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/deportistas`)
      .pipe(catchError(e => this.handleError(e)));
  }

  updateDeportistasGrupo(grupoId: number, deportistaIds: number[]): Observable<void> {
    return this.http
      .put<void>(`${environment.apiUrl}/clubes/${this.clubId}/grupos/${grupoId}/deportistas`, { deportistaIds })
      .pipe(catchError(e => this.handleError(e)));
  }
}
