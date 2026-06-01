import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { SnackbarService } from '../../shared/services/snackbar.service';

// ── Tipos ──────────────────────────────────────────────────────────────────

/** Resumen de club en el listado. */
export interface ClubResumen {
  id:               string;
  nombre:           string;
  email:            string;
  telefono:         string;
  ciudad:           string;
  departamento:     string;
  deporte:          string;
  activo:           boolean;
  fechaRegistro:    string;
  totalSedes:       number;
  totalUsuarios:    number;
  totalDeportistas: number;
}

/** Detalle completo de un club. */
export interface ClubDetalle {
  id:               string;
  nombre:           string;
  nit:              string | null;
  email:            string;
  telefono:         string;
  direccion:        string | null;
  ciudad:           string;
  departamento:     string;
  pais:             string;
  logoUrl:          string | null;
  deporte:          string;
  activo:           boolean;
  fechaRegistro:    string;
  totalSedes:       number;
  totalUsuarios:    number;
  totalDeportistas: number;
  adminPrincipal: {
    id:        number;
    nombres:   string;
    apellidos: string;
    email:     string;
  } | null;
}

/** Respuesta paginada del listado de clubes. */
export interface ClubesListResponse {
  clubes:       ClubResumen[];
  total:        number;
  pagina:       number;
  porPagina:    number;
  totalPaginas: number;
}

/** Filtros del listado de clubes. */
export interface ClubesFiltros {
  busqueda?:  string | null;
  activo?:    boolean | null;   // null = todos
  pagina:     number;
  porPagina:  number;
}

/** Payload para editar un club (todos los campos opcionales). */
export interface EditarClubPayload {
  nombre?:       string;
  nit?:          string;
  email?:        string;
  telefono?:     string;
  direccion?:    string;
  ciudad?:       string;
  departamento?: string;
  pais?:         string;
  deporte?:      string;
}

// ── Servicio ─────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class AdminClubesService {
  private readonly http     = inject(HttpClient);
  private readonly snackbar = inject(SnackbarService);

  private get base(): string { return `${environment.apiUrl}/admin/clubes`; }

  private handleError(err: HttpErrorResponse): Observable<never> {
    const raw = err.error?.message ?? err.error?.error ?? 'Error inesperado';
    const msg = typeof raw === 'string' ? raw : 'Error inesperado';
    this.snackbar.error(msg);
    return throwError(() => err);
  }

  listar(filtros: ClubesFiltros): Observable<ClubesListResponse> {
    let params = new HttpParams()
      .set('pagina',    filtros.pagina.toString())
      .set('porPagina', filtros.porPagina.toString());
    if (filtros.busqueda?.trim()) params = params.set('busqueda', filtros.busqueda.trim());
    if (filtros.activo != null)   params = params.set('activo', String(filtros.activo));

    return this.http
      .get<ClubesListResponse>(this.base, { params })
      .pipe(catchError(e => this.handleError(e)));
  }

  detalle(clubId: string): Observable<ClubDetalle> {
    return this.http
      .get<ClubDetalle>(`${this.base}/${clubId}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  editar(clubId: string, payload: EditarClubPayload): Observable<ClubDetalle> {
    return this.http
      .put<ClubDetalle>(`${this.base}/${clubId}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  cambiarEstado(clubId: string, activo: boolean): Observable<ClubDetalle> {
    return this.http
      .patch<ClubDetalle>(`${this.base}/${clubId}/estado`, { activo })
      .pipe(catchError(e => this.handleError(e)));
  }
}
