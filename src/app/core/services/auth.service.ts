import { Injectable, signal, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ThemeService } from '../../shared/services/theme.service';

export interface LoginPayload {
    email: string;
    password: string;
}

export interface RegisterPayload {
    email: string;
    password: string;
    nombres: string;
    apellidos: string;
    deporte: string;
    tamano: 'individual' | 'mediano' | 'grande';
    nombreClub: string;
    ciudad?: string;
    departamento?: string;
    telefono?: string;
    nit?: string;
}

export interface AuthUser {
    id: number;
    nombres: string;
    apellidos: string;
    email: string;
    rolId: number;
    clubId: string;
}

interface ConfiguracionTema {
    modo: 'dark' | 'light';
    theme: string;
}

interface AuthResponse {
    token: string;
    expiresIn: number;
    usuario: AuthUser;
    club: { id: string; nombre: string; deporte: string; tamano: string };
    configuracion?: { tema?: ConfiguracionTema };
}

export interface RegisterResponse {
    mensaje: string;
    email: string;
}

export interface VerificarEmailPayload {
    email:  string;
    codigo: string;
}

export interface ReenviarCodigoResponse {
    mensaje: string;
    email:   string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly platformId  = inject(PLATFORM_ID);
    private readonly themeService = inject(ThemeService);

    private readonly TOKEN_KEY = 'auth_token';
    private readonly USER_KEY  = 'auth_user';
    private readonly CLUB_KEY  = 'auth_club';

    readonly currentUser = signal<AuthUser | null>(this.loadUser());

    constructor(private readonly http: HttpClient, private readonly router: Router) { }

    login(payload: LoginPayload): Observable<AuthResponse> {
        return this.http
            .post<AuthResponse>(`${environment.apiUrl}/auth/login`, payload)
            .pipe(tap(res => this.persist(res)));
    }

    /** Registro: ya NO devuelve token. Tras éxito se va a verificar el correo. */
    register(payload: RegisterPayload): Observable<RegisterResponse> {
        return this.http
            .post<RegisterResponse>(`${environment.apiUrl}/auth/register`, payload);
    }

    /** Verifica el código de 6 dígitos enviado al correo. Devuelve sesión como el login. */
    verificarEmail(payload: VerificarEmailPayload): Observable<AuthResponse> {
        return this.http
            .post<AuthResponse>(`${environment.apiUrl}/auth/verificar-email`, payload)
            .pipe(tap(res => this.persist(res)));
    }

    /** Reenvía un nuevo código de verificación al correo. */
    reenviarCodigo(email: string): Observable<ReenviarCodigoResponse> {
        return this.http
            .post<ReenviarCodigoResponse>(`${environment.apiUrl}/auth/reenviar-codigo`, { email });
    }

    /**
     * Cierra la sesión.
     * @param notifyBackend false cuando el cierre viene de un 401/sesión expirada,
     *        para evitar reintentar un POST /auth/logout que volvería a fallar.
     */
    logout(notifyBackend = true): void {
        const token = this.getToken();
        if (token && notifyBackend) {
            this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({ error: () => {} });
        }
        this.clearSession();
        this.router.navigate(['/login']);
    }

    private clearSession(): void {
        if (this.isBrowser()) {
            localStorage.removeItem(this.TOKEN_KEY);
            localStorage.removeItem(this.USER_KEY);
            localStorage.removeItem(this.CLUB_KEY);
        }
        this.currentUser.set(null);
    }

    isLoggedIn(): boolean {
        return !!this.getToken();
    }

    getToken(): string | null {
        if (!this.isBrowser()) return null;
        const token = localStorage.getItem(this.TOKEN_KEY);
        if (token?.split('.').length !== 3) {
            localStorage.removeItem(this.TOKEN_KEY);
            localStorage.removeItem(this.USER_KEY);
            return null;
        }
        return token;
    }

    isAdmin(): boolean {
        return this.currentUser()?.rolId === 1;
    }

    isSuperAdmin(): boolean {
        return this.currentUser()?.rolId === 4;
    }

    getUuid(): string | null {
        if (!this.isBrowser()) return null;
        const uuid = localStorage.getItem(this.CLUB_KEY);
        return uuid ?? null;
    }

    getUserId(): number | null {
        return this.currentUser()?.id ?? null;
    }

    private persist(res: AuthResponse): void {
        if (!this.isBrowser()) return;
        localStorage.setItem(this.TOKEN_KEY, res.token);
        localStorage.setItem(this.USER_KEY, JSON.stringify(res.usuario));
        localStorage.setItem(this.CLUB_KEY, res.club.id);
        this.currentUser.set(res.usuario);

        if (res.configuracion?.tema) {
            this.themeService.applyConfig(res.configuracion.tema);
        }
    }

    private loadUser(): AuthUser | null {
        if (!this.isBrowser()) return null;
        try {
            const raw = localStorage.getItem(this.USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    private isBrowser(): boolean {
        return isPlatformBrowser(this.platformId);
    }
}
