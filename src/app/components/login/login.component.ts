import { Component, signal, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit, OnDestroy {
  email    = '';
  password = '';
  showPass = false;
  loading  = signal(false);
  error    = signal('');
  success  = signal(false);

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

  constructor(private readonly auth: AuthService, private readonly router: Router) { }

  ngOnInit() {
    this.bgInterval = setInterval(() => {
      this.currentBgIndex.update(i => (i + 1) % this.mobileImages.length);
    }, 5000);
  }

  ngOnDestroy() {
    if (this.bgInterval) clearInterval(this.bgInterval);
  }

  togglePass() { this.showPass = !this.showPass; }

  submit() {
    this.error.set('');
    if (!this.email || !this.password) {
      this.error.set('Por favor completa todos los campos.');
      return;
    }
    this.loading.set(true);

    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: () => {
        this.success.set(true);
        // Super admin (rolId 4) → panel de clubes; resto → dashboard normal.
        const destino = this.auth.isSuperAdmin() ? '/admin/clubes' : '/dashboard';
        setTimeout(() => this.router.navigate([destino]), 900);
      },
      error: (err) => {
        // Correo sin verificar → ir a la pantalla de verificación con el email.
        if (err.error?.code === 'AUTH_008') {
          const email = err.error?.email ?? this.email;
          this.router.navigate(['/verificar-email'], { queryParams: { email } });
          return;
        }
        // Suscripción del club inactiva o vencida.
        if (err.error?.code === 'AUTH_009') {
          this.router.navigate(['/suscripcion-inactiva']);
          return;
        }
        this.error.set(err.error?.error || 'Email o contraseña incorrectos.');
        this.loading.set(false);
      },
    });
  }
}
