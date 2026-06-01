import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

import { FormularioService } from '../../core/services/formulario.service';

// Angular Material
import { MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
    selector: 'app-formulario',
    standalone: true,
    imports: [
        ReactiveFormsModule,
        MatStepperModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatButtonModule,
        MatCheckboxModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatSnackBarModule,
        MatCardModule
    ],
    templateUrl: './formulario.component.html'
})
export class FormularioComponent implements OnInit {

    nombreArchivos = {
        documento: '',
        acudiente: '',
        eps: '',
        foto: ''
    };

    formularioForm: FormGroup;
    token: string = '';
    tokenValido: boolean = false;
    mensajeError: string = '';
    loading: boolean = false;
    
    mostrarModalHabeas = false;
    mostrarModalTerminos = false;

    constructor(
        private readonly route: ActivatedRoute,
        private readonly router: Router,
        private readonly fb: FormBuilder,
        private readonly formularioService: FormularioService,
        private readonly snackBar: MatSnackBar
    ) {
        this.formularioForm = this.fb.group({
            municipio: ['', Validators.required],
            departamento: ['', Validators.required],
            tipoIdentificacion: ['CC', Validators.required],
            direccion: ['', Validators.required],
            barrio: ['', Validators.required],
            telefono: ['', [Validators.required, Validators.pattern('^[0-9]{7,15}$')]],
            eps: ['', Validators.required],
            alergicoA: [''],
            grupoSanguineo: [''],
            establecimientoEducativo: [''],
            nivelEducativo: [''],
            documentoPdf: [null, Validators.required],
            acudientePdf: [null, Validators.required],
            epsPdf: [null, Validators.required],
            fotoPdf: [null, Validators.required],
            aceptaHabeasData: [false, Validators.requiredTrue],
            aceptaTerminos: [false, Validators.requiredTrue]
        });
    }

    ngOnInit() {
        this.token = this.route.snapshot.params['token'];
        if (this.token) {
            this.validarToken();
        } else {
            this.mensajeError = 'Token no proporcionado';
        }
    }

    validarToken() {
        this.loading = true;
        this.formularioService.validarToken(this.token).subscribe({
            next: (response) => {
                this.tokenValido = response.valido;
                this.loading = false;
            },
            error: (error) => {
                this.mensajeError = error.error?.error || 'Formulario no válido o expirado';
                this.tokenValido = false;
                this.loading = false;
            }
        });
    }

    onFileChange(event: any, campo: string) {
        const file = event.target.files[0];
        if (file?.type === 'application/pdf') {
            this.formularioForm.patchValue({ [campo]: file });
            
            // Guardar nombre del archivo para mostrarlo
            if (campo === 'documentoPdf') this.nombreArchivos.documento = file.name;
            if (campo === 'acudientePdf') this.nombreArchivos.acudiente = file.name;
            if (campo === 'epsPdf') this.nombreArchivos.eps = file.name;
            if (campo === 'fotoPdf') this.nombreArchivos.foto = file.name;
            
        } else {
            this.snackBar.open('Solo se permiten archivos PDF', 'Cerrar', { duration: 3000 });
            event.target.value = '';
        }
    }

    abrirModal(tipo: string) {
        if (tipo === 'habeas') {
            this.mostrarModalHabeas = true;
        } else {
            this.mostrarModalTerminos = true;
        }
    }

    aceptarModal(tipo: string) {
        if (tipo === 'habeas') {
            this.formularioForm.patchValue({ aceptaHabeasData: true });
            this.mostrarModalHabeas = false;
        } else {
            this.formularioForm.patchValue({ aceptaTerminos: true });
            this.mostrarModalTerminos = false;
        }
    }

    cerrarModal(tipo: string) {
        if (tipo === 'habeas') {
            this.mostrarModalHabeas = false;
        } else {
            this.mostrarModalTerminos = false;
        }
    }

    onSubmit() {
        if (this.formularioForm.invalid) {
            this.snackBar.open('Complete todos los campos requeridos', 'Cerrar', { duration: 3000 });
            return;
        }

        const formData = new FormData();
        const valores = this.formularioForm.value;

        // Campos de texto
        const camposTexto = [
            'municipio', 'departamento', 'tipoIdentificacion', 'direccion',
            'barrio', 'telefono', 'eps', 'alergicoA', 'grupoSanguineo',
            'establecimientoEducativo', 'nivelEducativo', 'aceptaHabeasData', 'aceptaTerminos'
        ];

        camposTexto.forEach(campo => {
            if (valores[campo] !== null && valores[campo] !== undefined) {
                formData.append(campo, valores[campo]);
            }
        });

        // Archivos
        if (valores.documentoPdf) formData.append('documento', valores.documentoPdf);
        if (valores.acudientePdf) formData.append('acudiente', valores.acudientePdf);
        if (valores.epsPdf) formData.append('eps', valores.epsPdf);
        if (valores.fotoPdf) formData.append('foto', valores.fotoPdf);

        this.loading = true;
        this.formularioService.guardarFormulario(this.token, formData).subscribe({
            next: () => {
                this.snackBar.open('Formulario guardado exitosamente', 'Cerrar', { duration: 5000 });
                this.router.navigate(['/exitoso']);
            },
            error: (error) => {
                this.mensajeError = error.error?.error || 'Error al guardar';
                this.snackBar.open(this.mensajeError, 'Cerrar', { duration: 5000 });
                this.loading = false;
            }
        });
    }
}