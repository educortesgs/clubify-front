import {
  Component, ChangeDetectionStrategy, DestroyRef, computed, inject, OnInit, signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs/operators';
import { MaterialModule } from '../../../../../material.module';
import { AuthService } from '../../../services/auth.service';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import {
  ConfirmDialog, ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { MatDialog } from '@angular/material/dialog';
import {
  AdminClubesService, ClubResumen, ClubesFiltros,
} from '../../../services/admin-clubes.service';

@Component({
  selector: 'app-admin-clubes',
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-clubes.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminClubesComponent implements OnInit {
  private readonly service    = inject(AdminClubesService);
  private readonly fb         = inject(FormBuilder);
  private readonly router     = inject(Router);
  private readonly auth       = inject(AuthService);
  private readonly snackbar   = inject(SnackbarService);
  private readonly dialog     = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading      = signal(false);
  readonly clubes       = signal<ClubResumen[]>([]);
  readonly total        = signal(0);
  readonly pagina       = signal(1);
  readonly totalPaginas = signal(1);

  private readonly PORPAGINA = 20;

  readonly estados = [
    { value: 'todos',  label: 'Todos'     },
    { value: 'true',   label: 'Activos'   },
    { value: 'false',  label: 'Inactivos' },
  ];

  readonly filtrosForm = this.fb.group({
    busqueda: [''],
    activo:   ['todos' as string],
  });

  readonly columnas = ['nombre', 'ciudad', 'deporte', 'totales', 'estado', 'acciones'];

  readonly rangoTexto = computed(() => {
    const t = this.total();
    if (t === 0) return 'Sin clubes';
    const desde = (this.pagina() - 1) * this.PORPAGINA + 1;
    const hasta = Math.min(this.pagina() * this.PORPAGINA, t);
    return `${desde}–${hasta} de ${t}`;
  });

  ngOnInit(): void {
    this.cargar();
    this.filtrosForm.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => { this.pagina.set(1); this.cargar(); });
  }

  private cargar(): void {
    this.loading.set(true);
    const f = this.filtrosForm.getRawValue();
    const filtros: ClubesFiltros = {
      busqueda:  f.busqueda?.trim() || null,
      activo:    f.activo === 'todos' ? null : f.activo === 'true',
      pagina:    this.pagina(),
      porPagina: this.PORPAGINA,
    };
    this.service.listar(filtros).subscribe({
      next: res => {
        this.clubes.set(res.clubes);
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

  verDetalle(c: ClubResumen): void {
    this.router.navigate(['/admin/clubes', c.id]);
  }

  toggleEstado(c: ClubResumen): void {
    const activar = !c.activo;
    const ref = this.dialog.open(ConfirmDialog, {
      panelClass:    'app-dialog',
      backdropClass: 'app-dialog-backdrop',
      data: {
        titulo:         activar ? 'Habilitar club' : 'Deshabilitar club',
        descripcion:    activar
          ? `¿Habilitar el club "${c.nombre}"?`
          : `¿Deshabilitar el club "${c.nombre}"? Seguirá existiendo pero quedará inactivo.`,
        textoConfirmar: activar ? 'Sí, habilitar' : 'Sí, deshabilitar',
      } satisfies ConfirmDialogData,
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.service.cambiarEstado(c.id, activar).subscribe({
        next: () => {
          this.snackbar.success(activar ? 'Club habilitado' : 'Club deshabilitado');
          this.cargar();
        },
      });
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
