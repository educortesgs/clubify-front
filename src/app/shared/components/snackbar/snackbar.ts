import { Component, inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA, MatSnackBarRef } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';

export type SnackType = 'success' | 'error' | 'warning' | 'info';

export interface SnackData {
  message: string;
  type: SnackType;
}

const ICON_MAP: Record<SnackType, string> = {
  success: 'check_circle',
  error:   'cancel',
  warning: 'warning',
  info:    'info',
};

@Component({
  selector: 'app-snackbar',
  imports: [MatIconModule],
  templateUrl: './snackbar.html',
})
export class SnackbarComponent {
  readonly data = inject<SnackData>(MAT_SNACK_BAR_DATA);
  readonly ref  = inject(MatSnackBarRef);
  readonly icon = ICON_MAP[this.data.type];
}
