/** Objeto del inventario personal. Su `id` también elige el dibujo en `InventoryArt.astro`. */
export interface ItemInventario {
  id: string;
  nombre: string;
  cantidad: number;
  peso: number;
  valor: string;
  uso: string;
  descripcion: string;
  /** Rasgos que el objeto aporta, p. ej. "+2 Paciencia". */
  efectos: string[];
}

export interface CategoriaInventario {
  id: string;
  nombre: string;
  /** Texto general de la pestaña, en primera persona: qué es el pasatiempo y qué me aporta. */
  descripcion: string;
  items: ItemInventario[];
}

export interface Inventario {
  /** `true` mientras el contenido sea de ejemplo y deba reemplazarse por el real. */
  provisional: boolean;
  categorias: CategoriaInventario[];
}
