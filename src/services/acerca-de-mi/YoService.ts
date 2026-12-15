import type { ImageMetadata } from 'astro';
import type { Yo } from '@interfaces/acerca-de-mi';
import { cadaIdioma, enIdioma, verificarIds, type Idioma, type PorIdioma } from '@langs';
import { resolverImagen } from '@lib/imagenes';
import yoEs from '@data/es/acerca-de-mi/yo.json';
import yoEn from '@data/en/acerca-de-mi/yo.json';

const yo: PorIdioma<Yo> = { es: yoEs, en: yoEn };
const archivo = 'acerca-de-mi/yo.json';

verificarIds(
  `${archivo} (anécdotas)`,
  Object.fromEntries(cadaIdioma(yo).map(([idioma, datos]) => [idioma, datos.anecdotas])) as unknown as PorIdioma<Yo['anecdotas']>,
);

// Falla el build si una foto no existe en src/images/acerca-de-mi/.
for (const [, datos] of cadaIdioma(yo)) {
  resolverImagen('acerca-de-mi', datos.foto?.archivo ?? null);
  for (const anecdota of datos.anecdotas) resolverImagen('acerca-de-mi', anecdota.foto?.archivo ?? null);
}

export const YoService = {
  async getYo(idioma: Idioma): Promise<Yo> {
    return enIdioma(yo, idioma);
  },

  /** Imagen procesable de una foto de la pestaña, o `null` si no hay. */
  getImagen(archivo: string | null | undefined): ImageMetadata | null {
    return resolverImagen('acerca-de-mi', archivo ?? null);
  },
};
