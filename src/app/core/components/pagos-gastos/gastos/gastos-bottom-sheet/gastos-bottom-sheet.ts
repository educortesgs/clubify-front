import { Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../../../../../material.module';
import { Sede } from '../../../../../interfaces/deportista.interface';
import { ConceptoGasto } from '../../../../services/financiera.service';


export interface GastosBottomSheetData {
  form:      FormGroup;
  sedes:     Sede[];
  conceptos: ConceptoGasto[];
  meses:     { value: number; label: string }[];
  anios:     number[];
}

@Component({
  selector: 'app-gastos-bottom-sheet',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './gastos-bottom-sheet.html',
})
export class GastosBottomSheet {
  readonly ref  = inject(MatBottomSheetRef<GastosBottomSheet>);
  readonly data: GastosBottomSheetData = inject(MAT_BOTTOM_SHEET_DATA);

  aplicar(): void { this.ref.dismiss('aplicar'); }
  cerrar():  void { this.ref.dismiss(); }
}
