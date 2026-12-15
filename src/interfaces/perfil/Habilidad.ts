export interface CategoriaHabilidad {
  id: string;
  nombre: string;
}

export interface Habilidad {
  id: string;
  nombre: string;
  categoriaId: string;
  /** Nivel de dominio declarado, de 1 (básico) a 5 (referente). Solo lenguajes y frameworks;
   *  las metodologías y conceptos se listan sin nivel. */
  nivel?: number;
}

export interface HabilidadesPorCategoria {
  categoria: CategoriaHabilidad;
  habilidades: Habilidad[];
}
