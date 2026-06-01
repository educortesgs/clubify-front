import { Component, OnInit, inject, signal, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../material.module';
import { SpinnerService } from '../../../../shared/services/spinner.service';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { AuthService } from '../../../services/auth.service';
import { UsuariosService, Usuario, UsuarioEditPayload } from '../../../services/usuarios.service';
import { GruposSedesService, Sede } from '../../../services/grupos-sedes.service';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';

// TODO: reemplazar con endpoint /roles cuando esté disponible
export const ROLES = [
  { id: 1, nombre: 'Administrador' },
  { id: 2, nombre: 'Entrenador'    },
  { id: 3, nombre: 'Asistente'     },
] as const;

@Component({
  selector: 'app-usuarios',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './usuarios.html',
})
export class Usuarios implements OnInit {
  private readonly fb              = inject(FormBuilder);
  private readonly usuariosService = inject(UsuariosService);
  private readonly sedesService    = inject(GruposSedesService);
  private readonly auth            = inject(AuthService);
  private readonly spinner         = inject(SpinnerService);
  private readonly snackbar        = inject(SnackbarService);
  private readonly dialog          = inject(MatDialog);

  @ViewChild('dialogTpl') private readonly dialogTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '480px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  readonly ROLES    = ROLES;
  readonly usuarios = signal<Usuario[]>([]);
  readonly sedes    = signal<Sede[]>([]);
  readonly guardando      = signal(false);
  readonly editando       = signal<Usuario | null>(null);
  readonly mostrarPassword = signal(false);

  readonly columnas = ['nombre', 'rol', 'sede', 'estado', 'acciones'];

  readonly form = this.fb.group({
    nombres:   ['', Validators.required],
    apellidos: ['', Validators.required],
    email:     ['', [Validators.required, Validators.email]],
    password:  ['', [Validators.required, Validators.minLength(8)]],
    rolId:     [null as number | null, Validators.required],
    telefono:  [''],
    sedeId:    [null as number | null],
  });

  ngOnInit(): void {
    this.cargar();
    this.cargarSedes();
  }

  private cargar(): void {
    this.spinner.show();
    this.usuariosService.getUsuarios({ incluirInactivos: true }).subscribe({
      next:  data => { this.usuarios.set(data); this.spinner.hide(); },
      error: ()   => this.spinner.hide(),
    });
  }

  private cargarSedes(): void {
    this.sedesService.getSedes(false).subscribe({
      next: data => this.sedes.set(data),
    });
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.mostrarPassword.set(false);
    const pw = this.form.get('password')!;
    pw.setValidators([Validators.required, Validators.minLength(8)]);
    pw.updateValueAndValidity();
    this.form.reset();
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  abrirEditar(u: Usuario): void {
    this.editando.set(u);
    this.mostrarPassword.set(false);
    // password no obligatorio al editar
    const pw = this.form.get('password')!;
    pw.setValidators([Validators.minLength(8)]);
    pw.updateValueAndValidity();
    this.form.patchValue({
      nombres:   u.nombres,
      apellidos: u.apellidos,
      email:     u.email,
      password:  '',
      rolId:     u.rolId,
      telefono:  u.telefono ?? '',
      sedeId:    u.sedeId   ?? null,
    });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  cerrarModal(): void { this.dialogRef?.close(); }

  private _resetForm(): void {
    this.editando.set(null);
    this.mostrarPassword.set(false);
    const pw = this.form.get('password')!;
    pw.setValidators([Validators.required, Validators.minLength(8)]);
    pw.updateValueAndValidity();
    this.form.reset();
  }

  guardar(): void {
    if (this.form.invalid || this.guardando()) return;
    const v        = this.form.getRawValue();
    const editando = this.editando();

    this.guardando.set(true);

    if (editando) {
      const payload: UsuarioEditPayload = {
        nombres:   v.nombres   ?? '',
        apellidos: v.apellidos ?? '',
        email:     v.email     ?? '',
        rolId:     v.rolId     as number,
        telefono:  v.telefono  || undefined,
        sedeId:    v.sedeId    ?? null,
      };
      if (v.password?.trim()) payload.password = v.password;

      this.usuariosService.editarUsuario(editando.id, payload).subscribe({
        next: () => {
          this.snackbar.success('Usuario actualizado correctamente');
          this.cerrarModal();
          this.cargar();
          this.guardando.set(false);
        },
        error: () => this.guardando.set(false),
      });
    } else {
      this.usuariosService.crearUsuario({
        nombres:   v.nombres   ?? '',
        apellidos: v.apellidos ?? '',
        email:     v.email     ?? '',
        password:  v.password  ?? '',
        rolId:     v.rolId     as number,
        telefono:  v.telefono  || undefined,
        sedeId:    v.sedeId    ?? null,
      }).subscribe({
        next: () => {
          this.snackbar.success('Usuario creado correctamente');
          this.cerrarModal();
          this.cargar();
          this.guardando.set(false);
        },
        error: () => this.guardando.set(false),
      });
    }
  }

  toggleEstado(u: Usuario): void {
    if (u.id === this.auth.getUserId()) {
      this.snackbar.error('No puedes inactivar tu propia cuenta');
      return;
    }
    const activar = !u.activo;
    if (activar) {
      this.ejecutarToggle(u, activar);
      return;
    }

    const ref = this.dialog.open(ConfirmDialog, {
      panelClass: 'app-dialog', backdropClass: 'app-dialog-backdrop',
      width: '440px', maxWidth: '95vw',
      data: {
        titulo:         'Inactivar usuario',
        descripcion:    `¿Confirmas que quieres inactivar a "${u.nombres} ${u.apellidos}"?`,
        textoConfirmar: 'Sí, inactivar',
      },
    });
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) this.ejecutarToggle(u, activar);
    });
  }

  private ejecutarToggle(u: Usuario, activo: boolean): void {
    this.usuariosService.toggleEstado(u.id, activo).subscribe({
      next: () => {
        this.snackbar.success(activo ? 'Usuario activado' : 'Usuario inactivado');
        this.cargar();
      },
    });
  }

  esMiCuenta(u: Usuario): boolean {
    return u.id === this.auth.getUserId();
  }

  iniciales(u: Usuario): string {
    return `${u.nombres.charAt(0)}${u.apellidos.charAt(0)}`.toUpperCase();
  }

  colorRol(rolNombre: string): string {
    const n = rolNombre?.toLowerCase() ?? '';
    if (n.includes('admin'))      return 'bg-violet-500/15 text-violet-400';
    if (n.includes('entrenador')) return 'bg-amber-500/15 text-amber-400';
    return 'bg-surface-3 text-app-2';
  }
}
