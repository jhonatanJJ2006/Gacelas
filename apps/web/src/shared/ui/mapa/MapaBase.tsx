import { APIProvider, Map, useMap } from '@vis.gl/react-google-maps'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  deltaAngulo,
  desplazar,
  estiloMapa,
  fondoMapa,
  mapId,
  NARANJA,
  tieneMapIdPropio,
  VERDE,
} from '../../lib/mapaEstilo'
import { CENTRO_LOJA, claveMapas, type Coordenada } from '../../lib/mapas'
import { useTemaResuelto } from '../useTema'
import { usePosicionSuave } from './usePosicionSuave'

/**
 * Mapa base de Runcity: estilo propio (oscuro, sin ruido), controles propios y, en modo 3D,
 * mapa vectorial con inclinacion y giro (necesita Map ID). Sin clave muestra `alternativa`.
 */
export function MapaBase({
  centro = CENTRO_LOJA,
  zoom = 15,
  modo3d = false,
  className = '',
  controles = true,
  alternativa = null,
  children,
  testId = 'mapa-google',
  rumboVista = null,
  encima,
}: {
  centro?: Coordenada
  zoom?: number
  modo3d?: boolean
  /** Rumbo (grados) para girar la vista 3D inclinada por CSS cuando no hay mapa vectorial. */
  rumboVista?: number | null
  /** Capa fija sobre el mapa (fuera de la inclinacion), por ejemplo el corredor 3D. */
  encima?: ReactNode
  className?: string
  controles?: boolean
  alternativa?: ReactNode
  children?: ReactNode
  testId?: string
}) {
  const clave = claveMapas()
  const tema = useTemaResuelto()
  // El vectorial inclinado solo con un Map ID propio (estilo oscuro de Runcity en la nube). Con el
  // DEMO_MAP_ID salia el estilo por defecto de Google con comercios: se usa el raster oscuro propio.
  const vector = modo3d && tieneMapIdPropio()
  // Sin Map ID el raster no se inclina: la vista 3D se logra inclinando la capa del mapa con CSS
  // (perspectiva en GPU, sin trabajo extra en el hilo principal). La capa es el doble de grande
  // para que al inclinarla y girarla no queden bordes vacios.
  const inclinadoCss = modo3d && !vector
  if (!clave) return <>{alternativa}</>
  const mapa = (
    <Map
      key={vector ? `vector-${tema}` : 'raster'}
      defaultCenter={centro}
      defaultZoom={modo3d ? 18 : zoom}
      defaultTilt={vector ? 65 : 0}
      disableDefaultUI
      clickableIcons={false}
      gestureHandling="greedy"
      backgroundColor={fondoMapa(tema)}
      {...(vector
        ? {
            mapId: mapId(),
            colorScheme: tema === 'claro' ? ('LIGHT' as const) : ('DARK' as const),
            renderingType: 'VECTOR' as const,
          }
        : { styles: estiloMapa(tema) })}
      style={{ width: '100%', height: '100%' }}
    >
      {children}
    </Map>
  )
  return (
    <div
      className={`${/\b(absolute|fixed)\b/.test(className) ? className : `relative ${className}`} overflow-hidden`}
      data-testid={testId}
      data-vista={modo3d ? '3d' : '2d'}
    >
      <APIProvider apiKey={clave} language="es" region="EC">
        {inclinadoCss ? (
          <div
            className="absolute -inset-1/2 transition-transform duration-700 ease-out will-change-transform"
            data-testid="capa-3d"
            style={{
              transform: `perspective(1100px) rotateX(52deg) rotateZ(${-(rumboVista ?? 0)}deg)`,
              transformOrigin: '50% 50%',
            }}
          >
            {mapa}
          </div>
        ) : (
          mapa
        )}
        {encima}
        {controles && <Controles />}
      </APIProvider>
    </div>
  )
}

const botonCtl =
  'w-11 h-11 flex items-center justify-center text-sobre-vidrio/90 hover:text-sobre-vidrio bg-vidrio/90 backdrop-blur-md'

/** Zoom, brujula (toca para volver al norte) en estilo Gacelas. */
export function Controles() {
  const mapa = useMap()
  const [rumboMapa, setRumbo] = useState(0)
  useEffect(() => {
    if (!mapa) return
    const l = mapa.addListener('heading_changed', () => setRumbo(mapa.getHeading() ?? 0))
    return () => l.remove()
  }, [mapa])
  if (!mapa) return null
  return (
    <div
      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-2"
      data-testid="controles-mapa"
    >
      <div className="rounded-2xl overflow-hidden border border-text-primary/10 shadow-xl divide-y divide-text-primary/10">
        <button
          aria-label="Acercar"
          className={botonCtl}
          onClick={() => mapa.setZoom((mapa.getZoom() ?? 15) + 1)}
        >
          <span className="material-symbols-outlined">add</span>
        </button>
        <button
          aria-label="Alejar"
          className={botonCtl}
          onClick={() => mapa.setZoom((mapa.getZoom() ?? 15) - 1)}
        >
          <span className="material-symbols-outlined">remove</span>
        </button>
      </div>
      <button
        aria-label="Orientar al norte"
        className={`${botonCtl} rounded-full border border-text-primary/10 shadow-xl`}
        onClick={() => mapa.moveCamera({ heading: 0 })}
      >
        <span
          className="material-symbols-outlined text-primary-400"
          style={{ transform: `rotate(${-rumboMapa}deg)` }}
        >
          navigation
        </span>
      </button>
    </div>
  )
}

/** Boton "seguirme" estilo Uber (se muestra cuando el usuario movio el mapa). */
export function BotonSeguir({ siguiendo, onSeguir }: { siguiendo: boolean; onSeguir: () => void }) {
  if (siguiendo) return null
  return (
    <button
      onClick={onSeguir}
      data-testid="recentrar"
      className="absolute left-1/2 -translate-x-1/2 bottom-4 z-10 h-11 px-4 rounded-full bg-vidrio/95 text-sobre-vidrio border border-text-primary/10 shadow-xl flex items-center gap-2"
    >
      <span className="material-symbols-outlined text-primary-400">my_location</span>Recentrar
    </button>
  )
}

/** Marcador HTML libre (OverlayView): funciona en mapas raster y vectoriales sin Map ID. */
export function MarcadorHtml({
  pos,
  children,
  z = 1,
}: {
  pos: Coordenada
  children: ReactNode
  z?: number
}) {
  const mapa = useMap()
  const [div] = useState(() => document.createElement('div'))
  const ov = useRef<google.maps.OverlayView | null>(null)
  const posRef = useRef(pos)
  posRef.current = pos
  useEffect(() => {
    if (!mapa) return
    class Capa extends google.maps.OverlayView {
      onAdd() {
        div.style.position = 'absolute'
        div.style.zIndex = String(z)
        this.getPanes()!.overlayMouseTarget.appendChild(div)
      }
      draw() {
        const p = this.getProjection()?.fromLatLngToDivPixel(posRef.current)
        if (p) div.style.transform = `translate(${p.x}px, ${p.y}px)`
      }
      onRemove() {
        div.remove()
      }
    }
    const c = new Capa()
    c.setMap(mapa)
    ov.current = c
    return () => c.setMap(null)
  }, [mapa, div, z])
  useEffect(() => ov.current?.draw(), [pos])
  return <PortalDiv div={div}>{children}</PortalDiv>
}

function PortalDiv({ div, children }: { div: HTMLElement; children: ReactNode }) {
  return createPortal(
    <div style={{ position: 'absolute', left: 0, top: 0, transform: 'translate(-50%, -50%)' }}>
      {children}
    </div>,
    div
  )
}

/** Metros por pixel de Google Maps a un zoom y latitud. */
const metrosPorPixel = (lat: number, zoom: number) =>
  (156_543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom)

/**
 * "Estas aqui": punto violeta con aro blanco y una flecha pegada (sin cola ni cono) que apunta
 * hacia donde mira el corredor. El halo muestra la precision del GPS a escala del mapa.
 */
export function Puck({
  pos,
  rumbo,
  precisionM = null,
  precisionPx = 34,
}: {
  pos: Coordenada
  rumbo?: number | null
  /** Precision del GPS en metros; si llega, el halo se dibuja a escala. */
  precisionM?: number | null
  precisionPx?: number
}) {
  const mapa = useMap()
  const suave = usePosicionSuave(pos, 600)
  const [giro, setGiro] = useState(rumbo ?? 0)
  useEffect(() => {
    if (rumbo != null) setGiro((g) => g + deltaAngulo(g, rumbo))
  }, [rumbo])
  if (!suave) return null
  const zoom = mapa?.getZoom()
  const halo =
    precisionM != null && zoom != null
      ? Math.min(80, Math.max(16, precisionM / metrosPorPixel(suave.lat, zoom)))
      : precisionPx
  // La caja mide lo mismo con o sin halo grande para que la flecha quede pegada al punto.
  const caja = Math.max(halo, 34)
  return (
    <MarcadorHtml pos={suave} z={50}>
      <div className="relative" style={{ width: caja * 2, height: caja * 2 }} data-testid="puck">
        <span
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-c2-violeta/15 border border-c2-violeta/40 transition-[width,height] duration-500"
          style={{ width: halo * 2, height: halo * 2 }}
        />
        {rumbo != null && (
          <span
            className="absolute inset-0 transition-transform duration-300 ease-out"
            style={{ transform: `rotate(${giro}deg)` }}
            data-testid="puck-flecha"
          >
            <svg
              className="absolute left-1/2 -translate-x-1/2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
              style={{ top: caja - 23 }}
              width="22"
              height="14"
              viewBox="0 0 22 14"
              aria-hidden="true"
            >
              <path
                d="M11 1 L20.5 13 Q11 9.6 1.5 13 Z"
                fill="#FFFFFF"
                stroke="#A855F7"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        )}
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-c2-morado border-[3px] border-white shadow-[0_0_12px_rgba(168,85,247,0.85)]" />
      </div>
    </MarcadorHtml>
  )
}

/** Pines de inicio y meta. */
export function Pin({ pos, tipo }: { pos: Coordenada; tipo: 'inicio' | 'meta' }) {
  return (
    <MarcadorHtml pos={pos} z={40}>
      <div
        className="w-7 h-7 rounded-full border-[3px] border-white shadow-lg flex items-center justify-center"
        style={{ background: tipo === 'inicio' ? VERDE : '#111827' }}
        aria-label={tipo === 'inicio' ? 'Inicio' : 'Meta'}
        data-testid={`pin-${tipo}`}
      >
        {tipo === 'meta' ? (
          <span className="material-symbols-outlined text-text-primary text-[16px]">
            sports_score
          </span>
        ) : (
          <span className="w-2 h-2 rounded-full bg-white" />
        )}
      </div>
    </MarcadorHtml>
  )
}

/** Recorrido: contorno oscuro + brillo + linea por tramos de color y flechas de direccion. */
export function RutaEstilizada({ tramos }: { tramos: { camino: Coordenada[]; color: string }[] }) {
  const mapa = useMap()
  const tema = useTemaResuelto()
  useEffect(() => {
    if (!mapa || !tramos.length) return
    const todo = tramos.flatMap((t, i) => (i ? t.camino.slice(1) : t.camino))
    const capas: google.maps.Polyline[] = [
      new google.maps.Polyline({
        path: todo,
        strokeColor: tema === 'claro' ? '#ffffff' : '#05080f',
        strokeOpacity: 0.9,
        strokeWeight: 11,
        map: mapa,
        zIndex: 1,
      }),
      new google.maps.Polyline({
        path: todo,
        strokeColor: NARANJA,
        strokeOpacity: 0.18,
        strokeWeight: 18,
        map: mapa,
        zIndex: 0,
      }),
      ...tramos.map(
        (t) =>
          new google.maps.Polyline({
            path: t.camino,
            strokeColor: t.color,
            strokeOpacity: 1,
            strokeWeight: 6,
            map: mapa,
            zIndex: 2,
          })
      ),
      new google.maps.Polyline({
        path: todo,
        strokeOpacity: 0,
        map: mapa,
        zIndex: 3,
        icons: [
          {
            icon: {
              path: 'M -2,2 0,-1 2,2',
              strokeColor: '#ffffff',
              strokeOpacity: 0.85,
              strokeWeight: 2,
              scale: 2,
            },
            offset: '40px',
            repeat: '90px',
          },
        ],
      }),
    ]
    return () => capas.forEach((c) => c.setMap(null))
  }, [mapa, tramos, tema])
  return null
}

/** Ruta planificada por delante: camino brillante sobre el suelo. */
export function RutaPlan({ camino }: { camino: Coordenada[] }) {
  const mapa = useMap()
  useEffect(() => {
    if (!mapa || camino.length < 2) return
    const capas = [
      new google.maps.Polyline({
        path: camino,
        strokeColor: NARANJA,
        strokeOpacity: 0.22,
        strokeWeight: 26,
        map: mapa,
        zIndex: 0,
      }),
      new google.maps.Polyline({
        path: camino,
        strokeColor: '#F3E8FF',
        strokeOpacity: 0.55,
        strokeWeight: 8,
        map: mapa,
        zIndex: 0,
      }),
    ]
    return () => capas.forEach((c) => c.setMap(null))
  }, [mapa, camino])
  return null
}

/** Linea punteada (por ejemplo, del corredor al inicio de la ruta). */
export function LineaPunteada({
  camino,
  color = '#68DBA9',
}: {
  camino: Coordenada[]
  color?: string
}) {
  const mapa = useMap()
  const clave = camino.map((c) => `${c.lat.toFixed(6)},${c.lng.toFixed(6)}`).join(';')
  useEffect(() => {
    if (!mapa || camino.length < 2) return
    const linea = new google.maps.Polyline({
      path: camino,
      strokeOpacity: 0,
      icons: [
        {
          icon: {
            path: 'M 0,-1 0,1',
            strokeOpacity: 1,
            strokeColor: color,
            strokeWeight: 4,
            scale: 3,
          },
          offset: '0',
          repeat: '14px',
        },
      ],
      map: mapa,
      zIndex: 2,
    })
    return () => linea.setMap(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapa, clave, color])
  return null
}

/** Inclinacion de la camara 3D que sigue al corredor. */
export const INCLINACION_3D = 50

/**
 * Camara que sigue al corredor. En 3D va detras, inclinada y con el rumbo hacia arriba
 * (estilo navegacion). Deja de seguir si el usuario arrastra el mapa.
 */
export function SeguirCamara({
  pos,
  rumbo,
  modo3d,
  siguiendo,
  onDejarDeSeguir,
  adelanteM = 160,
}: {
  pos: Coordenada | null
  rumbo: number | null
  modo3d: boolean
  siguiendo: boolean
  onDejarDeSeguir: () => void
  /** Metros (a zoom 18) que la camara mira por delante: el corredor queda mas abajo. */
  adelanteM?: number
}) {
  const mapa = useMap()
  const suave = usePosicionSuave(pos, 900)
  useEffect(() => {
    if (!mapa) return
    const l = mapa.addListener('dragstart', onDejarDeSeguir)
    return () => l.remove()
  }, [mapa, onDejarDeSeguir])
  useEffect(() => {
    if (!mapa || !suave || !siguiendo) return
    if (modo3d) {
      // Corredor abajo al centro: la camara mira unos metros por delante, con el rumbo arriba.
      const zoom = Math.max(mapa.getZoom() ?? 18.5, 17)
      const h = rumbo ?? mapa.getHeading() ?? 0
      // 50 grados: se ve la calle de adelante sin que el horizonte se coma media pantalla.
      mapa.moveCamera({
        center: desplazar(suave, h, adelanteM * Math.pow(2, 18 - zoom)),
        heading: h,
        tilt: INCLINACION_3D,
        zoom,
      })
    } else {
      // En 2D el norte queda arriba: gira la flecha, no el mapa.
      mapa.moveCamera({ center: suave, heading: 0, tilt: 0 })
    }
  }, [mapa, suave, rumbo, modo3d, siguiendo, adelanteM])
  return null
}
