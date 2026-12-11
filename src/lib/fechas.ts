// Fechas del portafolio: se guardan como "AAAA" o "AAAA-MM" y null significa "presente".
import { traducir, type Idioma } from '@i18n';

export function formatearFecha(fecha: string | null, idioma: Idioma): string {
  const { meses, presente } = traducir(idioma).fechas;
  if (fecha === null) return presente;
  const [anio, mes] = fecha.split('-');
  return mes ? `${meses[Number(mes) - 1]} ${anio}` : anio;
}

export function formatearPeriodo(inicio: string | null, fin: string | null, idioma: Idioma): string {
  return inicio
    ? `${formatearFecha(inicio, idioma)} - ${formatearFecha(fin, idioma)}`
    : formatearFecha(fin, idioma);
}

/** Orden descendente: lo vigente (null) primero, luego lo más reciente. */
export function compararFechasDesc(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return b.localeCompare(a);
}

/** Mes actual como "AAAA-MM" (se evalúa al compilar el sitio). */
export function mesActual(): string {
  return new Date().toISOString().slice(0, 7);
}

/** ¿La fecha ("AAAA" o "AAAA-MM") ya pasó respecto a `hoy`? Un año suelto vence al terminar ese año. */
export function fechaVencida(fecha: string, hoy: string = mesActual()): boolean {
  const limite = fecha.length === 4 ? `${fecha}-12` : fecha;
  return limite < hoy;
}

/** Fecha con el mes en minúsculas ("may 2024" / "May 2024"), como en los apartados RobCo. */
export function fechaRobco(fecha: string | null, idioma: Idioma): string {
  const { meses, presente } = traducir(idioma).robco.fechas;
  if (fecha === null) return presente;
  const [anio, mes] = fecha.split('-');
  return mes ? `${meses[Number(mes) - 1]} ${anio}` : anio;
}

/** Periodo "inicio — fin"; sin inicio, solo el fin. */
export function periodoRobco(inicio: string | null, fin: string | null, idioma: Idioma): string {
  return inicio ? `${fechaRobco(inicio, idioma)} — ${fechaRobco(fin, idioma)}` : fechaRobco(fin, idioma);
}
