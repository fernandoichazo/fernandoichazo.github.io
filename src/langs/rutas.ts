import { directives, type DirectivaId } from '@data/site';
import { IDIOMAS, type Idioma } from './config';

export type Pagina = 'inicio' | DirectivaId | `proyecto:${string}`;

export const paginaProyecto = (id: string): Pagina => `proyecto:${id}`;

function slugDe(idioma: Idioma, id: DirectivaId): string {
  const directiva = directives.find((item) => item.id === id);
  if (!directiva) throw new Error(`Directiva desconocida: "${id}".`);
  return directiva.slugs[idioma];
}

export function rutaDe(idioma: Idioma, pagina: Pagina): string {
  if (pagina === 'inicio') return `/${idioma}/`;
  if (pagina.startsWith('proyecto:')) {
    return `/${idioma}/${slugDe(idioma, 'proyectos')}/${pagina.slice('proyecto:'.length)}`;
  }
  return `/${idioma}/${slugDe(idioma, pagina as DirectivaId)}`;
}

export function alternativasDe(pagina: Pagina): Record<Idioma, string> {
  return Object.fromEntries(IDIOMAS.map((idioma) => [idioma, rutaDe(idioma, pagina)])) as Record<Idioma, string>;
}
