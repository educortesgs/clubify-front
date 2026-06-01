import {
  Component, ChangeDetectionStrategy, DestroyRef, Input,
  OnInit, Output, EventEmitter, inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MaterialModule } from '../../../../../material.module';
import { GrupoOpcion, RegistroFiltros } from '../../../services/registro-asistencia.service';

@Component({
  selector: 'app-filtros-registro',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule],
  providers: [provideNativeDateAdapter()],
  templateUrl: './filtros-registro.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltrosRegistroComponent implements OnInit {
  private readonly fb         = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  @Input() grupos: GrupoOpcion[] = [];
  /** Cuando es true (tab Maestros), muestra la opción "Todos los grupos". */
  @Input() mostrarTodos = false;
  @Output() readonly filtrar = new EventEmitter<RegistroFiltros>();

  readonly form = this.fb.group({
    grupoId: [null as number | null],
    fecha:   [new Date()],
  });

  ngOnInit(): void {
    // Emitir el valor inicial para que los tabs reaccionen desde el primer render.
    // grupoId = null => "Todos los grupos" (valor por defecto del form).
    this.emitir(this.form.getRawValue());

    // Emitir cada vez que cambian los filtros. grupoId puede ser null (Todos).
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(v => this.emitir(v));
  }

  private emitir(v: Partial<{ grupoId: number | null; fecha: Date | null }>): void {
    if (v.fecha) {
      this.filtrar.emit({ grupoId: v.grupoId ?? null, fecha: v.fecha });
    }
  }
}
