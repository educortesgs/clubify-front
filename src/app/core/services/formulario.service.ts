import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TokenValidation } from '../../interfaces/deportista.interface';

@Injectable({ providedIn: 'root' })
export class FormularioService {
    private readonly apiUrl = 'http://localhost:3000/api';

    constructor(private readonly http: HttpClient) {}

    validarToken(token: string): Observable<TokenValidation> {
        return this.http.get<TokenValidation>(`${this.apiUrl}/validar-token/${token}`);
    }

    guardarFormulario(token: string, formData: FormData): Observable<any> {
        return this.http.post(`${this.apiUrl}/guardar-formulario/${token}`, formData);
    }
}