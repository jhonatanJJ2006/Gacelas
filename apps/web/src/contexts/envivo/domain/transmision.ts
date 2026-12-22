/** Lo que estas reglas usan de un corredor del evento (CorredorEvento de eventos lo cumple). */
export interface CorredorTransmision {
  usuarioId: string
  nombre: string
  distanciaM: number
  segundos: number
  terminado: boolean
  puntos: { lat: number; lng: number }[]
}

/** Reglas de las pantallas En vivo y Evento en vivo (iguales que Android). */

/** "hace 12 s", "hace 3 min", "hace 2 h"; vacío sin dato. */
export function hace(ms: number | null, ahora: number) {
  if (ms == null) return ''
  const s = Math.max(0, Math.round((ahora - ms) / 1000))
  if (s < 60) return `hace ${s} s`
  const min = Math.floor(s / 60)
  if (min < 60) return `hace ${min} min`
  return `hace ${Math.floor(min / 60)} h`
}

/** Segundos por km; null con menos de 10 m recorridos. */
export const ritmoSesion = (km: number, segundos: number) =>
  km > 0.01 ? Math.floor(segundos / km) : null

/** "06:41" en la hora del teléfono. */
export function horaLocal(ms: number) {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** "a 310 m" o "a 1,47 km" del que va primero. */
export function textoDistanciaAlPrimero(metros: number) {
  if (metros < 1000) return `a ${Math.round(metros)} m`
  return `a ${(metros / 1000).toFixed(2).replace('.', ',')} km`
}

/** Cuántos siguen corriendo y cuántos terminaron. */
export const resumenEvento = (c: CorredorTransmision[]) => ({
  corriendo: c.filter((x) => !x.terminado).length,
  terminaron: c.filter((x) => x.terminado).length,
})

/** Filas que se muestran plegadas: los tres primeros y la tuya si vas más atrás. */
export function filasVisibles<T extends CorredorTransmision>(
  tabla: T[],
  miId: string | null,
  todas: boolean
) {
  const filas = tabla.map((c, i) => ({ c, puesto: i + 1 }))
  if (todas) return filas
  const primeras = filas.slice(0, 3)
  const mia = filas.find((f) => f.c.usuarioId === miId)
  return mia && mia.puesto > 3 ? [...primeras, mia] : primeras
}

export interface EstadoRepeticion {
  /** Segundo de la carrera que se ve (desde la primera salida). */
  segundo: number
  /** Duración del más lento, en segundos. */
  total: number
  posiciones: { usuarioId: string; lat: number; lng: number; distanciaM: number; trazo: number }[]
  /** Nombre de quien iba primero en ese momento. */
  lider: string | null
}

/**
 * Repetición por tiempo: con [t] entre 0 y 1 del evento, cada corredor avanza a su propio ritmo medio
 * (quien tardó menos llega antes). Devuelve dónde iba cada uno y quién iba primero en ese segundo.
 */
export function repeticionPorTiempo(c: CorredorTransmision[], t: number): EstadoRepeticion {
  const con = c.filter((x) => x.puntos.length > 0 && x.segundos > 0)
  const total = Math.max(0, ...con.map((x) => x.segundos))
  const segundo = Math.round(Math.min(1, Math.max(0, t)) * total)
  const posiciones = con.map((x) => {
    const avance = Math.min(1, segundo / x.segundos)
    const i = Math.min(x.puntos.length - 1, Math.floor(avance * (x.puntos.length - 1)))
    return {
      usuarioId: x.usuarioId,
      ...x.puntos[i],
      distanciaM: x.distanciaM * avance,
      trazo: i + 1,
    }
  })
  const primero = [...posiciones].sort((a, b) => b.distanciaM - a.distanciaM)[0]
  const lider =
    primero && segundo > 0
      ? (con.find((x) => x.usuarioId === primero.usuarioId)?.nombre ?? null)
      : null
  return { segundo, total, posiciones, lider }
}
