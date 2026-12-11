import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { GeoJSONSource, Map as MapaGL, MapLayerMouseEvent } from 'maplibre-gl'
import { estiloLoja } from './estiloLoja'
import type { PuntoGeo } from './fuente'

/*
 * Mapa real de Loja para el panel: MapLibre con el estilo del login (teselas de OpenFreeMap,
 * sin clave). Dibuja marcas (corredores, incidentes, SOS, salida y llegada) y un trazado.
 * Mientras carga, sin WebGL, sin teselas o en pruebas, se ve la alternativa (el esquema).
 */

export type TipoMarca = 'corredor' | 'incidente' | 'sos' | 'salida' | 'meta'

export interface MarcaMapa extends PuntoGeo {
  id: string
  tipo: TipoMarca
  titulo?: string
}

const CENTRO_LOJA: [number, number] = [-79.2045, -3.993]
const ESPERA_MS = 15_000

const COLOR: Record<TipoMarca, string> = {
  corredor: '#4ADE9B',
  incidente: '#F5A524',
  sos: '#FF4D6D',
  salida: '#C8FF3E',
  meta: '#FFFFFF',
}
const RADIO: Record<TipoMarca, number> = { corredor: 6, incidente: 6, sos: 9, salida: 7, meta: 6 }

function hayWebGL() {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return false
  try {
    const lienzo = document.createElement('canvas')
    return Boolean(lienzo.getContext('webgl2') || lienzo.getContext('webgl'))
  } catch {
    return false
  }
}

/** true con el tema claro activo (clase tema-claro en <html>). */
export function useTemaClaro() {
  const leer = () =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('tema-claro')
  const [claro, setClaro] = useState(leer)
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return
    const obs = new MutationObserver(() => setClaro(leer()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])
  return claro
}

function datosMarcas(marcas: MarcaMapa[], capa: TipoMarca | null, elegida: string | null) {
  return {
    type: 'FeatureCollection' as const,
    features: marcas.map((m) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [m.lng, m.lat] },
      properties: {
        id: m.id,
        tipo: m.tipo,
        color: COLOR[m.tipo],
        radio: RADIO[m.tipo] + (m.id === elegida ? 3 : 0),
        opaco: capa && capa !== m.tipo ? 0.25 : 1,
        sel: m.id === elegida ? 1 : 0,
      },
    })),
  }
}

function datosTrazo(trazo: PuntoGeo[]) {
  return {
    type: 'Feature' as const,
    geometry: {
      type: 'LineString' as const,
      coordinates: trazo.length > 1 ? trazo.map((p) => [p.lng, p.lat]) : [],
    },
    properties: {},
  }
}

function limites(puntos: PuntoGeo[]): [[number, number], [number, number]] | null {
  if (puntos.length === 0) return null
  let o = Infinity
  let e = -Infinity
  let s = Infinity
  let n = -Infinity
  for (const p of puntos) {
    o = Math.min(o, p.lng)
    e = Math.max(e, p.lng)
    s = Math.min(s, p.lat)
    n = Math.max(n, p.lat)
  }
  return [
    [o, s],
    [e, n],
  ]
}

export function MapaLoja({
  marcas = [],
  trazo = [],
  etiqueta,
  alternativa,
  onMarca,
  capa = null,
  elegida = null,
  inclinado = false,
  interactivo = false,
  zoomMax = 15.5,
  testId,
}: {
  marcas?: MarcaMapa[]
  trazo?: PuntoGeo[]
  etiqueta: string
  /** Lo que se ve mientras carga o si el mapa no puede cargar. */
  alternativa: ReactNode
  onMarca?: (m: MarcaMapa) => void
  /** Tipo de marca a resaltar; las demas se atenuan. */
  capa?: TipoMarca | null
  elegida?: string | null
  /** Camara inclinada con edificios en 3D (mapa grande de En vivo). */
  inclinado?: boolean
  /** Permite mover y acercar el mapa. */
  interactivo?: boolean
  zoomMax?: number
  testId?: string
}) {
  const claro = useTemaClaro()
  const caja = useRef<HTMLDivElement>(null)
  const mapaRef = useRef<MapaGL | null>(null)
  const [fase, setFase] = useState<'cargando' | 'listo' | 'respaldo'>('cargando')
  const actual = useRef({ marcas, trazo, capa, elegida, onMarca })
  actual.current = { marcas, trazo, capa, elegida, onMarca }
  // Encuadre: cambia solo si cambian los puntos (no al elegir una marca).
  const firma = JSON.stringify([
    trazo.length,
    trazo[0],
    trazo[trazo.length - 1],
    marcas.map((m) => [m.lat, m.lng]),
  ])

  useEffect(() => {
    const contenedor = caja.current
    if (!contenedor) return
    if (!hayWebGL()) {
      setFase('respaldo')
      return
    }
    setFase('cargando')
    let cancelado = false
    let mapa: MapaGL | null = null
    let listo = false
    const timer = window.setTimeout(() => {
      if (!listo && !cancelado) {
        cancelado = true
        mapa?.remove()
        mapaRef.current = null
        setFase('respaldo')
      }
    }, ESPERA_MS)

    void (async () => {
      try {
        const [gl, worker] = await Promise.all([
          import('maplibre-gl'),
          import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
          import('maplibre-gl/dist/maplibre-gl.css'),
        ])
        gl.setWorkerUrl(worker.default)
        if (cancelado || !contenedor.isConnected) return
        mapa = new gl.Map({
          container: contenedor,
          style: estiloLoja(claro),
          center: CENTRO_LOJA,
          zoom: 13,
          pitch: inclinado ? 45 : 0,
          maxPitch: 60,
          interactive: interactivo,
          scrollZoom: false,
          attributionControl: false,
          maplibreLogo: false,
          fadeDuration: 0,
          canvasContextAttributes: { antialias: true, preserveDrawingBuffer: true },
        })
        mapaRef.current = mapa
      } catch (e) {
        console.warn('Mapa del panel sin WebGL: queda el esquema', e)
        setFase('respaldo')
        return
      }
      const m = mapa
      m.on('error', (ev) => {
        const msg = String(ev.error?.message ?? '')
        if (!listo && /style/i.test(msg)) {
          cancelado = true
          window.clearTimeout(timer)
          m.remove()
          mapaRef.current = null
          setFase('respaldo')
        }
      })
      m.on('load', () => {
        if (cancelado) return
        const { marcas: ms, trazo: tz, capa: cp, elegida: el } = actual.current
        if (!inclinado) m.setLayoutProperty('edificios', 'visibility', 'none')
        m.addSource('trazo', { type: 'geojson', data: datosTrazo(tz) })
        m.addSource('marcas', { type: 'geojson', data: datosMarcas(ms, cp, el) })
        m.addLayer({
          id: 'trazo-halo',
          type: 'line',
          source: 'trazo',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#A855F7',
            'line-width': 12,
            'line-opacity': 0.28,
            'line-blur': 6,
          },
        })
        m.addLayer({
          id: 'trazo-linea',
          type: 'line',
          source: 'trazo',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': claro ? '#7C3AED' : '#C084FC', 'line-width': 4 },
        })
        m.addLayer({
          id: 'marcas-halo',
          type: 'circle',
          source: 'marcas',
          paint: {
            'circle-color': ['get', 'color'],
            'circle-radius': ['*', ['get', 'radio'], 2.4],
            'circle-opacity': ['*', ['get', 'opaco'], 0.22],
            'circle-pitch-alignment': 'viewport',
          },
        })
        m.addLayer({
          id: 'marcas-punto',
          type: 'circle',
          source: 'marcas',
          paint: {
            'circle-color': ['get', 'color'],
            'circle-radius': ['get', 'radio'],
            'circle-opacity': ['get', 'opaco'],
            'circle-stroke-color': claro ? '#FFFFFF' : '#0B1020',
            'circle-stroke-width': ['case', ['==', ['get', 'sel'], 1], 3, 2],
            'circle-stroke-opacity': ['get', 'opaco'],
            'circle-pitch-alignment': 'viewport',
          },
        })
        const clic = (ev: MapLayerMouseEvent) => {
          const id = ev.features?.[0]?.properties?.id
          const marca = actual.current.marcas.find((x) => x.id === id)
          if (marca) actual.current.onMarca?.(marca)
        }
        m.on('click', 'marcas-punto', clic)
        m.on('mouseenter', 'marcas-punto', () => (m.getCanvas().style.cursor = 'pointer'))
        m.on('mouseleave', 'marcas-punto', () => (m.getCanvas().style.cursor = ''))
        encuadrar(m, tz, ms, inclinado, zoomMax, false)
      })
      m.once('idle', () => {
        if (cancelado) return
        listo = true
        window.clearTimeout(timer)
        setFase('listo')
      })
    })()

    return () => {
      cancelado = true
      window.clearTimeout(timer)
      mapa?.remove()
      mapaRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claro, inclinado, interactivo])

  // Datos nuevos sin rehacer el mapa.
  useEffect(() => {
    const m = mapaRef.current
    if (!m || !m.getSource('marcas')) return
    ;(m.getSource('marcas') as GeoJSONSource).setData(datosMarcas(marcas, capa, elegida))
    ;(m.getSource('trazo') as GeoJSONSource).setData(datosTrazo(trazo))
  }, [marcas, trazo, capa, elegida])

  useEffect(() => {
    const m = mapaRef.current
    if (!m || !m.getSource('marcas')) return
    encuadrar(m, trazo, marcas, inclinado, zoomMax, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firma])

  return (
    <div className="adm-mapa-gl" data-fase={fase} data-testid={testId}>
      {fase !== 'listo' && <div className="adm-mapa-gl-alt">{alternativa}</div>}
      {fase !== 'respaldo' && (
        <div
          ref={caja}
          className="adm-mapa-gl-lienzo"
          role={fase === 'listo' ? 'img' : undefined}
          aria-label={fase === 'listo' ? etiqueta : undefined}
          aria-hidden={fase === 'listo' ? undefined : true}
          data-testid="mapa-loja"
        />
      )}
      {fase === 'listo' && <span className="adm-mapa-gl-atrib">© OpenStreetMap · OpenFreeMap</span>}
    </div>
  )
}

function encuadrar(
  m: MapaGL,
  trazo: PuntoGeo[],
  marcas: MarcaMapa[],
  inclinado: boolean,
  zoomMax: number,
  animar: boolean
) {
  const base = trazo.length > 1 ? [...trazo, ...marcas] : marcas
  const caja = limites(base)
  const opciones = { duration: animar ? 600 : 0 }
  if (!caja) {
    m.jumpTo({ center: CENTRO_LOJA, zoom: 13 })
    return
  }
  if (base.length === 1) {
    m.easeTo({ center: [base[0].lng, base[0].lat], zoom: Math.min(15, zoomMax), ...opciones })
    return
  }
  m.fitBounds(caja, {
    padding: inclinado ? 70 : 36,
    maxZoom: zoomMax,
    pitch: inclinado ? 45 : 0,
    ...opciones,
  })
}
