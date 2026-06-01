import { Component, ChangeDetectionStrategy, inject, OnInit, signal, computed } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../../material.module';
import { DeportistaGrupo, GruposSedesService } from '../../../../services/grupos-sedes.service';


interface DialogData { grupoId: number; grupoNombre: string; }

@Component({
  selector: 'app-asignar-deportistas',
  standalone: true,
  imports: [MaterialModule],
  templateUrl: './asignar-deportistas.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsignarDeportistasDialog implements OnInit {
  private readonly service = inject(GruposSedesService);
  readonly dialogRef       = inject(MatDialogRef<AsignarDeportistasDialog>);
  readonly data            = inject<DialogData>(MAT_DIALOG_DATA);

  readonly loading      = signal(false);
  readonly saving       = signal(false);
  readonly busqueda     = signal('');
  readonly items        = signal<DeportistaGrupo[]>([]);
  readonly seleccionados = signal<Set<number>>(new Set());

  readonly filtrados = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    if (!q) return this.items();
    return this.items().filter(d =>
      `${d.nombres} ${d.apellidos}`.toLowerCase().includes(q) ||
      d.documentoNumero.toLowerCase().includes(q)
    );
  });

  readonly totalSeleccionados = computed(() => this.seleccionados().size);

  ngOnInit(): void { this.cargar(); }

  private cargar(): void {
    this.loading.set(true);
    this.service.getDeportistasGrupo(this.data.grupoId).subscribe({
      next: items => {
        this.items.set(items);
        this.seleccionados.set(new Set(items.filter(i => i.asignado).map(i => i.id)));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  toggleItem(id: number, checked: boolean): void {
    const item = this.items().find(i => i.id === id);
    if (!item?.activo) return;
    const set = new Set(this.seleccionados());
    if (checked) set.add(id); else set.delete(id);
    this.seleccionados.set(set);
  }

  guardar(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.service.updateDeportistasGrupo(this.data.grupoId, [...this.seleccionados()]).subscribe({
      next:  () => { this.saving.set(false); this.dialogRef.close(true); },
      error: () => this.saving.set(false),
    });
  }

  cerrar(): void { this.dialogRef.close(); }
}
