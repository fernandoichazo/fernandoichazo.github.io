import type { Idioma } from '@langs/config';

export const availability = {
  status: 'OPEN FOR RECRUITMENT',
} as const;

export const system = {
  os: 'ROBCO INDUSTRIES UNIFIED OPERATING SYSTEM (ROBCO-UOS) v4.0.1',
  osShort: 'ROBCO-UOS v4.0.1',
  copyright: 'COPYRIGHT 2075-2077 ROBCO INDUSTRIES',
} as const;

export type DirectivaId = 'perfil' | 'proyectos' | 'certificaciones' | 'acerca-de-mi';

export interface Directive {
  id: DirectivaId;
  key: '1' | '2' | '3' | '4';
  slugs: Record<Idioma, string>;
  file: string;
  recommended?: boolean;
}

export const directives: Directive[] = [
  { id: 'perfil', key: '1', slugs: { es: 'perfil', en: 'profile' }, file: 'PROFILE_DATA.EXE' },
  {
    id: 'proyectos',
    key: '2',
    slugs: { es: 'proyectos', en: 'projects' },
    file: 'PROJECTS_ARCHIVE.DAT',
  },
  { id: 'certificaciones', key: '3', slugs: { es: 'certificaciones', en: 'certifications' }, file: 'VERIFIED_CREDS.LOG' },
  { id: 'acerca-de-mi', key: '4', slugs: { es: 'acerca-de-mi', en: 'about-me' }, file: 'BIOGRAPHY_STREAM.TXT' },
];
