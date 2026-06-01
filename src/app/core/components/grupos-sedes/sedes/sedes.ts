import { Component, ChangeDetectionStrategy, computed, inject, OnInit, signal, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../material.module';
import { SpinnerService } from '../../../../shared/services/spinner.service';
import { GruposSedesService, Sede } from '../../../services/grupos-sedes.service';
import {
  ConfirmDialog, ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-sedes',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './sedes.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SedesComponent implements OnInit {

  private readonly service = inject(GruposSedesService);
  private readonly spinner = inject(SpinnerService);
  private readonly fb      = inject(FormBuilder);
  private readonly dialog  = inject(MatDialog);
  private readonly auth    = inject(AuthService);

  readonly isAdmin = computed(() => this.auth.isAdmin());

  @ViewChild('dialogTpl') private readonly dialogTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '448px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  readonly sedes     = signal<Sede[]>([]);
  readonly editando  = signal<Sede | null>(null);
  readonly guardando = signal(false);

  readonly columnas = ['nombre', 'ubicacion', 'grupos', 'deportistas', 'estado', 'acciones'];

  readonly form = this.fb.group({
    nombre:    ['', Validators.required],
    direccion: [''],
    telefono:  [''],
    ciudad:    ['Bogotá'],
  });

  ngOnInit(): void { this.cargar(); }

  private cargar(): void {
    this.spinner.show();
    this.service.getSedes().subscribe({
      next:  data => { this.sedes.set(data); this.spinner.hide(); },
      error: ()   => this.spinner.hide(),
    });
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset({ ciudad: 'Bogotá' });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  abrirEditar(s: Sede): void {
    this.editando.set(s);
    this.form.patchValue({
      nombre:    s.nombre,
      direccion: s.direccion ?? '',
      telefono:  s.telefono  ?? '',
      ciudad:    s.ciudad,
    });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  private _resetForm(): void {
    this.editando.set(null);
    this.form.reset({ ciudad: 'Bogotá' });
  }

  guardar(): void {
    if (this.form.invalid || this.guardando()) return;
    const { nombre, direccion, telefono, ciudad } = this.form.getRawValue();
    const payload = {
      nombre:    nombre    ?? '',
      direccion: direccion ?? undefined,
      telefono:  telefono  ?? undefined,
      ciudad:    ciudad    ?? 'Bogotá',
    };

    this.guardando.set(true);
    const editando = this.editando();
    const req$ = editando
      ? this.service.actualizarSede(editando.id, payload)
      : this.service.crearSede(payload);

    req$.subscribe({
      next:  () => { this.cerrarModal(); this.cargar(); this.guardando.set(false); },
      error: () => this.guardando.set(false),
    });
  }

  toggleEstado(s: Sede): void {
    const activar = !s.activo;

    if (activar) {
      this.ejecutarToggle(s, activar);
      return;
    }

    const data: ConfirmDialogData = {
      titulo:         'Inactivar sede',
      descripcion:    s.cantidadGrupos > 0
        ? `Esta sede tiene ${s.cantidadGrupos} grupo(s). No es posible inactivarla mientras tenga grupos activos.`
        : `¿Confirmas que quieres inactivar la sede "${s.nombre}"?`,
      textoConfirmar: 'Sí, inactivar',
    };
    const ref = this.dialog.open(ConfirmDialog, {
      panelClass: 'app-dialog', backdropClass: 'app-dialog-backdrop',
      width: '440px', maxWidth: '95vw', data,
    });
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) this.ejecutarToggle(s, activar);
    });
  }

  private ejecutarToggle(s: Sede, activo: boolean): void {
    this.service.toggleEstadoSede(s.id, activo).subscribe({
      next: () => this.cargar(),
    });
  }
}
