import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MaterialModule } from '../../../../material.module';
import { PagosMensualidadesComponent } from './pagos-mensualidades/pagos-mensualidades';
import { PagosComponent }              from './pagos/pagos';
import { GastosComponent }             from './gastos/gastos';

@Component({
  selector: 'app-pagos-gastos',
  standalone: true,
  imports: [MaterialModule, PagosMensualidadesComponent, PagosComponent, GastosComponent],
  templateUrl: './pagos-gastos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagosGastosComponent {}
