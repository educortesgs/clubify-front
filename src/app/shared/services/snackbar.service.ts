import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SnackbarComponent, SnackType } from '../components/snackbar/snackbar';

@Injectable({ providedIn: 'root' })
export class SnackbarService {
  private readonly snackBar = inject(MatSnackBar);

  show(type: SnackType, message: string, duration = 4000): void {
    this.snackBar.openFromComponent(SnackbarComponent, {
      data: { message, type },
      duration,
      panelClass: ['snack-panel', `snack-${type}`],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }

  success(message: string, duration?: number): void { this.show('success', message, duration); }
  error(message: string, duration?: number): void   { this.show('error',   message, duration); }
  warning(message: string, duration?: number): void { this.show('warning', message, duration); }
  info(message: string, duration?: number): void    { this.show('info',    message, duration); }
}
