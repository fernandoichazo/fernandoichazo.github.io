export interface Biografia {
  presentacion: string;
  directiva: string;
  cierre: string;
}

export interface Pasion {
  id: string;
  titulo: string;
  descripcion: string;
}

export interface Pasatiempo {
  id: string;
  nombre: string;
  descripcion: string;
  frecuencia: string;
}

export interface Atributo {
  id: string;
  nombre: string;
  valor: number;
  descripcion: string;
}

export interface EstadoActual {
  id: string;
  etiqueta: string;
  valor: string;
}

export interface DatoCurioso {
  id: string;
  texto: string;
}
