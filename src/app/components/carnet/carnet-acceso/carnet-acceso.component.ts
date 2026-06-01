import { Component, signal, OnDestroy, OnInit } from '@angular/core';
import { Router }                                from '@angular/router';
import { FormsModule }                           from '@angular/forms';
import { HttpErrorResponse }                     from '@angular/common/http';
import { CarnetService }                         from '../../../services/carnet.service';

@Component({
  selector:    'app-carnet-acceso',
  standalone:  true,
  imports:     [FormsModule],
  templateUrl: './carnet-acceso.component.html',
  styleUrls:   ['./carnet-acceso.component.css'],
})
export class CarnetAccesoComponent implements OnInit, OnDestroy {

  constructor(
    private readonly carnetSvc: CarnetService,
    private readonly router:    Router,
  ) {}

  // ── Formulario ─────────────────────────────────────────────────────────────
  documento = '';
  dia:  number | null = null;
  mes:  number | null = null;

  readonly dias  = Array.from({ length: 31 }, (_, i) => i + 1);
  readonly meses = [
    { v: 1,  l: 'Enero' },   { v: 2,  l: 'Febrero' },  { v: 3,  l: 'Marzo' },
    { v: 4,  l: 'Abril' },   { v: 5,  l: 'Mayo' },     { v: 6,  l: 'Junio' },
    { v: 7,  l: 'Julio' },   { v: 8,  l: 'Agosto' },   { v: 9,  l: 'Septiembre' },
    { v: 10, l: 'Octubre' }, { v: 11, l: 'Noviembre' },{ v: 12, l: 'Diciembre' },
  ];

  // ── Estado de la UI ────────────────────────────────────────────────────────
  readonly loading = signal(false);
  readonly error   = signal('');
  readonly success = signal(false);

  // ── Slideshow del fondo ────────────────────────────────────────────────────
  // Mismas imágenes rotatorias que usa el login
  readonly mobileImages = [
    '/img/gym-bg-mobile.png',
    '/img/karate-bg-mobile.png',
    '/img/pool-bg-mobile.png',
    '/img/skating-bg-mobile.png',
  ];
  readonly desktopImages = [
    '/img/gym-bg-desktop.png',
    '/img/karate-bg-desktop.png',
    '/img/pool-bg-desktop.png',
    '/img/skating-bg-desktop.png',
  ];
  readonly currentBgIndex = signal(0);
  private bgInterval!: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.bgInterval = setInterval(() => {
      this.currentBgIndex.update(i => (i + 1) % this.mobileImages.length);
    }, 5000);
  }

  ngOnDestroy(): void {
    clearInterval(this.bgInterval);
  }

  // ── Acciones ───────────────────────────────────────────────────────────────

  get puedeEnviar(): boolean {
    return !!this.documento.trim() && this.dia !== null && this.mes !== null;
  }

  submit(): void {
    if (!this.puedeEnviar || this.loading()) return;
    this.error.set('');
    this.loading.set(true);

    this.carnetSvc.acceder({
      documento: this.documento.trim(),
      dia:       this.dia!,
      mes:       this.mes!,
    }).subscribe({
      next: ({ token }) => {
        this.success.set(true);
        setTimeout(() => this.router.navigate(['/carnet', token]), 800);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const data = err.error ?? {};

        if (data.bloquear) {
          this.error.set(data.error ?? 'Has superado el número máximo de intentos.');
          setTimeout(() => this.router.navigate(['/home']), 3000);
          return;
        }
        this.error.set(data.error ?? 'Los datos ingresados no son correctos.');
      },
    });
  }
}
