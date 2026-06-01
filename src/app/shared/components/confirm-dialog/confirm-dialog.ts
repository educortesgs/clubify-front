import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../material.module';

export interface ConfirmDialogData {
  titulo:           string;
  descripcion:      string;
  textoConfirmar?:  string;
  textoCancelar?:   string;
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [MaterialModule],
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  readonly dialogRef = inject(MatDialogRef<ConfirmDialog>);
  readonly data      = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  confirmar(): void { this.dialogRef.close(true);  }
  cancelar():  void { this.dialogRef.close(false); }
}
