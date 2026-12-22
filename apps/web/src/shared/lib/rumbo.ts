import { useEffect, useState, useSyncExternalStore } from 'react'

/** Igual que core/sensores/Rumbo.kt de Android: brujula quieto o lento, curso GPS corriendo. */
export const VEL_SENSOR_MS = 0.6
export const VEL_GPS_MS = 1.0

export const normalizar = (g: number) => ((g % 360) + 360) % 360

export function diferencia(a: number, b: number) {
  const d = normalizar(b - a)
  return d > 180 ? d - 360 : d
}

export const mezclar = (a: number, b: number, t: number) =>
  normalizar(a + diferencia(a, b) * Math.min(1, Math.max(0, t)))

export function pesoGps(velocidadMs: number | null | undefined) {
  if (velocidadMs == null) return 0
  return Math.min(1, Math.max(0, (velocidadMs - VEL_SENSOR_MS) / (VEL_GPS_MS - VEL_SENSOR_MS)))
}

export function combinar(
  sensor: number | null,
  gps: number | null,
  velocidadMs: number | null | undefined
): number | null {
  if (sensor == null) return gps
  if (gps == null) return sensor
  return mezclar(sensor, gps, pesoGps(velocidadMs))
}

type EventoOrientacion = DeviceOrientationEvent & { webkitCompassHeading?: number }
type OrientacionConPermiso = { requestPermission?: () => Promise<'granted' | 'denied'> }

type EstadoPermiso = 'sin-pedir' | 'concedido' | 'negado'
let permiso: EstadoPermiso = 'sin-pedir'
const oyentesPermiso = new Set<() => void>()

function pedirFuncion() {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') return null
  const f = (DeviceOrientationEvent as unknown as OrientacionConPermiso).requestPermission
  return typeof f === 'function' ? f : null
}

/** El iPhone (Safari) solo entrega la brujula despues de pedirla dentro de un toque. */
export const brujulaPideToque = () => pedirFuncion() != null

/**
 * Pide permiso para la brujula. Hay que llamarla dentro del toque del usuario (en el iPhone el
 * permiso solo se puede pedir asi). En Android y escritorio no hace falta y devuelve true.
 */
export async function pedirPermisoBrujula(): Promise<boolean> {
  const pedir = pedirFuncion()
  if (!pedir) return true
  if (permiso === 'concedido') return true
  try {
    const r = await pedir.call(DeviceOrientationEvent)
    permiso = r === 'granted' ? 'concedido' : 'negado'
  } catch {
    permiso = 'negado'
  }
  oyentesPermiso.forEach((f) => f())
  return permiso === 'concedido'
}

/** Estado del permiso de la brujula ('concedido' donde no hace falta pedirlo). */
export function usePermisoBrujula(): EstadoPermiso {
  return useSyncExternalStore(
    (f) => {
      oyentesPermiso.add(f)
      return () => oyentesPermiso.delete(f)
    },
    () => (brujulaPideToque() ? permiso : 'concedido'),
    () => 'concedido'
  )
}

export interface LecturaBrujula {
  /** Grados desde el norte; null mientras no llega ninguna lectura. */
  rumbo: number | null
  /** Error en grados que da el navegador (solo iPhone); null si no lo da. */
  errorGrados: number | null
}

type EventoOrientacionPreciso = EventoOrientacion & { webkitCompassAccuracy?: number }

/** Lectura de la brujula del telefono con el error que informe el navegador. */
export function useLecturaBrujula(activo: boolean): LecturaBrujula {
  const [lectura, setLectura] = useState<LecturaBrujula>({ rumbo: null, errorGrados: null })
  // En el iPhone los eventos llegan solo despues del permiso: se vuelve a escuchar al concederlo.
  const permisoBrujula = usePermisoBrujula()
  useEffect(() => {
    if (!activo || typeof window === 'undefined' || permisoBrujula === 'negado') return
    let previo: number | null = null
    const manejar = (e: Event) => {
      const ev = e as EventoOrientacionPreciso
      const crudo =
        ev.webkitCompassHeading != null
          ? ev.webkitCompassHeading
          : ev.absolute && ev.alpha != null
            ? 360 - ev.alpha
            : null
      if (crudo == null) return
      const g = normalizar(crudo + (screen.orientation?.angle ?? 0))
      previo = previo == null ? g : mezclar(previo, g, 0.25)
      const rumbo = Math.round(previo)
      const errorGrados = ev.webkitCompassAccuracy ?? null
      // Igual que antes: sin cambios no se vuelve a pintar.
      setLectura((l) =>
        l.rumbo === rumbo && l.errorGrados === errorGrados ? l : { rumbo, errorGrados }
      )
    }
    const tipo =
      'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation'
    window.addEventListener(tipo, manejar)
    return () => {
      window.removeEventListener(tipo, manejar)
      setLectura({ rumbo: null, errorGrados: null })
    }
  }, [activo, permisoBrujula])
  return lectura
}

/** Rumbo de la brujula del telefono (grados desde el norte) o null si no hay sensor. */
export function useRumboSensor(activo: boolean): number | null {
  return useLecturaBrujula(activo).rumbo
}
