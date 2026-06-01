import { Injectable, inject } from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { Observable }         from 'rxjs';
import { environment }        from '../../environments/environment';

// ── Tipos públicos ────────────────────────────────────────────────────────────

export interface CarnetAccesoPayload  { documento: string; dia: number; mes: number; }
export interface CarnetAccesoResponse { token: string; ok: boolean; }

export interface CarnetLogro {
    nombre:     string;
    descripcion:string;
    icono:      string;
    meta:       number;
    progreso:   number;
    completado: boolean;
}

export interface CarnetDia {
    fecha:     string;
    numDia:    number;
    diaCodigo: string;
    diaSemana: number; // 0=Dom, 1=Lun … 6=Sab
    estado:    'asistio' | 'falto' | 'tarde' | 'excusa' | 'cancelado' | 'sin_clase';
}
/** @deprecated use CarnetDia */
export type CarnetDiaSemana = CarnetDia;

export interface CarnetCompetencia {
    nombre:   string;
    fecha:    string;
    posicion: number | null;
}

export interface CarnetDashboard {
    perfil: {
        nombres:   string;
        apellidos: string;
        iniciales: string;
        fotoUrl:   string | null;
        grupo:     string;
        nivel:     string;
        sede:      string;
    };
    periodo: { mes: number; anio: number; label: string };
    stats: {
        rachaActual:        number;
        pctAsistenciaMes:   number;
        pctPuntualidadMes:  number;
        totalClasesMes:     number;
        totalInsignias:     number;
    };
    historialMes: CarnetDia[];
    logros:           CarnetLogro[];
    mensualidad: {
        estado:        string;
        valorPagado:   number;
        valorEsperado: number;
        fechaPago:     string | null;
    };
    competencias: CarnetCompetencia[];
}

// ── Servicio ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class CarnetService {

    private readonly http = inject(HttpClient);
    private readonly base = `${environment.apiUrl}/publico/carnet`;

    /** Valida documento + día + mes y retorna el token del deportista. */
    acceder(payload: CarnetAccesoPayload): Observable<CarnetAccesoResponse> {
        return this.http.post<CarnetAccesoResponse>(`${this.base}/acceso`, payload);
    }

    /** Carga el dashboard del carnet para el token y período dados. */
    getDashboard(token: string, mes?: number, anio?: number): Observable<CarnetDashboard> {
        const params: Record<string, string> = {};
        if (mes)  params['mes']  = String(mes);
        if (anio) params['anio'] = String(anio);
        return this.http.get<CarnetDashboard>(`${this.base}/${token}`, { params });
    }
}
