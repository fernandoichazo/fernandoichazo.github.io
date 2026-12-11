// Textos de interfaz en español. Las claves las define en.ts (tipo Diccionario).
import type { Diccionario } from './en';

export const es: Diccionario = {
  meta: {
    inicio: (nombre, titular) => ({
      titulo: `${nombre} · ${titular}`,
      descripcion: `Portafolio de ${nombre}, ${titular.toLowerCase()}: proyectos, experiencia y certificaciones.`,
    }),
    perfil: (nombre, titular) => ({
      titulo: `Perfil · ${nombre}`,
      descripcion: `Perfil de ${nombre}, ${titular.toLowerCase()}: experiencia, habilidades, fortalezas y formación.`,
    }),
    proyectos: (nombre, titular) => ({
      titulo: `Proyectos · ${nombre}`,
      descripcion: `Proyectos de ${nombre}, ${titular.toLowerCase()}: problema, solución, arquitectura y diagramas de cada caso.`,
    }),
    certificaciones: (nombre, titular) => ({
      titulo: `Certificaciones · ${nombre}`,
      descripcion: `Certificaciones de ${nombre}, ${titular.toLowerCase()}: credenciales, competencias, cursos e idiomas.`,
    }),
    'acerca-de-mi': (nombre, titular) => ({
      titulo: `Acerca de mí · ${nombre}`,
      descripcion: `Acerca de ${nombre}, ${titular.toLowerCase()}: quién soy, cómo trabajo y en qué ando.`,
    }),
  },
  ui: {
    saltar: 'Saltar al contenido',
    menu: 'Menú',
    ajustes: 'Ajustes',
    idioma: 'Idioma',
    sonido: 'Sonido',
    si: 'sí',
    no: 'no',
    efectoCrt: 'Efecto CRT: ',
    sonidoDe: 'Sonido: ',
    omitirIntro: 'Espacio o clic para omitir',
    volverMenu: '‹ Volver al menú',
    nuevaPestana: '(se abre en una pestaña nueva)',
    datoEjemplo: 'Dato de ejemplo',
    diagramaEjemplo: 'Diagrama de ejemplo',
  },
  fechas: {
    meses: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    presente: 'presente',
  },
  estados: {
    online: 'En producción',
    desarrollo: 'En desarrollo',
    archivado: 'Archivado',
  },
  inicio: {
    diagnostico: 'Diagnóstico del sistema',
    log: [
      ['INICIALIZANDO SECUENCIA DE ARRANQUE...', '[OK]'],
      ['MEMORIA: 64KB OK | PROTOCOLO PIP-BOY:', 'ACTIVO'],
      ['VERIFICANDO ACCESO DE RECLUTADOR...', 'CONCEDIDO'],
    ],
    bienvenida: 'Bienvenido a mi portafolio',
    contenido: 'Contenido',
    pista: '— Elige con 1–4, las flechas o el cursor.',
    geoEstado: 'Señal estable',
    directivas: {
      perfil: {
        titulo: 'Perfil',
        descripcion: 'Experiencia, habilidades y formación',
        cuenta: (n) => `${n} ${n === 1 ? 'puesto' : 'puestos'}`,
      },
      proyectos: {
        titulo: 'Proyectos',
        descripcion: 'Casos documentados: problema, solución y resultado',
        cuenta: (n) => `${n} ${n === 1 ? 'proyecto' : 'proyectos'}`,
      },
      certificaciones: {
        titulo: 'Certificaciones',
        descripcion: 'Credenciales, competencias y cursos',
        cuenta: (n) => `${n} ${n === 1 ? 'credencial' : 'credenciales'}`,
      },
      'acerca-de-mi': {
        titulo: 'Acerca de mí',
        descripcion: 'Quién soy y cómo trabajo',
        cuenta: (n) => `${n} ${n === 1 ? 'directiva' : 'directivas'}`,
      },
    },
  },
  perfil: {
    nota: (n) => {
      const palabras = ['Ningún', 'Un', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez'];
      return `${palabras[n] ?? n} ${n === 1 ? 'puesto' : 'puestos'}, del más reciente al más antiguo.`;
    },
    secciones: 'Secciones del perfil',
    resumen: 'Resumen',
    experiencia: 'Experiencia',
    habilidades: 'Habilidades',
    fortalezas: 'Fortalezas',
    formacion: 'Formación',
    retrato: (nombre) => `Retrato de ${nombre}`,
    figura: (lugar) => `Fig. 1 — El operador, en ${lugar}.`,
    disponible: 'Disponible para nuevas oportunidades',
    escribirme: 'Escribirme en LinkedIn',
    holoEstado: 'Caminante en guardia',
  },
  proyectos: {
    nota: 'Cada proyecto, en una ficha: qué es, con qué se hizo y, al abrirla, qué problema resolvió y cómo está construido.',
    total: (n) => `${n} ${n === 1 ? 'proyecto' : 'proyectos'}`,
    online: (n) => `${n} en producción`,
    actualizado: (fecha) => `Actualizado ${fecha}`,
    destacados: 'Casos destacados',
    archivo: 'Archivo de proyectos',
    filtrar: 'Filtrar por categoría',
    todos: 'Todos',
    mostrando: 'Mostrando {a} de {b}',
    tecnologias: 'Tecnologías',
    verMas: 'Ver más',
    todosLosProyectos: 'Todos los proyectos',
    estado: 'Estado',
    inicio: 'Inicio',
    categoria: 'Categoría',
    rol: 'Rol',
    secciones: 'Secciones del proyecto',
    caso: 'Del problema al resultado',
    arquitectura: 'Arquitectura y diagramas',
    uso: 'Cómo se usa',
    problema: 'Problema',
    solucion: 'Solución',
    resultado: 'Resultado',
    patrones: 'Patrones',
    diagramas: 'Diagramas del proyecto',
    anterior: '‹ Anterior',
    siguiente: 'Siguiente ›',
    navegacion: 'Proyectos',
  },
  certificaciones: {
    nota: 'Certificaciones, competencias y formación complementaria, de la más destacada a la más reciente.',
    grupos: {
      certificacion: 'Certificaciones técnicas',
      competencia: 'Competencias y reconocimientos',
      curso: 'Cursos y formación',
      idioma: 'Idiomas',
    },
    enCurso: (progreso) => `en curso · ${progreso} %`,
    horas: (horas) => `${horas} h`,
  },
  acerca: {
    nota: 'Lo que no cabe en un CV.',
    directiva: '— Directiva principal',
    actualmente: 'Actualmente',
  },
  cierre: {
    linkedin: 'Hablemos en LinkedIn',
    verProyectos: 'Ver proyectos',
    colofon: (nombre, lugar, anio) => `Impreso en fósforo por RobCo Industries para ${nombre}. ${lugar}, ${anio}.`,
  },
};
