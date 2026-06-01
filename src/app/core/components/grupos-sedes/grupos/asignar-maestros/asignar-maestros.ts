import { Component, ChangeDetectionStrategy, inject, OnInit, signal, computed } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../../material.module';

import { SnackbarService } from '../../../../../shared/services/snackbar.service';
import { GruposSedesService, MaestroGrupo } from '../../../../services/grupos-sedes.service';

interface DialogData { grupoId: number; grupoNombre: string; }

@Component({
  selector: 'app-asignar-maestros',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './asignar-maestros.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsignarMaestrosDialog implements OnInit {
  private readonly service  = inject(GruposSedesService);
  private readonly snackbar = inject(SnackbarService);
  readonly dialogRef        = inject(MatDialogRef<AsignarMaestrosDialog>);
  readonly data             = inject<DialogData>(MAT_DIALOG_DATA);

  readonly loading       = signal(false);
  readonly saving        = signal(false);
  readonly busqueda      = signal('');
  readonly items         = signal<MaestroGrupo[]>([]);
  readonly seleccionados = signal<Set<number>>(new Set());

  readonly filtrados = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    if (!q) return this.items();
    return this.items().filter(m =>
      `${m.nombres} ${m.apellidos}`.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q)
    );
  });

  readonly totalSeleccionados = computed(() => this.seleccionados().size);

  ngOnInit(): void { this.cargar(); }

  private cargar(): void {
    this.loading.set(true);
    this.service.getMaestrosGrupo(this.data.grupoId).subscribe({
      next: items => {
        this.items.set(items);
        this.seleccionados.set(new Set(items.filter(i => i.asignado).map(i => i.id)));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  toggleItem(id: number, checked: boolean): void {
    const set = new Set(this.seleccionados());
    if (checked) set.add(id); else set.delete(id);
    this.seleccionados.set(set);
  }

  guardar(): void {
    if (this.saving()) return;
    const ids = [...this.seleccionados()];
    if (ids.length === 0) {
      this.snackbar.error('Debes asignar al menos un profesor al grupo');
      return;
    }
    this.saving.set(true);
    this.service.updateMaestrosGrupo(this.data.grupoId, ids).subscribe({
      next:  () => { this.saving.set(false); this.dialogRef.close(true); },
      error: () => this.saving.set(false),
    });
  }

  cerrar(): void { this.dialogRef.close(); }
}
