import { Component, ChangeDetectionStrategy, computed, inject, signal, TemplateRef, ViewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../material.module';
import { PeriodFilter, PeriodoFiltro } from '../../../shared/components/periodo-filtro/periodo-filtro';
import { DashboardData, DashboardService } from '../../services/dashboard.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CurrencyPipe, MaterialModule, PeriodoFiltro],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly dashboardService = inject(DashboardService);
  private readonly auth             = inject(AuthService);
  private readonly dialog           = inject(MatDialog);
  private readonly router           = inject(Router);

  @ViewChild('dialogPagoTpl')      private readonly dialogPagoTpl!:      TemplateRef<void>;
  @ViewChild('dialogAsistenciaTpl') private readonly dialogAsistenciaTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '480px',
    maxWidth:      '95vw',
    maxHeight:     '80vh',
  } as const;

  readonly loading      = signal(false);
  readonly dashData     = signal<DashboardData | null>(null);
  readonly filtroActual = signal<PeriodFilter>({
    anio:   new Date().getFullYear(),
    mes:    new Date().getMonth() + 1,
    sedeId: null,
  });

  readonly isAdmin = computed(() => this.auth.isAdmin());

  // ── Computed para evitar optional chaining anidado en el template ──

  readonly asistenciaPct   = computed(() => this.dashData()?.asistencia.porcentajeMensual ?? 0);
  readonly asistenciaVar   = computed(() => this.dashData()?.asistencia.variacionVsPeriodoAnterior ?? null);
  readonly asistidosSem    = computed(() => this.dashData()?.deportistasAsistidosSemana ?? 0);

  readonly totalPagoPend   = computed(() => this.dashData()?.alertasPago.total ?? 0);
  readonly totalAsistPend  = computed(() => this.dashData()?.alertasAsistencia.total ?? 0);
  readonly listaPago        = computed(() => this.dashData()?.alertasPago.deportistas ?? []);
  readonly listaAsistencia  = computed(() => this.dashData()?.alertasAsistencia.deportistas ?? []);

  readonly ingresos         = computed(() => this.dashData()?.financiero.ingresos ?? 0);
  readonly gastos           = computed(() => this.dashData()?.financiero.gastos ?? 0);
  readonly balance          = computed(() => this.dashData()?.financiero.balance ?? 0);
  readonly varIngresos      = computed(() => this.dashData()?.financiero.variacionIngresos ?? null);
  readonly varGastos        = computed(() => this.dashData()?.financiero.variacionGastos ?? null);
  readonly varBalance       = computed(() => this.dashData()?.financiero.variacionBalance ?? null);

  readonly cDeportistas     = computed(() => this.dashData()?.conteos.deportistas ?? 0);
  readonly cGrupos          = computed(() => this.dashData()?.conteos.grupos ?? 0);
  readonly cSedes           = computed(() => this.dashData()?.conteos.sedes ?? 0);
  readonly desgloseSedes    = computed(() => this.dashData()?.desglosePorSede ?? []);

  readonly meses = [
    { value: 1,  label: 'Enero'      }, { value: 2,  label: 'Febrero'   },
    { value: 3,  label: 'Marzo'      }, { value: 4,  label: 'Abril'     },
    { value: 5,  label: 'Mayo'       }, { value: 6,  label: 'Junio'     },
    { value: 7,  label: 'Julio'      }, { value: 8,  label: 'Agosto'    },
    { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre'   },
    { value: 11, label: 'Noviembre'  }, { value: 12, label: 'Diciembre' },
  ];

  readonly mesLabel = computed(() =>
    this.meses.find(m => m.value === this.filtroActual().mes)?.label ?? ''
  );

  readonly accionesRapidas = [
    { label: 'Registrar Asistencia', icon: 'edit_calendar',     bgClass: 'bg-theme-faded',      iconColor: 'text-theme-light', route: '/registro-asistencia', adminOnly: false },
    { label: 'Registrar Pago',       icon: 'payments',          bgClass: 'bg-emerald-500/15',   iconColor: 'text-emerald-400', route: '/finanzas',            adminOnly: true  },
    { label: 'Nuevo Deportista',     icon: 'person_add',        bgClass: 'bg-blue-500/15',      iconColor: 'text-blue-400',    route: '/deportistas',         adminOnly: true  },
    { label: 'Gestionar Usuarios',   icon: 'manage_accounts',   bgClass: 'bg-amber-500/15',     iconColor: 'text-amber-400',   route: '/configuracion?tab=usuarios', adminOnly: true },
    { label: 'Nuevo Grupo',          icon: 'group_add',         bgClass: 'bg-pink-500/15',      iconColor: 'text-pink-400',    route: '/grupos-sedes',        adminOnly: true  },
    { label: 'Generar Reporte',      icon: 'assessment',        bgClass: 'bg-slate-500/15',     iconColor: 'text-slate-400',   route: null,                   adminOnly: false },
  ];

  readonly accionesFiltradas = computed(() =>
    this.accionesRapidas.filter(a => !a.adminOnly || this.isAdmin())
  );

  // ── Handlers ─────────────────────────────────────────────────────

  onFiltroChange(filtro: PeriodFilter): void {
    this.filtroActual.set(filtro);
    this.loading.set(true);
    this.dashboardService.getDashboard(filtro).subscribe({
      next:  data => { this.dashData.set(data); this.loading.set(false); },
      error: ()   => this.loading.set(false),
    });
  }

  verAlertasPago(): void {
    this.dialogRef = this.dialog.open(this.dialogPagoTpl, this.DIALOG_CONFIG);
  }

  verAlertasAsistencia(): void {
    this.dialogRef = this.dialog.open(this.dialogAsistenciaTpl, this.DIALOG_CONFIG);
  }

  cerrarDialog(): void {
    this.dialogRef?.close();
  }

  irA(route: string | null): void {
    if (route) this.router.navigateByUrl(route);
  }

  // ── Helpers ──────────────────────────────────────────────────────

  formatVariacion(v: number | null): string {
    if (v == null) return '—';
    const sign = v >= 0 ? '+' : '';
    return `${sign}${v.toFixed(1)}%`;
  }

  variacionClass(v: number | null): string {
    if (v == null) return 'bg-surface-3 text-app-2';
    return v >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400';
  }

  variacionIcon(v: number | null): string {
    if (v == null) return 'remove';
    return v >= 0 ? 'trending_up' : 'trending_down';
  }

  asistenciaDashArray(pct: number): string {
    return `${(pct / 100) * 238.76} 238.76`;
  }

  initials(nombres: string, apellidos: string): string {
    return `${nombres.charAt(0)}${apellidos.charAt(0)}`;
  }
}
