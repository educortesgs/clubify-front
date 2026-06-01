import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';
import { Catalogo, Deportista, DeportistaDetalle, Grupo, Sede } from '../../interfaces/deportista.interface';

export interface DeportistaFiltros {
  busqueda?:    string | null;
  sedeId?:      number | null;
  grupoId?:     number | null;
  estadoFiltro: 'activos' | 'inactivos' | 'todos';
}

@Injectable({ providedIn: 'root' })
export class DeportistaService {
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

  getDeportistas(filtros?: DeportistaFiltros): Observable<Deportista[]> {
    const qs = new URLSearchParams();
    if (filtros?.busqueda?.trim())  qs.set('busqueda',     filtros.busqueda.trim());
    if (filtros?.sedeId)            qs.set('sedeId',       String(filtros.sedeId));
    if (filtros?.grupoId)           qs.set('grupoId',      String(filtros.grupoId));
    if (filtros?.estadoFiltro)      qs.set('estadoFiltro', filtros.estadoFiltro);
    const query = qs.toString() ? `?${qs}` : '';
    return this.http
      .get<Deportista[]>(`${environment.apiUrl}/clubes/${this.clubId}/deportistas${query}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  crearDeportista(payload: Record<string, unknown>): Observable<Deportista> {
    return this.http
      .post<Deportista>(`${environment.apiUrl}/clubes/${this.clubId}/deportistas`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  getSedes(): Observable<Sede[]> {
    return this.http
      .get<Sede[]>(`${environment.apiUrl}/clubes/${this.clubId}/sedes`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getGrupos(sedeId?: number | null): Observable<Grupo[]> {
    const q = sedeId ? `?sedeId=${sedeId}` : '';
    return this.http
      .get<Grupo[]>(`${environment.apiUrl}/clubes/${this.clubId}/grupos${q}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getGeneros(): Observable<Catalogo[]> {
    return this.http
      .get<Catalogo[]>(`${environment.apiUrl}/catalogos/generos`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getTiposSangre(): Observable<Catalogo[]> {
    return this.http
      .get<Catalogo[]>(`${environment.apiUrl}/catalogos/tipos-sangre`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getTiposDocumento(): Observable<Catalogo[]> {
    return this.http
      .get<Catalogo[]>(`${environment.apiUrl}/catalogos/tipos-documento`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getParentescos(): Observable<Catalogo[]> {
    return this.http
      .get<Catalogo[]>(`${environment.apiUrl}/catalogos/parentescos`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getDeportistaById(deportistaId: number): Observable<DeportistaDetalle> {
    return this.http
      .get<DeportistaDetalle>(`${environment.apiUrl}/clubes/${this.clubId}/deportistas/${deportistaId}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  actualizarDeportista(deportistaId: number, payload: Record<string, unknown>): Observable<DeportistaDetalle> {
    return this.http
      .put<DeportistaDetalle>(`${environment.apiUrl}/clubes/${this.clubId}/deportistas/${deportistaId}`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  cambiarEstado(deportistaId: number, estadoId: 1 | 2 | 3, motivoRetiro?: string): Observable<unknown> {
    const body: Record<string, unknown> = { estadoId };
    if (motivoRetiro) body['motivoRetiro'] = motivoRetiro;
    return this.http
      .patch(`${environment.apiUrl}/clubes/${this.clubId}/deportistas/${deportistaId}/estado`, body)
      .pipe(catchError(e => this.handleError(e)));
  }
}
