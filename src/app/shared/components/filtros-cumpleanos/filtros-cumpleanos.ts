import { Component, DestroyRef, Input, OnInit, Output, EventEmitter, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatBottomSheet } from '@angular/material/bottom-sheet';

import { Grupo, Sede } from '../../../interfaces/deportista.interface';
import { DeportistaService } from '../../../core/services/deportista.service';
import { CumpleanosFiltros } from '../../../core/services/cumpleanos.service';
import { FiltrosCumpleanosBottomSheet } from './filtros-bottom-sheet/filtros-bottom-sheet';
import { MaterialModule } from '../../../../material.module';



@Component({
  selector: 'app-filtros-cumpleanos',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './filtros-cumpleanos.html',
})
export class FiltrosCumpleanos implements OnInit {
  private readonly fb                = inject(FormBuilder);
  private readonly deportistaService = inject(DeportistaService);
  private readonly bottomSheet       = inject(MatBottomSheet);
  private readonly destroyRef        = inject(DestroyRef);

  @Input({ required: true }) sedes: Sede[] = [];
  @Output() readonly filtrar = new EventEmitter<CumpleanosFiltros>();

  readonly grupos        = signal<Grupo[]>([]);
  readonly loadingGrupos = signal(false);

  readonly estados = [
    { value: 'activos',   label: 'Activos'   },
    { value: 'inactivos', label: 'Inactivos' },
    { value: 'todos',     label: 'Todos'     },
  ];

  readonly meses = [
    { value: 1,  label: 'Enero'      }, { value: 2,  label: 'Febrero'   },
    { value: 3,  label: 'Marzo'      }, { value: 4,  label: 'Abril'     },
    { value: 5,  label: 'Mayo'       }, { value: 6,  label: 'Junio'     },
    { value: 7,  label: 'Julio'      }, { value: 8,  label: 'Agosto'    },
    { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre'   },
    { value: 11, label: 'Noviembre'  }, { value: 12, label: 'Diciembre' },
  ];

  readonly form = this.fb.group({
    busqueda:     [null as string | null],
    sedeId:       [null as number | null],
    grupoId:      [null as number | null],
    estadoFiltro: ['activos' as string],
    mes:          [0 as number],
  });

  ngOnInit(): void {
    // Al cambiar sede: limpiar grupo y recargar lista de grupos
    this.form.get('sedeId')!.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((sedeId: number | null) => {
        this.form.patchValue({ grupoId: null }, { emitEvent: false });
        this.grupos.set([]);
        if (sedeId) this.cargarGruposPorSede(sedeId);
      });
  }

  private cargarGruposPorSede(sedeId: number): void {
    this.loadingGrupos.set(true);
    this.deportistaService.getGrupos(sedeId).subscribe({
      next:  (data: Grupo[]) => { this.grupos.set(data); this.loadingGrupos.set(false); },
      error: () => this.loadingGrupos.set(false),
    });
  }

  setEstado(valor: string): void {
    this.form.patchValue({ estadoFiltro: valor });
  }

  emitirFiltros(): void {
    const v = this.form.getRawValue();
    this.filtrar.emit({
      busqueda:     v.busqueda?.trim() || null,
      sedeId:       v.sedeId,
      grupoId:      v.grupoId,
      estadoFiltro: (v.estadoFiltro ?? 'activos') as 'activos' | 'inactivos' | 'todos',
      mes:          (v.mes && v.mes > 0) ? v.mes : null,
    });
  }

  limpiar(): void {
    this.form.reset({ estadoFiltro: 'activos', mes: 0 });
    this.grupos.set([]);
    this.emitirFiltros();
  }

  abrirFiltros(): void {
    const sheet = this.bottomSheet.open(FiltrosCumpleanosBottomSheet, {
      data: {
        form:          this.form,
        sedes:         this.sedes,
        grupos:        this.grupos,        // Signal — reactivo en el bottom-sheet
        loadingGrupos: this.loadingGrupos, // Signal — reactivo en el bottom-sheet
        estados:       this.estados,
        meses:         this.meses,
      },
      panelClass: 'bottom-sheet-theme',
    });

    sheet.afterDismissed().subscribe((resultado: string | undefined) => {
      if (resultado === 'aplicar') {
        // Fuerza writeValue en todos los CVAs del form para que los inputs
        // del DOM reflejen los valores que el bottom-sheet modificó
        this.form.patchValue(this.form.getRawValue(), { emitEvent: false });
        this.emitirFiltros();
      }
    });
  }
}
