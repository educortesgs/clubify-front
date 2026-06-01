import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-verificar-email',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './verificar-email.component.html',
  styleUrl: './verificar-email.component.css',
})
export class VerificarEmailComponent implements OnInit, OnDestroy {
  private readonly auth   = inject(AuthService);
  private readonly route  = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly email       = signal('');
  readonly codigo      = signal<string[]>(['', '', '', '', '', '']);
  readonly error       = signal('');
  readonly verificando = signal(false);
  readonly reenviando  = signal(false);
  readonly cooldown    = signal(0);
  private  cooldownInt: ReturnType<typeof setInterval> | null = null;

  readonly codigoCompleto = () => this.codigo().join('');

  ngOnInit(): void {
    const email = this.route.snapshot.queryParamMap.get('email') ?? '';
    if (!email) {
      this.router.navigate(['/login']);
      return;
    }
    this.email.set(email);
    this.iniciarCooldown();
  }

  ngOnDestroy(): void {
    this.detenerCooldown();
  }

  onCodigoInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const val   = input.value.replace(/\D/g, '').slice(-1);
    const arr   = [...this.codigo()];
    arr[index]  = val;
    this.codigo.set(arr);

    if (val && index < 5) {
      const next = input.parentElement?.querySelectorAll<HTMLInputElement>('input')[index + 1];
      next?.focus();
    }
    if (this.codigoCompleto().length === 6) this.verificar();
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
    if (this.codigoCompleto().length === 6) this.verificar();
  }

  verificar(): void {
    if (this.verificando() || this.codigoCompleto().length !== 6) return;
    this.error.set('');
    this.verificando.set(true);

    this.auth.verificarEmail({ email: this.email(), codigo: this.codigoCompleto() }).subscribe({
      next: () => {
        this.verificando.set(false);
        this.detenerCooldown();
        this.router.navigate(['/dashboard']);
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
    this.auth.reenviarCodigo(this.email()).subscribe({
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
}
