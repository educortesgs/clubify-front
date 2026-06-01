import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';

// ── Tipos públicos ────────────────────────────────────────────────────────────

export interface CumpleanosFiltros {
  busqueda?:    string | null;
  sedeId?:      number | null;
  grupoId?:     number | null;
  estadoFiltro: 'activos' | 'inactivos' | 'todos';
  mes?:         number | null;  // 0 ó null = todos los meses, 1-12 = mes específico
}

export interface Cumpleanos {
  id:              number;
  nombres:         string;
  apellidos:       string;
  sede:            string;
  mesCumple:       number;   // 1-12
  diaCumple:       number;
  edadCumple:      number;   // edad que cumple este año
  diasRestantes:   number;   // días hasta el próximo cumpleaños
  fechaFormateada: string;   // "25 de Mayo"
}

// ── Servicio ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class CumpleanosService {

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

  /**
   * Lista los cumpleaños del club, ordenados por días restantes ascendente.
   */
  getCumpleanos(filtros?: CumpleanosFiltros): Observable<Cumpleanos[]> {
    const qs = new URLSearchParams();
    if (filtros?.busqueda?.trim())        qs.set('busqueda',     filtros.busqueda.trim());
    if (filtros?.sedeId)                  qs.set('sedeId',       String(filtros.sedeId));
    if (filtros?.grupoId)                 qs.set('grupoId',      String(filtros.grupoId));
    if (filtros?.estadoFiltro)            qs.set('estadoFiltro', filtros.estadoFiltro);
    if (filtros?.mes && filtros.mes > 0)  qs.set('mes',          String(filtros.mes));
    const query = qs.toString() ? `?${qs}` : '';
    return this.http
      .get<Cumpleanos[]>(`${environment.apiUrl}/clubes/${this.clubId}/cumpleanos${query}`)
      .pipe(catchError(e => this.handleError(e)));
  }
}
