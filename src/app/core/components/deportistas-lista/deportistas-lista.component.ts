import { ChangeDetectorRef, Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';

interface Deportista {
    id: number;
    nombres: string;
    apellidos: string;
    documentoNumero: string;
    municipio: string;
    telefono: string;
    sede: { id: number; nombre: string };
    nivel: { id: number; nombre: string };
    fechaIngreso: Date;
    tieneCarnet: boolean;
    fotoUrl: string;
}

interface Sede {
    id: number;
    nombre: string;
}

interface Nivel {
    id: number;
    nombre: string;
}

@Component({
    selector: 'app-deportistas-lista',
    standalone: true,
    imports: [
        FormsModule,
        MatCardModule,
        MatTableModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatChipsModule,
        MatTooltipModule
    ],
    templateUrl: './deportistas-lista.component.html'
})
export class DeportistasListaComponent implements OnInit {
    displayedColumns: string[] = ['foto', 'nombre', 'documento', 'municipio', 'telefono', 'sede', 'nivel', 'carnet', 'acciones'];
    deportistas = signal<Deportista[]>([]);
    filteredDeportistas = signal<Deportista[]>([]);
    sedes = signal<Sede[]>([]);
    niveles = signal<Nivel[]>([]);
    loading = signal(false);

    filtros = {
        sedeId: null as number | null,
        nivelId: null as number | null
    };

    clubUuid = '9eccb128-4846-11f1-bd87-7c10c942aded'; // Quemado temporalmente

    constructor(private readonly http: HttpClient, private readonly cdr: ChangeDetectorRef) { }

    ngOnInit() {
        this.cargarDeportistas();
        this.cargarFiltros();
    }

    cargarDeportistas() {
        this.loading.set(true);
        let url = `http://localhost:3000/api/clubes/${this.clubUuid}/deportistas`;

        this.http.get<Deportista[]>(url).subscribe({
            next: (data) => {
                this.deportistas.set(data);
                this.filteredDeportistas.set(data);
                this.loading.set(false);
            },
            error: (error) => {
                console.error(error);
                this.loading.set(false);
            }
        });
    }

    initial(str: string): string {
        return str?.charAt(0)?.toUpperCase() ?? '';
    }

    cargarFiltros() {
        this.http.get<Sede[]>(`http://localhost:3000/api/clubes/${this.clubUuid}/sedes`).subscribe({
            next: (data) => this.sedes.set(data)
        });
        this.http.get<Nivel[]>(`http://localhost:3000/api/clubes/${this.clubUuid}/niveles`).subscribe({
            next: (data) => this.niveles.set(data)
        });
    }

    aplicarFiltros() {
        this.cargarDeportistas();
    }

    limpiarFiltros() {
        this.filtros = { sedeId: null, nivelId: null };
        this.cargarDeportistas();
    }

    verDetalle(id: number) {
        // Navegar a detalle del deportista
        console.log('Ver detalle:', id);
    }

    getNombreCompleto(deportista: Deportista): string {
        return `${deportista.nombres} ${deportista.apellidos}`;
    }

    getFotoUrl(deportista: Deportista): string {
        return deportista.fotoUrl || 'assets/default-avatar.png';
    }
}