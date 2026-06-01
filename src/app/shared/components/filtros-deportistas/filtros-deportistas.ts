import { Component, DestroyRef, Input, OnInit, Output, EventEmitter, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { debounceTime } from 'rxjs/operators';

import { Grupo, Sede } from '../../../interfaces/deportista.interface';
import { DeportistaService, DeportistaFiltros } from '../../../core/services/deportista.service';
import { FiltrosBottomSheet } from './filtros-bottom-sheet/filtros-bottom-sheet';
import { MaterialModule } from '../../../../material.module';


@Component({
  selector: 'app-filtros-deportistas',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './filtros-deportistas.html',
})
export class FiltrosDeportistas implements OnInit {
  private readonly fb                = inject(FormBuilder);
  private readonly deportistaService = inject(DeportistaService);
  private readonly bottomSheet       = inject(MatBottomSheet);
  private readonly destroyRef        = inject(DestroyRef);

  @Input({ required: true }) sedes: Sede[] = [];
  @Output() readonly filtrar = new EventEmitter<DeportistaFiltros>();

  readonly grupos        = signal<Grupo[]>([]);
  readonly loadingGrupos = signal(false);

  readonly estados = [
    { value: 'activos',   label: 'Activos'   },
    { value: 'inactivos', label: 'Inactivos' },
    { value: 'todos',     label: 'Todos'     },
  ];

  readonly form = this.fb.group({
    busqueda:     [null as string | null],
    sedeId:       [null as number | null],
    grupoId:      [null as number | null],
    estadoFiltro: ['activos' as string],
  });

  ngOnInit(): void {
    // Carga todos los grupos al inicializar (sin sede seleccionada)
    this.cargarGrupos();

    // Al cambiar sede: limpiar grupo y recargar grupos (todos si sedeId es null)
    this.form.get('sedeId')!.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((sedeId: number | null) => {
        this.form.patchValue({ grupoId: null }, { emitEvent: false });
        this.cargarGrupos(sedeId);
      });

    // Filtrado automático: cualquier cambio en el form emite filtros.
    // debounceTime evita disparar una petición por cada tecla en la búsqueda.
    this.form.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.emitirFiltros());
  }

  private cargarGrupos(sedeId?: number | null): void {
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
    });
  }

  limpiar(): void {
    // reset dispara valueChanges → emitirFiltros() automático
    this.form.reset({ estadoFiltro: 'activos' });
    this.grupos.set([]);
  }

  abrirFiltros(): void {
    // El bottom-sheet comparte el mismo form; los cambios filtran en vivo.
    this.bottomSheet.open(FiltrosBottomSheet, {
      data: {
        form:          this.form,
        sedes:         this.sedes,
        grupos:        this.grupos,        // Signal — reactivo en el bottom-sheet
        loadingGrupos: this.loadingGrupos, // Signal — reactivo en el bottom-sheet
        estados:       this.estados,
      },
      panelClass: 'bottom-sheet-theme',
    });
  }
}
