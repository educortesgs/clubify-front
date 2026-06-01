import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { SnackbarService } from '../shared/services/snackbar.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth     = inject(AuthService);
  const router   = inject(Router);
  const snackbar = inject(SnackbarService);

  const token = auth.getToken();
  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      const code = err.error?.code ?? err.error?.error?.code;
      manejarErrorAuth(code, err.status, auth, router, snackbar);
      return throwError(() => err);
    }),
  );
};

/**
 * Acciones por código de error de autenticación devuelto por el backend.
 *
 *  AUTH_001 TOKEN_MISSING     → redirigir a login
 *  AUTH_002 TOKEN_INVALID     → logout + login
 *  AUTH_003 TOKEN_EXPIRED     → logout + login
 *  AUTH_004 TOKEN_REVOKED     → logout + aviso (sesión cerrada remotamente)
 *  AUTH_005 INSUFFICIENT_ROLE → aviso "sin permisos", no cierra sesión
 *  AUTH_006 CLUB_MISMATCH     → error grave → logout
 *  AUTH_007 USER_INACTIVE     → logout + mensaje
 */
function manejarErrorAuth(
  code: string | undefined,
  status: number,
  auth: AuthService,
  router: Router,
  snackbar: SnackbarService,
): void {
  switch (code) {
    case 'AUTH_001': // Token ausente
      router.navigate(['/login']);
      return;

    case 'AUTH_002': // Token inválido
    case 'AUTH_003': // Token expirado
      snackbar.error('Tu sesión ha expirado, por favor inicia sesión nuevamente');
      auth.logout(false);
      return;

    case 'AUTH_004': // Sesión cerrada remotamente
      snackbar.error('Tu sesión fue cerrada. Inicia sesión nuevamente');
      auth.logout(false);
      return;

    case 'AUTH_005': // Rol insuficiente
      snackbar.error('No tienes permisos para realizar esta acción');
      router.navigate(['/dashboard']);
      return;

    case 'AUTH_006': // Club del token ≠ recurso solicitado
      snackbar.error('No tienes acceso a este club. Inicia sesión nuevamente');
      auth.logout(false);
      return;

    case 'AUTH_007': // Usuario desactivado
      snackbar.error('Tu cuenta fue desactivada. Contacta al administrador');
      auth.logout(false);
      return;

    case 'AUTH_008': // Correo sin verificar → lo maneja la pantalla de login
    case 'AUTH_009': // Suscripción inactiva → lo maneja la pantalla de login
      return;

    default:
      // Sin código AUTH específico: respaldo por status HTTP.
      if (status === 401) {
        snackbar.error('Tu sesión ha expirado, por favor inicia sesión nuevamente');
        auth.logout(false);
      } else if (status === 403) {
        snackbar.error('No tienes permisos para realizar esta acción');
        router.navigate(['/dashboard']);
      }
  }
}
