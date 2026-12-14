export interface CategoriaHabilidad {
  id: string;
  nombre: string;
}

export interface Habilidad {
  id: string;
  nombre: string;
  categoriaId: string;
}

export interface HabilidadesPorCategoria {
  categoria: CategoriaHabilidad;
  habilidades: Habilidad[];
}
