import { useEffect, useRef, useState, type RefObject } from 'react'
import type {
  AddLayerObject,
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapaGL,
} from 'maplibre-gl'
import { movimientoReducido } from '../../../../shared/lib/movimiento'
import { estiloPulso } from './estiloPulso'
import {
  CENTRO_BASE,
  HITOS,
  KM_ROTULO,
  ROSA,
  RUTA,
  anchoLinea,
  camaraBase,
  gradiente,
  kmTexto,
  vistaEn,
} from './rutaLoja'

export type FaseMapa = 'cargando' | 'listo' | 'respaldo'

const FUENTE_NEGRITA = ['Noto Sans Bold']
const ESPERA_TESELAS_MS = 18_000

function hayWebGL() {
  try {
    const lienzo = document.createElement('canvas')
    return Boolean(lienzo.getContext('webgl2') || lienzo.getContext('webgl'))
  } catch {
    return false
  }
}

/** jsdom no implementa matchMedia: en las pruebas se trata como escritorio. */
function consultaMovil() {
  if (typeof window.matchMedia !== 'function') {
    return {
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }
  }
  return window.matchMedia('(max-width: 900px)')
}

function expr(valor: unknown) {
  return valor as ExpressionSpecification
}

function capa(valor: unknown) {
  return valor as AddLayerObject
}

function pintar(
  mapa: MapaGL,
  segundos: number,
  movil: boolean,
  reducido: boolean,
  km: HTMLElement | null
) {
  if (!mapa.getLayer('ruta-nucleo') || !mapa.getLayer('corredor-nucleo')) return
  const v = vistaEn(segundos, movil, reducido)
  const g = expr(gradiente(v.p, v.fade))
  for (const id of ['ruta-halo', 'ruta-medio', 'ruta-nucleo']) {
    mapa.setPaintProperty(id, 'line-gradient', g)
  }
  const corredor = mapa.getSource('corredor')
  if (corredor?.type === 'geojson') {
    ;(corredor as GeoJSONSource).setData({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: v.pos },
      properties: {},
    })
  }
  const vivo = 0.2 + 0.8 * v.fade
  mapa.setPaintProperty('corredor-halo', 'circle-radius', 26 + 12 * v.pulso)
  mapa.setPaintProperty(
    'corredor-halo',
    'circle-opacity',
    (0.22 + 0.2 * v.pulso) * (0.25 + 0.75 * v.fade)
  )
  mapa.setPaintProperty('corredor-aro', 'circle-opacity', 0.95 * vivo)
  mapa.setPaintProperty('corredor-aro', 'circle-stroke-opacity', 0.95 * vivo)
  mapa.setPaintProperty('corredor-nucleo', 'circle-opacity', vivo)
  mapa.jumpTo({ center: v.centro, bearing: v.bearing, padding: v.padding, zoom: v.zoom })
  if (km) km.textContent = kmTexto(v.d)
}

function montarRuta(mapa: MapaGL, movil: boolean) {
  const linea = {
    type: 'Feature' as const,
    geometry: { type: 'LineString' as const, coordinates: RUTA.map((c) => [c[0], c[1]]) },
    properties: {},
  }
  mapa.addSource('ruta', { type: 'geojson', data: linea, lineMetrics: true })
  mapa.addSource('corredor', {
    type: 'geojson',
    data: {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [...RUTA[0]] },
      properties: {},
    },
  })
  mapa.addSource('hitos', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: HITOS.map((h) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [...h.c] },
        properties: { n: h.n, dir: h.dir },
      })),
    },
  })

  const lc = { 'line-cap': 'round' as const, 'line-join': 'round' as const }
  mapa.addLayer(
    capa({
      id: 'ruta-base',
      type: 'line',
      source: 'ruta',
      layout: lc,
      paint: {
        'line-color': `rgba(${ROSA},0.34)`,
        'line-width': anchoLinea(3, 5, 9),
        'line-dasharray': [1.2, 2.2],
      },
    })
  )
  mapa.addLayer(
    capa({
      id: 'ruta-halo',
      type: 'line',
      source: 'ruta',
      layout: lc,
      paint: {
        'line-width': anchoLinea(22, 40, 70),
        'line-blur': anchoLinea(14, 22, 36),
        'line-gradient': gradiente(0, 1),
      },
    })
  )
  mapa.addLayer(
    capa({
      id: 'ruta-medio',
      type: 'line',
      source: 'ruta',
      layout: lc,
      paint: {
        'line-width': anchoLinea(9, 16, 30),
        'line-blur': anchoLinea(4, 7, 11),
        'line-gradient': gradiente(0, 1),
      },
    })
  )
  mapa.addLayer(
    capa({
      id: 'ruta-nucleo',
      type: 'line',
      source: 'ruta',
      layout: lc,
      paint: { 'line-width': anchoLinea(4.5, 7.5, 14), 'line-gradient': gradiente(0, 1) },
    })
  )
  mapa.addLayer(
    capa({
      id: 'hitos-punto',
      type: 'circle',
      source: 'hitos',
      paint: {
        'circle-radius': 4.5,
        'circle-color': '#080F20',
        'circle-stroke-color': '#E9D5FF',
        'circle-stroke-width': 2,
        'circle-pitch-alignment': 'viewport',
      },
    })
  )
  mapa.addLayer(
    capa({
      id: 'hitos-etq',
      type: 'symbol',
      source: 'hitos',
      layout: {
        'text-field': ['get', 'n'],
        'text-font': FUENTE_NEGRITA,
        'text-size': 12.5,
        'text-letter-spacing': 0.06,
        'text-transform': 'uppercase',
        'text-anchor': ['match', ['get', 'dir'], 'left', 'right', 'left'],
        'text-offset': [
          'match',
          ['get', 'dir'],
          'left',
          ['literal', [-0.9, 0]],
          ['literal', [0.9, 0]],
        ],
        'text-allow-overlap': true,
        'text-pitch-alignment': 'viewport',
      },
      paint: {
        'text-color': '#F1E8FF',
        'text-halo-color': 'rgba(7,14,29,0.95)',
        'text-halo-width': 2,
      },
    })
  )
  mapa.addLayer(
    capa({
      id: 'corredor-halo',
      type: 'circle',
      source: 'corredor',
      paint: {
        'circle-radius': 30,
        'circle-color': `rgb(${ROSA})`,
        'circle-blur': 1,
        'circle-opacity': 0.3,
        'circle-pitch-alignment': 'viewport',
      },
    })
  )
  mapa.addLayer(
    capa({
      id: 'corredor-aro',
      type: 'circle',
      source: 'corredor',
      paint: {
        'circle-radius': 13,
        'circle-color': 'rgba(255,255,255,0.0)',
        'circle-stroke-color': '#FFFFFF',
        'circle-stroke-width': 2,
        'circle-pitch-alignment': 'viewport',
      },
    })
  )
  mapa.addLayer(
    capa({
      id: 'corredor-nucleo',
      type: 'circle',
      source: 'corredor',
      paint: {
        'circle-radius': 7.5,
        'circle-color': '#C8FF3E',
        'circle-pitch-alignment': 'viewport',
      },
    })
  )
  if (movil) {
    mapa.setLayoutProperty('hitos-etq', 'visibility', 'none')
    mapa.setLayoutProperty('hitos-punto', 'visibility', 'none')
  }
}

/**
 * Mapa 3D de Loja. MapLibre se carga despues del primer pintado para que el formulario
 * responda al instante. Sin WebGL, sin teselas o si el estilo no llega, no tapa la foto.
 */
export function MapaPulso({
  kmRef,
  onFase,
}: {
  kmRef: RefObject<HTMLElement | null>
  onFase: (fase: FaseMapa) => void
}) {
  const caja = useRef<HTMLDivElement>(null)
  const faseCb = useRef(onFase)
  faseCb.current = onFase
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const contenedor = caja.current
    if (!contenedor) return
    let cancelado = false
    let mapa: MapaGL | null = null
    let raf = 0
    let timer = 0
    let revelado = false
    const media = consultaMovil()
    let movil = media.matches
    const reducido = movimientoReducido()

    const soltar = () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      media.removeEventListener('change', alMedia)
      document.removeEventListener('visibilitychange', alVer)
      mapa?.remove()
      mapa = null
    }

    const respaldo = () => {
      if (cancelado || revelado) return
      cancelado = true
      if (kmRef.current) kmRef.current.textContent = KM_ROTULO
      faseCb.current('respaldo')
      soltar()
    }

    const alMedia = () => {
      movil = media.matches
      if (!mapa?.getLayer('hitos-etq')) return
      const vis = movil ? 'none' : 'visible'
      mapa.setLayoutProperty('hitos-etq', 'visibility', vis)
      mapa.setLayoutProperty('hitos-punto', 'visibility', vis)
    }

    const alVer = () => {
      if (cancelado || reducido || !revelado || document.hidden || !mapa) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(bucle)
    }

    let inicio = performance.now()
    function bucle(ahora: number) {
      if (cancelado || !mapa) return
      try {
        pintar(mapa, (ahora - inicio) / 1000, movil, reducido, kmRef.current)
      } catch (e) {
        console.warn('pulso', e)
        return
      }
      if (!reducido && !document.hidden) raf = requestAnimationFrame(bucle)
    }

    if (!hayWebGL()) {
      respaldo()
      return
    }

    media.addEventListener('change', alMedia)
    document.addEventListener('visibilitychange', alVer)
    timer = window.setTimeout(respaldo, ESPERA_TESELAS_MS)

    void (async () => {
      try {
        const [gl, worker] = await Promise.all([
          import('maplibre-gl'),
          import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
          import('maplibre-gl/dist/maplibre-gl.css'),
        ])
        // Vite empaqueta la libreria y su import.meta.url ya no apunta al worker suelto.
        gl.setWorkerUrl(worker.default)
        if (cancelado || !contenedor.isConnected) return
        const cam = camaraBase(movil)
        mapa = new gl.Map({
          container: contenedor,
          style: estiloPulso,
          center: CENTRO_BASE,
          zoom: cam.zoom,
          pitch: cam.pitch,
          bearing: cam.bearing,
          maxPitch: 70,
          interactive: false,
          attributionControl: false,
          maplibreLogo: false,
          fadeDuration: 0,
          canvasContextAttributes: { antialias: true },
        })
        mapa.setPadding(cam.padding)
      } catch (e) {
        console.warn('Sin WebGL: se queda la imagen de respaldo', e)
        respaldo()
        return
      }
      const mapaLocal = mapa
      if (!mapaLocal || cancelado) return

      mapaLocal.on('error', (ev) => {
        const msg = String(ev.error?.message ?? '')
        console.warn('mapa:', msg)
        if (revelado || cancelado) return
        if (/unable to load style|style\.json/i.test(msg)) respaldo()
      })
      mapaLocal.on('webglcontextlost', () => respaldo())

      mapaLocal.on('load', () => {
        if (cancelado) return
        try {
          mapaLocal.setSky({
            'sky-color': '#070E1D',
            'horizon-color': '#1A1650',
            'fog-color': '#0A1130',
            'sky-horizon-blend': 0.7,
            'horizon-fog-blend': 0.8,
            'fog-ground-blend': 0.5,
          })
        } catch {
          /* el cielo es opcional: el mapa sigue sin niebla */
        }
        mapaLocal.setLight({
          anchor: 'viewport',
          color: '#B9A6FF',
          intensity: 0.38,
          position: [1.4, 200, 48],
        })
        try {
          mapaLocal.resize()
          montarRuta(mapaLocal, movil)
          pintar(mapaLocal, 0, movil, reducido, kmRef.current)
        } catch (e) {
          console.warn('pulso', e)
          respaldo()
          return
        }
      })

      // La camara quieta deja llegar las teselas. El bucle de jumpTo impediria el evento idle.
      const alDibujo = () => {
        if (revelado || cancelado) return
        try {
          if (!mapaLocal.getLayer('ruta-nucleo')) return
          const base = ['vias-menores', 'vias-medias', 'vias-mayores', 'agua'].filter((id) =>
            mapaLocal.getLayer(id)
          )
          if (base.length === 0) return
          if (mapaLocal.queryRenderedFeatures(undefined, { layers: base }).length === 0) return
        } catch {
          return
        }
        revelado = true
        window.clearTimeout(timer)
        mapaLocal.off('render', alDibujo)
        setVisible(true)
        faseCb.current('listo')
        inicio = performance.now()
        if (!reducido) raf = requestAnimationFrame(bucle)
      }
      mapaLocal.on('render', alDibujo)
    })()

    return () => {
      cancelado = true
      soltar()
    }
  }, [kmRef])

  return (
    <div
      ref={caja}
      className={visible ? 'pulso-mapa pulso-mapa-listo' : 'pulso-mapa'}
      data-testid="mapa-pulso"
      role={visible ? 'img' : undefined}
      aria-label={visible ? 'Mapa 3D de Loja con la ruta de Runcity' : undefined}
      aria-hidden={visible ? undefined : true}
    />
  )
}
