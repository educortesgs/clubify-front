import {
  Component, ChangeDetectionStrategy, inject, OnInit, signal,
  ViewChild, TemplateRef,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../material.module';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { MilesInputDirective } from '../../../../shared/directives/miles-input.directive';
import {
  ConfirmDialog, ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog';
import {
  AdminClubesService, ClubDetalle, EditarClubPayload,
} from '../../../services/admin-clubes.service';
import {
  AdminSuscripcionesService, Suscripcion, Plan, PeriodoSuscripcion,
  CrearSuscripcionPayload, EstadoSuscripcion,
} from '../../../services/admin-suscripciones.service';
import { provideNativeDateAdapter } from '@angular/material/core';

@Component({
  selector: 'app-detalle-club',
  standalone: true,
  providers: [provideNativeDateAdapter()],
  imports: [MaterialModule, ReactiveFormsModule, DatePipe, CurrencyPipe, MilesInputDirective],
  templateUrl: './detalle-club.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetalleClubComponent implements OnInit {
  private readonly service     = inject(AdminClubesService);
  private readonly suscService  = inject(AdminSuscripcionesService);
  private readonly route       = inject(ActivatedRoute);
  private readonly router      = inject(Router);
  private readonly fb          = inject(FormBuilder);
  private readonly dialog      = inject(MatDialog);
  private readonly snackbar    = inject(SnackbarService);

  @ViewChild('editarTpl')    private readonly editarTpl!:    TemplateRef<void>;
  @ViewChild('nuevaSuscTpl') private readonly nuevaSuscTpl!: TemplateRef<void>;
  private dialogRef?:     MatDialogRef<unknown>;
  private dialogSuscRef?: MatDialogRef<unknown>;

  readonly loading   = signal(true);
  readonly guardando = signal(false);
  readonly club      = signal<ClubDetalle | null>(null);

  // ── Suscripciones ──────────────────────────────────────────────
  readonly suscripciones      = signal<Suscripcion[]>([]);
  readonly loadingSusc        = signal(false);
  readonly planes             = signal<Plan[]>([]);
  readonly creandoSusc        = signal(false);

  private clubId = '';

  readonly form = this.fb.group({
    nombre:       ['', Validators.required],
    nit:          [''],
    email:        ['', Validators.email],
    telefono:     [''],
    direccion:    [''],
    ciudad:       [''],
    departamento: [''],
    pais:         [''],
    deporte:      [''],
  });

  readonly suscForm = this.fb.group({
    planId:         [null as number | null, Validators.required],
    periodo:        ['anual' as PeriodoSuscripcion, Validators.required],
    fechaInicio:    [new Date() as Date | null],
    precioPagado:   [null as number | null],
    metodoPago:     ['Transferencia'],
    referenciaPago: [''],
  });

  readonly metodosPago = ['Transferencia', 'Efectivo', 'Otro'];

  ngOnInit(): void {
    this.clubId = this.route.snapshot.paramMap.get('clubId') ?? '';
    if (!this.clubId) { this.router.navigate(['/admin/clubes']); return; }
    this.cargar();
    this.cargarSuscripciones();
    this.suscService.listarPlanes().subscribe({ next: data => this.planes.set(data) });
    this.setupAutoPrecioSub();
  }

  private cargar(): void {
    this.loading.set(true);
    this.service.detalle(this.clubId).subscribe({
      next: data => { this.club.set(data); this.loading.set(false); },
      error: ()   => this.loading.set(false),
    });
  }

  private cargarSuscripciones(): void {
    this.loadingSusc.set(true);
    this.suscService.historialClub(this.clubId).subscribe({
      next: data => { this.suscripciones.set(data); this.loadingSusc.set(false); },
      error: ()   => this.loadingSusc.set(false),
    });
  }

  /** Al cambiar plan o periodo, precarga el precio del plan (editable). */
  private setupAutoPrecioSub(): void {
    const recalcular = () => {
      const planId  = this.suscForm.get('planId')!.value;
      const periodo = this.suscForm.get('periodo')!.value;
      const plan    = this.planes().find(p => p.id === planId);
      if (!plan) return;
      const precio = periodo === 'anual' ? plan.precioAnual : plan.precioMensual;
      this.suscForm.get('precioPagado')!.setValue(Math.round(precio), { emitEvent: false });
    };
    this.suscForm.get('planId')!.valueChanges.subscribe(recalcular);
    this.suscForm.get('periodo')!.valueChanges.subscribe(recalcular);
  }

  volver(): void {
    this.router.navigate(['/admin/clubes']);
  }

  abrirEditar(): void {
    const c = this.club();
    if (!c) return;
    this.form.patchValue({
      nombre:       c.nombre,
      nit:          c.nit          ?? '',
      email:        c.email,
      telefono:     c.telefono,
      direccion:    c.direccion    ?? '',
      ciudad:       c.ciudad,
      departamento: c.departamento,
      pais:         c.pais,
      deporte:      c.deporte,
    });
    this.dialogRef = this.dialog.open(this.editarTpl, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '560px',
      maxWidth:      '95vw',
      maxHeight:     '90vh',
    });
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  guardar(): void {
    if (this.form.invalid || this.guardando()) return;
    const v = this.form.getRawValue();

    const payload: EditarClubPayload = {
      nombre:       v.nombre       ?? '',
      nit:          v.nit          ?? '',
      email:        v.email        ?? '',
      telefono:     v.telefono     ?? '',
      direccion:    v.direccion    ?? '',
      ciudad:       v.ciudad       ?? '',
      departamento: v.departamento ?? '',
      pais:         v.pais         ?? '',
      deporte:      v.deporte      ?? '',
    };

    this.guardando.set(true);
    this.service.editar(this.clubId, payload).subscribe({
      next: data => {
        this.club.set(data);
        this.guardando.set(false);
        this.cerrarModal();
        this.snackbar.success('Club actualizado correctamente');
      },
      error: () => this.guardando.set(false),
    });
  }

  toggleEstado(): void {
    const c = this.club();
    if (!c) return;
    const activar = !c.activo;
    const ref = this.dialog.open(ConfirmDialog, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      data: {
        titulo:         activar ? 'Habilitar club' : 'Deshabilitar club',
        descripcion:    activar
          ? `¿Habilitar el club "${c.nombre}"?`
          : `¿Deshabilitar el club "${c.nombre}"? Seguirá existiendo pero quedará inactivo.`,
        textoConfirmar: activar ? 'Sí, habilitar' : 'Sí, deshabilitar',
      } satisfies ConfirmDialogData,
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.service.cambiarEstado(this.clubId, activar).subscribe({
        next: data => {
          this.club.set(data);
          this.snackbar.success(activar ? 'Club habilitado' : 'Club deshabilitado');
        },
      });
    });
  }

  // ── Suscripciones ──────────────────────────────────────────────

  abrirNuevaSuscripcion(): void {
    this.suscForm.reset({
      planId:         null,
      periodo:        'anual',
      fechaInicio:    new Date(),
      precioPagado:   null,
      metodoPago:     'Transferencia',
      referenciaPago: '',
    });
    this.dialogSuscRef = this.dialog.open(this.nuevaSuscTpl, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '520px',
      maxWidth:      '95vw',
      maxHeight:     '90vh',
    });
  }

  cerrarSusc(): void {
    this.dialogSuscRef?.close();
  }

  crearSuscripcion(): void {
    if (this.suscForm.invalid || this.creandoSusc()) return;
    const v = this.suscForm.getRawValue();
    if (v.planId == null) return;

    const payload: CrearSuscripcionPayload = {
      planId:         v.planId,
      periodo:        v.periodo ?? 'anual',
      fechaInicio:    v.fechaInicio ? toIsoDate(v.fechaInicio) : undefined,
      precioPagado:   v.precioPagado == null ? undefined : Math.round(Number(v.precioPagado)),
      metodoPago:     v.metodoPago ?? 'Transferencia',
      referenciaPago: v.referenciaPago?.trim() || undefined,
    };

    this.creandoSusc.set(true);
    this.suscService.crear(this.clubId, payload).subscribe({
      next: () => {
        this.creandoSusc.set(false);
        this.cerrarSusc();
        this.snackbar.success('Suscripción creada');
        this.cargarSuscripciones();
        this.cargar(); // refresca totales por si aplica
      },
      error: () => this.creandoSusc.set(false),
    });
  }

  cancelarSuscripcion(s: Suscripcion): void {
    const ref = this.dialog.open(ConfirmDialog, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      data: {
        titulo:         'Cancelar suscripción',
        descripcion:    `¿Cancelar la suscripción ${s.planNombre} (${s.periodo}) de este club?`,
        textoConfirmar: 'Sí, cancelar',
      } satisfies ConfirmDialogData,
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.suscService.cancelar(s.id).subscribe({
        next: () => {
          this.snackbar.success('Suscripción cancelada');
          this.cargarSuscripciones();
        },
      });
    });
  }

  estadoSuscClase(estado: EstadoSuscripcion): string {
    switch (estado) {
      case 'activo':    return 'bg-emerald-500/15 text-emerald-400';
      case 'prueba':    return 'bg-blue-500/15 text-blue-400';
      case 'pendiente': return 'bg-amber-500/15 text-amber-400';
      case 'expirado':  return 'bg-orange-500/15 text-orange-400';
      case 'cancelado': return 'bg-red-500/15 text-red-400';
      default:          return 'bg-surface-3 text-app-2';
    }
  }

  estadoSuscLabel(estado: EstadoSuscripcion): string {
    const map: Record<EstadoSuscripcion, string> = {
      activo: 'Activo', prueba: 'Prueba', pendiente: 'Pendiente',
      expirado: 'Expirado', cancelado: 'Cancelado',
    };
    return map[estado] ?? estado;
  }
}

/** Formatea una fecha a "yyyy-mm-dd" en hora local. */
function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const dd   = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
