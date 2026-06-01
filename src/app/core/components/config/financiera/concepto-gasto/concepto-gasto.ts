import { Component, OnInit, inject, signal, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CurrencyPipe } from '@angular/common';
import { MaterialModule } from '../../../../../../material.module';
import { SpinnerService } from '../../../../../shared/services/spinner.service';
import { ConceptoGasto, FinancieraService } from '../../../../services/financiera.service';

@Component({
  selector: 'app-concepto-gasto',
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe],
  templateUrl: './concepto-gasto.html',
})
export class ConceptosGasto implements OnInit {
  private readonly fb                = inject(FormBuilder);
  private readonly financieraService = inject(FinancieraService);
  private readonly spinner           = inject(SpinnerService);
  private readonly dialog            = inject(MatDialog);

  @ViewChild('dialogTpl') private readonly dialogTpl!: TemplateRef<void>;
  private dialogRef?: MatDialogRef<unknown>;

  private readonly DIALOG_CONFIG = {
    panelClass:    'app-dialog',
    backdropClass: 'app-dialog-backdrop',
    width:         '448px',
    maxWidth:      '95vw',
    maxHeight:     '90vh',
  } as const;

  readonly conceptos = signal<ConceptoGasto[]>([]);
  readonly guardando = signal(false);
  readonly editando  = signal<ConceptoGasto | null>(null);

  readonly columnas = ['nombre', 'valor', 'usos', 'estado', 'acciones'];

  readonly form = this.fb.group({
    nombre:      ['', Validators.required],
    descripcion: [''],
    valor:       [null as number | null],
  });

  ngOnInit(): void {
    this.cargar();
  }

  private cargar(): void {
    this.spinner.show();
    this.financieraService.getConceptosGasto().subscribe({
      next:  data => { this.conceptos.set(data); this.spinner.hide(); },
      error: ()   => this.spinner.hide(),
    });
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset();
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  abrirEditar(c: ConceptoGasto): void {
    this.editando.set(c);
    this.form.patchValue({ nombre: c.nombre, descripcion: c.descripcion, valor: c.valor ?? null });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  private _resetForm(): void {
    this.editando.set(null);
    this.form.reset();
  }

  guardar(): void {
    if (this.form.invalid || this.guardando()) return;
    const { nombre, descripcion, valor } = this.form.getRawValue();
    const payload = {
      nombre:      nombre      ?? '',
      descripcion: descripcion ?? '',
      ...(valor != null && { valor }),
    };
    const editando = this.editando();

    this.guardando.set(true);
    const req$ = editando
      ? this.financieraService.actualizarConceptoGasto(editando.id, payload)
      : this.financieraService.crearConceptoGasto(payload);

    req$.subscribe({
      next: () => { this.cerrarModal(); this.cargar(); this.guardando.set(false); },
      error: () => this.guardando.set(false),
    });
  }

  toggleEstado(c: ConceptoGasto): void {
    this.financieraService.toggleEstadoConceptoGasto(c.id, !c.activo).subscribe({
      next: () => this.cargar(),
    });
  }
}
