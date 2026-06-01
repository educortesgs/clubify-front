import { Component, OnInit, inject, signal, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../material.module';

import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { SpinnerService } from '../../../../shared/services/spinner.service';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { MensualidadesService, PlanMensualidad } from '../../../services/mensualidades.service';

@Component({
  selector: 'app-mensualidades',
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe],
  templateUrl: './mensualidades.html',
})
export class Mensualidades implements OnInit {
  private readonly fb                  = inject(FormBuilder);
  private readonly mensualidadesService = inject(MensualidadesService);
  private readonly snackbar            = inject(SnackbarService);
  private readonly spinner             = inject(SpinnerService);
  private readonly dialog              = inject(MatDialog);

  @ViewChild('dialogTpl') private readonly dialogTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '448px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  readonly planes       = signal<PlanMensualidad[]>([]);
  readonly guardando    = signal(false);
  readonly planEditando = signal<PlanMensualidad | null>(null);

  readonly columnas = ['nombre', 'duracion', 'precio', 'deportistas', 'estado', 'acciones'];

  readonly form = this.fb.group({
    nombre:             ['', Validators.required],
    descripcion:        [''],
    duracionIndefinida: [false],
    duracionMeses:      [1 as number | null, [Validators.required, Validators.min(1)]],
    valor:              [0, [Validators.required, Validators.min(0)]],
    esDefault:          [false],
  });

  ngOnInit(): void {
    this.cargar();
  }

  private cargar(): void {
    this.spinner.show();
    this.mensualidadesService.getMensualidades().subscribe({
      next:  data => { this.planes.set(data); this.spinner.hide(); },
      error: ()   => this.spinner.hide(),
    });
  }

  toggleIndefinida(checked: boolean): void {
    const ctrl = this.form.get('duracionMeses');
    if (checked) { ctrl?.disable(); ctrl?.setValue(null); }
    else         { ctrl?.enable();  ctrl?.setValue(1);    }
  }

  abrirNuevo(): void {
    this.planEditando.set(null);
    this.form.get('duracionMeses')?.enable();
    this.form.reset({ duracionMeses: 1, valor: 0, esDefault: false, duracionIndefinida: false });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  abrirEditar(plan: PlanMensualidad): void {
    this.planEditando.set(plan);
    const indefinida = plan.duracionMeses === null;
    indefinida
      ? this.form.get('duracionMeses')?.disable()
      : this.form.get('duracionMeses')?.enable();
    this.form.patchValue({
      nombre:             plan.nombre,
      descripcion:        plan.descripcion,
      duracionIndefinida: indefinida,
      duracionMeses:      plan.duracionMeses,
      valor:              plan.valor,
      esDefault:          plan.esDefault,
    });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  private _resetForm(): void {
    this.planEditando.set(null);
    this.form.get('duracionMeses')?.enable();
    this.form.reset();
  }

  guardar(): void {
    if (this.form.invalid || this.guardando()) return;
    const v = this.form.getRawValue();
    const payload = {
      nombre:        v.nombre        ?? '',
      descripcion:   v.descripcion   ?? '',
      duracionMeses: v.duracionIndefinida ? null : (v.duracionMeses ?? 1),
      valor:         v.valor         ?? 0,
      esDefault:     v.esDefault     ?? false,
    };
    const editando = this.planEditando();

    this.guardando.set(true);
    const req$ = editando
      ? this.mensualidadesService.actualizarMensualidad(editando.id, payload)
      : this.mensualidadesService.crearMensualidad(payload);

    req$.subscribe({
      next: () => {
        this.snackbar.success(editando ? 'Plan actualizado correctamente' : 'Plan creado correctamente');
        this.cerrarModal();
        this.cargar();
        this.guardando.set(false);
      },
      error: () => this.guardando.set(false),
    });
  }

  toggleEstado(plan: PlanMensualidad): void {
    const activar = !plan.activo;

    if (!activar && plan.cantidadDeportistas > 0) {
      const ref = this.dialog.open(ConfirmDialog, {
        panelClass:    'app-dialog',
        backdropClass: 'app-dialog-backdrop',
        width:         '440px',
        maxWidth:      '95vw',
        data: {
          titulo:          'Desactivar mensualidad',
          descripcion:     `Esta mensualidad tiene ${plan.cantidadDeportistas} deportista(s) asignado(s). Al desactivarla, serán movidos automáticamente a la mensualidad predeterminada. ¿Deseas continuar?`,
          textoConfirmar:  'Sí, desactivar',
        },
      });
      ref.afterClosed().subscribe(confirmed => {
        if (confirmed) this.ejecutarToggle(plan, activar);
      });
    } else {
      this.ejecutarToggle(plan, activar);
    }
  }

  private ejecutarToggle(plan: PlanMensualidad, activar: boolean): void {
    this.mensualidadesService.toggleEstadoMensualidad(plan.id, activar).subscribe({
      next: () => {
        this.snackbar.success(activar ? 'Plan activado' : 'Plan desactivado');
        this.cargar();
      },
    });
  }

  verHistorial(plan: PlanMensualidad): void {
    console.log('Historial:', plan.nombre);
  }
}
