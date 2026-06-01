import { Component, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

const passwordsMatch = (ctrl: AbstractControl): ValidationErrors | null => {
  const pw  = ctrl.get('password')?.value;
  const cpw = ctrl.get('confirmPassword')?.value;
  return pw && cpw && pw !== cpw ? { passwordMismatch: true } : null;
};

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent implements OnInit, OnDestroy {

  // ── Form state ───────────────────────────────────────────
  step         = signal(1);
  loading      = signal(false);
  error        = signal('');
  showPass     = signal(false);
  showCPass    = signal(false);
  deporte      = signal('');
  tamano       = signal('');
  contentClass = signal('');
  isAnimating  = signal(false);
  readonly steps = [1, 2, 3, 4, 5, 6];
  private readonly ANIM_MS = 260;

  // ── Verificación de correo (paso 5) ──────────────────────
  /** 6 casillas del código */
  readonly codigo       = signal<string[]>(['', '', '', '', '', '']);
  readonly verificando  = signal(false);
  readonly reenviando   = signal(false);
  readonly cooldown     = signal(0);
  private  cooldownInt: ReturnType<typeof setInterval> | null = null;

  readonly codigoCompleto = () => this.codigo().join('');

  // ── Background slideshow ─────────────────────────────────
  currentBgIndex = signal(0);
  private bgInterval: ReturnType<typeof setInterval> | null = null;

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

  // Mapeo deporte → índice de imagen (mismo orden que los arrays)
  private readonly deporteImageIndex: Record<string, number> = {
    gimnasia:        0,  // gym-bg-*
    artes_marciales: 1,  // karate-bg-*
    natacion:        2,  // pool-bg-*
    patinaje:        3,  // skating-bg-*
  };

  // ── Opciones de selección ────────────────────────────────
  readonly deportes = [
    { key: 'patinaje',        label: 'Patinaje',        desc: 'Club enfocado en el patinaje artístico, recreativo o de velocidad.',     img: '/img/patinaje.png' },
    { key: 'gimnasia',        label: 'Gimnasia',         desc: 'Club orientado a gimnasia artística, rítmica o deportiva.',              img: '/img/gimnasia.png' },
    { key: 'natacion',        label: 'Natación',         desc: 'Club especializado en natación formativa, recreativa o competitiva.',    img: '/img/natacion.png' },
    { key: 'artes_marciales', label: 'Artes Marciales',  desc: 'Club enfocado en disciplinas como karate, taekwondo, jiu-jitsu y más.', img: '/img/artes.png' },
  ];

  readonly tamanos = [
    { key: 'individual', label: 'Individual',    desc: 'Soy el único entrenador.',              badge: '1 entrenador',     img: '/img/solo_yo.png' },
    { key: 'mediano',    label: 'Club mediano', desc: 'Hasta 5 entrenadores · hasta 3 sedes',  badge: '2–5 entrenadores', img: '/img/club_mediano.png' },
    { key: 'grande',     label: 'Club grande',  desc: 'Entrenadores y sedes ilimitadas',        badge: '5+ entrenadores',  img: '/img/club_grande.png' },
  ];

  accountForm!: FormGroup;
  clubForm!: FormGroup;

  readonly deporteLabel = computed(() => this.deportes.find(d => d.key === this.deporte())?.label ?? '');
  readonly tamanoLabel  = computed(() => this.tamanos.find(t => t.key === this.tamano())?.label ?? '');
  readonly tamanoImg    = computed(() => this.tamanos.find(t => t.key === this.tamano())?.img ?? '');
  readonly clubId       = this.generarClubId();

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {

  }

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {this.router.navigate(['/dashboard'])};
    this.accountForm = this.fb.group({
      nombres:         ['', [Validators.required, Validators.minLength(2)]],
      apellidos:       ['', [Validators.required, Validators.minLength(2)]],
      email:           ['', [Validators.required, Validators.email]],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    }, { validators: passwordsMatch });

    this.clubForm = this.fb.group({
      nombreClub:   ['', [Validators.required, Validators.minLength(2)]],
      ciudad:       [''],
      departamento: [''],
      telefono:     ['', [Validators.pattern(/^\d{7,15}$/)]],
      nit:          [''],
    });

    this.startInterval();
  }

  ngOnDestroy(): void {
    this.stopInterval();
    this.detenerCooldown();
  }

  // ── Navegación entre steps ───────────────────────────────

  next(): void {
    this.error.set('');
    if (this.isAnimating()) return;

    if (this.step() === 1) {
      if (this.accountForm.invalid) {
        this.accountForm.markAllAsTouched();
        this.error.set(
          this.accountForm.hasError('passwordMismatch')
            ? 'Las contraseñas no coinciden.'
            : 'Por favor completa todos los campos correctamente.',
        );
        return;
      }
    }
    if (this.step() === 2 && !this.deporte()) {
      this.error.set('Selecciona tu deporte para continuar.');
      return;
    }
    if (this.step() === 3 && !this.tamano()) {
      this.error.set('Selecciona el tamaño de tu club para continuar.');
      return;
    }
    if (this.step() === 4) {
      if (this.clubForm.invalid) {
        this.clubForm.markAllAsTouched();
        this.error.set('El nombre del club es requerido.');
        return;
      }
      // Fin del paso 4 → crear cuenta y enviar código; avanza al paso 5 (verificación).
      this.registrarYEnviarCodigo();
      return;
    }
    // Pasos 1-3 avanzan normal. El paso 5 (verificación) y 6 (carnet) no usan "Continuar".
    if (this.step() < 4) this.goToStep('next', this.step() + 1);
  }

  back(): void {
    this.error.set('');
    if (this.step() > 1 && !this.isAnimating()) {
      const prevStep = this.step() - 1;
      this.goToStep('back', prevStep, () => {
        if (prevStep === 1) {
          this.deporte.set('');
          this.startInterval();
        }
      });
    }
  }

  private goToStep(dir: 'next' | 'back', newStep: number, afterChange?: () => void): void {
    const exitClass  = dir === 'next' ? 'step-exit-left'  : 'step-exit-right';
    const enterClass = dir === 'next' ? 'step-enter-right' : 'step-enter-left';

    this.isAnimating.set(true);
    this.contentClass.set(exitClass);

    setTimeout(() => {
      this.step.set(newStep);
      afterChange?.();
      this.contentClass.set(enterClass);

      setTimeout(() => {
        this.contentClass.set('');
        this.isAnimating.set(false);
      }, this.ANIM_MS);
    }, this.ANIM_MS);
  }

  // ── Paso 4 → 5: crear cuenta + enviar código ─────────────
  private registrarYEnviarCodigo(): void {
    this.error.set('');
    this.loading.set(true);
    const acc  = this.accountForm.value;
    const club = this.clubForm.value;

    this.auth.register({
      email:        acc.email,
      password:     acc.password,
      nombres:      acc.nombres,
      apellidos:    acc.apellidos,
      deporte:      this.deporte(),
      tamano:       this.tamano() as 'individual' | 'mediano' | 'grande',
      nombreClub:   club.nombreClub,
      ciudad:       club.ciudad       || undefined,
      departamento: club.departamento || undefined,
      telefono:     club.telefono     || undefined,
      nit:          club.nit          || undefined,
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.iniciarCooldown();
        this.goToStep('next', 5);
      },
      error: (err) => {
        this.error.set(err.error?.error || 'Error al crear la cuenta. Intenta de nuevo.');
        this.loading.set(false);
      },
    });
  }

  // ── Paso 5: verificación de código ───────────────────────
  get emailRegistro(): string { return this.accountForm.get('email')?.value ?? ''; }

  onCodigoInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const val   = input.value.replace(/\D/g, '').slice(-1); // solo último dígito
    const arr   = [...this.codigo()];
    arr[index]  = val;
    this.codigo.set(arr);

    if (val && index < 5) {
      const next = input.parentElement?.querySelectorAll<HTMLInputElement>('input')[index + 1];
      next?.focus();
    }
    // Autoverifica al completar las 6 casillas
    if (this.codigoCompleto().length === 6) this.verificarCodigo();
  }

  onCodigoKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace' && !this.codigo()[index] && index > 0) {
      const target = event.target as HTMLInputElement;
      const prev   = target.parentElement?.querySelectorAll<HTMLInputElement>('input')[index - 1];
      prev?.focus();
    }
  }

  onCodigoPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const texto = (event.clipboardData?.getData('text') ?? '').replace(/\D/g, '').slice(0, 6);
    if (!texto) return;
    const arr = ['', '', '', '', '', ''];
    for (let i = 0; i < texto.length; i++) arr[i] = texto[i];
    this.codigo.set(arr);
    if (this.codigoCompleto().length === 6) this.verificarCodigo();
  }

  verificarCodigo(): void {
    if (this.verificando() || this.codigoCompleto().length !== 6) return;
    this.error.set('');
    this.verificando.set(true);

    this.auth.verificarEmail({ email: this.emailRegistro, codigo: this.codigoCompleto() }).subscribe({
      next: () => {
        this.verificando.set(false);
        this.detenerCooldown();
        // Verificado: ya hay sesión guardada → mostrar carnet (paso 6)
        this.goToStep('next', 6);
      },
      error: (err) => {
        this.error.set(err.error?.error || 'No se pudo verificar el código.');
        this.codigo.set(['', '', '', '', '', '']);
        this.verificando.set(false);
      },
    });
  }

  reenviar(): void {
    if (this.cooldown() > 0 || this.reenviando()) return;
    this.error.set('');
    this.reenviando.set(true);
    this.auth.reenviarCodigo(this.emailRegistro).subscribe({
      next: () => {
        this.reenviando.set(false);
        this.codigo.set(['', '', '', '', '', '']);
        this.iniciarCooldown();
      },
      error: (err) => {
        this.error.set(err.error?.error || 'No se pudo reenviar el código.');
        this.reenviando.set(false);
      },
    });
  }

  private iniciarCooldown(): void {
    this.detenerCooldown();
    this.cooldown.set(60);
    this.cooldownInt = setInterval(() => {
      const v = this.cooldown() - 1;
      this.cooldown.set(v);
      if (v <= 0) this.detenerCooldown();
    }, 1000);
  }

  private detenerCooldown(): void {
    if (this.cooldownInt) { clearInterval(this.cooldownInt); this.cooldownInt = null; }
  }

  // ── Paso 6: carnet → dashboard ───────────────────────────
  irAlDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  // ── Selección de deporte con cambio de fondo ─────────────

  selectDeporte(key: string): void {
    this.deporte.set(key);
    this.stopInterval();
    this.currentBgIndex.set(this.deporteImageIndex[key] ?? 0);
  }

  // ── Helpers de UI ────────────────────────────────────────

  isStepDone(n: number):   boolean { return this.step() > n; }
  isStepActive(n: number): boolean { return this.step() === n; }
  togglePass():  void { this.showPass.update(v => !v); }
  toggleCPass(): void { this.showCPass.update(v => !v); }

  fieldError(form: FormGroup, field: string): string {
    const ctrl = form.get(field);
    if (!ctrl || !ctrl.invalid || !ctrl.touched) return '';
    if (ctrl.hasError('required'))   return 'Este campo es requerido';
    if (ctrl.hasError('email'))      return 'Ingresa un correo válido';
    if (ctrl.hasError('minlength')) {
      const min = ctrl.getError('minlength').requiredLength;
      return `Mínimo ${min} caracteres`;
    }
    if (ctrl.hasError('pattern')) return 'Solo números, entre 7 y 15 dígitos';
    return '';
  }

  // ── Slideshow ────────────────────────────────────────────

  private startInterval(): void {
    this.stopInterval();
    this.bgInterval = setInterval(() => {
      this.currentBgIndex.update(i => {
        const total = this.mobileImages.length;
        if (total <= 1) return i;
        let next = Math.floor(Math.random() * total);
        while (next === i) next = Math.floor(Math.random() * total);
        return next;
      });
    }, 5000);
  }

  private generarClubId(): string {
    const year = new Date().getFullYear();
    const num  = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    return `#CLU-${year}-${num}`;
  }

  private stopInterval(): void {
    if (this.bgInterval) {
      clearInterval(this.bgInterval);
      this.bgInterval = null;
    }
  }
}
