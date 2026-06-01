import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MaterialModule } from '../../../../../material.module';
import { Catalogo, DeportistaDetalle, Grupo, Sede } from '../../../../interfaces/deportista.interface';
import { DeportistaService } from '../../../services/deportista.service';
import { MensualidadesService, PlanMensualidad } from '../../../services/mensualidades.service';
import { SnackbarService } from '../../../../shared/services/snackbar.service';

interface DialogData {
  sedes:         Sede[];
  niveles:       Grupo[];
  deportistaId?: number;
}

@Component({
  selector: 'app-crear-deportista',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './crear-deportista.html',
})
export class CrearDeportista implements OnInit {
  private readonly fb                   = inject(FormBuilder);
  private readonly deportistaService    = inject(DeportistaService);
  private readonly mensualidadesService = inject(MensualidadesService);
  private readonly snackbar             = inject(SnackbarService);
  readonly dialogRef = inject(MatDialogRef<CrearDeportista>);
  readonly data      = inject<DialogData>(MAT_DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);

  readonly skipMedical   = signal(false);
  readonly skipAcudiente = signal(false);
  readonly saving        = signal(false);
  readonly loading       = signal(false);
  readonly grupos        = signal<Grupo[]>([]);
  readonly loadingGrupos = signal(false);
  readonly MENSUALIDADES = signal<PlanMensualidad[]>([]);

  readonly isEditMode = computed(() => !!this.data.deportistaId);

  private readonly safe = (obs: ReturnType<typeof this.deportistaService.getGeneros>) =>
    obs.pipe(catchError(() => of([] as Catalogo[])));

  readonly GENEROS    = toSignal(this.safe(this.deportistaService.getGeneros()),        { initialValue: [] as Catalogo[] });
  readonly SANGRE     = toSignal(this.safe(this.deportistaService.getTiposSangre()),    { initialValue: [] as Catalogo[] });
  readonly TIPOS_DOC  = toSignal(this.safe(this.deportistaService.getTiposDocumento()), { initialValue: [] as Catalogo[] });
  readonly PARENTESCO = toSignal(this.safe(this.deportistaService.getParentescos()),    { initialValue: [] as Catalogo[] });

  readonly personalForm = this.fb.group({
    nombres:         ['',                   Validators.required],
    apellidos:       ['',                   Validators.required],
    sedeId:          [null as number | null, Validators.required],
    grupoId:         [{ value: null as number | null, disabled: true }, Validators.required],
    tipoDocumentoId: [null as number | null, Validators.required],
    documentoNumero: ['',                   Validators.required],
    fechaNacimiento: [null as Date | null,   Validators.required],
    telefono:        [''],
    generoId:             [null as number | null, Validators.required],
    tipoMensualidadId:    [null as number | null],
  });

  readonly saludForm = this.fb.group({
    tipoSangreId:    [null as number | null],
    condicionMedica: [''],
    eps:             [null as string | null],
  });

  readonly acudienteForm = this.fb.group({
    nombres:         [''],
    apellidos:       [''],
    tipoDocumentoId: [null as number | null],
    documentoNumero: [''],
    telefono:        [''],
    email:           ['', Validators.email],
    parentescoId:    [null as number | null],
  });

  ngOnInit(): void {
    if (this.data.deportistaId) {
      this.cargarDeportista(this.data.deportistaId);
    }

    // Cargar tipos de mensualidad y preseleccionar el predeterminado
    this.mensualidadesService.getMensualidades(false)
      .pipe(catchError(() => of([] as PlanMensualidad[])))
      .subscribe(planes => {
        const activos = planes.filter(p => p.activo);
        this.MENSUALIDADES.set(activos);
        if (!this.personalForm.get('tipoMensualidadId')?.value) {
          const defecto = activos.find(p => p.esDefault) ?? activos[0] ?? null;
          if (defecto) {
            this.personalForm.patchValue({ tipoMensualidadId: defecto.id }, { emitEvent: false });
          }
        }
      });

    // Cuando cambia la sede: limpiar grupo, deshabilitar y recargar grupos de esa sede
    this.personalForm.get('sedeId')!.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((sedeId: number | null) => {
        const grupoCtrl = this.personalForm.get('grupoId')!;
        grupoCtrl.reset(null, { emitEvent: false });
        grupoCtrl.disable({ emitEvent: false });
        this.grupos.set([]);
        if (sedeId) this.cargarGruposPorSede(sedeId);
      });
  }

  private cargarDeportista(id: number): void {
    this.loading.set(true);
    this.deportistaService.getDeportistaById(id).subscribe({
      next: (d) => { this.patchForms(d); this.loading.set(false); },
      error: ()  => this.loading.set(false),
    });
  }

  private cargarGruposPorSede(sedeId: number, grupoIdToSet?: number | null): void {
    const grupoCtrl = this.personalForm.get('grupoId')!;
    this.loadingGrupos.set(true);
    this.deportistaService.getGrupos(sedeId).subscribe({
      next: (data: Grupo[]) => {
        this.grupos.set(data);
        grupoCtrl.enable({ emitEvent: false });
        if (grupoIdToSet != null) grupoCtrl.setValue(grupoIdToSet, { emitEvent: false });
        this.loadingGrupos.set(false);
      },
      error: () => this.loadingGrupos.set(false),
    });
  }

  private patchForms(d: DeportistaDetalle): void {
    // emitEvent: false para que el cambio de sedeId no dispare la suscripción
    this.personalForm.patchValue({
      nombres:           d.nombres              ?? '',
      apellidos:         d.apellidos            ?? '',
      sedeId:            d.sede?.id             ?? null,
      tipoDocumentoId:   d.tipoDocumento?.id    ?? null,
      documentoNumero:   d.documentoNumero      ?? '',
      fechaNacimiento:   parseLocalDate(d.fechaNacimiento),
      telefono:          d.telefono             ?? '',
      generoId:          d.genero?.id           ?? null,
      tipoMensualidadId: d.tipoMensualidadId    ?? null,
    }, { emitEvent: false });

    // Cargar grupos de la sede y restaurar el grupo seleccionado
    if (d.sede?.id) {
      this.cargarGruposPorSede(d.sede.id, d.grupo?.id ?? null);
    }

    const tipoSangreId = d.tipoSangre?.id ?? null;
    if (tipoSangreId || d.condicionMedica || d.eps) {
      this.skipMedical.set(false);
      this.saludForm.patchValue({
        tipoSangreId,
        condicionMedica: d.condicionMedica ?? '',
        eps:             d.eps             ?? null,
      });
    } else {
      this.skipMedical.set(true);
    }

    if (d.acudiente) {
      this.skipAcudiente.set(false);
      this.acudienteForm.patchValue({
        nombres:         d.acudiente.nombres                 ?? '',
        apellidos:       d.acudiente.apellidos               ?? '',
        tipoDocumentoId: d.acudiente.tipoDocumento?.id       ?? null,
        documentoNumero: d.acudiente.documentoNumero         ?? '',
        telefono:        d.acudiente.telefono                ?? '',
        email:           d.acudiente.email                   ?? '',
        parentescoId:    d.acudiente.parentesco?.id          ?? null,
      });
    } else {
      this.skipAcudiente.set(true);
    }
  }

  toggleSkipMedical(checked: boolean): void {
    this.skipMedical.set(checked);
    if (checked) this.saludForm.reset();
  }

  toggleSkipAcudiente(checked: boolean): void {
    this.skipAcudiente.set(checked);
    if (checked) this.acudienteForm.reset();
  }

  guardar(): void {
    if (!this.personalForm.valid || this.saving()) return;

    const payload = this.construirPayload();
    this.saving.set(true);

    const request$: Observable<unknown> = this.isEditMode()
      ? this.deportistaService.actualizarDeportista(this.data.deportistaId!, payload)
      : this.deportistaService.crearDeportista(payload);

    request$.subscribe({
      next: () => {
        this.snackbar.success(this.isEditMode()
          ? 'Deportista actualizado correctamente'
          : 'Deportista creado correctamente');
        this.dialogRef.close(true);
      },
      error: () => this.saving.set(false),
    });
  }

  private construirPayload(): Record<string, unknown> {
    const p = this.personalForm.getRawValue();

    const payload: Record<string, unknown> = {
      nombres:           p.nombres,
      apellidos:         p.apellidos,
      sedeId:            p.sedeId,
      grupoId:           p.grupoId,
      tipoDocumentoId:   p.tipoDocumentoId,
      documentoNumero:   String(p.documentoNumero),
      fechaNacimiento:   formatFecha(p.fechaNacimiento),
      telefono:          String(p.telefono),
      generoId:          p.generoId,
      tipoMensualidadId: p.tipoMensualidadId,
      estadoId:          1,
    };

    if (!this.skipMedical()) {
      Object.assign(payload, this.payloadSalud());
    }

    if (!this.skipAcudiente()) {
      const acudiente = this.payloadAcudiente();
      if (acudiente) payload['acudiente'] = acudiente;
    }

    return payload;
  }

  private payloadSalud(): Record<string, unknown> {
    const s = this.saludForm.getRawValue();
    const out: Record<string, unknown> = {};
    if (s.tipoSangreId)    out['tipoSangreId']    = s.tipoSangreId;
    if (s.condicionMedica) out['condicionMedica'] = s.condicionMedica;
    if (s.eps?.trim())     out['eps']             = s.eps.trim();
    return out;
  }

  private payloadAcudiente(): Record<string, unknown> | null {
    const a = this.acudienteForm.getRawValue();
    if (!a.nombres && !a.apellidos && !a.telefono && !a.email) return null;

    const out: Record<string, unknown> = {};
    if (a.nombres)         out['nombres']         = a.nombres;
    if (a.apellidos)       out['apellidos']       = a.apellidos;
    if (a.tipoDocumentoId) out['tipoDocumentoId'] = a.tipoDocumentoId;
    if (a.documentoNumero) out['documentoNumero'] = String(a.documentoNumero);
    if (a.telefono)        out['telefono']        = String(a.telefono);
    if (a.email)           out['email']           = a.email;
    if (a.parentescoId)    out['parentescoId']    = a.parentescoId;
    return out;
  }

  cancelar(): void {
    this.dialogRef.close(null);
  }
}

/** Parsea "yyyy-mm-dd" como fecha en hora local (evita el desfase de zona horaria de new Date(str)). */
function parseLocalDate(iso: string | null): Date | null {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

/** Formatea una fecha a "yyyy-mm-dd" en hora local. */
function formatFecha(date: Date | null): string {
  if (!date) return '';
  const yyyy = date.getFullYear();
  const mm   = String(date.getMonth() + 1).padStart(2, '0');
  const dd   = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
