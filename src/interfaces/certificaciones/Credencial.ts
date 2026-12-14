export type CategoriaCredencial = 'certificacion' | 'competencia' | 'curso' | 'idioma';

export type EstadoCredencial = 'verificada' | 'sin-enlace' | 'expirada' | 'en-progreso';

export interface Credencial {
  id: string;
  titulo: string;
  emisor: string;
  categoria: CategoriaCredencial;
  emision: string | null;
  expiracion: string | null;
  credencialId: string | null;
  url: string | null;
  resultado: string | null;
  horas: number | null;
  progreso: number | null;
  habilidades: string[];
  imagen: string | null;
  destacado: boolean;
}

export interface CredencialDetalle extends Credencial {
  estado: EstadoCredencial;
  nombresHabilidades: string[];
}
