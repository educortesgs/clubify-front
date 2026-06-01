import { Component, inject } from '@angular/core';
import { MaterialModule } from '../../../../../material.module';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

export interface FiltrosAsistenciaBottomSheetData {
  form:  FormGroup;
  meses: { value: number; label: string }[];
  anios: number[];
}

@Component({
  selector: 'app-filtros-asistencia-bottom-sheet',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './filtros-asistencia-bottom-sheet.html',
})
export class FiltrosAsistenciaBottomSheet {
  readonly ref  = inject(MatBottomSheetRef<FiltrosAsistenciaBottomSheet>);
  readonly data: FiltrosAsistenciaBottomSheetData = inject(MAT_BOTTOM_SHEET_DATA);

  aplicar(): void { this.ref.dismiss('aplicar'); }
  cerrar():  void { this.ref.dismiss(); }
}
