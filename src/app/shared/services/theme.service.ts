import { isPlatformBrowser } from '@angular/common';
import { Injectable, signal, computed, effect, DOCUMENT, inject, PLATFORM_ID } from '@angular/core';

export interface Theme {
  name: string;
  label: string;
  colors: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
    secondary: string;
    gradient: string;
    gradientFrom: string;
    gradientTo: string;
  };
}

export type ThemeMode = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {

  private readonly document   = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  readonly themes: Theme[] = [
    {
      name: 'purple-cosmic',
      label: 'Púrpura Cósmico',
      colors: {
        primary:      '#8b5cf6',
        primaryLight: '#a78bfa',
        primaryDark:  '#6d28d9',
        secondary:    '#c084fc',
        gradient:     'linear-gradient(135deg, #8b5cf6, #c084fc)',
        gradientFrom: '#8b5cf6',
        gradientTo:   '#c084fc',
      },
    },
    {
      name: 'blue-ocean',
      label: 'Azul Océano',
      colors: {
        primary:      '#0ea5e9',
        primaryLight: '#38bdf8',
        primaryDark:  '#0284c7',
        secondary:    '#6366f1',
        gradient:     'linear-gradient(135deg, #0ea5e9, #6366f1)',
        gradientFrom: '#0ea5e9',
        gradientTo:   '#6366f1',
      },
    },
    {
      name: 'emerald-deep',
      label: 'Esmeralda Profundo',
      colors: {
        primary:      '#10b981',
        primaryLight: '#34d399',
        primaryDark:  '#059669',
        secondary:    '#06b6d4',
        gradient:     'linear-gradient(135deg, #10b981, #06b6d4)',
        gradientFrom: '#10b981',
        gradientTo:   '#06b6d4',
      },
    },
    {
      name: 'rose-aurora',
      label: 'Rosa Aurora',
      colors: {
        primary:      '#f43f5e',
        primaryLight: '#fb7185',
        primaryDark:  '#e11d48',
        secondary:    '#a855f7',
        gradient:     'linear-gradient(135deg, #f43f5e, #a855f7)',
        gradientFrom: '#f43f5e',
        gradientTo:   '#a855f7',
      },
    },
    {
      name: 'orange-coral',
      label: 'Naranja Coral',
      colors: {
        primary:      '#f97316',
        primaryLight: '#fb923c',
        primaryDark:  '#ea580c',
        secondary:    '#eab308',
        gradient:     'linear-gradient(135deg, #f97316, #eab308)',
        gradientFrom: '#f97316',
        gradientTo:   '#eab308',
      },
    },
    {
      name: 'amber-solar',
      label: 'Ámbar Solar',
      colors: {
        primary:      '#f59e0b',
        primaryLight: '#fbbf24',
        primaryDark:  '#d97706',
        secondary:    '#ef4444',
        gradient:     'linear-gradient(135deg, #f59e0b, #ef4444)',
        gradientFrom: '#f59e0b',
        gradientTo:   '#ef4444',
      },
    },
    {
      name: 'indigo-violet',
      label: 'Índigo Violeta',
      colors: {
        primary:      '#6366f1',
        primaryLight: '#818cf8',
        primaryDark:  '#4f46e5',
        secondary:    '#a855f7',
        gradient:     'linear-gradient(135deg, #6366f1, #a855f7)',
        gradientFrom: '#6366f1',
        gradientTo:   '#a855f7',
      },
    },
    {
      name: 'mint-arctic',
      label: 'Menta Ártica',
      colors: {
        primary:      '#14b8a6',
        primaryLight: '#2dd4bf',
        primaryDark:  '#0f766e',
        secondary:    '#22d3ee',
        gradient:     'linear-gradient(135deg, #14b8a6, #22d3ee)',
        gradientFrom: '#14b8a6',
        gradientTo:   '#22d3ee',
      },
    },
    {
      name: 'cyan-electric',
      label: 'Cian Eléctrico',
      colors: {
        primary:      '#06b6d4',
        primaryLight: '#22d3ee',
        primaryDark:  '#0891b2',
        secondary:    '#3b82f6',
        gradient:     'linear-gradient(135deg, #06b6d4, #3b82f6)',
        gradientFrom: '#06b6d4',
        gradientTo:   '#3b82f6',
      },
    },
    {
      name: 'magenta-fusion',
      label: 'Magenta Fusión',
      colors: {
        primary:      '#ec4899',
        primaryLight: '#f472b6',
        primaryDark:  '#db2777',
        secondary:    '#f97316',
        gradient:     'linear-gradient(135deg, #ec4899, #f97316)',
        gradientFrom: '#ec4899',
        gradientTo:   '#f97316',
      },
    },
  ];

  private readonly THEME_KEY = 'app_theme';
  private readonly MODE_KEY  = 'app_mode';

  // Estado reactivo
  currentThemeName = signal<string>('purple-cosmic');
  currentMode      = signal<ThemeMode>('dark');

  currentTheme = computed(() =>
    this.themes.find(t => t.name === this.currentThemeName()) ?? this.themes[0]
  );

  isDark = computed(() => this.currentMode() === 'dark');

  constructor() {
    // Restaurar config persistida antes de que corra el efecto
    this.loadFromStorage();

    effect(() => {
      this.applyTheme(this.currentTheme(), this.currentMode());
      this.saveToStorage();
    });
  }

  setTheme(name: string): void {
    this.currentThemeName.set(name);
  }

  toggleMode(): void {
    this.currentMode.set(this.isDark() ? 'light' : 'dark');
  }

  /** Aplica la configuración de tema que llega desde el backend */
  applyConfig(config: { modo: string; theme: string }): void {
    if (this.themes.some(t => t.name === config.theme)) {
      this.currentThemeName.set(config.theme);
    }
    if (config.modo === 'light' || config.modo === 'dark') {
      this.currentMode.set(config.modo);
    }
  }

  private loadFromStorage(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const savedTheme = localStorage.getItem(this.THEME_KEY);
    const savedMode  = localStorage.getItem(this.MODE_KEY);
    if (savedTheme && this.themes.some(t => t.name === savedTheme)) {
      this.currentThemeName.set(savedTheme);
    }
    if (savedMode === 'light' || savedMode === 'dark') {
      this.currentMode.set(savedMode);
    }
  }

  private saveToStorage(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    localStorage.setItem(this.THEME_KEY, this.currentThemeName());
    localStorage.setItem(this.MODE_KEY,  this.currentMode());
  }

  private applyTheme(theme: Theme, mode: ThemeMode): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const root = this.document.documentElement;
    const dark  = mode === 'dark';
    const c     = theme.colors;

    // Colores del tema
    root.style.setProperty('--theme-primary',       c.primary);
    root.style.setProperty('--theme-primary-light',  c.primaryLight);
    root.style.setProperty('--theme-primary-dark',   c.primaryDark);
    root.style.setProperty('--theme-secondary',      c.secondary);
    root.style.setProperty('--theme-gradient',       c.gradient);
    root.style.setProperty('--theme-gradient-from',  c.gradientFrom);
    root.style.setProperty('--theme-gradient-to',    c.gradientTo);

    // Superficies modo oscuro / claro
    if (dark) {
      root.style.setProperty('--app-bg',              '#010510');
      root.style.setProperty('--app-surface',         '#1a1826');
      root.style.setProperty('--app-surface-2',       '#0B1225');
      root.style.setProperty('--app-surface-3',       '#2d2a40');
      root.style.setProperty('--app-surface-4',       '#060f23');
      root.style.setProperty('--app-border',          'rgba(255,255,255,0.08)');
      root.style.setProperty('--app-text',            '#f0eef8');
      root.style.setProperty('--app-text-2',          '#a09bb8');
      root.style.setProperty('--app-text-3',          '#6b6680');
      root.style.setProperty('--app-card-shadow',     '0 4px 24px rgba(0,0,0,0.4)');
      root.style.setProperty('--app-nav-bg',          'rgba(26, 24, 38, 0.72)');
      root.classList.add('dark-app');
      root.classList.remove('light-app');
    } else {
      root.style.setProperty('--app-bg',              '#f5f4fb');
      root.style.setProperty('--app-surface',         '#ffffff');
      root.style.setProperty('--app-surface-2',       '#FEFAF5');
      root.style.setProperty('--app-surface-3',       '#e8e5f5');
      root.style.setProperty('--app-surface-4',       '#f8f8f8');
      root.style.setProperty('--app-border',          'rgba(0,0,0,0.08)');
      root.style.setProperty('--app-text',            '#1a1826');
      root.style.setProperty('--app-text-2',          '#5c5870');
      root.style.setProperty('--app-text-3',          '#9490a8');
      root.style.setProperty('--app-card-shadow',     '0 4px 24px rgba(0,0,0,0.08)');
      root.style.setProperty('--app-nav-bg',          'rgba(255, 255, 255, 0.72)');
      root.classList.add('light-app');
      root.classList.remove('dark-app');
    }
  }
}