import { Component, ChangeDetectionStrategy, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MaterialModule } from '../../../../material.module';
import {
  AsistenciaService,
  EstadoAsistencia,
  HistorialAsistencia,
} from '../../services/asistencia.service';
import { RegistroAsistenciaService } from '../../services/registro-asistencia.service';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../../environments/environment';
import { FiltrosAsistenciaBottomSheet } from './filtros-asistencia-bottom-sheet/filtros-asistencia-bottom-sheet';

interface Tab {
  index:    number;
  label:    string;
  icon:     string;
  disabled: boolean;
}

@Component({
  selector: 'app-asistencia',
  standalone: true,
  imports: [MaterialModule, FormsModule, ReactiveFormsModule],
  templateUrl: './asistencia.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Asistencia implements OnInit {

  private readonly asistenciaService  = inject(AsistenciaService);
  private readonly registroService    = inject(RegistroAsistenciaService);
  private readonly fb                 = inject(FormBuilder);
  private readonly bottomSheet        = inject(MatBottomSheet);
  private readonly auth               = inject(AuthService);
  private readonly http               = inject(HttpClient);

  // ── Estado ────────────────────────────────────────────────────
  readonly loading   = signal(false);
  readonly historial = signal<HistorialAsistencia | null>(null);
  readonly busqueda  = signal('');
  readonly tabActivo = signal(0);
  readonly sedes     = signal<{ id: number; nombre: string }[]>([]);
  readonly grupos    = signal<{ id: number; nombre: string }[]>([]);

  // ── Leyenda de estados ────────────────────────────────────────
  readonly leyenda = [
    { icono: 'check',      label: 'Asistió',     bg: 'bg-emerald-500/15', color: 'text-emerald-400' },
    { icono: 'close',      label: 'Faltó',       bg: 'bg-red-500/15',     color: 'text-red-400'     },
    { icono: 'healing',    label: 'Excusa',       bg: 'bg-violet-500/15',  color: 'text-violet-400'  },
    { icono: 'event_busy', label: 'Cancelado',   bg: 'bg-blue-500/15',    color: 'text-blue-400'    },
    { icono: 'schedule',   label: 'Tarde',       bg: 'bg-amber-500/15',   color: 'text-amber-400'   },
  ];

  readonly tabs: Tab[] = [
    { index: 0, label: 'Deportistas', icon: 'group',  disabled: false },
    { index: 1, label: 'Profesores',  icon: 'sports', disabled: true  },
  ];

  readonly meses = [
    { value: 1,  label: 'Enero'      }, { value: 2,  label: 'Febrero'   },
    { value: 3,  label: 'Marzo'      }, { value: 4,  label: 'Abril'     },
    { value: 5,  label: 'Mayo'       }, { value: 6,  label: 'Junio'     },
    { value: 7,  label: 'Julio'      }, { value: 8,  label: 'Agosto'    },
    { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre'   },
    { value: 11, label: 'Noviembre'  }, { value: 12, label: 'Diciembre' },
  ];

  readonly anios = [new Date().getFullYear() - 1, new Date().getFullYear()];

  filtroForm: FormGroup = this.fb.group({
    mes:     [new Date().getMonth() + 1],
    anio:    [new Date().getFullYear()],
    sedeId:  [null],
    grupoId: [null],
  });

  // ── Computed ──────────────────────────────────────────────────
  readonly clases = computed(() => this.historial()?.clases ?? []);

  readonly deportistasFiltrados = computed(() => {
    const data = this.historial();
    const q    = this.busqueda().toLowerCase().trim();
    if (!data) return [];
    if (!q)    return data.deportistas;
    return data.deportistas.filter(d =>
      `${d.apellidos} ${d.nombres}`.toLowerCase().includes(q)
    );
  });

  // ── Ciclo de vida ─────────────────────────────────────────────
  ngOnInit(): void {
    this.cargarSedes();
    this.cargarGrupos();
    this.filtroForm.valueChanges.subscribe(() => this.cargar());
    this.cargar();
  }

  // ── Métodos ───────────────────────────────────────────────────

  cargarSedes(): void {
    const clubId = this.auth.getUuid();
    this.http
      .get<{ id: number; nombre: string }[]>(`${environment.apiUrl}/clubes/${clubId}/sedes`)
      .subscribe({ next: data => this.sedes.set(data) });
  }

  cargarGrupos(): void {
    this.registroService.getGrupos().subscribe({
      next: data => this.grupos.set(data),
    });
  }

  cargar(): void {
    this.loading.set(true);
    const { mes, anio, sedeId, grupoId } = this.filtroForm.value;
    this.asistenciaService.getHistorial({ mes, anio, sedeId, grupoId }).subscribe({
      next:  data => {
        console.log('[Asistencia] clases:', data.clases, 'deportistas:', data.deportistas);
        this.historial.set(data);
        this.loading.set(false);
      },
      error: ()   =>   this.loading.set(false),
    });
  }

  onBusqueda(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  getMesLabel(): string {
    return this.meses.find(m => m.value === this.filtroForm.get('mes')?.value)?.label ?? '';
  }

  abrirFiltros(): void {
    this.bottomSheet.open(FiltrosAsistenciaBottomSheet, {
      data:       { form: this.filtroForm, meses: this.meses, anios: this.anios },
      panelClass: 'bottom-sheet-theme',
    });
  }

  asistenciaDashArray(porcentaje: number): string {
    return `${(porcentaje / 100) * 238.76} 238.76`;
  }

  // ── Helpers de presentación ───────────────────────────────────

  iconoEstado(estado: EstadoAsistencia | undefined): string {
    switch (estado) {
      case 'asistio':         return 'check';
      case 'falta':           return 'close';
      case 'incapacidad':     return 'healing';
      case 'cancela_entreno': return 'event_busy';
      case 'tarde':           return 'schedule';
      default:                return 'remove';
    }
  }

  colorIconoEstado(estado: EstadoAsistencia | undefined): string {
    switch (estado) {
      case 'asistio':         return 'text-emerald-400';
      case 'falta':           return 'text-red-400';
      case 'incapacidad':     return 'text-violet-400';
      case 'cancela_entreno': return 'text-blue-400';
      case 'tarde':           return 'text-amber-400';
      default:                return 'text-app-3';
    }
  }

  claseCelda(estado: EstadoAsistencia | undefined): string {
    const base = 'inline-flex items-center justify-center w-7 h-7 rounded';
    switch (estado) {
      case 'asistio':         return `${base} bg-emerald-500/20 text-emerald-400`;
      case 'falta':           return `${base} bg-red-500/20 text-red-400`;
      case 'incapacidad':     return `${base} bg-violet-500/20 text-violet-400`;
      case 'cancela_entreno': return `${base} bg-blue-500/20 text-blue-400`;
      case 'tarde':           return `${base} bg-amber-500/20 text-amber-400`;
      default:                return `${base} text-app-3 font-bold text-xs`;
    }
  }

  claseCeldaMobile(estado: EstadoAsistencia | undefined): string {
    const base = 'w-8 h-8 rounded-xl flex items-center justify-center border';
    switch (estado) {
      case 'asistio':         return `${base} bg-emerald-500/20 border-emerald-500/30`;
      case 'falta':           return `${base} bg-red-500/20 border-red-500/30`;
      case 'incapacidad':     return `${base} bg-violet-500/20 border-violet-500/30`;
      case 'cancela_entreno': return `${base} bg-blue-500/20 border-blue-500/30`;
      case 'tarde':           return `${base} bg-amber-500/20 border-amber-500/30`;
      default:                return `${base} bg-surface-3 border-app`;
    }
  }

  claseFaltas(faltas: number): string {
    if (faltas === 0)  return 'text-emerald-400';
    if (faltas >= 4)   return 'text-red-400';
    return 'text-amber-400';
  }
}
