import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { MaterialModule } from '../../../../material.module';
import { RegistroAsistenciaService, GrupoOpcion, RegistroFiltros } from '../../services/registro-asistencia.service';
import { FiltrosRegistroComponent }    from './filtros-registro/filtros-registro';
import { DeportistasRegistroComponent } from './deportistas-registro/deportistas-registro';
import { ProfesoresRegistroComponent }  from './profesores-registro/profesores-registro';

@Component({
  selector: 'app-registro-asistencia',
  standalone: true,
  imports: [
    MaterialModule,
    FiltrosRegistroComponent,
    DeportistasRegistroComponent,
    ProfesoresRegistroComponent,
  ],
  templateUrl: './registro-asistencia.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistroAsistenciaComponent implements OnInit {
  private readonly service = inject(RegistroAsistenciaService);

  // Grupos para el selector de filtros
  readonly grupos = signal<GrupoOpcion[]>([]);

  // Filtros activos emitidos por FiltrosRegistroComponent → se pasan a los tabs
  readonly filtros = signal<RegistroFiltros | null>(null);

  /** Índice del tab activo: 0 = Deportistas · 1 = Maestros */
  readonly tabActivo = signal(0);

  ngOnInit(): void {
    // Carga los grupos del club para poblar el selector de filtros.
    this.service.getGrupos().subscribe({
      next: data => this.grupos.set(data),
    });
  }

  onFiltrar(filtros: RegistroFiltros): void {
    this.filtros.set(filtros);
  }
}
