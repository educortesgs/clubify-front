import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Rutas públicas — se pueden pre-renderizar
  { path: 'login',    renderMode: RenderMode.Prerender },
  { path: 'register', renderMode: RenderMode.Prerender },
  { path: 'home',     renderMode: RenderMode.Prerender },
  { path: 'exitoso',  renderMode: RenderMode.Prerender },

  // Rutas con parámetros dinámicos — se renderizan en el servidor por petición
  { path: 'formulario/:token', renderMode: RenderMode.Server },

  // Rutas protegidas — el cliente maneja el guard (accede a localStorage)
  { path: '**', renderMode: RenderMode.Client },
];
