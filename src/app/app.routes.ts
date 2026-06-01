import { Routes } from '@angular/router';
import { MainLayout } from './components/layout/main-layout/main-layout';
import { AuthLayout } from './components/layout/auth-layout/auth-layout';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard';
import { adminGuard } from './guards/admin.guard';
import { superAdminGuard } from './guards/super-admin.guard';

export const routes: Routes = [
  // Rutas protegidas — con header y bottom nav
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./core/components/dashboard/dashboard').then(m => m.DashboardComponent),
      },
      {
        path: 'deportistas',
        loadComponent: () => import('./core/components/deportistas/deportistas').then(m => m.Deportistas),
      },
      {
        path: 'configuracion',
        loadComponent: () => import('./core/components/config/config').then(m => m.Config),
      },
      {
        path: 'asistencia',
        loadComponent: () => import('./core/components/asistencia/asistencia').then(m => m.Asistencia),
      },
      {
        path: 'cumpleanos',
        loadComponent: () => import('./core/components/cumpleanos/cumpleanos').then(m => m.CumpleanosComponent),
      },
      {
        path: 'registro-asistencia',
        loadComponent: () => import('./core/components/registro-asistencia/registro-asistencia').then(m => m.RegistroAsistenciaComponent),
      },
      {
        path: 'finanzas',
        loadComponent: () => import('./core/components/pagos-gastos/pagos-gastos').then(m => m.PagosGastosComponent),
      },
      {
        path: 'grupos-sedes',
        canActivate: [adminGuard],
        loadComponent: () => import('./core/components/grupos-sedes/grupos-sedes').then(m => m.GruposSedes),
      },
      {
        path: 'deportistass',
        loadComponent: () => import('./core/components/deportistas-lista/deportistas-lista.component').then(m => m.DeportistasListaComponent),
      },
    ],
  },
  // Rutas públicas — sin header ni footer
  {
    path: 'auth',
    component: AuthLayout,
    children: [
    ],
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/register/register.component').then(m => m.RegisterComponent),
  },
  {
    path: 'verificar-email',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/verificar-email/verificar-email.component').then(m => m.VerificarEmailComponent),
  },
  {
    path: 'suscripcion-inactiva',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/suscripcion-inactiva/suscripcion-inactiva.component').then(m => m.SuscripcionInactivaComponent),
  },
  {
    path: 'home',
    loadComponent: () => import('./components/landing/landing.component').then(m => m.LandingComponent),
  },
  // ── Panel Super Administrador (rolId 4) ───────────────────────────────────
  {
    path: 'admin/clubes',
    canActivate: [authGuard, superAdminGuard],
    loadComponent: () =>
      import('./core/components/admin/admin-clubes/admin-clubes').then(m => m.AdminClubesComponent),
  },
  {
    path: 'admin/suscripciones',
    canActivate: [authGuard, superAdminGuard],
    loadComponent: () =>
      import('./core/components/admin/admin-suscripciones/admin-suscripciones').then(m => m.AdminSuscripcionesComponent),
  },
  {
    path: 'admin/clubes/:clubId',
    canActivate: [authGuard, superAdminGuard],
    loadComponent: () =>
      import('./core/components/admin/detalle-club/detalle-club').then(m => m.DetalleClubComponent),
  },
  {
    path: 'formulario/:token',
    loadComponent: () => import('./components/formulario/formulario.component').then(m => m.FormularioComponent),
  },
  // ── Portal público del carnet deportista (sin autenticación) ──────────────
  {
    path: 'carnet',
    loadComponent: () =>
      import('./components/carnet/carnet-acceso/carnet-acceso.component')
        .then(m => m.CarnetAccesoComponent),
  },
  {
    path: 'carnet/:token',
    loadComponent: () =>
      import('./components/carnet/carnet-dashboard/carnet-dashboard.component')
        .then(m => m.CarnetDashboardComponent),
  },
  {
    path: 'exitoso',
    loadComponent: () => import('./shared/exitoso/exitoso.component').then(m => m.ExitosoComponent),
  },
  { path: '**', redirectTo: '/login' },
];
