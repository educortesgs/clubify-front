import { Component, OnInit, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../material.module';
import { DeportistaDetalle } from '../../../../interfaces/deportista.interface';
import { DeportistaService } from '../../../services/deportista.service';

export interface DetalleDeportistaData {
  deportistaId: number;
}

@Component({
  selector: 'app-detalle-deportista',
  imports: [MaterialModule],
  templateUrl: './detalle-deportista.html',
})
export class DetalleDeportista implements OnInit {
  private readonly deportistaService = inject(DeportistaService);
  private readonly dialogRef         = inject(MatDialogRef<DetalleDeportista>);
  private readonly data: DetalleDeportistaData = inject(MAT_DIALOG_DATA);

  readonly loading    = signal(true);
  readonly deportista = signal<DeportistaDetalle | null>(null);

  ngOnInit(): void {
    this.deportistaService.getDeportistaById(this.data.deportistaId).subscribe({
      next:  (d) => { this.deportista.set(d); this.loading.set(false); },
      error: ()  => this.loading.set(false),
    });
  }

  formatFecha(fecha: string | null | undefined): string {
    if (!fecha) return '—';
    const d = new Date(fecha + 'T00:00:00');
    return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  cerrar(): void {
    this.dialogRef.close();
  }

  onEditar(): void {
    const d = this.deportista();
    if (d) this.dialogRef.close({ editar: d.id });
  }
}
