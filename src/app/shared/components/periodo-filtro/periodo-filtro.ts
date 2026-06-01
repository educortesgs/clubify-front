import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { MaterialModule } from '../../../../material.module';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { FiltrosPeriodoBottomSheet } from './filtros-periodo-bottom-sheet/filtros-periodo-bottom-sheet';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

export interface PeriodFilter {
  anio:   number;
  mes:    number;
  sedeId: number | null;
}

interface Sede { id: number; nombre: string; }

@Component({
  selector: 'app-periodo-filtro',
  imports: [MaterialModule, FormsModule, ReactiveFormsModule],
  templateUrl: './periodo-filtro.html',
  standalone: true,
})
export class PeriodoFiltro implements OnInit {

  @Output() filtroChange = new EventEmitter<PeriodFilter>();

  private readonly fb          = inject(FormBuilder);
  private readonly http        = inject(HttpClient);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly auth        = inject(AuthService);

  readonly isAdmin = computed(() => this.auth.isAdmin());
  readonly sedes   = signal<Sede[]>([]);

  readonly anios = [
    new Date().getFullYear() - 2,
    new Date().getFullYear() - 1,
    new Date().getFullYear(),
  ];

  readonly meses = [
    { value: 1,  label: 'Enero'      }, { value: 2,  label: 'Febrero'   },
    { value: 3,  label: 'Marzo'      }, { value: 4,  label: 'Abril'     },
    { value: 5,  label: 'Mayo'       }, { value: 6,  label: 'Junio'     },
    { value: 7,  label: 'Julio'      }, { value: 8,  label: 'Agosto'    },
    { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre'   },
    { value: 11, label: 'Noviembre'  }, { value: 12, label: 'Diciembre' },
  ];

  form: FormGroup = this.fb.group({
    anio:   [new Date().getFullYear()],
    mes:    [new Date().getMonth() + 1],
    sedeId: [null],
  });

  ngOnInit(): void {
    if (this.auth.isAdmin()) {
      this.cargarSedes();
    }
    this.form.valueChanges.subscribe(() => this.emitir());
    this.emitir();
  }

  cargarSedes(): void {
    const clubId = this.auth.getUuid();
    this.http.get<Sede[]>(`${environment.apiUrl}/clubes/${clubId}/sedes`).subscribe({
      next: data => this.sedes.set(data),
    });
  }

  emitir(): void {
    this.filtroChange.emit(this.form.value as PeriodFilter);
  }

  getMesLabel(): string {
    return this.meses.find(m => m.value === this.form.get('mes')?.value)?.label ?? '';
  }

  getSedeLabel(): string {
    const sedeId = this.form.get('sedeId')?.value;
    if (!sedeId) return 'Total del club';
    return this.sedes().find(s => s.id === sedeId)?.nombre ?? 'Total del club';
  }

  abrirBottomSheet(): void {
    this.bottomSheet.open(FiltrosPeriodoBottomSheet, {
      data: {
        form:    this.form,
        sedes:   this.sedes(),
        anios:   this.anios,
        meses:   this.meses,
        isAdmin: this.auth.isAdmin(),
      },
      panelClass: 'bottom-sheet-theme',
    });
  }
}
