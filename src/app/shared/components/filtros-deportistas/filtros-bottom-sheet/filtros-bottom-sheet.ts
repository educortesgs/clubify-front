import { Component, inject, Signal } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../../../../material.module';
import { Grupo, Sede } from '../../../../interfaces/deportista.interface';

export interface FiltrosBottomSheetData {
  form:          FormGroup;
  sedes:         Sede[];
  grupos:        Signal<Grupo[]>;
  loadingGrupos: Signal<boolean>;
  estados:       { value: string; label: string }[];
}

@Component({
  selector: 'app-filtros-deportistas-bottom-sheet',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './filtros-bottom-sheet.html',
})
export class FiltrosBottomSheet {
  readonly bottomSheetRef = inject(MatBottomSheetRef<FiltrosBottomSheet>);
  readonly data: FiltrosBottomSheetData = inject(MAT_BOTTOM_SHEET_DATA);

  cerrar(): void { this.bottomSheetRef.dismiss(); }

  limpiar(): void {
    this.data.form.reset({ estadoFiltro: 'activos' });
  }

  setEstado(valor: string): void {
    this.data.form.patchValue({ estadoFiltro: valor });
  }
}
