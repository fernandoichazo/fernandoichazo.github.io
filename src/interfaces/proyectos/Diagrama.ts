export interface ElementoDiagrama {
  tipo: 'rect' | 'text' | 'path' | 'circle';
  atributos: Record<string, string | number>;
  texto?: string;
  flecha?: boolean;
}

export interface Diagrama {
  titulo: string;
  descripcion: string;
  viewBox: string;
  elementos: ElementoDiagrama[];
}

export interface DiagramasProyecto {
  id: string;
  diagramas: Diagrama[];
}
