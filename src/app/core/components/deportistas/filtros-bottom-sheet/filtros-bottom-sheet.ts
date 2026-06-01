import { Component, inject } from '@angular/core';
import { MaterialModule } from '../../../../../material.module';
import { FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';


export interface FiltrosBottomSheetData {
  form:    FormGroup;
  sedes:   { id: number; nombre: string }[];
  niveles: { id: number; nombre: string }[];
  estados: { value: string; label: string }[];
}

@Component({
  selector: 'app-filtros-bottom-sheet',
  imports: [MaterialModule, ReactiveFormsModule, FormsModule],
  templateUrl: './filtros-bottom-sheet.html',
})
export class FiltrosBottomSheet {
  bottomSheetRef = inject(MatBottomSheetRef<FiltrosBottomSheet>);
  data: FiltrosBottomSheetData = inject(MAT_BOTTOM_SHEET_DATA);
 
  aplicar(): void {
    this.bottomSheetRef.dismiss('aplicar');
  }
 
  cerrar(): void {
    this.bottomSheetRef.dismiss();
  }
 
  setEstado(valor: string): void {
    this.data.form.patchValue({ estado: valor });
  }
}
