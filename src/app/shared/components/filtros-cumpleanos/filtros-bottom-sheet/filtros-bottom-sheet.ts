import { Component, inject, Signal } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../../../../material.module';
import { Grupo, Sede } from '../../../../interfaces/deportista.interface';

export interface FiltrosCumpleanosBottomSheetData {
  form:          FormGroup;
  sedes:         Sede[];
  grupos:        Signal<Grupo[]>;
  loadingGrupos: Signal<boolean>;
  estados:       { value: string; label: string }[];
  meses:         { value: number; label: string }[];
}

@Component({
  selector: 'app-filtros-cumpleanos-bottom-sheet',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './filtros-bottom-sheet.html',
})
export class FiltrosCumpleanosBottomSheet {
  readonly bottomSheetRef = inject(MatBottomSheetRef<FiltrosCumpleanosBottomSheet>);
  readonly data: FiltrosCumpleanosBottomSheetData = inject(MAT_BOTTOM_SHEET_DATA);

  aplicar(): void { this.bottomSheetRef.dismiss('aplicar'); }
  cerrar():  void { this.bottomSheetRef.dismiss(); }

  setEstado(valor: string): void {
    this.data.form.patchValue({ estadoFiltro: valor });
  }
}
