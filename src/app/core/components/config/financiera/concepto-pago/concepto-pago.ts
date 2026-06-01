import { Component, OnInit, inject, signal, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CurrencyPipe } from '@angular/common';
import { MaterialModule } from '../../../../../../material.module';
import { SpinnerService } from '../../../../../shared/services/spinner.service';
import { ConceptoPago, ConceptoPagoPayload, FinancieraService } from '../../../../services/financiera.service';
import { MilesInputDirective } from '../../../../../shared/directives/miles-input.directive';

@Component({
  selector: 'app-concepto-pago',
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe, MilesInputDirective],
  templateUrl: './concepto-pago.html',
})
export class ConceptosPago implements OnInit {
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

  readonly conceptos = signal<ConceptoPago[]>([]);
  readonly guardando = signal(false);
  readonly editando  = signal<ConceptoPago | null>(null);

  readonly columnas = ['nombre', 'valorDefecto', 'usos', 'estado', 'acciones'];

  readonly form = this.fb.group({
    nombre:       ['', Validators.required],
    descripcion:  [''],
    esExterno:    [false],
    valorDefecto: [null as number | null],
  });

  ngOnInit(): void {
    this.cargar();
  }

  private cargar(): void {
    this.spinner.show();
    this.financieraService.getConceptosPago().subscribe({
      next:  data => { this.conceptos.set(data); this.spinner.hide(); },
      error: ()   => this.spinner.hide(),
    });
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset({ esExterno: false });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  abrirEditar(c: ConceptoPago): void {
    this.editando.set(c);
    this.form.patchValue({
      nombre:       c.nombre,
      descripcion:  c.descripcion,
      esExterno:    c.esExterno    ?? false,
      valorDefecto: c.valorDefecto == null ? null : Math.round(Number(c.valorDefecto)),
    });
    this.dialogRef = this.dialog.open(this.dialogTpl, this.DIALOG_CONFIG);
    this.dialogRef.afterClosed().subscribe(() => this._resetForm());
  }

  cerrarModal(): void {
    this.dialogRef?.close();
  }

  private _resetForm(): void {
    this.editando.set(null);
    this.form.reset({ esExterno: false });
  }

  guardar(): void {
    if (this.form.invalid || this.guardando()) return;
    const v = this.form.getRawValue();

    const payload: ConceptoPagoPayload = {
      nombre:       v.nombre       ?? '',
      descripcion:  v.descripcion  ?? '',
      esExterno:    v.esExterno    ?? false,
      valorDefecto: v.valorDefecto == null ? null : Math.round(Number(v.valorDefecto)),
    };

    const editando = this.editando();
    this.guardando.set(true);

    const req$ = editando
      ? this.financieraService.actualizarConceptoPago(editando.id, payload)
      : this.financieraService.crearConceptoPago(payload);

    req$.subscribe({
      next:  () => { this.cerrarModal(); this.cargar(); this.guardando.set(false); },
      error: () => this.guardando.set(false),
    });
  }

  toggleEstado(c: ConceptoPago): void {
    this.financieraService.toggleEstadoConceptoPago(c.id, !c.activo).subscribe({
      next: () => this.cargar(),
    });
  }
}
