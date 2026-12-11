// Textos de interfaz en inglés. Este diccionario define las claves: los demás idiomas se
// declaran con el tipo Diccionario, así que una traducción faltante no pasa `astro check`.
import type { DirectivaId } from '@data/site';
import type { CategoriaCredencial, EstadoCredencial } from '@interfaces/certificaciones';
import type { EstadoProyecto } from '@interfaces/proyectos';

export const en = {
  meta: {
    inicioDescripcion: (nombre: string, titular: string) =>
      `Portfolio of ${nombre}, ${titular}. Projects, certifications and professional profile.`,
    directivaDescripcion: (seccion: string, nombre: string) => `${seccion}: a section of ${nombre}'s portfolio.`,
  },
  layout: {
    saltarContenido: 'Skip to content',
  },
  estado: {
    mensaje: 'READY FOR RECRUITER INSPECTION · PRESS [TAB] OR CLICK AN OPTION',
    mensajeMedio: 'READY FOR INSPECTION',
    mensajeCorto: 'READY',
    modulo: (archivo: string, secciones: number) =>
      `${archivo} · [A] PREVIOUS · [D] NEXT · [1]-[${secciones}] SECTION · [ESC] BACK`,
    moduloPendiente: (archivo: string) => `${archivo} · PRESS [ESC] TO GO BACK`,
    moduloMedio: (archivo: string) => `${archivo} · [ESC] BACK`,
    volver: '[ESC] BACK',
  },
  controles: {
    grupo: 'Display preferences',
    ajustes: 'Settings',
    crt: 'CRT',
    sonido: 'SOUND',
  },
  idioma: {
    etiqueta: 'LANG',
    grupo: 'Language',
  },
  arranque: {
    diagnostico: 'System diagnostics',
    log: [
      { text: 'INITIALIZING BOOT SEQUENCE...', result: '[OK]' },
      { text: 'MEMORY: 64KB OK | PIP-BOY PROTOCOL:', result: 'ACTIVE' },
      { text: 'VERIFYING RECRUITER ACCESS...', result: 'GRANTED' },
    ],
    omitir: '[SPACE] OR CLICK TO SKIP',
  },
  inicio: {
    bienvenida: 'WELCOME TO MY PORTFOLIO',
    monitor: {
      titulo: 'VAULT-TEC GEO-LINK',
      estado: 'SIGNAL STABLE',
    },
  },
  nav: {
    prompt: 'SELECT A NAVIGATION DIRECTIVE WITH THE KEYBOARD OR CURSOR:',
    guiaTitulo: 'V.A.T.S. RECOMMENDS:',
    guiaTexto: 'START WITH [2] TO SEE REAL CASE STUDIES',
  },
  directivas: {
    perfil: 'PROFILE',
    proyectos: 'MY PROJECTS',
    certificaciones: 'MY CERTIFICATIONS',
    'acerca-de-mi': 'ABOUT ME',
  } satisfies Record<DirectivaId, string>,
  comun: {
    volverMenu: '[ESC] BACK TO MAIN MENU',
    pestanaNueva: '(opens in a new tab)',
    subdirectorios: 'FILE SUBDIRECTORIES:',
    ejecutando: 'EXECUTING',
    cargando: 'LOADING',
  },
  modulo: {
    preparando: 'MODULE IN PREPARATION',
    cuerpo: 'THIS FILE IS BEING COMPILED AND WILL BE AVAILABLE IN THE NEXT SYSTEM UPDATE.',
  },
  perfil: {
    ubicacion: 'LOCATION:',
    enlace: 'LINK:',
    foto: (nombre: string) => `Photo of ${nombre}`,
    sinFoto: 'No profile photo',
    sinSenal: 'NO SIGNAL',
    actual: 'CURRENT',
    enCurso: 'IN PROGRESS',
    tecnologias: 'Technologies',
    secciones: {
      experiencia: 'EXPERIENCE',
      fortalezas: 'STRENGTHS',
      habilidades: 'SKILLS',
      formacion: 'EDUCATION',
    },
  },
  acercaDeMi: {
    quienSoy: 'WHO I AM',
    directivaPrincipal: '[ PRIME DIRECTIVE ]',
    descanso: 'REST MODE ENABLED',
    inventario: (objetos: number) => `${objetos} ITEMS IN INVENTORY`,
    frecuencia: 'Frequency: ',
    nivel: (valor: number, maximo: number) => `Level ${valor} of ${maximo}`,
    verProyectos: 'SEE MY PROJECTS',
    linkedin: "LET'S TALK ON LINKEDIN",
    secciones: {
      pasiones: 'PASSIONS',
      tiempoLibre: 'FREE TIME',
      comportamiento: 'BEHAVIOR',
      actualmente: 'CURRENTLY',
      datosCuriosos: 'FUN FACTS',
    },
  },
  certificaciones: {
    titulo: 'VERIFIED CREDENTIALS',
    intro:
      'Certifications, competitions and complementary training. Every credential with a link can be verified on the issuer’s platform.',
    estados: {
      verificada: 'VERIFIED',
      'sin-enlace': 'NO LINK',
      expirada: 'EXPIRED',
      'en-progreso': 'IN PROGRESS',
    } satisfies Record<EstadoCredencial, string>,
    emitida: 'ISSUED',
    expira: 'EXPIRES',
    expiro: 'EXPIRED',
    credencialId: 'ID',
    resultado: 'RESULT',
    habilidades: 'Backed skills',
    horas: (horas: number) => `${horas} h`,
    objetivo: 'TARGET',
    progreso: (porcentaje: number) => `Progress: ${porcentaje}%`,
    destacada: 'FEATURED',
    verificar: '[VERIFY]',
    verificarBloqueado: 'Available once the certification is completed',
    sinFecha: 'N/D',
    secciones: {
      certificaciones: 'TECHNICAL CERTIFICATIONS',
      competencias: 'COMPETITIONS & AWARDS',
      cursos: 'COURSES & TRAINING',
      idiomas: 'LANGUAGES',
    },
  },
  proyectos: {
    titulo: 'PROJECTS ARCHIVE',
    intro: 'Selected work. Open any record with [SEE MORE] to read the problem it solved, how it is used and the stack behind it.',
    registros: (total: number) => `${total} RECORDS FOUND`,
    enProduccion: (total: number) => `${total} IN PRODUCTION`,
    ultimaActualizacion: (fecha: string) => `LAST UPDATE ${fecha}`,
    verMas: '[SEE MORE]',
    tecnologias: 'Technologies',
    arquitecturas: 'Architecture',
    filtros: 'Filter by category',
    todos: 'ALL',
    mostrando: 'SHOWING',
    de: 'OF',
    sinResultados: 'NO RECORDS MATCH THIS FILTER.',
    cierre: {
      mensaje: 'GOT A PROJECT IN MIND?',
      transmision: 'START TRANSMISSION (LINKEDIN)',
      perfil: 'SEE MY PROFILE',
    },
    secciones: {
      destacados: 'FEATURED PROJECTS',
      archivo: 'FULL ARCHIVE',
    },
    detalle: {
      abriendo: 'OPENING RECORD',
      estados: {
        online: 'ONLINE',
        desarrollo: 'IN DEVELOPMENT',
        archivado: 'ARCHIVED',
      } satisfies Record<EstadoProyecto, string>,
      rol: 'ROLE',
      problema: 'PROBLEM',
      solucion: 'SOLUTION',
      resultado: 'RESULT',
      enlaces: 'Project links',
      github: '[VIEW ON GITHUB]',
      demo: '[LIVE DEMO]',
      captura: (nombre: string, numero: number) => `Screenshot ${numero} of ${nombre}`,
      volver: '[ESC] BACK TO PROJECTS',
      secciones: {
        resolvio: 'WHAT IT SOLVED',
        uso: 'HOW IT IS USED',
        tecnologias: 'TECHNOLOGIES & ARCHITECTURE',
        galeria: 'GALLERY',
      },
    },
  },
  fechas: {
    meses: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
    presente: 'PRESENT',
  },
  /** Textos del portafolio RobCo (src/components/robco/ y los apartados que lo usan). */
  robco: {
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
      holoEstado: 'Wanderer on watch',
    },
    proyectos: {
      nota: 'Every project on one card: what it is, what it was built with and, once opened, the problem it solved and how it is built.',
      total: (n: number) => `${n} ${n === 1 ? 'project' : 'projects'}`,
      online: (n: number) => `${n} live`,
      actualizado: (fecha: string) => `Updated ${fecha}`,
      destacados: 'Featured cases',
      archivo: 'Project archive',
      filtrar: 'Filter by category',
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
    },
    acerca: {
      nota: "What doesn't fit on a CV.",
      directiva: '— Prime directive',
      actualmente: 'Currently',
    },
    cierre: {
      linkedin: "Let's talk on LinkedIn",
      verProyectos: 'See projects',
      colofon: (nombre: string, lugar: string, anio: number) =>
        `Printed in phosphor by RobCo Industries for ${nombre}. ${lugar}, ${anio}.`,
    },
  },
};

export type Diccionario = typeof en;
