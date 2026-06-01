import { Injectable, effect, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ThemeService } from '../../shared/services/theme.service';
import { AuthService } from './auth.service';

export interface UserConfigTema {
  modo: 'dark' | 'light';
  theme: string;
}

export interface UserConfig {
  tema: UserConfigTema;
  widgets: {
    dashboard: {
      activos: string[];
      columnas: number;
    };
  };
}

@Injectable({ providedIn: 'root' })
export class UserConfigService {
  private readonly http         = inject(HttpClient);
  private readonly themeService = inject(ThemeService);
  private readonly authService = inject(AuthService);

  private initialized   = false;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  // Header para que el spinner interceptor no bloquee la pantalla en estos saves
  private readonly silentHeaders = new HttpHeaders({ 'X-Skip-Spinner': '1' });

  constructor() {
    effect(() => {
      const theme = this.themeService.currentThemeName();
      const modo  = this.themeService.currentMode();

      // Primera ejecución del effect (carga inicial): no guardar
      if (!this.initialized) {
        this.initialized = true;
        return;
      }

      this.saveTemaDebounced({ tema: { modo, theme } });
    });
  }

  private saveTemaDebounced(payload: { tema: UserConfigTema }): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    if (this.authService.currentUser() === null) return; // No guardar si no hay usuario logueado

    const id = this.authService.getUserId();
    if (id === null) return;

    this.debounceTimer = setTimeout(() => this.saveConfig(payload, id), 500);
  }

  saveConfig(payload: Partial<UserConfig>, usrId:number): void {
    const json = {
      payload,
      usrId
    }
    this.http
      .post(`${environment.apiUrl}/usuario/configuracion`, json, {
        headers: this.silentHeaders,
      })
      .subscribe();
  }
}
