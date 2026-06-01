import { Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../../../../../material.module';
import { Sede } from '../../../../../interfaces/deportista.interface';
export interface PagosBottomSheetData {
  form:  FormGroup;
  sedes: Sede[];
  meses: { value: number; label: string }[];
  anios: number[];
}

@Component({
  selector:    'app-pagos-bottom-sheet',
  standalone:  true,
  imports:     [MaterialModule, ReactiveFormsModule],
  templateUrl: './pagos-bottom-sheet.html',
})
export class PagosBottomSheet {
  readonly ref  = inject(MatBottomSheetRef<PagosBottomSheet>);
  readonly data: PagosBottomSheetData = inject(MAT_BOTTOM_SHEET_DATA);

  cerrar(): void { this.ref.dismiss(); }

  limpiar(): void {
    this.data.form.patchValue({
      busqueda: '',
      mes:      new Date().getMonth() + 1,
      anio:     new Date().getFullYear(),
      sedeId:   null,
      estado:   'todos',
    });
  }
}
