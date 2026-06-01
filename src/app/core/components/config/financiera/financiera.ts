import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MaterialModule } from '../../../../../material.module';
import { ConceptosGasto } from './concepto-gasto/concepto-gasto';
import { ConceptosPago } from './concepto-pago/concepto-pago';

const SUBTAB_NAMES = ['gastos', 'pagos'];

@Component({
  selector: 'app-financiera',
  imports: [MaterialModule, ConceptosGasto, ConceptosPago],
  templateUrl: './financiera.html',
})
export class Financiera {
  private readonly route  = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly selectedTab = toSignal(
    this.route.queryParams.pipe(
      map(params => Math.max(0, SUBTAB_NAMES.indexOf(params['subtab']))),
    ),
    { initialValue: 0 },
  );

  onTabChange(index: number): void {
    this.router.navigate([], {
      relativeTo:          this.route,
      queryParams:         { subtab: SUBTAB_NAMES[index] },
      queryParamsHandling: 'merge',   // conserva ?tab=... del nivel padre
      replaceUrl:          true,
    });
  }
}
