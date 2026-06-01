import { Component, ChangeDetectionStrategy, inject, OnInit, signal } from '@angular/core';
import { MaterialModule } from '../../../../material.module';
import { CumpleanosService, Cumpleanos, CumpleanosFiltros } from '../../services/cumpleanos.service';
import { GruposSedesService } from '../../services/grupos-sedes.service';
import { FiltrosCumpleanos } from '../../../shared/components/filtros-cumpleanos/filtros-cumpleanos';

@Component({
  selector: 'app-cumpleanos',
  standalone: true,
  imports: [MaterialModule, FiltrosCumpleanos],
  templateUrl: './cumpleanos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CumpleanosComponent implements OnInit {
  private readonly cumpleanosService = inject(CumpleanosService);
  private readonly sedesService      = inject(GruposSedesService);

  readonly loading    = signal(false);
  readonly cumpleanos = signal<Cumpleanos[]>([]);
  readonly sedes      = signal<{ id: number; nombre: string }[]>([]);

  private currentFiltros: CumpleanosFiltros = { estadoFiltro: 'activos' };

  ngOnInit(): void {
    this.cargarSedes();
    this.cargarCumpleanos(this.currentFiltros);
  }

  private cargarSedes(): void {
    this.sedesService.getSedes(false).subscribe({
      next: data => this.sedes.set(data),
    });
  }

  private cargarCumpleanos(filtros: CumpleanosFiltros): void {
    this.loading.set(true);
    this.cumpleanosService.getCumpleanos(filtros).subscribe({
      next:  data => { this.cumpleanos.set(data); this.loading.set(false); },
      error: ()   => this.loading.set(false),
    });
  }

  onFiltrar(filtros: CumpleanosFiltros): void {
    this.currentFiltros = filtros;
    this.cargarCumpleanos(filtros);
  }

  // ── Helpers de presentación ───────────────────────────────────

  etiquetaDias(dias: number): string {
    if (dias === 0) return '¡Hoy!';
    if (dias === 1) return 'Mañana';
    return `En ${dias} días`;
  }

  clasePill(dias: number): string {
    if (dias === 0) return 'bg-emerald-500 text-white shadow-app';
    if (dias <= 7)  return 'bg-gradient-theme text-white shadow-app';
    return 'bg-surface-3 text-app border border-app';
  }

  claseCard(dias: number): string {
    if (dias <= 7) return 'border-theme card-glow-border';
    return 'border-app hover:border-theme hover:-translate-y-0.5 hover:shadow-app';
  }

  claseNombre(dias: number): string {
    return dias <= 7 ? 'text-theme-light' : 'text-app';
  }
}
