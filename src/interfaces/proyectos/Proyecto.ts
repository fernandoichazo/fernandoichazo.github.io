export type EstadoProyecto = 'online' | 'desarrollo' | 'archivado';

export interface CategoriaProyecto {
  id: string;
  nombre: string;
}

export interface EnlacesProyecto {
  github: string | null;
  demo: string | null;
}

export interface Proyecto {
  id: string;
  nombre: string;
  descripcion: string;
  tagline: string;
  problema: string | null;
  solucion: string | null;
  uso: string | null;
  resultado: string | null;
  rol: string;
  stack: string[];
  arquitecturas: string[];
  categoriaId: string;
  fecha: string;
  estado: EstadoProyecto;
  destacado: boolean;
  imagenes: string[] | null;
  enlaces: EnlacesProyecto;
}

export interface ProyectoDetalle extends Proyecto {
  nombreCategoria: string;
}

export interface ResumenProyectos {
  total: number;
  online: number;
  ultimaActualizacion: string | null;
}
