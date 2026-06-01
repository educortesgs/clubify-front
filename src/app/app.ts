import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './shared/services/theme.service';
import { UserConfigService } from './core/services/user-config.service';
import { Spinner } from './shared/components/spinner/spinner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Spinner],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('clubify');
  themeService     = inject(ThemeService);
  // Instanciar para que el effect arranque desde el inicio de la app
  userConfigService = inject(UserConfigService);
}
