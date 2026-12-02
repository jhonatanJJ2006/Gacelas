/**
 * Ruta real (OSM, perfil a pie) de La Tebaida al Parque Jipiro por el centro de Loja,
 * y el bucle de 8 s del mockup: se dibuja, se mantiene y se desvanece.
 * Las cifras de distancia usan la misma aproximacion plana que el prototipo aprobado.
 */

export const RUTA: readonly (readonly [number, number])[] = [
  [-79.20296, -4.0183],
  [-79.20296, -4.01819],
  [-79.20289, -4.01794],
  [-79.20295, -4.01795],
  [-79.20309, -4.01782],
  [-79.20316, -4.0178],
  [-79.20319, -4.01782],
  [-79.20324, -4.01735],
  [-79.20308, -4.01733],
  [-79.20321, -4.01649],
  [-79.20304, -4.01633],
  [-79.20298, -4.01625],
  [-79.20293, -4.01616],
  [-79.2029, -4.01604],
  [-79.20298, -4.01604],
  [-79.20297, -4.01594],
  [-79.20304, -4.01527],
  [-79.20354, -4.01536],
  [-79.20367, -4.01409],
  [-79.20377, -4.01313],
  [-79.2038, -4.01286],
  [-79.20386, -4.01234],
  [-79.20403, -4.01114],
  [-79.20412, -4.01089],
  [-79.20412, -4.01074],
  [-79.20409, -4.01054],
  [-79.2041, -4.01033],
  [-79.20413, -4.01016],
  [-79.20419, -4.00989],
  [-79.20433, -4.00889],
  [-79.20443, -4.00793],
  [-79.20439, -4.00774],
  [-79.20455, -4.00635],
  [-79.20437, -4.00622],
  [-79.20419, -4.00603],
  [-79.20416, -4.00602],
  [-79.20395, -4.006],
  [-79.20392, -4.00599],
  [-79.20335, -4.00596],
  [-79.20339, -4.00565],
  [-79.20341, -4.00542],
  [-79.20342, -4.00525],
  [-79.20347, -4.00466],
  [-79.20348, -4.00437],
  [-79.20352, -4.00382],
  [-79.20352, -4.00375],
  [-79.20364, -4.00253],
  [-79.2037, -4.00144],
  [-79.20378, -4.0004],
  [-79.20387, -3.99941],
  [-79.20396, -3.99833],
  [-79.20404, -3.99731],
  [-79.2041, -3.99641],
  [-79.20417, -3.99539],
  [-79.20428, -3.99439],
  [-79.20436, -3.99333],
  [-79.20389, -3.99328],
  [-79.20436, -3.99333],
  [-79.20442, -3.99253],
  [-79.20444, -3.99228],
  [-79.20445, -3.99219],
  [-79.20449, -3.99171],
  [-79.20445, -3.9914],
  [-79.20436, -3.99089],
  [-79.20435, -3.99086],
  [-79.20425, -3.99026],
  [-79.20423, -3.9901],
  [-79.20423, -3.99008],
  [-79.2042, -3.98975],
  [-79.20416, -3.98967],
  [-79.20417, -3.98965],
  [-79.20422, -3.98957],
  [-79.20423, -3.98955],
  [-79.20437, -3.98923],
  [-79.20446, -3.98902],
  [-79.20437, -3.98908],
  [-79.20429, -3.9891],
  [-79.20415, -3.98908],
  [-79.20407, -3.98904],
  [-79.204, -3.98898],
  [-79.20397, -3.98891],
  [-79.20397, -3.98884],
  [-79.20396, -3.98801],
  [-79.20396, -3.98719],
  [-79.20393, -3.98619],
  [-79.20392, -3.98512],
  [-79.20391, -3.98365],
  [-79.20391, -3.98289],
  [-79.20391, -3.98255],
  [-79.20389, -3.98201],
  [-79.20389, -3.98159],
  [-79.20387, -3.98114],
  [-79.20387, -3.98111],
  [-79.20382, -3.98008],
  [-79.20381, -3.9791],
  [-79.20385, -3.97865],
  [-79.20385, -3.97809],
  [-79.20387, -3.97764],
  [-79.20384, -3.97757],
  [-79.20377, -3.97752],
  [-79.20336, -3.97742],
  [-79.2032, -3.9774],
  [-79.20311, -3.9774],
  [-79.20302, -3.97742],
  [-79.20279, -3.97752],
  [-79.20242, -3.97676],
  [-79.20235, -3.97658],
  [-79.20233, -3.97647],
  [-79.20235, -3.97639],
  [-79.20237, -3.97632],
  [-79.20272, -3.97556],
  [-79.20281, -3.97536],
  [-79.20292, -3.97512],
  [-79.2031, -3.97474],
  [-79.20329, -3.97452],
  [-79.20346, -3.97431],
  [-79.20399, -3.97366],
  [-79.20439, -3.97288],
  [-79.20412, -3.97265],
  [-79.20404, -3.9726],
  [-79.20387, -3.97252],
  [-79.20386, -3.97251],
  [-79.20382, -3.97249],
  [-79.20422, -3.97171],
]

export const HITOS = [
  { n: 'La Tebaida', c: [-79.20296, -4.0183] as [number, number], dir: 'right' },
  { n: 'Parque Central', c: [-79.20392, -3.99318] as [number, number], dir: 'left' },
  { n: 'Puerta de la Ciudad', c: [-79.20414, -3.98955] as [number, number], dir: 'left' },
  { n: 'Parque Jipiro', c: [-79.20399, -3.97164] as [number, number], dir: 'left' },
] as const

/** Rosa de la estela (rgba sin alfa). */
export const ROSA = '255,77,154'

export const CENTRO_BASE: [number, number] = [-79.2046, -3.9958]

/** Bucle: dibuja hasta 5.9 s, queda fija hasta 7 s y se desvanece al llegar a 8 s. */
export const DURACION_S = 8
const DIBUJA_S = 5.9
const FIJA_S = 7

const RAD = Math.PI / 180

function metros(a: readonly [number, number], b: readonly [number, number]) {
  const dx = (b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * RAD) * 111320
  const dy = (b[1] - a[1]) * 110540
  return Math.hypot(dx, dy)
}

const ACUM = [0]
for (let i = 1; i < RUTA.length; i++) ACUM.push(ACUM[i - 1] + metros(RUTA[i - 1], RUTA[i]))

export const TOTAL_M = ACUM[ACUM.length - 1]

export function kmTexto(metrosRecorridos: number) {
  return (metrosRecorridos / 1000).toFixed(1)
}

/** Distancia rotulada del tramo (la misma que muestra el chip al completar el dibujo). */
export const KM_ROTULO = kmTexto(TOTAL_M)

export function puntoEn(d: number): [number, number] {
  const dist = Math.max(0, Math.min(TOTAL_M, d))
  let i = 1
  while (i < ACUM.length - 1 && ACUM[i] < dist) i++
  const tramo = ACUM[i] - ACUM[i - 1] || 1
  const t = (dist - ACUM[i - 1]) / tramo
  const a = RUTA[i - 1]
  const b = RUTA[i]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

function suave(x: number) {
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2
}

export interface Trazo {
  /** Segundo dentro del bucle de 8 s. */
  t: number
  /** Fraccion dibujada, de 0 a 1. */
  p: number
  /** Opacidad del trazo vivo, de 0 a 1. */
  fade: number
  /** Metros recorridos. */
  d: number
  pos: [number, number]
}

/** Estado del corredor. Con movimiento reducido el trazo queda completo y quieto. */
export function trazoEn(segundos: number, reducido: boolean): Trazo {
  if (reducido) {
    return { t: 0, p: 1, fade: 1, d: TOTAL_M, pos: puntoEn(TOTAL_M) }
  }
  const t = ((segundos % DURACION_S) + DURACION_S) % DURACION_S
  let p: number
  let fade = 1
  if (t < DIBUJA_S) p = suave(t / DIBUJA_S)
  else if (t < FIJA_S) p = 1
  else {
    p = 1
    fade = 1 - suave((t - FIJA_S) / (DURACION_S - FIJA_S))
  }
  const d = p * TOTAL_M
  return { t, p, fade, d, pos: puntoEn(d) }
}

export interface CamaraPulso {
  zoom: number
  pitch: number
  bearing: number
  padding: { top: number; bottom: number; left: number; right: number }
}

export function camaraBase(movil: boolean): CamaraPulso {
  return movil
    ? { zoom: 13, pitch: 52, bearing: 14, padding: { top: 70, bottom: 560, left: 0, right: 0 } }
    : { zoom: 13.8, pitch: 57, bearing: 15, padding: { top: 20, bottom: 0, left: 0, right: 480 } }
}

export interface VistaPulso extends Trazo {
  centro: [number, number]
  bearing: number
  zoom: number
  padding: CamaraPulso['padding']
  pulso: number
}

/**
 * Camara del mockup: acompana al corredor de sur a norte y vuelve con el bucle,
 * sin saltar al repetirse. En movil el encuadre es mas abierto y deja sitio a la tarjeta.
 */
export function vistaEn(segundos: number, movil: boolean, reducido: boolean): VistaPulso {
  const base = camaraBase(movil)
  const trazo = trazoEn(segundos, reducido)
  if (reducido) {
    return {
      ...trazo,
      centro: CENTRO_BASE,
      bearing: base.bearing,
      zoom: base.zoom,
      padding: base.padding,
      pulso: 0.5,
    }
  }
  const w = (2 * Math.PI * trazo.t) / DURACION_S
  return {
    ...trazo,
    centro: [
      CENTRO_BASE[0] + 0.0014 * Math.sin(w),
      CENTRO_BASE[1] - 0.0105 + 0.0215 * (0.5 - 0.5 * Math.cos(w)),
    ],
    bearing: base.bearing + 5 * Math.sin(w - 0.8),
    zoom: base.zoom + 0.06 * Math.sin(w + 1.1),
    padding: base.padding,
    pulso: 0.5 + 0.5 * Math.sin(trazo.t * 2 * Math.PI * 1.25),
  }
}

/** Paradas [progreso, color, ...] estrictamente crecientes, validas para line-gradient. */
function paradas(stops: (string | number)[]) {
  const out: (string | number)[] = []
  let ultimo = -1
  for (let i = 0; i < stops.length; i += 2) {
    let n = Number(stops[i])
    const color = String(stops[i + 1])
    if (n <= ultimo) n = Math.min(1, ultimo + 0.0008)
    if (n > 1) n = 1
    if (n <= ultimo) continue
    out.push(Number(n.toFixed(4)), color)
    ultimo = n
    if (n >= 1) break
  }
  return out.length >= 4 ? out : [0, `rgba(${ROSA},0)`, 1, `rgba(${ROSA},0)`]
}

/** Estela rosa: vacia al inicio, caliente en la punta del corredor y transparente detras. */
export function gradiente(p: number, fade: number): (string | number | (string | number)[])[] {
  const c = (a: number) => `rgba(${ROSA},${(a * fade).toFixed(3)})`
  const hot = `rgba(255,214,235,${fade.toFixed(3)})`
  const vacio = `rgba(${ROSA},0)`
  if (p <= 0.002) {
    return ['interpolate', ['linear'], ['line-progress'], ...paradas([0, vacio, 1, vacio])]
  }
  const pp = Math.min(p, 0.999)
  const q = pp < 0.25 ? pp * 0.45 : pp - 0.14
  const r = pp < 0.25 ? pp * 0.15 : pp - 0.5 > 0 ? pp - 0.5 : pp * 0.15
  const st: (string | number)[] = [0, c(0.4)]
  if (r > 0.0005 && r < q) st.push(r, c(0.55))
  st.push(q, c(0.9), pp, hot)
  if (pp < 0.998) st.push(pp + 0.0015, vacio, 1, vacio)
  return ['interpolate', ['linear'], ['line-progress'], ...paradas(st)]
}

export function anchoLinea(a: number, b: number, c: number) {
  return ['interpolate', ['linear'], ['zoom'], 12, a, 14, b, 17, c]
}
