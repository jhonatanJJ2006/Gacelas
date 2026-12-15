/**
 * Filtro de Kalman sencillo para posiciones GPS (igual que FiltroGps.kt de Android).
 *
 * Cada lectura trae su precision (metros). El filtro confia mas en las lecturas precisas y, entre
 * lecturas, deja que la incertidumbre crezca segun lo rapido que puede moverse una persona. Asi el
 * punto del mapa no salta con el ruido ni se congela cuando la senal es debil.
 */
export const VELOCIDAD_PROCESO_MS = 3

export interface LecturaFiltro {
  lat: number
  lng: number
  tiempoMs: number
  precisionM: number
}

export class FiltroGps {
  private lat = 0
  private lng = 0
  private tiempoMs = 0
  /** Varianza en metros cuadrados; negativa = sin estado. */
  private varianza = -1

  private readonly velocidadProcesoMs: number

  constructor(velocidadProcesoMs = VELOCIDAD_PROCESO_MS) {
    this.velocidadProcesoMs = velocidadProcesoMs
  }

  reiniciar() {
    this.varianza = -1
  }

  get iniciado() {
    return this.varianza >= 0
  }

  /** Incorpora una lectura y devuelve la posicion filtrada. */
  procesar(l: LecturaFiltro): { lat: number; lng: number; precisionM: number } {
    const precision = Math.max(1, l.precisionM)
    if (this.varianza < 0) {
      this.lat = l.lat
      this.lng = l.lng
      this.tiempoMs = l.tiempoMs
      this.varianza = precision * precision
    } else {
      const dt = Math.max(0, l.tiempoMs - this.tiempoMs) / 1000
      if (dt > 0) {
        this.varianza += dt * this.velocidadProcesoMs * this.velocidadProcesoMs
        this.tiempoMs = l.tiempoMs
      }
      const k = this.varianza / (this.varianza + precision * precision)
      this.lat += k * (l.lat - this.lat)
      this.lng += k * (l.lng - this.lng)
      this.varianza = (1 - k) * this.varianza
    }
    return { lat: this.lat, lng: this.lng, precisionM: Math.sqrt(this.varianza) }
  }
}
