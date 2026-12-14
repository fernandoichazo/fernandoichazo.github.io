import type { Inventario } from '@interfaces/acerca-de-mi';
import { cadaIdioma, enIdioma, verificarIds, type PorIdioma, type Idioma } from '@langs';
import inventarioEs from '@data/es/acerca-de-mi/inventario.json';
import inventarioEn from '@data/en/acerca-de-mi/inventario.json';

const inventario: PorIdioma<Inventario> = { es: inventarioEs, en: inventarioEn };
const archivo = 'acerca-de-mi/inventario.json';

/** Proyecta cada idioma del inventario a una lista, para verificar que los ids coincidan. */
function proyectar<T>(f: (datos: Inventario) => T): PorIdioma<T> {
  return Object.fromEntries(cadaIdioma(inventario).map(([idioma, datos]) => [idioma, f(datos)])) as unknown as PorIdioma<T>;
}

verificarIds(archivo, proyectar((datos) => datos.categorias));
verificarIds(`${archivo} (ítems)`, proyectar((datos) => datos.categorias.flatMap((categoria) => categoria.items)));

for (const [idioma, datos] of cadaIdioma(inventario)) {
  for (const categoria of datos.categorias) {
    if (categoria.items.length === 0) {
      throw new Error(`${idioma}/${archivo}: la categoría "${categoria.id}" no tiene ítems.`);
    }
    for (const item of categoria.items) {
      if (!Number.isInteger(item.cantidad) || item.cantidad < 1 || !(item.peso >= 0)) {
        throw new Error(`${idioma}/${archivo}: "${item.id}" necesita una cantidad entera ≥ 1 y un peso ≥ 0.`);
      }
    }
  }
}

export const InventarioService = {
  async getInventario(idioma: Idioma): Promise<Inventario> {
    return enIdioma(inventario, idioma);
  },
};
