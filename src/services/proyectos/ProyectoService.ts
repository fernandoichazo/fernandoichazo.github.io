import type { ImageMetadata } from 'astro';
import type {
  CategoriaProyecto,
  Diagrama,
  DiagramasProyecto,
  Proyecto,
  ProyectoDetalle,
  ResumenProyectos,
} from '@interfaces/proyectos';
import { cadaIdioma, enIdioma, verificarIds, IDIOMA_POR_DEFECTO, type Idioma, type PorIdioma } from '@langs';
import { resolverImagen } from '@lib/imagenes';
import proyectosEs from '@data/es/proyectos/proyectos.json';
import categoriasEs from '@data/es/proyectos/categorias.json';
import proyectosEn from '@data/en/proyectos/proyectos.json';
import categoriasEn from '@data/en/proyectos/categorias.json';
import diagramasEs from '@data/es/proyectos/diagramas.json';
import diagramasEn from '@data/en/proyectos/diagramas.json';

const proyectos: PorIdioma<Proyecto[]> = {
  es: proyectosEs as Proyecto[],
  en: proyectosEn as Proyecto[],
};
const categorias: PorIdioma<CategoriaProyecto[]> = { es: categoriasEs, en: categoriasEn };

verificarIds('proyectos/proyectos.json', proyectos);
verificarIds('proyectos/categorias.json', categorias);

const diagramas: PorIdioma<DiagramasProyecto[]> = {
  es: diagramasEs as unknown as DiagramasProyecto[],
  en: diagramasEn as unknown as DiagramasProyecto[],
};
verificarIds('proyectos/diagramas.json', diagramas);
for (const [idioma, lista] of cadaIdioma(diagramas)) {
  const ids = new Set(enIdioma(proyectos, idioma).map((proyecto) => proyecto.id));
  for (const item of lista) {
    if (!ids.has(item.id)) {
      throw new Error(`${idioma}/proyectos/diagramas.json: el proyecto "${item.id}" no existe en proyectos.json.`);
    }
  }
}

const ID_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

for (const [idioma, lista] of cadaIdioma(proyectos)) {
  const categoriasIdioma = enIdioma(categorias, idioma);
  for (const proyecto of lista) {
    if (!ID_VALIDO.test(proyecto.id)) {
      throw new Error(
        `${idioma}/proyectos/proyectos.json: el id "${proyecto.id}" no sirve como URL (usa minúsculas, números y guiones).`,
      );
    }
    if (!categoriasIdioma.some((categoria) => categoria.id === proyecto.categoriaId)) {
      throw new Error(
        `${idioma}/proyectos/proyectos.json: "${proyecto.id}" usa la categoría "${proyecto.categoriaId}", que no existe en proyectos/categorias.json.`,
      );
    }
  }
}

const PESO_ESTADO = { online: 0, desarrollo: 1, archivado: 2 } as const;

const porRelevancia = (a: Proyecto, b: Proyecto) => {
  if (a.destacado !== b.destacado) return a.destacado ? -1 : 1;
  if (a.estado !== b.estado) return PESO_ESTADO[a.estado] - PESO_ESTADO[b.estado];
  return b.fecha.localeCompare(a.fecha);
};

const porFecha = (a: Proyecto, b: Proyecto) => b.fecha.localeCompare(a.fecha);

function detallar(idioma: Idioma, lista: Proyecto[]): ProyectoDetalle[] {
  const nombres = new Map(enIdioma(categorias, idioma).map((categoria) => [categoria.id, categoria.nombre]));
  return lista.map((proyecto) => ({ ...proyecto, nombreCategoria: nombres.get(proyecto.categoriaId)! }));
}

export const ProyectoService = {
  async getAll(idioma: Idioma): Promise<ProyectoDetalle[]> {
    return detallar(idioma, [...enIdioma(proyectos, idioma)].sort(porRelevancia));
  },

  async getDestacados(idioma: Idioma): Promise<ProyectoDetalle[]> {
    return detallar(idioma, enIdioma(proyectos, idioma).filter((p) => p.destacado).sort(porRelevancia));
  },

  async getArchivo(idioma: Idioma): Promise<ProyectoDetalle[]> {
    return detallar(idioma, enIdioma(proyectos, idioma).filter((p) => !p.destacado).sort(porFecha));
  },

  async getCategorias(idioma: Idioma, soloCon?: Proyecto[]): Promise<CategoriaProyecto[]> {
    const lista = enIdioma(categorias, idioma);
    if (!soloCon) return [...lista];
    const usadas = new Set(soloCon.map((proyecto) => proyecto.categoriaId));
    return lista.filter((categoria) => usadas.has(categoria.id));
  },

  async getResumen(idioma: Idioma): Promise<ResumenProyectos> {
    const lista = enIdioma(proyectos, idioma);
    const fechas = lista.map((proyecto) => proyecto.fecha).sort();
    return {
      total: lista.length,
      online: lista.filter((proyecto) => proyecto.estado === 'online').length,
      ultimaActualizacion: fechas.at(-1) ?? null,
    };
  },

  getIds(): string[] {
    return enIdioma(proyectos, IDIOMA_POR_DEFECTO).map((proyecto) => proyecto.id);
  },

  async getById(idioma: Idioma, id: string): Promise<ProyectoDetalle> {
    const proyecto = enIdioma(proyectos, idioma).find((item) => item.id === id);
    if (!proyecto) throw new Error(`${idioma}/proyectos/proyectos.json: no existe el proyecto "${id}".`);
    return detallar(idioma, [proyecto])[0];
  },

  async getDiagramas(idioma: Idioma, id: string): Promise<Diagrama[]> {
    return enIdioma(diagramas, idioma).find((item) => item.id === id)?.diagramas ?? [];
  },

  async getImagenes(proyecto: Proyecto): Promise<ImageMetadata[]> {
    return (proyecto.imagenes ?? []).map((archivo) => resolverImagen('proyectos', archivo)!);
  },
};
