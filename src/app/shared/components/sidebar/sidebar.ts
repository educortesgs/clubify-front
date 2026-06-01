import { Component, computed, inject } from '@angular/core';
import { SidebarService } from '../../services/sidebar.service';
import { MaterialModule } from '../../../../material.module';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem {
  label:     string;
  icon:      string;
  route:     string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-sidebar',
  imports: [MaterialModule, RouterLinkActive, RouterLink],
  templateUrl: './sidebar.html',
  standalone: true,
})
export class Sidebar {
  sidebarService = inject(SidebarService);
  private readonly auth = inject(AuthService);

  readonly iniciales = computed(() => {
    const u = this.auth.currentUser();
    if (!u) return '';
    return `${u.nombres?.charAt(0) ?? ''}${u.apellidos?.charAt(0) ?? ''}`.toUpperCase();
  });
  readonly nombreCompleto = computed(() => {
    const u = this.auth.currentUser();
    return u ? `${u.nombres} ${u.apellidos}`.trim() : '';
  });
  readonly email = computed(() => this.auth.currentUser()?.email ?? '');

  private readonly ALL_NAV_ITEMS: NavItem[] = [
    { label: 'Inicio',         icon: 'home',                    route: '/dashboard'           },
    { label: 'Deportistas',    icon: 'group',                   route: '/deportistas'         },
    { label: 'Grupos y Sedes', icon: 'group',                   route: '/grupos-sedes', adminOnly: true },
    { label: 'Finanzas',       icon: 'account_balance_wallet',  route: '/finanzas',  adminOnly: true },
    { label: 'Historial',      icon: 'calendar_today',          route: '/asistencia'          },
    { label: 'Registro',       icon: 'edit_calendar',           route: '/registro-asistencia' },
    { label: 'Cumpleaños',     icon: 'cake',                    route: '/cumpleanos'          },
    { label: 'Configuración',  icon: 'settings',                route: '/configuracion', adminOnly: true },
  ];

  readonly navItems = computed(() =>
    this.ALL_NAV_ITEMS.filter(item => !item.adminOnly || this.auth.isAdmin())
  );
}
