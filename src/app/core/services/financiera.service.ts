import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';

export interface ConceptoGasto {
  id:           number;
  nombre:       string;
  descripcion:  string;
  valor?:       number | null;
  activo:       boolean;
  cantidadUsos: number;
}

export interface ConceptoPago {
  id:             number;
  nombre:         string;
  descripcion:    string;
  esExterno:      boolean;
  esMensualidad:  boolean;
  valorDefecto?:  number | null;
  activo:         boolean;
  cantidadUsos:   number;
}

export interface ConceptoPayload {
  nombre:      string;
  descripcion: string;
  valor?:      number | null;
}

export interface ConceptoPagoPayload {
  nombre:        string;
  descripcion:   string;
  esExterno:     boolean;
  valorDefecto?: number | null;
}

@Injectable({ providedIn: 'root' })
export class FinancieraService {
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

  // ── CONCEPTOS DE GASTO ─────────────────────────────────────────

  getConceptosGasto(incluirInactivos = true): Observable<ConceptoGasto[]> {
    const query = incluirInactivos ? '?incluirInactivos=true' : '';
    return this.http
      .get<ConceptoGasto[]>(`${environment.apiUrl}/clubes/${this.clubId}/conceptos-gasto${query}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  crearConceptoGasto(payload: ConceptoPayload): Observable<ConceptoGasto> {
    return this.http
      .post<ConceptoGasto>(`${environment.apiUrl}/clubes/${this.clubId}/conceptos-gasto`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  actualizarConceptoGasto(id: number, payload: ConceptoPayload): Observable<ConceptoGasto> {
    return this.http
      .put<ConceptoGasto>(`${environment.apiUrl}/clubes/${this.clubId}/conceptos-gasto/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  toggleEstadoConceptoGasto(id: number, activo: boolean): Observable<ConceptoGasto> {
    return this.http
      .patch<ConceptoGasto>(`${environment.apiUrl}/clubes/${this.clubId}/conceptos-gasto/${id}/estado`, { activo })
      .pipe(catchError(e => this.handleError(e)));
  }

  // ── CONCEPTOS DE PAGO ──────────────────────────────────────────

  getConceptosPago(incluirInactivos = true): Observable<ConceptoPago[]> {
    const query = incluirInactivos ? '?incluirInactivos=true' : '';
    return this.http
      .get<ConceptoPago[] | { conceptosPago: ConceptoPago[] }>(
        `${environment.apiUrl}/clubes/${this.clubId}/conceptos-pago${query}`,
      )
      .pipe(
        map(res => Array.isArray(res) ? res : res.conceptosPago ?? []),
        catchError(e => this.handleError(e)),
      );
  }

  crearConceptoPago(payload: ConceptoPagoPayload): Observable<ConceptoPago> {
    return this.http
      .post<ConceptoPago>(`${environment.apiUrl}/clubes/${this.clubId}/conceptos-pago`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  actualizarConceptoPago(id: number, payload: ConceptoPagoPayload): Observable<ConceptoPago> {
    return this.http
      .put<ConceptoPago>(`${environment.apiUrl}/clubes/${this.clubId}/conceptos-pago/${id}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  toggleEstadoConceptoPago(id: number, activo: boolean): Observable<ConceptoPago> {
    return this.http
      .patch<ConceptoPago>(`${environment.apiUrl}/clubes/${this.clubId}/conceptos-pago/${id}/estado`, { activo })
      .pipe(catchError(e => this.handleError(e)));
  }
}
