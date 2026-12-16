import type { Coordenada } from '../../../shared/lib/mapas'

/**
 * Guia de navegacion sobre la ruta elegida, igual que Guia.kt de Android. Solo usa la geometria
 * de la ruta (funciona sin red): proyecta la posicion sobre la polilinea, mide lo que falta y
 * detecta los giros por cambio de rumbo.
 */
export const GIRO_MIN_GRADOS = 35
/** A esta distancia de la meta (o del inicio, antes de empezar) se considera que llegaste. */
export const LLEGADA_M = 25
/** Mas lejos de la ruta que esto, el corredor se salio. */
export const DESVIO_M = 50

export interface Indicacion {
  /** Metros recorridos sobre la ruta (proyeccion de la posicion). */
  avanceM: number
  /** Metros que faltan hasta la meta. */
  restanteM: number
  /** Metros hasta el proximo giro (o hasta la meta si no hay mas giros). */
  hastaGiroM: number
  texto: string
  /** Lado del proximo giro, o null si sigue recto o llego. */
  lado: 'derecha' | 'izquierda' | null
  llegada: boolean
  /** Distancia de la posicion a la ruta: si es grande, el corredor se salio. */
  desvioM: number
}

const rad = (g: number) => (g * Math.PI) / 180
const grados = (r: number) => (r * 180) / Math.PI

function xy(origen: Coordenada, p: Coordenada): [number, number] {
  const kx = 111_320 * Math.cos(rad(origen.lat))
  return [(p.lng - origen.lng) * kx, (p.lat - origen.lat) * 110_540]
}

export function distanciaM(a: Coordenada, b: Coordenada): number {
  const [x, y] = xy(a, b)
  return Math.hypot(x, y)
}

export function longitudM(trazo: Coordenada[]): number {
  let total = 0
  for (let i = 1; i < trazo.length; i++) total += distanciaM(trazo[i - 1], trazo[i])
  return total
}

/** Rumbo de a hacia b en grados desde el norte (0..360). */
export function rumboHacia(a: Coordenada, b: Coordenada): number {
  const [x, y] = xy(a, b)
  return (grados(Math.atan2(x, y)) + 360) % 360
}

/** Giro con signo en grados (-180..180]: positivo a la derecha. */
export function giro(a: Coordenada, b: Coordenada, c: Coordenada): number {
  let d = rumboHacia(b, c) - rumboHacia(a, b)
  while (d > 180) d -= 360
  while (d <= -180) d += 360
  return d
}

/** Proyecta `p` sobre la ruta: metros desde el inicio y distancia a la ruta. */
export function proyectar(
  trazo: Coordenada[],
  p: Coordenada
): { avanceM: number; desvioM: number } {
  let mejor = Number.MAX_VALUE
  let avance = 0
  let acumulado = 0
  for (let i = 1; i < trazo.length; i++) {
    const a = trazo[i - 1]
    const [bx, by] = xy(a, trazo[i])
    const [px, py] = xy(a, p)
    const l2 = bx * bx + by * by
    const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, (px * bx + py * by) / l2))
    const d = Math.hypot(px - t * bx, py - t * by)
    const largo = Math.sqrt(l2)
    if (d < mejor) {
      mejor = d
      avance = acumulado + t * largo
    }
    acumulado += largo
  }
  return { avanceM: avance, desvioM: mejor }
}

export function calcular(trazo: Coordenada[], posicion: Coordenada | null): Indicacion | null {
  if (trazo.length < 2) return null
  const total = longitudM(trazo)
  const { avanceM, desvioM } = posicion ? proyectar(trazo, posicion) : { avanceM: 0, desvioM: 0 }
  const restanteM = Math.max(0, total - avanceM)
  if (posicion && restanteM <= LLEGADA_M && desvioM <= DESVIO_M)
    return {
      avanceM,
      restanteM: 0,
      hastaGiroM: 0,
      texto: 'Llegaste a tu destino',
      lado: null,
      llegada: true,
      desvioM,
    }
  let acumulado = 0
  for (let i = 1; i < trazo.length - 1; i++) {
    acumulado += distanciaM(trazo[i - 1], trazo[i])
    if (acumulado <= avanceM + 5) continue
    const g = giro(trazo[i - 1], trazo[i], trazo[i + 1])
    if (Math.abs(g) >= GIRO_MIN_GRADOS) {
      const lado = g > 0 ? 'derecha' : 'izquierda'
      const texto = Math.abs(g) >= 120 ? `Giro cerrado a la ${lado}` : `Gira a la ${lado}`
      return {
        avanceM,
        restanteM,
        hastaGiroM: acumulado - avanceM,
        texto,
        lado,
        llegada: false,
        desvioM,
      }
    }
  }
  return {
    avanceM,
    restanteM,
    hastaGiroM: restanteM,
    texto: 'Continúa recto hasta la meta',
    lado: null,
    llegada: false,
    desvioM,
  }
}

/**
 * Camino a pie por calles hasta el inicio de la ruta, tal como lo devolvio el servicio de rutas
 * (empieza donde estaba el corredor al pedirlo).
 */
export interface CaminoCalles {
  puntos: Coordenada[]
  /** Inicio de la ruta para el que se pidio: si la ruta cambia, el camino ya no sirve. */
  destino: Coordenada
}

/** Si el corredor se aleja mas que esto del camino por calles, se pide otro. */
export const DESVIO_CAMINO_M = 40
/** Espera minima entre pedidos al servicio de rutas (su uso justo pide pocas consultas). */
export const ESPERA_CAMINO_MS = 15_000
/** Tras un fallo (sin red o servicio caido) se reintenta mas tarde; mientras, linea recta. */
export const ESPERA_TRAS_FALLO_MS = 60_000
/** Mas cerca que esto del inicio la linea recta basta. */
export const CERCA_DEL_INICIO_M = 2 * LLEGADA_M
/** Mas lejos que esto no tiene sentido pedir un camino a pie. */
export const LEJOS_DEL_INICIO_M = 20_000

/** Indicaciones para llegar al inicio de la ruta desde donde esta el corredor. */
export interface CaminoAlInicio {
  /** Metros que faltan: por calles si hay camino, si no en linea recta. */
  distanciaM: number
  /** Rumbo hacia el inicio (o hacia el siguiente tramo del camino) en grados desde el norte. */
  rumbo: number
  /** Minutos caminando a 5 km/h. */
  minutosCaminando: number
  llegaste: boolean
  /** Linea que se dibuja en el mapa, desde la posicion hasta el inicio. */
  linea: Coordenada[]
  /** true si la linea sigue las calles; false si es la recta de respaldo. */
  porCalles: boolean
}

const mismoPunto = (a: Coordenada, b: Coordenada, toleranciaM = 5) =>
  distanciaM(a, b) <= toleranciaM

/** Lo que queda del camino desde `p`: la posicion, su proyeccion y los vertices siguientes. */
export function restoDelCamino(camino: Coordenada[], p: Coordenada): Coordenada[] {
  if (camino.length < 2) return [p, ...camino]
  let mejor = Number.MAX_VALUE
  let indice = 1
  let proyectado = camino[0]
  for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]
    const b = camino[i]
    const [bx, by] = xy(a, b)
    const [px, py] = xy(a, p)
    const l2 = bx * bx + by * by
    const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, (px * bx + py * by) / l2))
    const d = Math.hypot(px - t * bx, py - t * by)
    if (d < mejor) {
      mejor = d
      indice = i
      proyectado = { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t }
    }
  }
  const resto = [p]
  if (!mismoPunto(p, proyectado, 1)) resto.push(proyectado)
  for (const c of camino.slice(indice))
    if (!mismoPunto(resto[resto.length - 1], c, 0.5)) resto.push(c)
  return resto
}

/** Punto a `metros` de distancia a lo largo de la linea (o su final si es mas corta). */
export function puntoAlRecorrer(linea: Coordenada[], metros: number): Coordenada {
  let acumulado = 0
  for (let i = 1; i < linea.length; i++) {
    const tramo = distanciaM(linea[i - 1], linea[i])
    if (tramo > 0 && acumulado + tramo >= metros) {
      const t = (metros - acumulado) / tramo
      const a = linea[i - 1]
      const b = linea[i]
      return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t }
    }
    acumulado += tramo
  }
  return linea[linea.length - 1]
}

/** El camino por calles todavia sirve para esta posicion y este inicio. */
function caminoVigente(calles: CaminoCalles, inicio: Coordenada, p: Coordenada): boolean {
  return (
    calles.puntos.length >= 2 &&
    mismoPunto(calles.destino, inicio) &&
    proyectar(calles.puntos, p).desvioM <= DESVIO_CAMINO_M
  )
}

/**
 * Como llegar al inicio. Con `calles` (camino a pie del servicio de rutas) mide y dibuja el camino
 * que queda por las calles; sin el, o si el corredor ya se aparto de el, usa la linea recta.
 */
export function caminoAlInicio(
  trazo: Coordenada[],
  posicion: Coordenada,
  calles: CaminoCalles | null = null
): CaminoAlInicio | null {
  const inicio = trazo[0]
  if (!inicio) return null
  const recta = distanciaM(posicion, inicio)
  const llegaste = recta <= LLEGADA_M
  if (calles && !llegaste && caminoVigente(calles, inicio, posicion)) {
    const linea = restoDelCamino(calles.puntos, posicion)
    if (!mismoPunto(linea[linea.length - 1], inicio, 3)) linea.push(inicio)
    const d = longitudM(linea)
    return {
      distanciaM: d,
      rumbo: rumboHacia(posicion, puntoAlRecorrer(linea, 20)),
      minutosCaminando: Math.max(1, Math.round(d / 83)),
      llegaste,
      linea,
      porCalles: true,
    }
  }
  return {
    distanciaM: recta,
    rumbo: rumboHacia(posicion, inicio),
    minutosCaminando: Math.max(1, Math.round(recta / 83)),
    llegaste,
    linea: [posicion, inicio],
    porCalles: false,
  }
}

/**
 * Si conviene pedir (otra vez) el camino a pie: no hay camino, la ruta cambio o el corredor se
 * aparto de el. Respeta una espera entre pedidos, mas larga tras un fallo.
 */
export function debePedirCamino(
  calles: CaminoCalles | null,
  inicio: Coordenada,
  posicion: Coordenada,
  ultimoPedido: { ms: number; fallo: boolean } | null,
  ahoraMs: number
): boolean {
  const recta = distanciaM(posicion, inicio)
  if (recta <= CERCA_DEL_INICIO_M || recta > LEJOS_DEL_INICIO_M) return false
  if (ultimoPedido) {
    const espera = ultimoPedido.fallo ? ESPERA_TRAS_FALLO_MS : ESPERA_CAMINO_MS
    if (ahoraMs - ultimoPedido.ms < espera) return false
  }
  return !calles || !caminoVigente(calles, inicio, posicion)
}

const PUNTOS_CARDINALES = [
  'norte',
  'noreste',
  'este',
  'sureste',
  'sur',
  'suroeste',
  'oeste',
  'noroeste',
]

/** "hacia el noreste": para decir hacia donde caminar sin un servicio de direcciones. */
export const haciaDonde = (rumbo: number) =>
  `hacia el ${PUNTOS_CARDINALES[Math.round((((rumbo % 360) + 360) % 360) / 45) % 8]}`
