import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { SnackbarService } from '../shared/services/snackbar.service';

export const superAdminGuard: CanActivateFn = () => {
  const auth     = inject(AuthService);
  const router   = inject(Router);
  const snackbar = inject(SnackbarService);

  if (auth.isSuperAdmin()) return true;

  snackbar.error('No tienes permisos para acceder a esta sección');
  router.navigate(['/dashboard']);
  return false;
};
