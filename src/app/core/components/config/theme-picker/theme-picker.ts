import { Component, inject, signal } from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ThemeService } from '../../../../shared/services/theme.service';


@Component({
  selector: 'app-theme-picker',
  standalone: true,
  imports: [MatIconModule, MatSlideToggleModule, MatTooltipModule],
  templateUrl: './theme-picker.html',
})
export class ThemePicker {
  themeService = inject(ThemeService);
  panelOpen    = signal(false);

  togglePanel(): void { this.panelOpen.update(v => !v); }
  closePanel():  void { this.panelOpen.set(false); }
  selectTheme(name: string): void { this.themeService.setTheme(name); }
}