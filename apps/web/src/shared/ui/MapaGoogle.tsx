import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { haversineM, type PosicionVivo } from '../lib/geo'
import { rumboReciente, tieneMapIdPropio, tramosPorRitmo } from '../lib/mapaEstilo'
import { type Coordenada } from '../lib/mapas'
import { combinar, useRumboSensor } from '../lib/rumbo'
import { type PaddingMapa } from '../lib/encuadre'
import { EncuadrarRuta } from './mapa/EncuadrarRuta'
import {
  BotonSeguir,
  MapaBase,
  Pin,
  Puck,
  RutaEstilizada,
  RutaPlan,
  SeguirCamara,
} from './mapa/MapaBase'

// El corredor 3D (three.js y el modelo GLB, varios MB) se carga solo cuando se dibuja: sin esto
// cualquier pantalla con mapa (Bienvenida, SOS, rutas, eventos) descargaba three.js al abrir.
const Corredor3DHtml = lazy(() =>
  import('./mapa/Corredor3DHtml').then((m) => ({ default: m.Corredor3DHtml }))
)
const Corredor3DMapa = lazy(() =>
  import('./mapa/Corredor3DMapa').then((m) => ({ default: m.Corredor3DMapa }))
)

type PuntoMapa = Coordenada & { tiempoMs?: number }

/**
 * Mapa de Runcity con el recorrido (estilo propio, colores por ritmo, flechas, pines y "estas aqui").
 * `seguir` = camara de seguimiento; `modo3d` = vectorial inclinado con el corredor 3D animado en el mapa.
 * Sin VITE_GOOGLE_MAPS_API_KEY muestra `alternativa`.
 */
export function MapaGoogle({
  puntos,
  alternativa,
  className = '',
  seguir = false,
  zoom = 15,
  modo3d = false,
  ritmoSegKm = null,
  controles = true,
  hijos,
  plan,
  adelanteM,
  recentrar = 0,
  paddingEncuadre,
  posicion = null,
  inicioPlan = false,
}: {
  puntos: PuntoMapa[]
  alternativa: ReactNode
  className?: string
  seguir?: boolean
  zoom?: number
  modo3d?: boolean
  ritmoSegKm?: number | null
  controles?: boolean
  hijos?: ReactNode
  /** Ruta planificada (navegacion). */
  plan?: Coordenada[]
  adelanteM?: number
  /** Cambia el valor para volver a seguir al corredor (boton propio de la pantalla). */
  recentrar?: number
  /** Espacio que tapan paneles sobre el mapa; la ruta se encuadra en la franja libre. */
  paddingEncuadre?: number | Partial<PaddingMapa>
  /**
   * Donde esta el corredor ahora (posicion filtrada). Mueve el punto y la camara aunque la lectura
   * no sume distancia; sin ella se usa el ultimo punto del recorrido.
   */
  posicion?: PosicionVivo | null
  /** Marca el inicio de la ruta planificada con su pin. */
  inicioPlan?: boolean
}) {
  const tramos = useMemo(() => tramosPorRitmo(puntos), [puntos])
  const latVivo = posicion?.lat
  const lngVivo = posicion?.lng
  const ultimoRecorrido = puntos[puntos.length - 1] ?? null
  const ultimo = useMemo<Coordenada | null>(
    () => (latVivo != null && lngVivo != null ? { lat: latVivo, lng: lngVivo } : ultimoRecorrido),
    [latVivo, lngVivo, ultimoRecorrido]
  )
  const rumboRecorrido = useMemo(() => rumboReciente(puntos), [puntos])
  // El curso que mide el propio GPS es mas fiel que el calculado entre puntos.
  const rumboGps = posicion?.rumboGps ?? rumboRecorrido
  const rumboSensor = useRumboSensor(seguir)
  const ultimoPunto = puntos[puntos.length - 1]
  const penultimo = puntos[puntos.length - 2]
  const velocidad =
    posicion?.velocidadMs ??
    (ultimoPunto?.tiempoMs != null &&
    penultimo?.tiempoMs != null &&
    ultimoPunto.tiempoMs > penultimo.tiempoMs
      ? haversineM(penultimo.lat, penultimo.lng, ultimoPunto.lat, ultimoPunto.lng) /
        ((ultimoPunto.tiempoMs - penultimo.tiempoMs) / 1000)
      : null)
  const rumbo = combinar(rumboSensor, rumboGps ?? null, velocidad)
  const [siguiendo, setSiguiendo] = useState(true)
  const [sin3d, setSin3d] = useState(false)
  useEffect(() => {
    if (recentrar) setSiguiendo(true)
  }, [recentrar])
  const dejar = useCallback(() => setSiguiendo(false), [])
  const fallo3d = useCallback(() => setSin3d(true), [])
  const con3d = modo3d && !sin3d
  const vector = modo3d && tieneMapIdPropio()
  return (
    <MapaBase
      centro={puntos[0] ?? ultimo ?? plan?.[0]}
      zoom={zoom}
      modo3d={modo3d}
      className={className}
      alternativa={alternativa}
      controles={controles}
      rumboVista={seguir && siguiendo ? rumbo : null}
      encima={
        seguir && ultimo && modo3d && !vector && siguiendo ? (
          <Suspense fallback={null}>
            <Corredor3DHtml pos={ultimo} rumbo={0} ritmoSegKm={ritmoSegKm} fijo />
          </Suspense>
        ) : null
      }
    >
      {plan && <RutaPlan camino={plan} />}
      {plan && inicioPlan && plan.length > 1 && <Pin pos={plan[0]} tipo="inicio" />}
      <RutaEstilizada tramos={tramos} />
      {!seguir && puntos.length > 0 && <EncuadrarRuta puntos={puntos} padding={paddingEncuadre} />}
      {!seguir && puntos.length > 1 && <Pin pos={puntos[0]} tipo="inicio" />}
      {!seguir && puntos.length > 1 && <Pin pos={puntos[puntos.length - 1]} tipo="meta" />}
      {seguir &&
        ultimo &&
        (con3d && vector ? (
          <Suspense fallback={null}>
            <Corredor3DMapa pos={ultimo} rumbo={rumbo} ritmoSegKm={ritmoSegKm} onFallo={fallo3d} />
          </Suspense>
        ) : modo3d && siguiendo ? null : (
          <Puck pos={ultimo} rumbo={rumbo} precisionM={posicion?.precisionM ?? null} />
        ))}
      {seguir && (
        <SeguirCamara
          pos={ultimo}
          rumbo={rumbo}
          modo3d={vector}
          siguiendo={siguiendo}
          adelanteM={adelanteM}
          onDejarDeSeguir={dejar}
        />
      )}
      {seguir && controles && (
        <BotonSeguir siguiendo={siguiendo} onSeguir={() => setSiguiendo(true)} />
      )}
      {hijos}
    </MapaBase>
  )
}
