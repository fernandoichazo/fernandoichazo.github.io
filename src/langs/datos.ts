import { IDIOMA_POR_DEFECTO, type Idioma } from './config';

export type PorIdioma<T> = Record<typeof IDIOMA_POR_DEFECTO, T> & Partial<Record<Idioma, T>>;

export function enIdioma<T>(datos: PorIdioma<T>, idioma: Idioma): T {
  return datos[idioma] ?? datos[IDIOMA_POR_DEFECTO];
}

export function cadaIdioma<T>(datos: PorIdioma<T>): [Idioma, T][] {
  return Object.entries(datos) as [Idioma, T][];
}

export function verificarIds(archivo: string, datos: PorIdioma<{ id: string }[]>): void {
  const base = datos[IDIOMA_POR_DEFECTO].map((item) => item.id).sort();
  for (const [idioma, lista] of cadaIdioma(datos)) {
    const ids = lista.map((item) => item.id).sort();
    if (ids.join('|') !== base.join('|')) {
      throw new Error(
        `${archivo}: los ids en "${idioma}" [${ids.join(', ')}] no coinciden con "${IDIOMA_POR_DEFECTO}" [${base.join(', ')}].`,
      );
    }
  }
}
