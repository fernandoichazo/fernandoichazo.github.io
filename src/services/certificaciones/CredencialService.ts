import type { ImageMetadata } from 'astro';
import type {
  CategoriaCredencial,
  Credencial,
  CredencialDetalle,
  EstadoCredencial,
} from '@interfaces/certificaciones';
import { HabilidadService } from '@services/perfil';
import { cadaIdioma, enIdioma, verificarIds, type Idioma, type PorIdioma } from '@langs';
import { fechaVencida } from '@lib/fechas';
import { resolverImagen } from '@lib/imagenes';
import credencialesEs from '@data/es/certificaciones/credenciales.json';
import credencialesEn from '@data/en/certificaciones/credenciales.json';

const credenciales: PorIdioma<Credencial[]> = {
  es: credencialesEs as Credencial[],
  en: credencialesEn as Credencial[],
};

verificarIds('certificaciones/credenciales.json', credenciales);

for (const [idioma, lista] of cadaIdioma(credenciales)) {
  for (const credencial of lista) {
    const { progreso } = credencial;
    if (credencial.categoria === 'certificacion' && progreso === null) {
      throw new Error(`${idioma}/certificaciones/credenciales.json: "${credencial.id}" es una certificación sin "progreso".`);
    }
    if (progreso !== null && (progreso < 0 || progreso > 100)) {
      throw new Error(`${idioma}/certificaciones/credenciales.json: "${credencial.id}" tiene progreso ${progreso} (0-100).`);
    }
  }
}

const enCurso = (credencial: Credencial) => credencial.progreso !== null && credencial.progreso < 100;

const porRelevancia = (a: Credencial, b: Credencial) => {
  if (enCurso(a) !== enCurso(b)) return enCurso(a) ? 1 : -1;
  if (enCurso(a) && enCurso(b)) return (b.progreso ?? 0) - (a.progreso ?? 0);
  if (a.destacado !== b.destacado) return a.destacado ? -1 : 1;
  if (a.emision === b.emision) return 0;
  if (a.emision === null) return 1;
  if (b.emision === null) return -1;
  return b.emision.localeCompare(a.emision);
};

function estadoDe(credencial: Credencial): EstadoCredencial {
  if (enCurso(credencial)) return 'en-progreso';
  if (credencial.expiracion && fechaVencida(credencial.expiracion)) return 'expirada';
  return credencial.url ? 'verificada' : 'sin-enlace';
}

async function detallar(idioma: Idioma, lista: Credencial[]): Promise<CredencialDetalle[]> {
  const habilidades = await HabilidadService.getAll(idioma);
  const nombres = new Map(habilidades.map((habilidad) => [habilidad.id, habilidad.nombre]));
  return lista.map((credencial) => ({
    ...credencial,
    estado: estadoDe(credencial),
    nombresHabilidades: credencial.habilidades.map((id) => {
      const nombre = nombres.get(id);
      if (!nombre) {
        throw new Error(
          `${idioma}/certificaciones/credenciales.json: "${credencial.id}" usa la habilidad "${id}", que no existe en perfil/habilidades.json.`,
        );
      }
      return nombre;
    }),
  }));
}

export const CredencialService = {
  async getAll(idioma: Idioma): Promise<CredencialDetalle[]> {
    return detallar(idioma, [...enIdioma(credenciales, idioma)].sort(porRelevancia));
  },

  async getByCategoria(idioma: Idioma, categoria: CategoriaCredencial): Promise<CredencialDetalle[]> {
    const lista = enIdioma(credenciales, idioma).filter((credencial) => credencial.categoria === categoria);
    return detallar(idioma, lista.sort(porRelevancia));
  },

  async getAgrupadas(
    idioma: Idioma,
  ): Promise<{ categoria: CategoriaCredencial; credenciales: CredencialDetalle[] }[]> {
    const orden: CategoriaCredencial[] = ['certificacion', 'competencia', 'curso', 'idioma'];
    const porDestacadaYFecha = (a: Credencial, b: Credencial) => {
      if (a.destacado !== b.destacado) return a.destacado ? -1 : 1;
      return (b.emision ?? '').localeCompare(a.emision ?? '');
    };
    const grupos = await Promise.all(
      orden.map(async (categoria) => ({
        categoria,
        credenciales: await detallar(
          idioma,
          enIdioma(credenciales, idioma)
            .filter((credencial) => credencial.categoria === categoria)
            .sort(porDestacadaYFecha),
        ),
      })),
    );
    return grupos.filter((grupo) => grupo.credenciales.length > 0);
  },

  async getImagen(credencial: Credencial): Promise<ImageMetadata | null> {
    return resolverImagen('certificaciones', credencial.imagen);
  },
};
