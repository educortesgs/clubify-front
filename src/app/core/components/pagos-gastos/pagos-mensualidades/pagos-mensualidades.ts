import {
  Component, ChangeDetectionStrategy, ChangeDetectorRef, computed, inject, OnInit,
  signal, TemplateRef, ViewChild, DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { provideNativeDateAdapter } from '@angular/material/core';
import { CurrencyPipe } from '@angular/common';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { debounceTime } from 'rxjs';
import { MaterialModule } from '../../../../../material.module';
import { MilesInputDirective } from '../../../../shared/directives/miles-input.directive';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { AuthService } from '../../../services/auth.service';
import { environment } from '../../../../../environments/environment';
import {
  PagosGastosService,
  MensualidadEstado, MensualidadSugerida,
  MetodoPagoMensualidad,
} from '../../../services/pagos-gastos.service';
import {
  FiltrosPeriodoBottomSheet,
} from '../../../../shared/components/periodo-filtro/filtros-periodo-bottom-sheet/filtros-periodo-bottom-sheet';

@Component({
  selector: 'app-pagos-mensualidades',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe, MilesInputDirective],
  providers: [provideNativeDateAdapter()],
  templateUrl: './pagos-mensualidades.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagosMensualidadesComponent implements OnInit {

  private readonly service     = inject(PagosGastosService);
  private readonly fb          = inject(FormBuilder);
  private readonly dialog      = inject(MatDialog);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly auth        = inject(AuthService);
  private readonly snackbar    = inject(SnackbarService);
  private readonly http        = inject(HttpClient);
  private readonly destroyRef  = inject(DestroyRef);
  private readonly cdr         = inject(ChangeDetectorRef);

  @ViewChild('dialogTpl') private readonly dialogTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '448px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  // ── Estado ───────────────────────────────────────────────────────
  readonly loading         = signal(false);
  readonly mensualidades   = signal<MensualidadEstado[]>([]);
  readonly sedes           = signal<{ id: number; nombre: string }[]>([]);
  readonly isAdmin         = computed(() => this.auth.isAdmin());

  // ── Modal ────────────────────────────────────────────────────────
  readonly seleccionado    = signal<MensualidadEstado | null>(null);
  readonly sugerida        = signal<MensualidadSugerida | null>(null);
  readonly loadingSugerida = signal(false);
  readonly guardando       = signal(false);

  readonly esUltimoMes = computed(() => {
    const s = this.sugerida();
    if (!s?.duracionMeses) return false;
    return (s.mesesPagados + 1) >= s.duracionMeses;
  });

  // ── Catálogos ────────────────────────────────────────────────────
  readonly meses = [
    { value: 1,  label: 'Enero'      }, { value: 2,  label: 'Febrero'   },
    { value: 3,  label: 'Marzo'      }, { value: 4,  label: 'Abril'     },
    { value: 5,  label: 'Mayo'       }, { value: 6,  label: 'Junio'     },
    { value: 7,  label: 'Julio'      }, { value: 8,  label: 'Agosto'    },
    { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre'   },
    { value: 11, label: 'Noviembre'  }, { value: 12, label: 'Diciembre' },
  ];
  readonly anios: number[] = [new Date().getFullYear() - 1, new Date().getFullYear()];
  readonly metodosPago: MetodoPagoMensualidad[] = ['Efectivo', 'Transferencia', 'Otro'];

  // ── Filtro form ──────────────────────────────────────────────────
  filtroForm: FormGroup = this.fb.group({
    busqueda: [''],
    mes:      [new Date().getMonth() + 1],
    anio:     [new Date().getFullYear()],
    sedeId:   [null as number | null],
  });

  // ── Pago form (modal) ────────────────────────────────────────────
  pagoForm: FormGroup = this.fb.group({
    valorPagado: [null as number | null, Validators.required],
    metodoPago:  ['Efectivo'],
    fechaPago:   [new Date()],
  });

  readonly filtradas    = computed(() => this.mensualidades());

  readonly mesLabel     = computed(() =>
    this.meses.find(m => m.value === this.filtroForm.get('mes')?.value)?.label ?? ''
  );

  readonly sedeLabel = computed(() => {
    const id = this.filtroForm.get('sedeId')?.value as number | null;
    if (!id) return null;
    return this.sedes().find(s => s.id === id)?.nombre ?? null;
  });

  // ── Lifecycle ────────────────────────────────────────────────────
  ngOnInit(): void {
    if (this.auth.isAdmin()) this.cargarSedes();

    // Refresco inmediato de la vista: cuando el bottom-sheet (OnPush) cambia el form,
    // los inputs de la pantalla deben reflejar el valor al instante.
    this.filtroForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());

    // Carga de datos con debounce (evita una petición por cada tecla en la búsqueda).
    this.filtroForm.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cargar());

    this.cargar();
  }

  cargarSedes(): void {
    const clubId = this.auth.getUuid();
    this.http.get<{ id: number; nombre: string }[]>(
      `${environment.apiUrl}/clubes/${clubId}/sedes`,
    ).subscribe({ next: data => this.sedes.set(data) });
  }

  cargar(): void {
    this.loading.set(true);
    const { busqueda, mes, anio, sedeId } = this.filtroForm.value;
    const busq = (busqueda ?? '').trim() || undefined;
    this.service.listarMensualidades(mes, anio, sedeId, busq).subscribe({
      next:  data => { this.mensualidades.set(data); this.loading.set(false); },
      error: ()   => this.loading.set(false),
    });
  }

  abrirFiltros(): void {
    this.bottomSheet.open(FiltrosPeriodoBottomSheet, {
      data: {
        form:    this.filtroForm,
        sedes:   this.sedes(),
        anios:   this.anios,
        meses:   this.meses,
        isAdmin: this.auth.isAdmin(),
      },
      panelClass: 'bottom-sheet-theme',
    });
  }

  // ── Modal pago ───────────────────────────────────────────────────
  abrirPago(item: MensualidadEstado): void {
    this.seleccionado.set(item);
    this.sugerida.set(null);
    this.loadingSugerida.set(true);
    this.pagoForm.reset({ metodoPago: 'Efectivo', fechaPago: new Date() });

    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);

    this.service.getMensualidadSugerida(item.deportistaId).subscribe({
      next: s => {
        this.sugerida.set(s);
        this.pagoForm.patchValue({ valorPagado: s.valorSugerido });
        this.loadingSugerida.set(false);
      },
      error: () => this.loadingSugerida.set(false),
    });
  }

  confirmarPago(): void {
    if (this.pagoForm.invalid || this.guardando()) return;
    const item = this.seleccionado();
    if (!item) return;

    const v              = this.pagoForm.getRawValue();
    const { mes, anio }  = this.filtroForm.value;
    const sugeridaActual = this.sugerida();

    this.guardando.set(true);
    this.service.registrarPagoMensualidad({
      deportistaId: item.deportistaId,
      mes,
      anio,
      valorPagado:  Math.round(Number(v.valorPagado)),
      metodoPago:   v.metodoPago,
      fechaPago:    toIsoDate(v.fechaPago as Date),
    }).subscribe({
      next: res => {
        this.guardando.set(false);
        this.cerrarModal();
        if (res.tipoActualizado && res.nuevoTipo) {
          const anterior = sugeridaActual?.nombre ?? 'Tarifa anterior';
          this.snackbar.success(`${anterior} completada — el deportista pasa a ${res.nuevoTipo.nombre}`);
        } else {
          this.snackbar.success('Pago registrado correctamente');
        }
        this.cargar();
      },
      error: () => this.guardando.set(false),
    });
  }

  cerrarModal(): void { this.dialogRef?.close(); }

  limpiarFiltros(): void {
    this.filtroForm.reset({
      busqueda: '',
      mes:      new Date().getMonth() + 1,
      anio:     new Date().getFullYear(),
      sedeId:   null,
    });
  }

  initials(nombres: string, apellidos: string): string {
    return `${nombres.charAt(0)}${apellidos.charAt(0)}`;
  }
}

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const dd   = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
