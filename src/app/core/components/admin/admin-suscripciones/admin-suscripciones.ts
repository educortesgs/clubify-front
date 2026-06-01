import {
  Component, ChangeDetectionStrategy, DestroyRef, computed, inject, OnInit, signal,
  ViewChild, TemplateRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { debounceTime } from 'rxjs/operators';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../../../material.module';
import { AuthService } from '../../../services/auth.service';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import {
  AdminSuscripcionesService, Suscripcion, Plan, SuscripcionesFiltros, EstadoSuscripcion,
} from '../../../services/admin-suscripciones.service';

@Component({
  selector: 'app-admin-suscripciones',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './admin-suscripciones.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSuscripcionesComponent implements OnInit {
  private readonly service    = inject(AdminSuscripcionesService);
  private readonly fb         = inject(FormBuilder);
  private readonly router     = inject(Router);
  private readonly auth       = inject(AuthService);
  private readonly snackbar   = inject(SnackbarService);
  private readonly dialog     = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('cancelarTpl') private readonly cancelarTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  readonly loading      = signal(false);
  readonly suscripciones = signal<Suscripcion[]>([]);
  readonly planes       = signal<Plan[]>([]);
  readonly total        = signal(0);
  readonly pagina       = signal(1);
  readonly totalPaginas = signal(1);

  readonly procesando   = signal(false);
  readonly seleccionada = signal<Suscripcion | null>(null);

  private readonly PORPAGINA = 20;

  readonly estados: { value: string; label: string }[] = [
    { value: 'todos',     label: 'Todos'     },
    { value: 'activo',    label: 'Activo'    },
    { value: 'pendiente', label: 'Pendiente' },
    { value: 'prueba',    label: 'Prueba'    },
    { value: 'expirado',  label: 'Expirado'  },
    { value: 'cancelado', label: 'Cancelado' },
  ];

  readonly filtrosForm = this.fb.group({
    busqueda: [''],
    estado:   ['todos' as string],
    planId:   ['todos' as string],
  });

  readonly motivoForm = this.fb.group({ motivo: [''] });

  readonly columnas = ['club', 'plan', 'periodo', 'vigencia', 'precio', 'estado', 'acciones'];

  readonly rangoTexto = computed(() => {
    const t = this.total();
    if (t === 0) return 'Sin suscripciones';
    const desde = (this.pagina() - 1) * this.PORPAGINA + 1;
    const hasta = Math.min(this.pagina() * this.PORPAGINA, t);
    return `${desde}–${hasta} de ${t}`;
  });

  ngOnInit(): void {
    this.service.listarPlanes().subscribe({ next: data => this.planes.set(data) });
    this.cargar();
    this.filtrosForm.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => { this.pagina.set(1); this.cargar(); });
  }

  private cargar(): void {
    this.loading.set(true);
    const f = this.filtrosForm.getRawValue();
    const filtros: SuscripcionesFiltros = {
      busqueda:  f.busqueda?.trim() || null,
      estado:    f.estado === 'todos' ? null : (f.estado as EstadoSuscripcion),
      planId:    f.planId === 'todos' ? null : Number(f.planId),
      pagina:    this.pagina(),
      porPagina: this.PORPAGINA,
    };
    this.service.listar(filtros).subscribe({
      next: res => {
        this.suscripciones.set(res.suscripciones);
        this.total.set(res.total);
        this.totalPaginas.set(res.totalPaginas);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  paginaAnterior(): void {
    if (this.pagina() <= 1) return;
    this.pagina.update(p => p - 1);
    this.cargar();
  }

  paginaSiguiente(): void {
    if (this.pagina() >= this.totalPaginas()) return;
    this.pagina.update(p => p + 1);
    this.cargar();
  }

  verClub(s: Suscripcion): void {
    this.router.navigate(['/admin/clubes', s.clubId]);
  }

  abrirCancelar(s: Suscripcion): void {
    this.seleccionada.set(s);
    this.motivoForm.reset();
    this.dialogRef = this.dialog.open(this.cancelarTpl, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      width:         '448px',
      maxWidth:      '95vw',
    });
  }

  confirmarCancelar(): void {
    const s = this.seleccionada();
    if (!s || this.procesando()) return;
    const motivo = this.motivoForm.getRawValue().motivo?.trim() || undefined;

    this.procesando.set(true);
    this.service.cancelar(s.id, motivo).subscribe({
      next: () => {
        this.procesando.set(false);
        this.dialogRef?.close();
        this.snackbar.success('Suscripción cancelada');
        this.cargar();
      },
      error: () => this.procesando.set(false),
    });
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  estadoClase(estado: EstadoSuscripcion): string {
    switch (estado) {
      case 'activo':    return 'bg-emerald-500/15 text-emerald-400';
      case 'prueba':    return 'bg-blue-500/15 text-blue-400';
      case 'pendiente': return 'bg-amber-500/15 text-amber-400';
      case 'expirado':  return 'bg-orange-500/15 text-orange-400';
      case 'cancelado': return 'bg-red-500/15 text-red-400';
      default:          return 'bg-surface-3 text-app-2';
    }
  }

  estadoLabel(estado: EstadoSuscripcion): string {
    const map: Record<EstadoSuscripcion, string> = {
      activo: 'Activo', prueba: 'Prueba', pendiente: 'Pendiente',
      expirado: 'Expirado', cancelado: 'Cancelado',
    };
    return map[estado] ?? estado;
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
