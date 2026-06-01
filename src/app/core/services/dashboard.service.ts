import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SnackbarService } from '../../shared/services/snackbar.service';
import { PeriodFilter } from '../../shared/components/periodo-filtro/periodo-filtro';

export interface DashboardDeportista {
  id:             number;
  nombres:        string;
  apellidos:      string;
  documentoNumero: string;
  grupoNombre:    string;
  sedeNombre:     string;
}

export interface DashboardDeportistaAsistencia extends DashboardDeportista {
  faltasConsecutivas: number;
}

export interface DashboardSede {
  sedeId:               number;
  sedeNombre:           string;
  gruposActivos:        number;
  porcentajeAsistencia: number;
  cantidadDeportistas:  number;
  deportistasSinPagar:  number;
  ingresos:             number;
  gastos:               number;
  balance:              number;
}

export interface DashboardData {
  asistencia: {
    porcentajeMensual:            number;
    variacionVsPeriodoAnterior:   number | null;
  };
  deportistasAsistidosSemana: number;
  alertasPago: {
    total:       number;
    deportistas: DashboardDeportista[];
  };
  alertasAsistencia: {
    total:       number;
    deportistas: DashboardDeportistaAsistencia[];
  };
  financiero: {
    ingresos:          number;
    gastos:            number;
    balance:           number;
    variacionIngresos: number | null;
    variacionGastos:   number | null;
    variacionBalance:  number | null;
  };
  conteos: {
    deportistas: number;
    grupos:      number;
    sedes:       number;
  };
  desglosePorSede: DashboardSede[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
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

  getDashboard(filtro: PeriodFilter): Observable<DashboardData> {
    let params = new HttpParams()
      .set('mes',  filtro.mes.toString())
      .set('anio', filtro.anio.toString());
    if (filtro.sedeId != null) {
      params = params.set('sedeId', filtro.sedeId.toString());
    }
    return this.http
      .get<DashboardData>(`${environment.apiUrl}/clubes/${this.clubId}/dashboard`, { params })
      .pipe(catchError(e => this.handleError(e)));
  }
}
