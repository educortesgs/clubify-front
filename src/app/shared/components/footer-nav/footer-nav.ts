import { Component, computed, inject } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { MaterialModule } from '../../../../material.module';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem {
  label:      string;
  route:      string;
  icon:       string;   // ícono inactivo (outline)
  iconActive: string;   // ícono activo (relleno / alternativo)
  exact?:     boolean;
}

@Component({
  selector: 'app-footer-nav',
  imports: [MaterialModule, RouterLink],
  templateUrl: './footer-nav.html',
})
export class FooterNav {
  private readonly router = inject(Router);
  private readonly auth   = inject(AuthService);

  // Items para administrador (rolId === 1)
  private readonly itemsAdmin: NavItem[] = [
    { label: 'Inicio',      route: '/dashboard',           icon: 'home',                   iconActive: 'cottage',          exact: true },
    { label: 'Deportistas', route: '/deportistas',         icon: 'group',                  iconActive: 'groups' },
    { label: 'Finanzas',    route: '/finanzas',            icon: 'account_balance_wallet', iconActive: 'account_balance' },
    { label: 'Historial',   route: '/asistencia',          icon: 'calendar_today',         iconActive: 'event_available' },
    { label: 'Más',         route: '/configuracion',       icon: 'more_horiz',             iconActive: 'apps' },
  ];

  // Items para profesor / maestro (rolId === 2)
  private readonly itemsMaestro: NavItem[] = [
    { label: 'Inicio',     route: '/dashboard',            icon: 'home',           iconActive: 'cottage',          exact: true },
    { label: 'Historial',  route: '/asistencia',           icon: 'calendar_today', iconActive: 'event_available' },
    { label: 'Registro',   route: '/registro-asistencia',  icon: 'edit_calendar',  iconActive: 'edit_calendar' },
    { label: 'Cumpleaños', route: '/cumpleanos',           icon: 'cake',           iconActive: 'celebration' },
    { label: 'Más',        route: '/configuracion',        icon: 'more_horiz',     iconActive: 'apps' },
  ];

  readonly items = computed<NavItem[]>(() =>
    this.auth.isAdmin() ? this.itemsAdmin : this.itemsMaestro
  );

  /** URL activa, reactiva a cada navegación. */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  /** Índice del item activo (para posicionar el círculo flotante). -1 si ninguno. */
  readonly activeIndex = computed(() => {
    const url = this.url().split('?')[0];
    return this.items().findIndex(it =>
      it.exact ? url === it.route : url.startsWith(it.route)
    );
  });

  esActivo(i: number): boolean {
    return this.activeIndex() === i;
  }

  iconoDe(item: NavItem, i: number): string {
    return this.esActivo(i) ? item.iconActive : item.icon;
  }
}
