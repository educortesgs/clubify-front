import {
  Component, ChangeDetectionStrategy, Input, OnChanges,
  SimpleChanges, computed, inject, signal,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../../../../material.module';
import {
  RegistroAsistenciaService,
  MaestroRegistro,
  EstadoRegistro,
  RegistroFiltros,
  RegistroProfesorPayload,
} from '../../../services/registro-asistencia.service';
import { SnackbarService } from '../../../../shared/services/snackbar.service';

interface EstadoConfig {
  key:          number;
  label:        string;
  labelMasivo?: string;
  icon:         string;
  bg:           string;
  border:       string;
  text:         string;
}

@Component({
  selector: 'app-profesores-registro',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './profesores-registro.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfesoresRegistroComponent implements OnChanges {
  private readonly service  = inject(RegistroAsistenciaService);
  private readonly snackbar = inject(SnackbarService);

  /** Filtros emitidos por el filtro compartido del padre (grupo + fecha). */
  @Input() filtros: RegistroFiltros | null = null;

  // ── Estado ────────────────────────────────────────────────────
  readonly loading  = signal(false);
  readonly saving   = signal(false);
  readonly maestros = signal<MaestroRegistro[]>([]);
  readonly busqueda = signal('');

  /** Snapshot del estado guardado en backend — base para detectar cambios pendientes. */
  private readonly snapshot = signal<Map<number, EstadoRegistro>>(new Map());

  // ── Configuración de estados (idéntica a deportistas) ─────────
  readonly ESTADOS: EstadoConfig[] = [
    { key: 1, label: 'Asistió',   labelMasivo: 'Asistieron',      icon: 'check_circle', bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-400' },
    { key: 2, label: 'Faltó',     labelMasivo: 'Faltaron',        icon: 'cancel',       bg: 'bg-red-500/20',     border: 'border-red-500/40',     text: 'text-red-400'     },
    { key: 3, label: 'Cancelado', labelMasivo: 'Clase Cancelada', icon: 'event_busy',   bg: 'bg-blue-500/20',    border: 'border-blue-500/40',    text: 'text-blue-400'    },
    { key: 4, label: 'Excusa',                                     icon: 'healing',      bg: 'bg-violet-500/20',  border: 'border-violet-500/40',  text: 'text-violet-400'  },
    { key: 5, label: 'Tarde',                                      icon: 'schedule',     bg: 'bg-amber-500/20',   border: 'border-amber-500/40',   text: 'text-amber-400'   },
  ];

  readonly ESTADOS_MASIVOS: EstadoConfig[] = this.ESTADOS.filter(
    e => e.key !== 4 && e.key !== 5,
  );

  // ── Computed ──────────────────────────────────────────────────

  readonly resumen = computed<Record<number, number>>(() => {
    const lista = this.maestros();
    const r: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    lista.forEach(m => { if (m.estado != null) r[m.estado] = (r[m.estado] ?? 0) + 1; });
    return r;
  });

  readonly maestrosFiltrados = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    const lista = this.maestros();
    return q
      ? lista.filter(m => `${m.nombres} ${m.apellidos}`.toLowerCase().includes(q))
      : lista;
  });

  /** Hay al menos un maestro con un estado diferente al guardado en backend. */
  readonly cambiosPendientes = computed(() => {
    const snap = this.snapshot();
    const lista = this.maestros();
    if (lista.length === 0) return false;
    return lista.some(m => snap.get(m.id) !== m.estado);
  });

  // ── Ciclo de vida ─────────────────────────────────────────────

  ngOnChanges(changes: SimpleChanges): void {
    // Reacciona a cualquier cambio de filtros (grupo o fecha).
    // grupoId null => "Todos los grupos" => carga todos los maestros del club.
    if (changes['filtros'] && this.filtros) {
      this.cargar();
    }
  }

  // ── Métodos ───────────────────────────────────────────────────

  cargar(): void {
    this.loading.set(true);
    const { grupoId, fecha } = this.filtros!;
    const obs$ = grupoId === null
      ? this.service.getMaestrosTodos(fecha)
      : this.service.getMaestros(grupoId, fecha);

    obs$.subscribe({
      next: data => {
        this.maestros.set(data);
        this.snapshot.set(new Map(data.map(m => [m.id, m.estado])));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /**
   * Guarda la asistencia del listado actual.
   * - grupoId != null → guarda para ese grupo específico.
   * - grupoId == null → "Todos los grupos": guarda para cada maestro sin filtro de grupo.
   */
  guardar(): void {
    if (!this.filtros || this.saving() || !this.cambiosPendientes()) return;

    const registros: RegistroProfesorPayload[] = this.maestros().map(m => ({
      usuarioId: m.id,
      estado:    m.estado,
    }));

    this.saving.set(true);

    const obs$ = this.filtros.grupoId === null
      ? this.service.guardarAsistenciaTodosProfesores(this.filtros.fecha, registros)
      : this.service.guardarAsistenciaProfesores(this.filtros.grupoId, this.filtros.fecha, registros);

    obs$.subscribe({
      next: () => {
        this.saving.set(false);
        this.snapshot.set(new Map(this.maestros().map(m => [m.id, m.estado])));
        this.snackbar.success('Asistencia registrada correctamente');
      },
      error: () => this.saving.set(false),
    });
  }

  marcar(id: number, estado: number): void {
    this.maestros.update(lista =>
      lista.map(m =>
        m.id === id
          ? { ...m, estado: (m.estado === estado ? null : estado) as EstadoRegistro }
          : m
      )
    );
  }

  marcarTodos(estado: number): void {
    this.maestros.update(lista =>
      lista.map(m => ({ ...m, estado: estado as EstadoRegistro }))
    );
  }

  onBusqueda(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  // ── Helpers de presentación ───────────────────────────────────

  claseBtn(m: MaestroRegistro, key: number): string {
    if (m.estado !== key) {
      return 'bg-surface-3/40 text-app-3/40 border border-app/20 hover:border-app/50 hover:text-app-3/60';
    }
    const e = this.ESTADOS.find(s => s.key === key)!;
    return `${e.bg} ${e.text} border ${e.border}`;
  }

  claseBtnMasivo(key: number): string {
    const e = this.ESTADOS.find(s => s.key === key)!;
    return `${e.bg} border ${e.border}`;
  }

  /** Celda nombre en mobile — sin borde de color por sede (diseño limpio). */
  claseCeldaNombreMobile(_m: MaestroRegistro): string {
    return 'sticky left-0 z-10 bg-surface-2 transition-colors px-4 py-3.5 min-w-[150px]';
  }

  /** Pill de sede en desktop — neutra, sin color por sede. */
  clasePillSede(_sede: string): string {
    return 'bg-surface-3/60 text-app-2 border border-app/40';
  }
}
