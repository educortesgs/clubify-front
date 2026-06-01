import {
  Component, ChangeDetectionStrategy, Input, OnChanges,
  SimpleChanges, computed, inject, signal,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../../../../material.module';
import {
  RegistroAsistenciaService,
  DeportistaRegistro,
  EstadoRegistro,
  RegistroFiltros,
  RegistroDeportistaPayload,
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
  gradient:     string;   // degradado de fondo cuando está seleccionado
  iconActivo:   string;   // color del ícono cuando está seleccionado
}

@Component({
  selector: 'app-deportistas-registro',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './deportistas-registro.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeportistasRegistroComponent implements OnChanges {
  private readonly service   = inject(RegistroAsistenciaService);
  private readonly snackbar  = inject(SnackbarService);

  // Filtros recibidos del padre — cuando cambian se recarga la lista.
  @Input() filtros: RegistroFiltros | null = null;

  // ── Estado ────────────────────────────────────────────────────
  readonly loading     = signal(false);
  readonly saving      = signal(false);
  readonly deportistas = signal<DeportistaRegistro[]>([]);
  readonly busqueda    = signal('');

  /** Snapshot del estado guardado en backend — base para detectar cambios pendientes. */
  private readonly snapshot = signal<Map<number, EstadoRegistro>>(new Map());

  // ── Configuración de estados ──────────────────────────────────
  readonly ESTADOS: EstadoConfig[] = [
    { key: 1, label: 'Asistió',   labelMasivo: 'Asistieron',        icon: 'check_circle', bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-400', gradient: 'bg-gradient-to-br from-emerald-500/35 to-emerald-500/5', iconActivo: '!text-emerald-600' },
    { key: 2, label: 'Faltó',     labelMasivo: 'Faltaron',          icon: 'cancel',       bg: 'bg-red-500/20',     border: 'border-red-500/40',     text: 'text-red-400',     gradient: 'bg-gradient-to-br from-red-500/35 to-red-500/5',         iconActivo: '!text-red-600'     },
    { key: 3, label: 'Cancelado', labelMasivo: 'Entreno Cancelado', icon: 'event_busy',   bg: 'bg-blue-500/20',    border: 'border-blue-500/40',    text: 'text-blue-400',    gradient: 'bg-gradient-to-br from-blue-500/35 to-blue-500/5',       iconActivo: '!text-blue-600'    },
    { key: 4, label: 'Excusa',                                       icon: 'healing',      bg: 'bg-violet-500/20',  border: 'border-violet-500/40',  text: 'text-violet-400',  gradient: 'bg-gradient-to-br from-violet-500/35 to-violet-500/5',   iconActivo: '!text-violet-600'  },
    { key: 5, label: 'Tarde',                                        icon: 'schedule',     bg: 'bg-amber-500/20',   border: 'border-amber-500/40',   text: 'text-amber-400',   gradient: 'bg-gradient-to-br from-amber-500/35 to-amber-500/5',     iconActivo: '!text-amber-600'   },
  ];

  /** Solo Asistió (1), Faltó (2) y Cancelado (3) se aplican masivamente. */
  readonly ESTADOS_MASIVOS: EstadoConfig[] = this.ESTADOS.filter(
    e => e.key !== 4 && e.key !== 5,
  );

  // ── Computed ──────────────────────────────────────────────────

  readonly resumen = computed<Record<number, number>>(() => {
    const lista = this.deportistas();
    const r: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    lista.forEach(d => { if (d.estado != null) r[d.estado] = (r[d.estado] ?? 0) + 1; });
    return r;
  });

  readonly deportistasFiltrados = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    const lista = this.deportistas();
    return q
      ? lista.filter(d => `${d.nombres} ${d.apellidos}`.toLowerCase().includes(q))
      : lista;
  });

  /** Hay al menos un deportista con un estado diferente al guardado en backend. */
  readonly cambiosPendientes = computed(() => {
    const snap = this.snapshot();
    const lista = this.deportistas();
    if (!lista.length) return false;
    return lista.some(d => snap.get(d.id) !== d.estado);
  });

  // ── Ciclo de vida ─────────────────────────────────────────────

  ngOnChanges(changes: SimpleChanges): void {
    // Deportistas requiere un grupo concreto — ignora "Todos los grupos" (null).
    if (changes['filtros'] && this.filtros?.grupoId != null) {
      this.cargar();
    } else if (changes['filtros'] && this.filtros?.grupoId == null) {
      this.deportistas.set([]);
    }
  }

  // ── Métodos ───────────────────────────────────────────────────

  cargar(): void {
    this.loading.set(true);
    this.service.getDeportistas(this.filtros!.grupoId!, this.filtros!.fecha).subscribe({
      next:  data => {
        this.deportistas.set(data);
        // Snapshot = estado tal cual viene del backend → todavía sin cambios pendientes
        this.snapshot.set(new Map(data.map(d => [d.id, d.estado])));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Envía el batch completo de asistencia al backend. */
  guardar(): void {
    if (!this.filtros || this.saving() || !this.cambiosPendientes()) return;
    const registros: RegistroDeportistaPayload[] = this.deportistas().map(d => ({
      deportistaId: d.id,
      estado:       d.estado,
    }));
    this.saving.set(true);
    this.service.guardarAsistenciaDeportistas(this.filtros.grupoId!, this.filtros.fecha, registros).subscribe({
      next: () => {
        this.saving.set(false);
        // Sincroniza snapshot con el estado actual → cambiosPendientes vuelve a false
        this.snapshot.set(new Map(this.deportistas().map(d => [d.id, d.estado])));
        this.snackbar.success('Asistencia registrada correctamente');
      },
      error: () => this.saving.set(false),
    });
  }

  marcar(id: number, estado: number): void {
    this.deportistas.update(lista =>
      lista.map(d =>
        d.id === id
          ? { ...d, estado: (d.estado === estado ? null : estado) as EstadoRegistro }
          : d
      )
    );
  }

  marcarTodos(estado: number): void {
    this.deportistas.update(lista =>
      lista.map(d => ({ ...d, estado: estado as EstadoRegistro }))
    );
  }

  onBusqueda(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  // ── Helpers de presentación ───────────────────────────────────

  /**
   * Clases del botón de estado por fila.
   * - Seleccionado: degradado del color + sombra (protagonista).
   * - Otro seleccionado en la fila: se achica y atenúa para dar protagonismo al elegido.
   * - Ninguno seleccionado: estado neutro.
   */
  claseBtn(d: DeportistaRegistro, key: number): string {
    const seleccionado = d.estado === key;
    const hayOtroActivo = d.estado != null && !seleccionado;

    if (seleccionado) {
      const e = this.ESTADOS.find(s => s.key === key)!;
      return `${e.gradient} shadow-app scale-100 hover:scale-105`;
    }
    if (hayOtroActivo) {
      return 'bg-surface-3/30 hover:bg-surface-3/60 scale-90 opacity-45 hover:opacity-100 hover:scale-100';
    }
    return 'bg-surface-3/30 hover:bg-surface-3/60 scale-100 hover:scale-105';
  }

  /** Color del ícono del botón de estado según selección. */
  claseIcono(d: DeportistaRegistro, key: number): string {
    if (d.estado !== key) return '!text-app-3/40';
    return this.ESTADOS.find(s => s.key === key)!.iconActivo;
  }

  /** Clases del botón masivo mobile. */
  claseBtnMasivo(key: number): string {
    const e = this.ESTADOS.find(s => s.key === key)!;
    return `${e.gradient} hover:scale-105`;
  }

  /**
   * Primera celda de la fila en mobile: borde izquierdo ámbar solo cuando debe mensualidad.
   * Si está al día, se muestra sin indicador para no sobrecargar visualmente.
   */
  claseCeldaNombreMobile(alDia: boolean): string {
    const base = 'sticky left-0 z-10 bg-surface-2 transition-colors px-4 py-3.5 min-w-[150px] overflow-hidden';
    return alDia ? base : `${base} mensualidad-pendiente-cell`;
  }
}
