import {
  Component, OnInit, signal, computed, WritableSignal,
} from '@angular/core';
import { ActivatedRoute, Router }              from '@angular/router';
import { DecimalPipe }                         from '@angular/common';
import { CarnetService, CarnetDashboard, CarnetDia } from '../../../services/carnet.service';

@Component({
  selector:    'app-carnet-dashboard',
  standalone:  true,
  imports:     [DecimalPipe],
  templateUrl: './carnet-dashboard.component.html',
  styleUrls:   ['./carnet-dashboard.component.css'],
})
export class CarnetDashboardComponent implements OnInit {

  constructor(
    private readonly route:     ActivatedRoute,
    private readonly router:    Router,
    private readonly carnetSvc: CarnetService,
  ) {}

  // ── Estado ────────────────────────────────────────────────────────────────
  readonly loading   = signal(true);
  readonly error     = signal('');
  readonly dashboard = signal<CarnetDashboard | null>(null);
  private token      = '';

  // Período
  mesSel  = signal(new Date().getMonth() + 1);
  anioSel = signal(new Date().getFullYear());

  // Carrusel de semanas
  readonly semanaIdx = signal(0);

  // Secciones acordeón
  readonly seccionAbierta = signal<string | null>('logros');

  // ── Valores animados (count-up) ───────────────────────────────────────────
  readonly rachaAnim       = signal(0);
  readonly pctAnim         = signal(0);
  readonly puntualidadAnim = signal(0);
  readonly insigniasAnim   = signal(0);

  // ── Listas ───────────────────────────────────────────────────────────────
  readonly MESES = [
    { v: 1, l: 'Enero' },   { v: 2,  l: 'Febrero' },  { v: 3,  l: 'Marzo' },
    { v: 4, l: 'Abril' },   { v: 5,  l: 'Mayo' },     { v: 6,  l: 'Junio' },
    { v: 7, l: 'Julio' },   { v: 8,  l: 'Agosto' },   { v: 9,  l: 'Septiembre' },
    { v: 10,l: 'Octubre' }, { v: 11, l: 'Noviembre' }, { v: 12, l: 'Diciembre' },
  ];
  readonly ANIOS = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i);

  // ── Semanas (solo días con registro) ─────────────────────────────────────

  /**
   * Agrupa los días del mes en semanas Mon→Dom,
   * descartando días sin registro ('sin_clase') y semanas vacías.
   */
  readonly semanas = computed<CarnetDia[][]>(() => {
    const d = this.dashboard();
    if (!d?.historialMes?.length) return [];

    const dias = d.historialMes;
    const semanasRaw: (CarnetDia | null)[][] = [];
    let semana: (CarnetDia | null)[] = [];

    // Offset inicial para que empiece en Lunes
    const primerDow = dias[0].diaSemana; // 0=Dom, 1=Lun…
    const offset    = primerDow === 0 ? 6 : primerDow - 1;
    for (let i = 0; i < offset; i++) semana.push(null);

    for (const dia of dias) {
      semana.push(dia);
      if (dia.diaSemana === 0) { // Domingo → fin de semana
        semanasRaw.push(semana);
        semana = [];
      }
    }
    if (semana.length) {
      while (semana.length < 7) semana.push(null);
      semanasRaw.push(semana);
    }

    // Solo días con asistencia real; descartar semanas vacías
    return semanasRaw
      .map(s => s.filter((c): c is CarnetDia => c !== null && c.estado !== 'sin_clase'))
      .filter(s => s.length > 0);
  });

  readonly semanaTotal = computed(() => this.semanas().length);

  /**
   * Etiqueta de la semana actual en el carrusel:
   * "Semana 1" / "Semana 2" / "Semana pasada" / "Esta semana"
   */
  readonly semanaLabel = computed(() => {
    const semanas = this.semanas();
    const idx     = this.semanaIdx();
    const hoy     = new Date();
    const mes     = this.mesSel();
    const anio    = this.anioSel();

    if (!semanas[idx]?.length) return `Semana ${idx + 1}`;

    // Fuera del mes actual → solo numeración
    if (hoy.getMonth() + 1 !== mes || hoy.getFullYear() !== anio) {
      return `Semana ${idx + 1}`;
    }

    const diaHoy = hoy.getDate();

    // Encuentra qué semana contiene el día de hoy (o la más cercana pasada)
    let thisIdx = semanas.findIndex(s => {
      const max = s.at(-1)!.numDia;
      const min = s[0].numDia;
      return diaHoy >= min && diaHoy <= max;
    });
    if (thisIdx === -1) thisIdx = semanas.length - 1; // Hoy después del último registro

    if (idx === thisIdx)     return 'Esta semana';
    if (idx === thisIdx - 1) return 'Semana pasada';
    return `Semana ${idx + 1}`;
  });

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    if (!this.token || !/^[a-f0-9]{32}$/.test(this.token)) {
      this.router.navigate(['/carnet']);
      return;
    }
    this.cargar();
  }

  // ── Carga ─────────────────────────────────────────────────────────────────

  cargar(): void {
    this.loading.set(true);
    this.error.set('');
    this.carnetSvc.getDashboard(this.token, this.mesSel(), this.anioSel()).subscribe({
      next: data => {
        this.dashboard.set(data);
        this.loading.set(false);
        this.irSemanaHoy();
        // Count-up animations con pequeño delay para dar tiempo al render
        setTimeout(() => this.animarStats(data.stats), 120);
      },
      error: () => {
        this.error.set('No se pudo cargar la información. Verifica el enlace.');
        this.loading.set(false);
      },
    });
  }

  // ── Count-up animation ────────────────────────────────────────────────────

  private animarStats(stats: {
    rachaActual: number; pctAsistenciaMes: number;
    pctPuntualidadMes: number; totalInsignias: number;
  }): void {
    this.contarHasta(stats.rachaActual,        this.rachaAnim,       900);
    this.contarHasta(stats.pctAsistenciaMes,   this.pctAnim,         1100);
    this.contarHasta(stats.pctPuntualidadMes,  this.puntualidadAnim, 1050);
    this.contarHasta(stats.totalInsignias,     this.insigniasAnim,   700);
  }

  private contarHasta(target: number, ref: WritableSignal<number>, dur = 800): void {
    if (target === 0) { ref.set(0); return; }
    ref.set(0);
    const start = performance.now();
    const step  = (now: number) => {
      const t    = Math.min((now - start) / dur, 1);
      const ease = 1 - Math.pow(1 - t, 3); // cubic ease-out
      ref.set(Math.round(ease * target));
      if (t < 1) requestAnimationFrame(step);
      else ref.set(target);
    };
    requestAnimationFrame(step);
  }

  // ── Período ───────────────────────────────────────────────────────────────

  mesPrevio(): void {
    let m = this.mesSel() - 1, a = this.anioSel();
    if (m < 1) { m = 12; a--; }
    if (a < 2020) return;
    this.mesSel.set(m); this.anioSel.set(a); this.cargar();
  }

  mesSiguiente(): void {
    let m = this.mesSel() + 1, a = this.anioSel();
    if (m > 12) { m = 1; a++; }
    const hoy = new Date();
    if (a > hoy.getFullYear() || (a === hoy.getFullYear() && m > hoy.getMonth() + 1)) return;
    this.mesSel.set(m); this.anioSel.set(a); this.cargar();
  }

  get esMesFuturo(): boolean {
    const hoy = new Date();
    return this.anioSel() > hoy.getFullYear() ||
      (this.anioSel() === hoy.getFullYear() && this.mesSel() >= hoy.getMonth() + 1);
  }

  // ── Carrusel ──────────────────────────────────────────────────────────────

  irSemanaHoy(): void {
    const hoy  = new Date();
    const mes  = this.mesSel();
    const anio = this.anioSel();

    if (hoy.getMonth() + 1 === mes && hoy.getFullYear() === anio) {
      const diaHoy = hoy.getDate();
      const idx    = this.semanas().findIndex(s =>
        s.some(d => d.numDia >= diaHoy - 6 && d.numDia <= diaHoy));
      this.semanaIdx.set(Math.max(0, idx === -1 ? this.semanas().length - 1 : idx));
    } else if (new Date(anio, mes - 1) < new Date(hoy.getFullYear(), hoy.getMonth())) {
      this.semanaIdx.set(Math.max(0, this.semanas().length - 1));
    } else {
      this.semanaIdx.set(0);
    }
  }

  semanaAnterior():   void { this.semanaIdx.update(i => Math.max(0, i - 1)); }
  semanaSiguiente():  void { this.semanaIdx.update(i => Math.min(this.semanaTotal() - 1, i + 1)); }

  // ── Acordeón ──────────────────────────────────────────────────────────────

  toggleSeccion(s: string): void { this.seccionAbierta.update(v => v === s ? null : s); }

  // ── Helpers visuales ─────────────────────────────────────────────────────

  estadoClase(estado: string): string {
    const m: Record<string, string> = {
      asistio: 'e-asistio', falto: 'e-falto', tarde: 'e-tarde',
      excusa: 'e-excusa', cancelado: 'e-cancelado',
    };
    return m[estado] ?? '';
  }

  estadoIcono(estado: string): string {
    const m: Record<string, string> = {
      asistio: '✓', falto: '✕', tarde: '⏱', excusa: 'E', cancelado: '–',
    };
    return m[estado] ?? '·';
  }

  mensualidadClase(estado: string): string {
    const m: Record<string, string> = {
      pagado: 'mens-ok', parcial: 'mens-parcial',
      pendiente: 'mens-pendiente', sin_info: 'mens-sininfo',
    };
    return m[estado] ?? 'mens-sininfo';
  }

  mensualidadLabel(estado: string): string {
    const m: Record<string, string> = {
      pagado: '✓ Al día', parcial: '⚠ Pago parcial',
      pendiente: '✕ Pendiente', sin_info: '– Sin información',
    };
    return m[estado] ?? '– Sin información';
  }

  trackNombre = (_: number, l: { nombre: string }) => l.nombre;
  volver()    { this.router.navigate(['/carnet']); }

  /**
   * Reinicia la animación del ícono dentro de la card clicada / hovered.
   * Fuerza reflow para que el browser lo trate como animación nueva.
   */
  bounce(event: Event): void {
    const card = event.currentTarget as HTMLElement;
    const ico  = card.querySelector('.stat-ico') as HTMLElement | null;
    if (!ico) return;
    ico.classList.remove('tap-anim');
    // Lectura que fuerza reflow para que el browser reinicie la animación CSS.
    const reflow = ico.offsetWidth;
    if (reflow >= 0) ico.classList.add('tap-anim');
  }

  /**
   * Logros de mensualidad calculados con datos actuales.
   * Umbral "pago puntual" = días 1-10 del mes (parametrizable desde backend; hardcoded = 10).
   */
  readonly logrosMensualidad = computed(() => {
    const d    = this.dashboard();
    const mens = d?.mensualidad;

    // ¿Pagó dentro de los primeros 10 días del mes seleccionado?
    const UMBRAL_DIA = 10;
    const alDia = (() => {
      if (mens?.estado !== 'pagado' || !mens?.fechaPago) return false;
      const dia = Number.parseInt(mens.fechaPago.split('-')[2], 10);
      return !Number.isNaN(dia) && dia <= UMBRAL_DIA;
    })();

    return [
      {
        nombre:     'Mensualidad al día',
        descripcion:`Pagó antes del día ${UMBRAL_DIA} del mes`,
        icono:      '📅',
        meta:       1, progreso: alDia ? 1 : 0,
        completado: alDia,
      },
      {
        nombre:     'Semestre Impecable',
        descripcion:'6 meses de pago puntual',
        icono:      '🌟',
        // progreso fijo en 0 hasta que el backend exponga el historial de pagos.
        meta:       6, progreso: 0,
        completado: false,
      },
      {
        nombre:     'Año de Oro',
        descripcion:'12 meses de pago puntual',
        icono:      '🥇',
        // progreso fijo en 0 hasta que el backend exponga el historial de pagos.
        meta:       12, progreso: 0,
        completado: false,
      },
    ];
  });
}
