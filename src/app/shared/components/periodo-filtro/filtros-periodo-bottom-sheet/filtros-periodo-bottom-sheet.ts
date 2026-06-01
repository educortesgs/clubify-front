import { Component, inject } from '@angular/core';
import { FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../../../../material.module';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

export interface PeriodFilterBottomSheetData {
  form:    FormGroup;
  sedes:   { id: number; nombre: string }[];
  anios:   number[];
  meses:   { value: number; label: string }[];
  isAdmin: boolean;
}

@Component({
  selector: 'app-filtros-periodo-bottom-sheet',
  imports: [MaterialModule, ReactiveFormsModule, FormsModule],
  templateUrl: './filtros-periodo-bottom-sheet.html',
  standalone: true,
})
export class FiltrosPeriodoBottomSheet {
  bottomSheetRef = inject(MatBottomSheetRef<FiltrosPeriodoBottomSheet>);
  data: PeriodFilterBottomSheetData = inject(MAT_BOTTOM_SHEET_DATA);

  cerrar(): void { this.bottomSheetRef.dismiss(); }

  limpiar(): void {
    this.data.form.patchValue({
      mes:    new Date().getMonth() + 1,
      anio:   new Date().getFullYear(),
      sedeId: null,
    });
    if (this.data.form.get('busqueda')) {
      this.data.form.patchValue({ busqueda: '' });
    }
  }
}
