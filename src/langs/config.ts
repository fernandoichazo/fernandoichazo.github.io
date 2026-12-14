export const IDIOMAS = ['es', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const IDIOMA_POR_DEFECTO = 'en' satisfies Idioma;

export const NOMBRES_NATIVOS: Record<Idioma, string> = {
  es: 'Español',
  en: 'English',
};

export const CLAVE_IDIOMA = 'fic:lang';

export function esIdioma(valor: unknown): valor is Idioma {
  return typeof valor === 'string' && (IDIOMAS as readonly string[]).includes(valor);
}
