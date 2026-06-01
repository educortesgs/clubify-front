import { Component, computed, inject, OnInit, signal, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Deportista, Sede } from '../../../interfaces/deportista.interface';
import { MaterialModule } from '../../../../material.module';
import { CurrencyPipe } from '@angular/common';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CrearDeportista } from './crear-deportista/crear-deportista';
import { DetalleDeportista } from './detalle-deportista/detalle-deportista';
import { DeportistaFiltros, DeportistaService } from '../../services/deportista.service';
import { FiltrosDeportistas } from '../../../shared/components/filtros-deportistas/filtros-deportistas';
import { AuthService } from '../../services/auth.service';
import { SnackbarService } from '../../../shared/services/snackbar.service';
import {
  ConfirmDialog, ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-deportistas',
  imports: [MaterialModule, CurrencyPipe, FiltrosDeportistas, ReactiveFormsModule],
  templateUrl: './deportistas.html',
})
export class Deportistas implements OnInit {
  private readonly deportistaService = inject(DeportistaService);
  private readonly dialog            = inject(MatDialog);
  private readonly auth              = inject(AuthService);
  private readonly snackbar          = inject(SnackbarService);
  private readonly fb                = inject(FormBuilder);

  @ViewChild('retiroDialogTpl') private readonly retiroDialogTpl!: TemplateRef<void>;
  private retiroDialogRef?: MatDialogRef<unknown>;

  readonly isAdmin = computed(() => this.auth.isAdmin());

  readonly deportistas = signal<Deportista[]>([]);
  readonly sedes       = signal<Sede[]>([]);
  readonly loading     = signal(false);
  readonly procesando  = signal(false);

  readonly deportistaSeleccionado = signal<Deportista | null>(null);

  readonly retiroForm = this.fb.group({
    motivo: ['', Validators.required],
  });

  private currentFiltros: DeportistaFiltros = { estadoFiltro: 'activos' };

  ngOnInit(): void {
    this.cargarSedes();
    this.cargarDeportistas(this.currentFiltros);
  }

  private cargarSedes(): void {
    this.deportistaService.getSedes().subscribe({
      next: (data: Sede[]) => this.sedes.set(data),
    });
  }

  private cargarDeportistas(filtros: DeportistaFiltros): void {
    this.loading.set(true);
    this.deportistaService.getDeportistas(filtros).subscribe({
      next:  (data: Deportista[]) => { this.deportistas.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  onFiltrar(filtros: DeportistaFiltros): void {
    this.currentFiltros = filtros;
    this.cargarDeportistas(filtros);
  }

  verDetalle(d: Deportista): void {
    const ref = this.dialog.open(DetalleDeportista, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '512px',
      maxWidth:      '95vw',
      maxHeight:     '90vh',
      data: { deportistaId: d.id },
    });
    ref.afterClosed().subscribe((result?: { editar: number }) => {
      if (result?.editar) this.editarDeportista(result.editar);
    });
  }

  crearDeportista(): void {
    const ref = this.dialog.open(CrearDeportista, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '640px',
      maxWidth:      '95vw',
      maxHeight:     '90vh',
      data: { sedes: this.sedes(), niveles: [] },
    });
    ref.afterClosed().subscribe(created => {
      if (created) this.cargarDeportistas(this.currentFiltros);
    });
  }

  editarDeportista(id: number): void {
    const ref = this.dialog.open(CrearDeportista, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '640px',
      maxWidth:      '95vw',
      maxHeight:     '90vh',
      data: { sedes: this.sedes(), niveles: [], deportistaId: id },
    });
    ref.afterClosed().subscribe(updated => {
      if (updated) this.cargarDeportistas(this.currentFiltros);
    });
  }

  // ── Cambios de estado ─────────────────────────────────────────────

  activar(d: Deportista): void {
    const ref = this.dialog.open(ConfirmDialog, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      data: {
        titulo:          'Activar deportista',
        descripcion:     `¿Reactivar a ${d.nombres} ${d.apellidos}? Volverá a aparecer en las listas activas.`,
        textoConfirmar:  'Sí, activar',
      } satisfies ConfirmDialogData,
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.deportistaService.cambiarEstado(d.id, 1).subscribe({
        next: () => { this.snackbar.success('Deportista activado'); this.cargarDeportistas(this.currentFiltros); },
      });
    });
  }

  inactivar(d: Deportista): void {
    const ref = this.dialog.open(ConfirmDialog, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      data: {
        titulo:         'Inactivar deportista',
        descripcion:    `¿Inactivar a ${d.nombres} ${d.apellidos}? Seguirá en el sistema pero no aparecerá en las listas activas.`,
        textoConfirmar: 'Sí, inactivar',
      } satisfies ConfirmDialogData,
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.deportistaService.cambiarEstado(d.id, 2).subscribe({
        next: () => { this.snackbar.success('Deportista inactivado'); this.cargarDeportistas(this.currentFiltros); },
      });
    });
  }

  abrirRetiro(d: Deportista): void {
    this.deportistaSeleccionado.set(d);
    this.retiroForm.reset();
    this.retiroDialogRef = this.dialog.open(this.retiroDialogTpl, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '448px',
      maxWidth:      '95vw',
    });
  }

  confirmarRetiro(): void {
    if (this.retiroForm.invalid || this.procesando()) return;
    const d      = this.deportistaSeleccionado();
    const motivo = this.retiroForm.getRawValue().motivo ?? '';
    if (!d) return;

    this.procesando.set(true);
    this.deportistaService.cambiarEstado(d.id, 3, motivo).subscribe({
      next: () => {
        this.procesando.set(false);
        this.retiroDialogRef?.close();
        this.snackbar.success(`${d.nombres} ${d.apellidos} fue retirado`);
        this.cargarDeportistas(this.currentFiltros);
      },
      error: () => this.procesando.set(false),
    });
  }

  cerrarRetiro(): void {
    this.retiroDialogRef?.close();
  }
}
