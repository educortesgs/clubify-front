import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MaterialModule } from '../../../../material.module';
import { Apariencia } from './apariencia/apariencia';
import { Usuarios } from './usuarios/usuarios';
import { Mensualidades } from './mensualidades/mensualidades';
import { Financiera } from './financiera/financiera';

const TAB_NAMES = ['apariencia', 'usuarios', 'mensualidades', 'financiera'];

@Component({
  selector: 'app-config',
  imports: [MaterialModule, Apariencia, Usuarios, Mensualidades, Financiera],
  templateUrl: './config.html',
})
export class Config {
  private readonly route  = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly selectedTab = toSignal(
    this.route.queryParams.pipe(
      map(params => Math.max(0, TAB_NAMES.indexOf(params['tab'])))
    ),
    { initialValue: 0 }
  );

  onTabChange(index: number): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: TAB_NAMES[index] },
      replaceUrl: true,
    });
  }
}
