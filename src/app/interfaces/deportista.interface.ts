export interface Deportista {
    id: number;
    nombres: string;
    apellidos: string;
    documentoNumero: string;
    municipio: string;
    telefono: string;
    sede: Sede;
    grupo: Grupo;
    fechaIngreso: Date;
    tieneCarnet: boolean;
    fotoUrl: string;

    tipoDocumento: any;
    edad: number;
    genero: any;
    estado: any;
    valorMensualidad: number;
}

export interface Sede     { id: number; nombre: string; }
export interface Grupo    { id: number; nombre: string; }
export interface Catalogo { id: number; nombre: string; }

export interface DeportistaDetalle {
  id:               number;
  nombres:          string | null;
  apellidos:        string | null;
  edad?:            number;
  fechaNacimiento:  string | null;
  documentoNumero:  string | null;
  telefono:         string | null;
  municipio:        string | null;
  condicionMedica?: string | null;
  eps?:             string | null;
  tieneCarnet:      boolean;
  fotoUrl:          string | null;
  fechaIngreso:     string | null;
  sede:             { id: number; nombre: string } | null;
  grupo:            { id: number; nombre: string } | null;
  tipoDocumento:    { id: number; codigo: string; nombre: string } | null;
  genero:           { id: number; codigo: string; nombre: string } | null;
  tipoSangre?:        { id: number; nombre: string };
  tipoMensualidadId?: number | null;
  estado:             { id: number; nombre: string };
  acudiente?: {
    id?:              number;
    nombres?:         string | null;
    apellidos?:       string | null;
    telefono?:        string | null;
    documentoNumero?: string | null;
    email?:           string | null;
    tipoDocumento?:   { id: number; codigo: string; nombre: string } | null;
    parentesco?:      { id: number; nombre: string } | null;
  } | null;
}

export interface TokenValidation {
    valido: boolean;
    mensaje: string;
    expiracion?: Date;
}