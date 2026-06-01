import {
  Component, OnInit, AfterViewInit, OnDestroy,
  PLATFORM_ID, inject, HostListener,
  ElementRef, ViewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';

/* ─── Datos estáticos ─────────────────────────────────────────── */

export interface PlanFeature { text: string; ok: boolean; }
export interface Plan {
  id: string; name: string; featured?: boolean;
  tagline: string; monthly: number; annual: number;
  cta: string; variant: 'primary' | 'outline';
  features: PlanFeature[];
}
export interface Faq { q: string; a: string; }

const PLANS: Plan[] = [
  {
    id: 'solo', name: 'Solo', variant: 'outline',
    tagline: 'Para entrenadores independientes con grupos pequeños.',
    monthly: 49000, annual: 470000,
    cta: 'Empezar como entrenador',
    features: [
      { text: 'Hasta 30 deportistas', ok: true },
      { text: '1 entrenador', ok: true },
      { text: '1 sede', ok: true },
      { text: 'Gestión básica + mensualidades', ok: true },
      { text: 'Comunicación con padres', ok: true },
      { text: 'Reportes avanzados', ok: false },
      { text: 'Multi-sede', ok: false },
    ],
  },
  {
    id: 'club', name: 'Club', featured: true, variant: 'primary',
    tagline: 'Para clubes en crecimiento que quieren profesionalizar su operación.',
    monthly: 129000, annual: 1238000,
    cta: 'Probar 14 días gratis',
    features: [
      { text: 'Hasta 200 deportistas', ok: true },
      { text: 'Hasta 5 entrenadores', ok: true },
      { text: 'Hasta 3 sedes', ok: true },
      { text: 'Todo lo del plan Solo', ok: true },
      { text: 'Sistema de medallas y niveles', ok: true },
      { text: 'Reportes financieros completos', ok: true },
      { text: 'Soporte prioritario', ok: true },
    ],
  },
  {
    id: 'pro', name: 'Pro', variant: 'outline',
    tagline: 'Para clubes grandes y federaciones con operaciones complejas.',
    monthly: 299000, annual: 2870000,
    cta: 'Hablar con ventas',
    features: [
      { text: 'Deportistas ilimitados', ok: true },
      { text: 'Entrenadores y sedes ilimitadas', ok: true },
      { text: 'Todo lo del plan Club', ok: true },
      { text: 'Certificados digitales personalizados', ok: true },
      { text: 'API y exportaciones avanzadas', ok: true },
      { text: 'Soporte dedicado por WhatsApp', ok: true },
      { text: 'Onboarding personalizado', ok: true },
    ],
  },
];

const FAQS: Faq[] = [
  {
    q: '¿Mi club es muy chiquito para Clubify?',
    a: 'No existe club muy chiquito. El plan Solo está pensado para entrenadores con grupos de 5 personas. La idea es que crezcas con la herramienta, no que la herramienta te apriete.',
  },
  {
    q: '¿Cómo cobro las mensualidades a través de la app?',
    a: 'Clubify se integra con pasarelas de pago colombianas (PSE, Wompi, Mercado Pago) para que tus deportistas paguen en línea. También puedes registrar pagos manuales en efectivo o transferencia.',
  },
  {
    q: '¿Solo sirve para clubes de patinaje?',
    a: 'Para nada. Clubify está diseñado sport-agnostic desde el día uno. Funciona para patinaje, fútbol, natación, taekwondo, gimnasia, tenis y cualquier deporte donde manejes deportistas, sedes y mensualidades.',
  },
  {
    q: '¿Qué pasa con mis datos si dejo de usar Clubify?',
    a: 'Tus datos son tuyos. En cualquier momento puedes exportar todo (deportistas, pagos, asistencia) en formato Excel o CSV. Sin letra chiquita.',
  },
  {
    q: '¿Necesito saber de tecnología para usarlo?',
    a: 'Si sabes usar WhatsApp, sabes usar Clubify. Te acompañamos con onboarding paso a paso y videos cortos en español.',
  },
  {
    q: '¿Puedo probar antes de pagar?',
    a: 'Sí. Tienes 14 días gratis sin tarjeta de crédito. Si te gusta, eliges plan. Si no, simplemente no haces nada.',
  },
];

/* ─── Componente ──────────────────────────────────────────────── */

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
})
export class LandingComponent implements OnInit, AfterViewInit, OnDestroy {

  private platformId = inject(PLATFORM_ID);
  private lenis: any;
  private rafId: number | null = null;
  private revealObserver?: IntersectionObserver;
  private emojiIntervalId?: ReturnType<typeof setInterval>;
  private bgIntervalId?: ReturnType<typeof setInterval>;

  /* ── Estado de UI ─── */
  menuOpen      = false;
  scrolled      = false;
  annualBilling = false;
  openFaqIdx: number | null = 0;
  showBadges    = false;
  activeBg      = 0;

  /* ── Datos ─── */
  plans = PLANS;
  faqs  = FAQS;
  currentYear = new Date().getFullYear();

  /* ── ViewChild — hero ─── */
  @ViewChild('heroWrapper')  heroWrapper!:  ElementRef<HTMLDivElement>;
  @ViewChild('heroLine1')    heroLine1!:    ElementRef<HTMLElement>;
  @ViewChild('heroLine2')    heroLine2!:    ElementRef<HTMLElement>;
  @ViewChild('heroEmoji')    heroEmoji!:    ElementRef<HTMLSpanElement>;
  @ViewChild('heroText')     heroText!:     ElementRef<HTMLDivElement>;
  @ViewChild('heroCard')     heroCard!:     ElementRef<HTMLDivElement>;
  @ViewChild('cardContent')  cardContent!:  ElementRef<HTMLDivElement>;
  @ViewChild('heroCta')      heroCta!:      ElementRef<HTMLDivElement>;
  @ViewChild('leftCol')      leftCol!:      ElementRef<HTMLDivElement>;
  @ViewChild('phoneMockup')  phoneMockup!:  ElementRef<HTMLDivElement>;
  @ViewChild('phoneInner')   phoneInner!:   ElementRef<HTMLDivElement>;

  /* ── Ciclo de vida ─────────────────────────────────────────── */

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.initLenis();
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.initHeroState();
    this.initTextReveal();
    this.initEmojiWave();
    this.initRevealObserver();
    this.initBgRotation();
  }

  ngOnDestroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.lenis?.destroy();
    this.revealObserver?.disconnect();
    if (this.emojiIntervalId) clearInterval(this.emojiIntervalId);
    if (this.bgIntervalId)    clearInterval(this.bgIntervalId);
  }

  /* ── Lenis smooth scroll ──────────────────────────────────── */

  private initLenis(): void {
    import('lenis').then(({ default: Lenis }) => {
      this.lenis = new Lenis({
        duration: 1.3,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      const raf = (time: number) => {
        this.lenis.raf(time);
        this.rafId = requestAnimationFrame(raf);
      };
      this.rafId = requestAnimationFrame(raf);
    });
  }

  /* ── Auto-reveal del texto del hero ─────────────────────── */

  private initTextReveal(): void {
    setTimeout(() => {
      this.heroLine1?.nativeElement?.classList.add('v2-revealed');
    }, 1000);
    setTimeout(() => {
      this.heroLine2?.nativeElement?.classList.add('v2-revealed');
      setTimeout(() => this.triggerEmojiWave(), 500);
    }, 1350);
  }

  /* ── Wave del emoji 👋 cada 10s ─────────────────────────── */

  private initEmojiWave(): void {
    this.emojiIntervalId = setInterval(() => {
      this.triggerEmojiWave();
    }, 10000);
  }

  private triggerEmojiWave(): void {
    const el = this.heroEmoji?.nativeElement;
    if (!el) return;
    el.classList.remove('v2-wave');
    void el.offsetWidth;
    el.classList.add('v2-wave');
  }

  /* ── Fondos rotativos cada 5s ───────────────────────────── */

  private initBgRotation(): void {
    this.bgIntervalId = setInterval(() => {
      this.activeBg = (this.activeBg + 1) % 4;
    }, 5000);
  }

  /* ── IntersectionObserver para reveals de secciones ─────── */

  private initRevealObserver(): void {
    this.revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.revealObserver!.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '-40px 0px' },
    );
    document.querySelectorAll('.v2-reveal').forEach(el => {
      this.revealObserver!.observe(el);
    });
  }

  /* ── Estado inicial del hero ─────────────────────────────── */

  private initHeroState(): void {
    this.css(this.heroCard,     'transform',     'translateY(110%)');
    this.css(this.cardContent,  'opacity',       '0');
    this.css(this.heroCta,      'opacity',       '0');
    this.css(this.heroCta,      'pointer-events','none');
  }

  /* ── Scroll listener ───────────────────────────────────────── */

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 60;
    this.tickHero();
  }

  private tickHero(): void {
    const wrapper = this.heroWrapper?.nativeElement;
    if (!wrapper) return;
    const rect  = wrapper.getBoundingClientRect();
    const total = wrapper.offsetHeight - window.innerHeight;
    const p     = Math.max(0, Math.min(1, -rect.top / total));
    this.animateHero(p);
  }

  /* ── Animación del hero por fases (scroll-driven) ──────────── */

  private animateHero(p: number): void {
    // Fase 2a — Texto se esfuma (0.05 → 0.28)
    const tf = 1 - this.rng(p, 0.05, 0.28);
    this.css(this.heroText, 'opacity', `${tf}`);
    this.css(this.heroText, 'filter',  `blur(${(1 - tf) * 20}px)`);

    // Fase 2b — Card sube (0.02 → 0.42)
    const cardY = (1 - this.ease(this.rng(p, 0.02, 0.42))) * 110;
    this.css(this.heroCard, 'transform', `translateY(${cardY}%)`);

    // Fase 3 — Contenido de la card aparece (0.20 → 0.42)
    this.css(this.cardContent, 'opacity', `${this.rng(p, 0.20, 0.42)}`);

    // Fase 4a — Columna izquierda y mockup se esfuman (0.60 → 0.76)
    const cv = 1 - this.rng(p, 0.60, 0.76);
    this.css(this.leftCol,     'opacity',   `${cv}`);
    this.css(this.phoneMockup, 'opacity',   `${cv}`);
    this.css(this.phoneMockup, 'transform', `scale(${1 - this.rng(p, 0.60, 0.76) * 0.12})`);

    // Fase 4b — Card se contrae con clip-path (0.62 → 0.85)
    const ct = this.ease(this.rng(p, 0.62, 0.85));
    this.css(this.heroCard, 'clip-path', `inset(${ct * 7}% round ${ct * 28}px)`);

    // Fase 4c — CTA aparece (0.70 → 0.92)
    const ctaV = this.rng(p, 0.70, 0.92);
    this.css(this.heroCta, 'opacity', `${ctaV}`);
    this.css(this.heroCta, 'pointer-events', ctaV > 0.5 ? 'auto' : 'none');

    this.showBadges = p > 0.40 && p < 0.74;
  }

  /* ── Mouse — sheen + parallax del teléfono ─────────────────── */

  onCardMouseMove(e: MouseEvent): void {
    const card = this.heroCard?.nativeElement;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top)  / rect.height) * 100;
    card.style.setProperty('--sheen-x', `${x}%`);
    card.style.setProperty('--sheen-y', `${y}%`);

    const rY = ((e.clientX - (rect.left + rect.width  / 2)) / (rect.width  / 2)) * 12;
    const rX = ((e.clientY - (rect.top  + rect.height / 2)) / (rect.height / 2)) * -10;
    this.css(this.phoneInner, 'transform',
      `perspective(1000px) rotateX(${rX}deg) rotateY(${rY}deg)`);
  }

  onCardMouseLeave(): void {
    this.heroCard?.nativeElement?.style.setProperty('--sheen-x', '50%');
    this.heroCard?.nativeElement?.style.setProperty('--sheen-y', '50%');
    this.css(this.phoneInner, 'transform',
      'perspective(1000px) rotateX(0deg) rotateY(0deg)');
  }

  /* ── Navegación ─────────────────────────────────────────────── */

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }
  closeMenu(): void  { this.menuOpen = false; }
  scrollTo(id: string): void {
    this.closeMenu();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  /* ── Pricing ─────────────────────────────────────────────────── */

  getPrice(plan: Plan): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency', currency: 'COP', maximumFractionDigits: 0,
    }).format(this.annualBilling ? plan.annual : plan.monthly);
  }

  /* ── FAQ ─────────────────────────────────────────────────────── */

  toggleFaq(i: number): void {
    this.openFaqIdx = this.openFaqIdx === i ? null : i;
  }

  /* ── Helpers privados ────────────────────────────────────────── */

  private css(ref: ElementRef | undefined, prop: string, val: string): void {
    ref?.nativeElement?.style.setProperty(prop, val);
  }

  private rng(v: number, lo: number, hi: number): number {
    return Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  }

  private ease(t: number): number {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }
}
