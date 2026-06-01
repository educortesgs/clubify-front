import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';

export interface PlanMensualidad {
  id:                  number;
  nombre:              string;
  descripcion:         string;
  duracionMeses:       number | null;
  valor:               number;
  esDefault:           boolean;
  cantidadDeportistas: number;
  activo:              boolean;
}

export interface PlanPayload {
  nombre:        string;
  descripcion?:  string;
  duracionMeses?: number | null;
  valor?:        number;
  esDefault?:    boolean;
}

@Injectable({ providedIn: 'root' })
export class MensualidadesService {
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

  getMensualidades(incluirInactivos = true): Observable<PlanMensualidad[]> {
    const query = incluirInactivos ? '?incluirInactivos=true' : '';
    return this.http
      .get<PlanMensualidad[]>(`${environment.apiUrl}/clubes/${this.clubId}/mensualidades${query}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  crearMensualidad(payload: PlanPayload): Observable<PlanMensualidad> {
    return this.http
      .post<PlanMensualidad>(`${environment.apiUrl}/clubes/${this.clubId}/mensualidades`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  actualizarMensualidad(id: number, payload: Partial<PlanPayload>): Observable<PlanMensualidad> {
    return this.http
      .put<PlanMensualidad>(`${environment.apiUrl}/clubes/${this.clubId}/mensualidades/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  toggleEstadoMensualidad(id: number, activo: boolean): Observable<PlanMensualidad> {
    return this.http
      .patch<PlanMensualidad>(`${environment.apiUrl}/clubes/${this.clubId}/mensualidades/${id}/estado`, { activo })
      .pipe(catchError(e => this.handleError(e)));
  }
}
