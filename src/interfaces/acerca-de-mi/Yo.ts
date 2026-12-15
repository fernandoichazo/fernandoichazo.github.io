/** Fotografía de la pestaña "Yo". `archivo` vive en `src/images/acerca-de-mi/`. */
export interface FotoYo {
  archivo: string;
  /** Texto alternativo: qué se ve en la foto. */
  alt: string;
  /** Pie de foto opcional. */
  pie: string | null;
}

export interface AnecdotaYo {
  id: string;
  /** Cuándo pasó, en texto libre ("2019", "Verano de 2021"). */
  cuando: string | null;
  /** Dónde pasó. */
  donde: string | null;
  titulo: string;
  /** Un párrafo por elemento. */
  parrafos: string[];
  foto: FotoYo | null;
}

/** Pestaña "Yo" de Acerca de mí: una página de una sola columna con fotos y anécdotas. */
export interface Yo {
  /** `true` mientras el contenido sea de ejemplo y deba reemplazarse por el real. */
  provisional: boolean;
  /** Nombre de la pestaña. */
  pestana: string;
  titular: string;
  intro: string;
  /** Foto principal; si es `null` se usa la foto del perfil. */
  foto: FotoYo | null;
  anecdotas: AnecdotaYo[];
  cierre: string;
}
