import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MaterialModule } from '../../../../material.module';
import { SidebarService } from '../../services/sidebar.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-header',
  imports: [MaterialModule],
  templateUrl: './header.html',
})
export class Header {
  sidebarService = inject(SidebarService);
  private readonly authService = inject(AuthService);
  private readonly router      = inject(Router);

  readonly usuario     = computed(() => this.authService.currentUser());
  readonly iniciales   = computed(() => {
    const u = this.usuario();
    if (!u) return '';
    return `${u.nombres?.charAt(0) ?? ''}${u.apellidos?.charAt(0) ?? ''}`.toUpperCase();
  });
  readonly nombreCompleto = computed(() => {
    const u = this.usuario();
    return u ? `${u.nombres} ${u.apellidos}`.trim() : '';
  });
  readonly email = computed(() => this.usuario()?.email ?? '');

  sedeMenuOpen = signal(false);
  filtros = {
    anio: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    vista: 'total' as string | number,
  };

  fechaHoy = new Date().toLocaleDateString('es-CO', {
    day: '2-digit', month: 'short', year: 'numeric'
  });

  seleccionarVista = (vista: string | number) => { this.filtros.vista = vista; this.sedeMenuOpen.set(false); };

  irAConfiguracion(): void { this.router.navigate(['/configuracion']); }

  cerrarSesion(): void { this.authService.logout(); }
}
