import { Component, inject } from '@angular/core';
import { MaterialModule } from '../../../../../material.module';
import { ThemeService } from '../../../../shared/services/theme.service';

@Component({
  selector: 'app-apariencia',
  imports: [MaterialModule],
  templateUrl: './apariencia.html',
})
export class Apariencia {
  themeService = inject(ThemeService);

  selectTheme(name: string): void {
    this.themeService.setTheme(name);
  }
}
