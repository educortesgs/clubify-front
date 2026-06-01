import {
  Component, ChangeDetectionStrategy, computed, DestroyRef, inject, OnInit, signal,
  ViewChild, TemplateRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs/operators';
import { FormBuilder, ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MaterialModule } from '../../../../../material.module';
import {
  PagosGastosService, Pago, FiltrosPagos, EstadoPago,
  PagoPayload, EditarPagoPayload,
} from '../../../services/pagos-gastos.service';
import { GruposSedesService, Sede } from '../../../services/grupos-sedes.service';
import { FinancieraService, ConceptoPago } from '../../../services/financiera.service';
import { DeportistaService } from '../../../services/deportista.service';
import { Deportista } from '../../../../interfaces/deportista.interface';
import { PagosBottomSheet } from './pagos-bottom-sheet/pagos-bottom-sheet';
import { ConfirmDialog, ConfirmDialogData } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { MilesInputDirective } from '../../../../shared/directives/miles-input.directive';

@Component({
  selector: 'app-pagos',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe, MilesInputDirective, CommonModule],
  templateUrl: './pagos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagosComponent implements OnInit {

  private readonly service           = inject(PagosGastosService);
  private readonly router            = inject(Router);
  private readonly sedesService      = inject(GruposSedesService);
  private readonly financiera        = inject(FinancieraService);
  private readonly deportistaService = inject(DeportistaService);
  private readonly fb                = inject(FormBuilder);
  private readonly bottomSheet       = inject(MatBottomSheet);
  private readonly dialog            = inject(MatDialog);
  private readonly destroyRef        = inject(DestroyRef);

  @ViewChild('dialogTpl') private readonly dialogTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '500px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  // ── Estado ─────────────────────────────────────────────────────────
  readonly loading             = signal(false);
  readonly pagos               = signal<Pago[]>([]);
  readonly sedes               = signal<Sede[]>([]);
  readonly conceptosPago       = signal<ConceptoPago[]>([]);
  readonly deportistas         = signal<Deportista[]>([]);
  readonly deportistasFiltered = signal<Deportista[]>([]);
  readonly guardando           = signal(false);
  readonly editando            = signal<Pago | null>(null);
  readonly sedeDetectada       = signal<string | null>(null);

  readonly totalPeriodo = computed(() =>
    this.pagos()
      .filter(p => p.estado !== 'anulado')
      .reduce((sum, p) => sum + Number(p.valorPagado), 0),
  );


  // Reglas dinámicas del concepto seleccionado
  readonly esExterno     = signal(false);
  readonly esMensualidad = signal(false);

  // Control standalone para el autocomplete de deportista
  readonly deportistaBusqCtrl = new FormControl<Deportista | string | null>(null);

  // ── Catálogos ──────────────────────────────────────────────────────
  readonly meses = [
    { value: 1,  label: 'Enero'      }, { value: 2,  label: 'Febrero'   },
    { value: 3,  label: 'Marzo'      }, { value: 4,  label: 'Abril'     },
    { value: 5,  label: 'Mayo'       }, { value: 6,  label: 'Junio'     },
    { value: 7,  label: 'Julio'      }, { value: 8,  label: 'Agosto'    },
    { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre'   },
    { value: 11, label: 'Noviembre'  }, { value: 12, label: 'Diciembre' },
  ];
  readonly anios       = [new Date().getFullYear() - 1, new Date().getFullYear()];
  readonly metodosPago = ['Efectivo', 'Transferencia', 'Otro'];

  readonly estadosFiltro: { value: EstadoPago | 'todos'; label: string }[] = [
    { value: 'todos',     label: 'Todos'     },
    { value: 'pagado',    label: 'Pagado'    },
    { value: 'parcial',   label: 'Parcial'   },
    { value: 'pendiente', label: 'Pendiente' },
    { value: 'anulado',   label: 'Anulado'   },
  ];

  readonly columnas = ['deportista', 'concepto', 'periodo', 'monto', 'estado', 'fecha', 'acciones'];

  // ── Formularios ────────────────────────────────────────────────────

  readonly filtrosForm = this.fb.group({
    busqueda: [''],
    mes:      [new Date().getMonth() + 1],
    anio:     [new Date().getFullYear()],
    sedeId:   [null as number | null],
    estado:   new FormControl<EstadoPago | 'todos'>('todos', { nonNullable: true }),
  });

  readonly pagoForm = this.fb.group({
    conceptoId:      [null as number | null, Validators.required],
    sedeId:          [null as number | null, Validators.required],
    deportistaId:    [null as number | null],
    mesCorresponde:  [null as number | null],
    anioCorresponde: [null as number | null],
    fechaPago:       ['', Validators.required],
    valorPagado:     [null as number | null, [Validators.required, Validators.min(1)]],
    metodoPago:      ['', Validators.required],
    referencia:      [null as string | null],
    observacion:     [null as string | null],
  });

  // ── Lifecycle ──────────────────────────────────────────────────────

  ngOnInit(): void {
    this.cargarSedes();
    this.cargarConceptos();
    this.cargarDeportistas();
    this.cargar();
    this.setupConceptoSub();
    this.setupDeportistaBusqSub();

    // Filtrado automático: cualquier cambio en los filtros recarga.
    // debounceTime evita una petición por cada tecla en la búsqueda.
    this.filtrosForm.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cargar());
  }

  private cargarSedes(): void {
    this.sedesService.getSedes(false).subscribe({ next: data => this.sedes.set(data) });
  }

  private cargarConceptos(): void {
    this.financiera.getConceptosPago(false).subscribe({ next: data => this.conceptosPago.set(data) });
  }

  private cargarDeportistas(): void {
    this.deportistaService.getDeportistas({ estadoFiltro: 'activos' }).subscribe({
      next: data => this.deportistas.set(data),
    });
  }

  /** Reacciona al cambio de concepto: actualiza reglas de negocio. */
  private setupConceptoSub(): void {
    this.pagoForm.get('conceptoId')!.valueChanges.subscribe(id => {
      if (id == null) return;
      const concepto = this.conceptosPago().find(c => c.id === id);
      if (!concepto) return;

      const externo     = concepto.esExterno     ?? false;
      const mensualidad = concepto.esMensualidad  ?? false;

      this.esExterno.set(externo);
      this.esMensualidad.set(mensualidad);

      const depCtrl  = this.pagoForm.get('deportistaId')!;
      const mesCtrl  = this.pagoForm.get('mesCorresponde')!;
      const anioCtrl = this.pagoForm.get('anioCorresponde')!;

      if (externo) {
        depCtrl.setValue(null, { emitEvent: false });
        depCtrl.clearValidators();
        this.deportistaBusqCtrl.setValue(null, { emitEvent: false });
        this.deportistaBusqCtrl.disable({ emitEvent: false });
        // Al pasar a externo, limpiar la sede detectada (el usuario la elige manualmente)
        this.pagoForm.get('sedeId')!.setValue(null, { emitEvent: false });
        this.sedeDetectada.set(null);
      } else {
        depCtrl.setValidators([Validators.required]);
        this.deportistaBusqCtrl.enable({ emitEvent: false });
        // Al pasar a interno, limpiar sede por si venía de externo
        this.pagoForm.get('sedeId')!.setValue(null, { emitEvent: false });
        this.sedeDetectada.set(null);
      }

      if (mensualidad) {
        mesCtrl.setValidators([Validators.required]);
        anioCtrl.setValidators([Validators.required]);
      } else {
        mesCtrl.clearValidators();
        anioCtrl.clearValidators();
      }

      depCtrl.updateValueAndValidity({ emitEvent: false });
      mesCtrl.updateValueAndValidity({ emitEvent: false });
      anioCtrl.updateValueAndValidity({ emitEvent: false });

      // Auto-rellena valor si el concepto tiene valorDefecto y no estamos editando
      if (concepto.valorDefecto != null && this.editando() == null) {
        this.pagoForm.get('valorPagado')!.setValue(
          Math.round(Number(concepto.valorDefecto)), { emitEvent: false },
        );
      }
    });
  }

  /** Filtra deportistas al escribir en el autocomplete. */
  private setupDeportistaBusqSub(): void {
    this.deportistaBusqCtrl.valueChanges.subscribe(v => {
      if (typeof v === 'string') {
        // El usuario está tecleando: limpiar la selección previa
        this.pagoForm.get('deportistaId')!.setValue(null, { emitEvent: false });
        this.pagoForm.get('sedeId')!.setValue(null, { emitEvent: false });
        this.sedeDetectada.set(null);

        const q = v.toLowerCase().trim();
        this.deportistasFiltered.set(
          q.length < 2 ? [] : this.deportistas().filter(d =>
            `${d.nombres} ${d.apellidos}`.toLowerCase().includes(q) ||
            (d.documentoNumero ?? '').toLowerCase().includes(q)
          ).slice(0, 15),
        );
      }
    });
  }

  cargar(): void {
    this.loading.set(true);
    const f = this.filtrosForm.getRawValue();
    const filtros: FiltrosPagos = {
      mes:      f.mes      ?? new Date().getMonth() + 1,
      anio:     f.anio     ?? new Date().getFullYear(),
      busqueda: f.busqueda ?? '',
      sedeId:   f.sedeId   ?? null,
      estado:   f.estado   ?? 'todos',
    };

    this.service.listarPagos(filtros).subscribe({
      next:  data => { this.pagos.set(data); this.loading.set(false); },
      error: ()   =>   this.loading.set(false),
    });
  }

  // ── Filtros ────────────────────────────────────────────────────────

  abrirFiltros(): void {
    // El bottom-sheet comparte el mismo form; los cambios filtran en vivo.
    this.bottomSheet.open(PagosBottomSheet, {
      data: {
        form:  this.filtrosForm,
        sedes: this.sedes(),
        meses: this.meses,
        anios: this.anios,
      },
      panelClass: 'bottom-sheet-theme',
    });
  }

  // ── Modal crear / editar ───────────────────────────────────────────

  abrirNuevo(): void {
    this.editando.set(null);
    this.esExterno.set(false);
    this.esMensualidad.set(false);
    this.sedeDetectada.set(null);
    this.deportistaBusqCtrl.setValue(null, { emitEvent: false });
    this.deportistaBusqCtrl.enable({ emitEvent: false });
    this.deportistasFiltered.set([]);
    this.pagoForm.enable({ emitEvent: false });
    this.pagoForm.reset({
      fechaPago:       toIsoDate(new Date()),
      mesCorresponde:  new Date().getMonth() + 1,
      anioCorresponde: new Date().getFullYear(),
    });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  abrirEditar(p: Pago): void {
    this.editando.set(p);

    const externo     = !!p.concepto.esExterno;
    const mensualidad = !!p.concepto.esMensualidad;
    this.esExterno.set(externo);
    this.esMensualidad.set(mensualidad);

    // Precarga el autocomplete de deportista
    if (!externo && p.deportista?.nombres) {
      const dep = this.deportistas().find(d => d.id === p.deportista?.id);
      this.deportistaBusqCtrl.setValue(
        dep ?? `${p.deportista.nombres} ${p.deportista.apellidos ?? ''}`,
        { emitEvent: false },
      );
      this.deportistaBusqCtrl.enable({ emitEvent: false });
    } else {
      this.deportistaBusqCtrl.setValue(null, { emitEvent: false });
      this.deportistaBusqCtrl.disable({ emitEvent: false });
    }

    this.pagoForm.patchValue({
      conceptoId:      p.concepto.id,
      sedeId:          p.sede.id,
      deportistaId:    p.deportista?.id ?? null,
      mesCorresponde:  p.mesCorresponde  ?? null,
      anioCorresponde: p.anioCorresponde ?? null,
      fechaPago:       p.fechaPago,
      valorPagado:     Math.round(Number(p.valorPagado)),
      metodoPago:      p.metodoPago,
      referencia:      p.referencia  ?? null,
      observacion:     p.observacion ?? null,
    }, { emitEvent: false });

    // En edición solo los campos transaccionales son editables
    ['conceptoId', 'sedeId', 'deportistaId', 'mesCorresponde', 'anioCorresponde'].forEach(field =>
      this.pagoForm.get(field)?.disable({ emitEvent: false }),
    );

    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  cerrarModal(): void { this.dialogRef?.close(); }

  private _resetForm(): void {
    this.editando.set(null);
    this.esExterno.set(false);
    this.esMensualidad.set(false);
    this.sedeDetectada.set(null);
    this.deportistaBusqCtrl.setValue(null, { emitEvent: false });
    this.deportistasFiltered.set([]);
    this.pagoForm.reset();
    this.pagoForm.enable({ emitEvent: false });
  }

  onDeportistaSelected(event: MatAutocompleteSelectedEvent): void {
    const d = event.option.value as Deportista;
    this.pagoForm.get('deportistaId')!.setValue(d.id);
    // Auto-asignar la sede del deportista seleccionado
    this.pagoForm.get('sedeId')!.setValue(d.sede?.id ?? null);
    this.sedeDetectada.set(d.sede?.nombre ?? null);
    this.deportistasFiltered.set([]);
  }

  displayDeportista = (val: Deportista | string | null): string => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return `${val.nombres} ${val.apellidos}`;
  };

  guardar(): void {
    if (this.pagoForm.invalid || this.guardando()) return;
    const v = this.pagoForm.getRawValue();
    const editando = this.editando();
    this.guardando.set(true);

    if (editando) {
      const payload: EditarPagoPayload = {
        fechaPago:   v.fechaPago  as string,
        valorPagado: Math.round(Number(v.valorPagado)),
        metodoPago:  v.metodoPago as string,
        referencia:  v.referencia?.trim()  || null,
        observacion: v.observacion?.trim() || null,
      };
      this.service.editarPago(editando.id, payload).subscribe({
        next:  () => { this.cerrarModal(); this.cargar(); this.guardando.set(false); },
        error: () => this.guardando.set(false),
      });
    } else {
      const payload: PagoPayload = {
        conceptoId:       v.conceptoId      as number,
        sedeId:           v.sedeId          as number,
        fechaPago:        v.fechaPago        as string,
        valorPagado:      Math.round(Number(v.valorPagado)),
        metodoPago:       v.metodoPago       as string,
        deportistaId:     this.esExterno() ? null : (v.deportistaId ?? null),
        mesCorresponde:   this.esMensualidad() ? (v.mesCorresponde  ?? null) : null,
        anioCorresponde:  this.esMensualidad() ? (v.anioCorresponde ?? null) : null,
        referencia:       v.referencia?.trim()  || null,
        observacion:      v.observacion?.trim() || null,
      };
      this.service.crearPago(payload).subscribe({
        next:  () => { this.cerrarModal(); this.cargar(); this.guardando.set(false); },
        error: () => this.guardando.set(false),
      });
    }
  }

  // ── Acciones ───────────────────────────────────────────────────────

  eliminar(p: Pago): void {
    const nombre = p.deportista?.nombres
      ? `${p.deportista.nombres} ${p.deportista.apellidos ?? ''}`.trim()
      : p.concepto.nombre;
    const ref = this.dialog.open(ConfirmDialog, {
      data: {
        titulo:         'Eliminar pago',
        descripcion:    `¿Estás seguro de que deseas eliminar el pago de ${nombre} por ${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(p.valorPagado)}? Esta acción no se puede deshacer.`,
        textoConfirmar: 'Sí, eliminar',
        textoCancelar:  'Cancelar',
      } satisfies ConfirmDialogData,
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '420px',
      maxWidth:      '95vw',
    });

    ref.afterClosed().subscribe((confirmado: boolean) => {
      if (!confirmado) return;
      this.service.eliminarPago(p.id).subscribe({ next: () => this.cargar() });
    });
  }

  irConceptosPago(): void {
    this.router.navigate(['/configuracion'], {
      queryParams: { tab: 'financiera', subtab: 'pagos' },
    });
  }

  // ── Helpers de vista ───────────────────────────────────────────────

  initials(nombres?: string | null, apellidos?: string | null): string {
    return `${(nombres ?? '').charAt(0)}${(apellidos ?? '').charAt(0)}`.toUpperCase() || '?';
  }

  periodoLabel(p: Pago): string {
    if (p.mesCorresponde && p.anioCorresponde) return `${p.mesCorresponde}/${p.anioCorresponde}`;
    return '—';
  }

  estadoConfig(estado: EstadoPago): { label: string; cls: string; icon: string } {
    switch (estado) {
      case 'pagado':    return { label: 'Pagado',    icon: 'check_circle', cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' };
      case 'parcial':   return { label: 'Parcial',   icon: 'pending',      cls: 'bg-amber-500/15  text-amber-400  border border-amber-500/30'  };
      case 'pendiente': return { label: 'Pendiente', icon: 'schedule',     cls: 'bg-blue-500/15   text-blue-400   border border-blue-500/30'   };
      case 'anulado':   return { label: 'Anulado',   icon: 'cancel',       cls: 'bg-red-500/15    text-red-400    border border-red-500/30'    };
    }
  }
  limpiar(): void {
    this.filtrosForm.patchValue({
      busqueda: '',
      mes:      new Date().getMonth() + 1,
      anio:     new Date().getFullYear(),
      sedeId:   null,
      estado:   'todos',
    }, { emitEvent: false });
    this.cargar();
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const dd   = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
