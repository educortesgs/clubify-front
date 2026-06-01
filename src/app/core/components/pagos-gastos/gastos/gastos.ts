import {
  Component, ChangeDetectionStrategy, computed, inject, OnInit, signal,
  ViewChild, TemplateRef,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CurrencyPipe } from '@angular/common';
import { MaterialModule } from '../../../../../material.module';
import {
  PagosGastosService, Gasto, FiltrosGastos, GastoPayload,
} from '../../../services/pagos-gastos.service';
import { GruposSedesService, Sede } from '../../../services/grupos-sedes.service';
import { FinancieraService, ConceptoGasto } from '../../../services/financiera.service';
import { GastosBottomSheet } from './gastos-bottom-sheet/gastos-bottom-sheet';
import { ConfirmDialog, ConfirmDialogData } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { MilesInputDirective } from '../../../../shared/directives/miles-input.directive';

@Component({
  selector: 'app-gastos',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe, MilesInputDirective],
  templateUrl: './gastos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GastosComponent implements OnInit {

  private readonly service      = inject(PagosGastosService);
  private readonly router       = inject(Router);
  private readonly sedesService = inject(GruposSedesService);
  private readonly financiera   = inject(FinancieraService);
  private readonly fb           = inject(FormBuilder);
  private readonly bottomSheet  = inject(MatBottomSheet);
  private readonly dialog       = inject(MatDialog);

  @ViewChild('dialogTpl') private readonly dialogTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '480px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  // ── Estado ─────────────────────────────────────────────────────────
  readonly loading      = signal(false);
  readonly gastos       = signal<Gasto[]>([]);
  readonly totalPeriodo = signal(0);
  readonly pagina       = signal(0);
  readonly porPagina    = 20;

  readonly sedes        = signal<Sede[]>([]);
  readonly conceptos    = signal<ConceptoGasto[]>([]);
  readonly guardando    = signal(false);
  readonly editando     = signal<Gasto | null>(null);

  // ── Catálogos ──────────────────────────────────────────────────────
  readonly meses = [
    { value: 1,  label: 'Enero'      }, { value: 2,  label: 'Febrero'   },
    { value: 3,  label: 'Marzo'      }, { value: 4,  label: 'Abril'     },
    { value: 5,  label: 'Mayo'       }, { value: 6,  label: 'Junio'     },
    { value: 7,  label: 'Julio'      }, { value: 8,  label: 'Agosto'    },
    { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre'   },
    { value: 11, label: 'Noviembre'  }, { value: 12, label: 'Diciembre' },
  ];
  readonly anios = [new Date().getFullYear() - 1, new Date().getFullYear()];

  readonly columnas = ['fecha', 'concepto', 'sede', 'valor', 'acciones'];

  // ── Formularios ────────────────────────────────────────────────────

  /** Filtros (compartido con el bottom-sheet). */
  readonly filtrosForm = this.fb.group({
    mes:        [new Date().getMonth() + 1],
    anio:       [new Date().getFullYear()],
    sedeId:     [null as number | null],
    conceptoId: [null as number | null],
  });

  /** Crear / editar gasto. */
  readonly gastoForm = this.fb.group({
    conceptoId:  [null as number | null, Validators.required],
    observacion: [null as string | null],
    valor:       [null as number | null, [Validators.required, Validators.min(1)]],
    fecha:       [null as Date | null, Validators.required],
    sedeId:      [null as number | null, Validators.required],
  });

  // ── Paginación ─────────────────────────────────────────────────────
  readonly paginados = computed(() => {
    const inicio = this.pagina() * this.porPagina;
    return this.gastos().slice(inicio, inicio + this.porPagina);
  });

  readonly info = computed(() => {
    const total  = this.gastos().length;
    const inicio = total === 0 ? 0 : this.pagina() * this.porPagina + 1;
    const fin    = Math.min((this.pagina() + 1) * this.porPagina, total);
    return { inicio, fin, total };
  });

  // ── Lifecycle ──────────────────────────────────────────────────────
  ngOnInit(): void {
    this.cargarSedes();
    this.cargarConceptos();
    this.cargar();

    // Auto-rellena el valor de referencia cuando se elige un concepto de gasto
    this.gastoForm.get('conceptoId')!.valueChanges.subscribe(id => {
      if (id == null) return;
      const concepto = this.conceptos().find(c => c.id === id);
      if (concepto?.valor != null) {
        const valorEntero = Math.round(Number(concepto.valor));
        this.gastoForm.get('valor')!.setValue(valorEntero, { emitEvent: false });
      }
    });
  }

  private cargarSedes(): void {
    this.sedesService.getSedes(false).subscribe({
      next: data => this.sedes.set(data),
    });
  }

  private cargarConceptos(): void {
    this.financiera.getConceptosGasto(false).subscribe({
      next: data => this.conceptos.set(data),
    });
  }

  cargar(): void {
    this.loading.set(true);
    this.pagina.set(0);
    const f = this.filtrosForm.getRawValue();
    const filtros: FiltrosGastos = {
      mes:        f.mes        ?? new Date().getMonth() + 1,
      anio:       f.anio       ?? new Date().getFullYear(),
      sedeId:     f.sedeId     ?? null,
      conceptoId: f.conceptoId ?? null,
    };
    this.service.listarGastos(filtros).subscribe({
      next: res => {
        this.gastos.set(res.gastos);
        this.totalPeriodo.set(res.totalPeriodo);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // ── Filtros ────────────────────────────────────────────────────────

  filtrar(): void { this.cargar(); }

  limpiar(): void {
    this.filtrosForm.patchValue({
      mes:        new Date().getMonth() + 1,
      anio:       new Date().getFullYear(),
      sedeId:     null,
      conceptoId: null,
    }, { emitEvent: false });
    this.cargar();
  }

  abrirFiltros(): void {
    const sheet = this.bottomSheet.open(GastosBottomSheet, {
      data: {
        form:      this.filtrosForm,
        sedes:     this.sedes(),
        conceptos: this.conceptos(),
        meses:     this.meses,
        anios:     this.anios,
      },
      panelClass: 'bottom-sheet-theme',
    });

    sheet.afterDismissed().subscribe((resultado: string | undefined) => {
      if (resultado === 'aplicar') {
        this.filtrosForm.patchValue(this.filtrosForm.getRawValue(), { emitEvent: false });
        this.cargar();
      }
    });
  }

  // ── Modal crear / editar ───────────────────────────────────────────

  abrirNuevo(): void {
    this.editando.set(null);
    this.gastoForm.reset({ fecha: new Date() });   // fecha de hoy por defecto
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetGastoForm());
  }

  abrirEditar(g: Gasto): void {
    this.editando.set(g);
    // emitEvent:false evita que la suscripción de concepto sobreescriba el valor real
    this.gastoForm.patchValue({
      conceptoId:  g.concepto.id,
      observacion: g.observacion ?? null,
      valor:       Math.round(Number(g.valor)),
      fecha:       parseIsoDate(g.fecha),   // string → Date para el datepicker
      sedeId:      g.sede.id,
    }, { emitEvent: false });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetGastoForm());
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  private _resetGastoForm(): void {
    this.editando.set(null);
    this.gastoForm.reset();
  }

  guardar(): void {
    if (this.gastoForm.invalid || this.guardando()) return;
    const v = this.gastoForm.getRawValue();

    const payload: GastoPayload = {
      conceptoId:  v.conceptoId              as number,
      sedeId:      v.sedeId                  as number,
      valor:       Math.round(Number(v.valor)),   // garantiza entero limpio sin .00
      fecha:       toIsoDate(v.fecha as Date),
      observacion: v.observacion?.trim()     || undefined,
    };

    const editando = this.editando();
    this.guardando.set(true);

    const req$ = editando
      ? this.service.actualizarGasto(editando.id, payload)
      : this.service.crearGasto(payload);

    req$.subscribe({
      next:  () => { this.cerrarModal(); this.cargar(); this.guardando.set(false); },
      error: () => this.guardando.set(false),
    });
  }

  eliminar(g: Gasto): void {
    const ref = this.dialog.open(ConfirmDialog, {
      data: {
        titulo:         'Eliminar gasto',
        descripcion:    `¿Estás seguro de que deseas eliminar el gasto de ${g.concepto.nombre} por ${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(g.valor)}? Esta acción no se puede deshacer.`,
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
      this.service.eliminarGasto(g.id).subscribe({ next: () => this.cargar() });
    });
  }

  irConceptosGasto(): void {
    this.router.navigate(['/configuracion'], {
      queryParams: { tab: 'financiera', subtab: 'gastos' },
    });
  }

  // ── Paginación ─────────────────────────────────────────────────────
  irPagina(delta: number): void {
    const max = Math.max(0, Math.ceil(this.gastos().length / this.porPagina) - 1);
    this.pagina.set(Math.min(max, Math.max(0, this.pagina() + delta)));
  }
  primera(): void { this.pagina.set(0); }
  ultima():  void {
    this.pagina.set(Math.max(0, Math.ceil(this.gastos().length / this.porPagina) - 1));
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Convierte 'yyyy-mm-dd' a Date local (evita desfase horario de UTC midnight). */
function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Formatea un Date a 'yyyy-mm-dd' en hora local. */
function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const dd   = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
