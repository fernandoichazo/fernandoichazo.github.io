import type { DirectivaId } from '@data/site';
import type { CategoriaCredencial } from '@interfaces/certificaciones';
import type { EstadoProyecto } from '@interfaces/proyectos';

export const en = {
  meta: {
    inicio: (nombre: string, titular: string) => ({
      titulo: `${nombre} · ${titular}`,
      descripcion: `Portfolio of ${nombre}, ${titular.toLowerCase()}: projects, experience and certifications.`,
    }),
    perfil: (nombre: string, titular: string) => ({
      titulo: `Profile · ${nombre}`,
      descripcion: `Profile of ${nombre}, ${titular.toLowerCase()}: experience, skills, strengths and education.`,
    }),
    proyectos: (nombre: string, titular: string) => ({
      titulo: `Projects · ${nombre}`,
      descripcion: `Projects by ${nombre}, ${titular.toLowerCase()}: problem, solution, architecture and diagrams for each case.`,
    }),
    certificaciones: (nombre: string, titular: string) => ({
      titulo: `Certifications · ${nombre}`,
      descripcion: `Certifications of ${nombre}, ${titular.toLowerCase()}: credentials, competitions, courses and languages.`,
    }),
    'acerca-de-mi': (nombre: string, titular: string) => ({
      titulo: `About me · ${nombre}`,
      descripcion: `About ${nombre}, ${titular.toLowerCase()}: who I am, how I work and what I am up to.`,
    }),
  },
  ui: {
    saltar: 'Skip to content',
    menu: 'Menu',
    ajustes: 'Settings',
    idioma: 'Language',
    sonido: 'Sound',
    si: 'on',
    no: 'off',
    efectoCrt: 'CRT effect: ',
    sonidoDe: 'Sound: ',
    omitirIntro: 'Space or click to skip',
    volverMenu: '‹ Back to the menu',
    nuevaPestana: '(opens in a new tab)',
    datoEjemplo: 'Sample data',
    diagramaEjemplo: 'Sample diagram',
  },
  fechas: {
    meses: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    presente: 'present',
  },
  estados: {
    online: 'Live',
    desarrollo: 'In development',
    archivado: 'Archived',
  } satisfies Record<EstadoProyecto, string>,
  inicio: {
    diagnostico: 'System diagnostics',
    log: [
      ['INITIALIZING BOOT SEQUENCE...', '[OK]'],
      ['MEMORY: 64KB OK | PIP-BOY PROTOCOL:', 'ACTIVE'],
      ['VERIFYING RECRUITER ACCESS...', 'GRANTED'],
    ],
    bienvenida: 'Welcome to my portfolio',
    contenido: 'Contents',
    pista: '— Choose with 1–4, the arrow keys or the cursor.',
    geoEstado: 'Signal stable',
    geoAtaque: {
      armando: 'ARMING LAUNCH',
      fecha: 'OCT 23 2077 · 09:47',
      alerta: '⚠ LAUNCH DETECTED',
    },
    directivas: {
      perfil: {
        titulo: 'Profile',
        descripcion: 'Experience, skills and education',
        cuenta: (n: number) => `${n} ${n === 1 ? 'position' : 'positions'}`,
      },
      proyectos: {
        titulo: 'Projects',
        descripcion: 'Documented cases: problem, solution and result',
        cuenta: (n: number) => `${n} ${n === 1 ? 'project' : 'projects'}`,
      },
      certificaciones: {
        titulo: 'Certifications',
        descripcion: 'Credentials, competitions and courses',
        cuenta: (n: number) => `${n} ${n === 1 ? 'credential' : 'credentials'}`,
      },
      'acerca-de-mi': {
        titulo: 'About me',
        descripcion: 'Who I am and how I work',
        cuenta: (n: number) => `${n} ${n === 1 ? 'directive' : 'directives'}`,
      },
    } satisfies Record<DirectivaId, { titulo: string; descripcion: string; cuenta: (n: number) => string }>,
  },
  perfil: {
    nota: (n: number) => {
      const palabras = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
      return `${palabras[n] ?? n} ${n === 1 ? 'position' : 'positions'}, most recent first.`;
    },
    secciones: 'Profile sections',
    resumen: 'Summary',
    experiencia: 'Experience',
    habilidades: 'Skills',
    fortalezas: 'Strengths',
    formacion: 'Education',
    retrato: (nombre: string) => `Portrait of ${nombre}`,
    figura: (lugar: string) => `Fig. 1 — The operator, in ${lugar}.`,
    disponible: 'Open to new opportunities',
    escribirme: 'Message me on LinkedIn',
    cinta: {
      titulo: 'RobCo Holo-Deck',
      fuera: 'Holotape ejected',
      dentro: 'Playing record',
      insertar: 'Insert the holotape into the reader',
      expulsar: 'Eject the holotape from the reader',
      pantalla: 'INSERT HOLOTAPE',
      registro: 'PERSONAL RECORD',
    },
  },
  proyectos: {
    nota: 'Every project on one card: what it is, what it was built with and, once opened, the problem it solved and how it is built.',
    total: (n: number) => `${n} ${n === 1 ? 'project' : 'projects'}`,
    online: (n: number) => `${n} live`,
    actualizado: (fecha: string) => `Updated ${fecha}`,
    destacados: 'Featured cases',
    archivo: 'Project archive',
    filtrar: 'Filter by category',
    pestanas: {
      etiqueta: 'Show projects',
      todos: 'All',
      destacados: 'Featured',
      archivados: 'Archived',
      enCurso: 'In progress',
    },
    vacio: 'No project matches this filter.',
    todos: 'All',
    mostrando: 'Showing {a} of {b}',
    tecnologias: 'Technologies',
    verMas: 'See more',
    todosLosProyectos: 'All projects',
    estado: 'Status',
    inicio: 'Started',
    categoria: 'Category',
    rol: 'Role',
    secciones: 'Project sections',
    caso: 'From problem to result',
    arquitectura: 'Architecture and diagrams',
    uso: 'How it is used',
    problema: 'Problem',
    solucion: 'Solution',
    resultado: 'Result',
    patrones: 'Patterns',
    diagramas: 'Project diagrams',
    anterior: '‹ Previous',
    siguiente: 'Next ›',
    navegacion: 'Projects',
    detalle: {
      problema: 'Problem',
      decisiones: 'Decisions',
      arquitectura: 'Architecture',
      imagenes: 'Images',
    },
    siguienteSeccion: 'Next section',
    enfoque: 'Approach',
    tecnologiasElegidas: 'Chosen technologies',
    captura: (n: number, nombre: string) => `Screenshot ${n} of ${nombre}`,
    figuraCaptura: (n: number) => `Fig. ${n}`,
    sinImagenes: 'No video signal',
    sinImagenesNota: 'Screenshots for this project are being prepared.',
  },
  certificaciones: {
    nota: 'Certifications, competitions and further training, featured first, then most recent.',
    grupos: {
      certificacion: 'Technical certifications',
      competencia: 'Competitions and awards',
      curso: 'Courses and training',
      idioma: 'Languages',
    } satisfies Record<CategoriaCredencial, string>,
    enCurso: (progreso: number) => `in progress · ${progreso}%`,
    horas: (horas: number) => `${horas} h`,
    puerta: {
      titulo: 'Vault-Tec Holo-Lock',
      cerrada: 'Door sealed',
      abierta: 'Door open',
      abrir: 'Open the vault door',
      cerrar: 'Close the vault door',
    },
  },
  acerca: {
    nota: "What doesn't fit on a CV.",
    directiva: '— Prime directive',
    inventario: {
      titulo: 'Inventory',
      categorias: 'Inventory categories',
      peso: 'Weight',
      valor: 'Value',
      uso: 'Use',
      efecto: 'Effect',
      resumen: (categoria: string, n: number, peso: string) =>
        `${categoria} · ${n} ${n === 1 ? 'item' : 'items'} · total weight ${peso}`,
      pista: '← → category · ↑ ↓ item',
    },
  },
  cierre: {
    linkedin: "Let's talk on LinkedIn",
    verProyectos: 'See projects',
    colofon: (nombre: string, lugar: string, anio: number) =>
      `Printed in phosphor by RobCo Industries for ${nombre}. ${lugar}, ${anio}.`,
  },
};

export type Diccionario = typeof en;
