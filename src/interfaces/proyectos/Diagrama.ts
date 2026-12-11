// Diagramas de arquitectura de cada proyecto: src/data/<idioma>/proyectos/diagramas.json.

/** Una primitiva del SVG; los atributos se copian tal cual (x, y, width, d, class…). */
export interface ElementoDiagrama {
  tipo: 'rect' | 'text' | 'path' | 'circle';
  atributos: Record<string, string | number>;
  /** Contenido de los <text>. */
  texto?: string;
  /** Lleva la punta de flecha del diagrama al final del trazo. */
  flecha?: boolean;
}

export interface Diagrama {
  /** Nombre de la pestaña ("Contexto", "Capas"…). */
  titulo: string;
  /** Pie de figura sin el "Fig. n — " (se numera al pintar). */
  descripcion: string;
  viewBox: string;
  elementos: ElementoDiagrama[];
}

export interface DiagramasProyecto {
  /** Id del proyecto en proyectos.json. */
  id: string;
  diagramas: Diagrama[];
}
