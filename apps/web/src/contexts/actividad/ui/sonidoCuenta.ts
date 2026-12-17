/**
 * Sonidos de la cuenta regresiva, sintetizados en el momento con Web Audio: no hay archivos de
 * audio. Un "tic" corto en cada numero y un silbato deportivo en el "¡YA!". Si el navegador no
 * tiene Web Audio (o no deja sonar) no pasa nada.
 */

type Ctx = AudioContext

let ctx: Ctx | null = null

function contexto(): Ctx | null {
  if (typeof window === 'undefined') return null
  const Clase =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Clase) return null
  try {
    ctx ??= new Clase()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** Frecuencias del silbato (Hz): tono base y su vibrato rapido, el "trino" de la bolita. */
export const SILBATO = { base: 2900, trino: 34, profundidad: 220, duracionS: 0.55 } as const
export const TIC = { frecuencia: 1600, duracionS: 0.06 } as const

/** Tic corto y seco para cada numero. */
export function sonarTic() {
  const c = contexto()
  if (!c) return
  const t = c.currentTime
  const osc = c.createOscillator()
  const vol = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(TIC.frecuencia, t)
  osc.frequency.exponentialRampToValueAtTime(TIC.frecuencia * 0.6, t + TIC.duracionS)
  vol.gain.setValueAtTime(0.0001, t)
  vol.gain.exponentialRampToValueAtTime(0.35, t + 0.004)
  vol.gain.exponentialRampToValueAtTime(0.0001, t + TIC.duracionS)
  osc.connect(vol).connect(c.destination)
  osc.start(t)
  osc.stop(t + TIC.duracionS + 0.02)
}

/** Silbato de salida: tono agudo con trino rapido y un poco de soplido. */
export function sonarSilbato() {
  const c = contexto()
  if (!c) return
  const t = c.currentTime
  const fin = t + SILBATO.duracionS
  const salida = c.createGain()
  salida.gain.setValueAtTime(0.0001, t)
  salida.gain.exponentialRampToValueAtTime(0.3, t + 0.02)
  salida.gain.setValueAtTime(0.3, fin - 0.09)
  salida.gain.exponentialRampToValueAtTime(0.0001, fin)
  salida.connect(c.destination)

  const osc = c.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(SILBATO.base, t)
  const trino = c.createOscillator()
  trino.type = 'sine'
  trino.frequency.setValueAtTime(SILBATO.trino, t)
  const prof = c.createGain()
  prof.gain.setValueAtTime(SILBATO.profundidad, t)
  trino.connect(prof).connect(osc.frequency)
  osc.connect(salida)

  // Soplido: ruido blanco filtrado alrededor del tono.
  const muestras = Math.floor(c.sampleRate * SILBATO.duracionS)
  const buffer = c.createBuffer(1, muestras, c.sampleRate)
  const datos = buffer.getChannelData(0)
  for (let i = 0; i < muestras; i++) datos[i] = Math.random() * 2 - 1
  const ruido = c.createBufferSource()
  ruido.buffer = buffer
  const filtro = c.createBiquadFilter()
  filtro.type = 'bandpass'
  filtro.frequency.setValueAtTime(SILBATO.base, t)
  filtro.Q.setValueAtTime(6, t)
  const volRuido = c.createGain()
  volRuido.gain.setValueAtTime(0.25, t)
  ruido.connect(filtro).connect(volRuido).connect(salida)

  for (const fuente of [osc, trino, ruido]) {
    fuente.start(t)
    fuente.stop(fin + 0.02)
  }
}

/** Vibracion corta por numero y larga al arrancar (si el dispositivo la tiene). */
export function vibrarCuenta(ya: boolean) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function')
    navigator.vibrate(ya ? 400 : 30)
}
