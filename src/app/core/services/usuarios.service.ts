import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';

// ── Interfaces ────────────────────────────────────────────────────

export interface Usuario {
  id:          number;
  nombres:     string;
  apellidos:   string;
  email:       string;
  telefono?:   string;
  rolId:       number;
  rolNombre:   string;
  sedeId?:     number | null;
  sedeNombre?: string | null;
  activo:      boolean;
  ultimoLogin: string | null;
  createdAt:   string;
}

export interface UsuarioPayload {
  nombres:   string;
  apellidos: string;
  email:     string;
  password:  string;
  rolId:     number;
  telefono?: string;
  sedeId?:   number | null;
}

export interface UsuarioEditPayload {
  nombres?:   string;
  apellidos?: string;
  email?:     string;
  password?:  string;
  rolId?:     number;
  telefono?:  string;
  sedeId?:    number | null;
}

export interface UsuarioFiltros {
  incluirInactivos?: boolean;
  sedeId?:           number;
}

// ── Service ───────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class UsuariosService {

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

  /** GET /usuarios?incluirInactivos=true&sedeId=1 */
  getUsuarios(filtros: UsuarioFiltros = {}): Observable<Usuario[]> {
    const params: string[] = [];
    if (filtros.incluirInactivos) params.push('incluirInactivos=true');
    if (filtros.sedeId != null)   params.push(`sedeId=${filtros.sedeId}`);
    const q = params.length ? `?${params.join('&')}` : '';
    return this.http
      .get<Usuario[]>(`${environment.apiUrl}/clubes/${this.clubId}/usuarios${q}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  /** GET /usuarios/:id */
  getUsuario(id: number): Observable<Usuario> {
    return this.http
      .get<Usuario>(`${environment.apiUrl}/clubes/${this.clubId}/usuarios/${id}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  /** POST /usuarios */
  crearUsuario(payload: UsuarioPayload): Observable<Usuario> {
    return this.http
      .post<Usuario>(`${environment.apiUrl}/clubes/${this.clubId}/usuarios`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  /** PUT /usuarios/:id */
  editarUsuario(id: number, payload: UsuarioEditPayload): Observable<Usuario> {
    return this.http
      .put<Usuario>(`${environment.apiUrl}/clubes/${this.clubId}/usuarios/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  /** PATCH /usuarios/:id/estado */
  toggleEstado(id: number, activo: boolean): Observable<Usuario> {
    return this.http
      .patch<Usuario>(`${environment.apiUrl}/clubes/${this.clubId}/usuarios/${id}/estado`, { activo })
      .pipe(catchError(e => this.handleError(e)));
  }
}
