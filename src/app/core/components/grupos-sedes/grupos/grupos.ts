import { Component, ChangeDetectionStrategy, inject, OnInit, signal, computed, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../material.module';
import { SpinnerService } from '../../../../shared/services/spinner.service';
import { GruposSedesService, Grupo, Sede, MaestroClub } from '../../../services/grupos-sedes.service';
import {
  ConfirmDialog, ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { AsignarDeportistasDialog } from './asignar-deportistas/asignar-deportistas';
import { AsignarMaestrosDialog } from './asignar-maestros/asignar-maestros';
import { AuthService } from '../../../services/auth.service';

const DIAS_CONFIG = [
  { key: 'lunes',     label: 'Lun' },
  { key: 'martes',    label: 'Mar' },
  { key: 'miercoles', label: 'Mié' },
  { key: 'jueves',    label: 'Jue' },
  { key: 'viernes',   label: 'Vie' },
  { key: 'sabado',    label: 'Sáb' },
  { key: 'domingo',   label: 'Dom' },
] as const;

type DiaKey = typeof DIAS_CONFIG[number]['key'];

// Valida que el array tenga al menos 1 elemento
function nonEmptyArray(control: AbstractControl): ValidationErrors | null {
  return Array.isArray(control.value) && control.value.length > 0
    ? null
    : { required: true };
}

@Component({
  selector: 'app-grupos',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './grupos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GruposComponent implements OnInit {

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
    width:         '512px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  readonly DIAS     = DIAS_CONFIG;
  readonly grupos   = signal<Grupo[]>([]);
  readonly sedes    = signal<Sede[]>([]);
  readonly sedeFilter = signal<number | null>(null);

  readonly editando       = signal<Grupo | null>(null);
  readonly guardando      = signal(false);
  readonly maestros       = signal<MaestroClub[]>([]);
  readonly loadingMaestros = signal(false);

  readonly columnas = ['nombre', 'sede', 'horario', 'cupo', 'profesores', 'estado', 'acciones'];

  readonly gruposFiltrados = computed(() => {
    const sedeId = this.sedeFilter();
    return sedeId == null
      ? this.grupos()
      : this.grupos().filter(g => g.sedeId === sedeId);
  });

  // Formulario principal
  readonly form = this.fb.group({
    nombre:             ['', Validators.required],
    sedeId:             [null as number | null, Validators.required],
    horarioDescripcion: [''],
    horaInicio:         [''],
    horaFin:            [''],
    cupoMaximo:         [20, [Validators.min(1), Validators.max(255)]],
    maestroIds:         [[] as number[], nonEmptyArray],
    // Días como controles independientes
    lunes:     [false], martes:  [false], miercoles: [false],
    jueves:    [false], viernes: [false], sabado:    [false],
    domingo:   [false],
  });

  // Días seleccionados como array de strings
  private get diasSeleccionados(): string[] {
    return DIAS_CONFIG
      .filter(d => this.form.get(d.key)?.value)
      .map(d => d.key);
  }

  ngOnInit(): void {
    this.cargarSedes();
    this.cargarGrupos();
    this.cargarMaestros();
  }

  private cargarSedes(): void {
    this.service.getSedes(false).subscribe({
      next: data => this.sedes.set(data),
    });
  }

  private cargarMaestros(): void {
    this.loadingMaestros.set(true);
    this.service.getMaestrosClub().subscribe({
      next:  data => { this.maestros.set(data); this.loadingMaestros.set(false); },
      error: ()   => this.loadingMaestros.set(false),
    });
  }

  private cargarGrupos(): void {
    this.spinner.show();
    this.service.getGrupos().subscribe({
      next:  data => { this.grupos.set(data); this.spinner.hide(); },
      error: ()   => this.spinner.hide(),
    });
  }

  abrirNuevo(): void {
    this.editando.set(null);
    // Activar validación de maestros (obligatorio al crear)
    const ctrl = this.form.get('maestroIds')!;
    ctrl.setValidators(nonEmptyArray);
    ctrl.updateValueAndValidity({ emitEvent: false });
    this.form.reset({ cupoMaximo: 20, maestroIds: [] });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  abrirEditar(g: Grupo): void {
    this.editando.set(g);
    // En edición los profesores se gestionan por el botón dedicado → sin validación
    const ctrl = this.form.get('maestroIds')!;
    ctrl.clearValidators();
    ctrl.updateValueAndValidity({ emitEvent: false });
    // Patch valores escalares
    this.form.patchValue({
      nombre:             g.nombre,
      sedeId:             g.sedeId,
      horarioDescripcion: g.horarioDescripcion ?? '',
      horaInicio:         g.horaInicio         ?? '',
      horaFin:            g.horaFin            ?? '',
      cupoMaximo:         g.cupoMaximo,
    });
    // Patch días
    DIAS_CONFIG.forEach(d => {
      this.form.get(d.key)?.setValue(g.diasSemana?.includes(d.key) ?? false);
    });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  private _resetForm(): void {
    this.editando.set(null);
    this.form.reset({ cupoMaximo: 20, maestroIds: [] });
    // Restaurar validador para el próximo uso (crear)
    const ctrl = this.form.get('maestroIds')!;
    ctrl.setValidators(nonEmptyArray);
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  guardar(): void {
    if (this.form.invalid || this.guardando()) return;
    const v       = this.form.getRawValue();
    const editing = this.editando();
    const payload = {
      nombre:             v.nombre             ?? '',
      sedeId:             v.sedeId             as number,
      horarioDescripcion: v.horarioDescripcion  || undefined,
      horaInicio:         v.horaInicio          || undefined,
      horaFin:            v.horaFin             || undefined,
      cupoMaximo:         v.cupoMaximo          ?? 20,
      diasSemana:         this.diasSeleccionados,
      // usuarioIds solo se envía al crear — en edición se usa el botón Profesores
      ...(!editing && { usuarioIds: (v.maestroIds as number[]) ?? [] }),
    };

    this.guardando.set(true);
    const req$ = editing
      ? this.service.actualizarGrupo(editing.id, payload)
      : this.service.crearGrupo(payload);

    req$.subscribe({
      next:  () => { this.cerrarModal(); this.cargarGrupos(); this.guardando.set(false); },
      error: () => this.guardando.set(false),
    });
  }

  toggleEstado(g: Grupo): void {
    const activar = !g.activo;

    if (activar) {
      this.ejecutarToggle(g, activar);
      return;
    }

    const data: ConfirmDialogData = {
      titulo:         'Inactivar grupo',
      descripcion:    g.cantidadDeportistas > 0
        ? `Este grupo tiene ${g.cantidadDeportistas} deportista(s) asignado(s). No es posible inactivarlo mientras tenga deportistas activos.`
        : `¿Confirmas que quieres inactivar el grupo "${g.nombre}"?`,
      textoConfirmar: 'Sí, inactivar',
    };
    const ref = this.dialog.open(ConfirmDialog, {
      panelClass: 'app-dialog', backdropClass: 'app-dialog-backdrop',
      width: '440px', maxWidth: '95vw', data,
    });
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) this.ejecutarToggle(g, activar);
    });
  }

  private ejecutarToggle(g: Grupo, activo: boolean): void {
    this.service.toggleEstadoGrupo(g.id, activo).subscribe({
      next: () => this.cargarGrupos(),
    });
  }

  abrirDeportistas(g: Grupo): void {
    this.dialog.open(AsignarDeportistasDialog, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '560px',
      maxWidth:      '95vw',
      maxHeight:     '85vh',
      data: { grupoId: g.id, grupoNombre: g.nombre },
    }).afterClosed().subscribe(ok => { if (ok) this.cargarGrupos(); });
  }

  abrirMaestros(g: Grupo): void {
    this.dialog.open(AsignarMaestrosDialog, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '560px',
      maxWidth:      '95vw',
      maxHeight:     '85vh',
      data: { grupoId: g.id, grupoNombre: g.nombre },
    }).afterClosed().subscribe(ok => { if (ok) this.cargarGrupos(); });
  }

  nombreSede(sedeId: number): string {
    return this.sedes().find(s => s.id === sedeId)?.nombre ?? '—';
  }

  formatDias(dias: string[]): string {
    if (!dias?.length) return '—';
    return dias
      .map(d => DIAS_CONFIG.find(c => c.key === d)?.label ?? d)
      .join(' · ');
  }
}
