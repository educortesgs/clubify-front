import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MaterialModule }   from '../../../../material.module';
import { SedesComponent }   from './sedes/sedes';
import { GruposComponent }  from './grupos/grupos';

@Component({
  selector: 'app-grupos-sedes',
  standalone: true,
  imports: [MaterialModule, SedesComponent, GruposComponent],
  templateUrl: './grupos-sedes.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GruposSedes {}
