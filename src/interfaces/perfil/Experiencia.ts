export interface Experiencia {
  id: string;
  cargo: string;
  empresa: string;
  ubicacion: string;
  inicio: string;
  fin: string | null;
  descripcion: string;
  tecnologias: string[];
}
