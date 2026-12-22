import { diferencia, normalizar } from './rumbo'

/** Reglas de la pantalla de la brujula, iguales en Android (ReglasBrujula). */

const PUNTOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']

/** Punto cardinal abreviado para un rumbo en grados. */
export const puntoCardinal = (g: number) => PUNTOS[Math.floor(normalizar(g) / 45 + 0.5) % 8]

/** Grados de margen en los que se considera que vas en el rumbo fijado. */
export const MARGEN_RUMBO = 5
/** Desde aqui se avisa con vibracion que te desviaste. */
export const DESVIO_AVISO = 20

/** Giro con signo para volver al rumbo fijado: positivo a la derecha, negativo a la izquierda. */
export const giroHacia = (actual: number, fijado: number) => Math.round(diferencia(actual, fijado))

export function textoGiro(giro: number): string {
  if (Math.abs(giro) <= MARGEN_RUMBO) return 'Vas en el rumbo'
  return `Gira ${Math.abs(giro)}° a la ${giro > 0 ? 'derecha' : 'izquierda'}`
}

export const desviado = (giro: number) => Math.abs(giro) > DESVIO_AVISO

export type Precision = 'alta' | 'media' | 'baja'

/** Precision a partir del error en grados que da el navegador (iPhone); null si no lo da. */
export function precisionPorError(errorGrados: number | null | undefined): Precision | null {
  if (errorGrados == null || errorGrados < 0) return null
  if (errorGrados <= 15) return 'alta'
  if (errorGrados <= 30) return 'media'
  return 'baja'
}

export const TEXTO_PRECISION: Record<Precision, string> = {
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
}

/** Calibrar solo aparece cuando el sensor dice que esta impreciso. */
export const pideCalibrar = (p: Precision | null) => p === 'baja'

/** "2.071 m" con punto de miles, como se escribe en Ecuador. */
export function textoAltitud(m: number | null | undefined): string {
  if (m == null) return '--'
  return `${Math.round(m)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')} m`
}

/** "-4,00 -79,20": posicion corta con coma decimal. */
export const textoPosicion = (lat: number, lng: number) =>
  `${lat.toFixed(2).replace('.', ',')} ${lng.toFixed(2).replace('.', ',')}`
