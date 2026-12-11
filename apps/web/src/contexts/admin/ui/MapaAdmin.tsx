import { MapaLoja, type MarcaMapa, type TipoMarca } from './MapaLoja'
import { MapaEscenario, TrazoRuta, type CapaMapa, type PuntoSos } from './MapaEscenario'
import type { PuntoGeo } from './fuente'

type PuntoNombrado = PuntoGeo & { id?: string; nombre?: string }

const TIPO_CAPA: Record<CapaMapa, TipoMarca> = {
  corredores: 'corredor',
  incidentes: 'incidente',
  sos: 'sos',
}

/**
 * Mapa real de Loja (el del login del panel) con quien comparte en vivo, los incidentes y los
 * SOS. Mientras carga o si no hay WebGL ni teselas, el esquema que ya usan las pruebas.
 */
export function MapaAdmin({
  corredores,
  incidentes,
  sos = [],
  etiqueta,
  capa,
  sosElegida,
  onSos,
  onIncidente,
  onCorredor,
  inclinado = false,
  interactivo = false,
}: {
  corredores: PuntoNombrado[]
  incidentes: (PuntoGeo & { id?: string })[]
  sos?: PuntoSos[]
  etiqueta: string
  capa?: CapaMapa | null
  sosElegida?: string | null
  onSos?: (id: string) => void
  onIncidente?: (p: PuntoGeo) => void
  onCorredor?: (p: PuntoGeo) => void
  inclinado?: boolean
  interactivo?: boolean
  className?: string
}) {
  const marcas: MarcaMapa[] = [
    ...corredores.map((c, i) => ({
      id: `c:${c.id ?? i}`,
      tipo: 'corredor' as const,
      lat: c.lat,
      lng: c.lng,
      titulo: c.nombre,
    })),
    ...incidentes.map((p, i) => ({
      id: `i:${p.id ?? i}`,
      tipo: 'incidente' as const,
      lat: p.lat,
      lng: p.lng,
    })),
    ...sos.map((s) => ({ id: `s:${s.id}`, tipo: 'sos' as const, lat: s.lat, lng: s.lng })),
  ]
  return (
    <MapaLoja
      marcas={marcas}
      etiqueta={etiqueta}
      capa={capa ? TIPO_CAPA[capa] : null}
      elegida={sosElegida ? `s:${sosElegida}` : null}
      inclinado={inclinado}
      interactivo={interactivo}
      onMarca={(m) => {
        if (m.tipo === 'sos') onSos?.(m.id.slice(2))
        else if (m.tipo === 'incidente') onIncidente?.({ lat: m.lat, lng: m.lng })
        else if (m.tipo === 'corredor') onCorredor?.({ lat: m.lat, lng: m.lng })
      }}
      alternativa={
        <MapaEscenario
          corredores={corredores}
          incidentes={incidentes}
          sos={sos}
          etiqueta={etiqueta}
          capa={capa}
          sosElegida={sosElegida}
          onSos={onSos}
          onIncidente={onIncidente}
          onCorredor={onCorredor}
        />
      }
    />
  )
}

/** Trazado real sobre el mapa, con la salida y la llegada. Sin mapa, el dibujo de la ruta. */
export function MapaTrazo({
  puntos,
  etiqueta,
  alto = 180,
}: {
  puntos: PuntoGeo[]
  etiqueta: string
  alto?: number
}) {
  if (puntos.length < 2) return null
  const ini = puntos[0]
  const fin = puntos[puntos.length - 1]
  const cerrada = Math.abs(ini.lat - fin.lat) + Math.abs(ini.lng - fin.lng) < 0.0004
  const marcas: MarcaMapa[] = [
    { id: 'salida', tipo: 'salida', ...ini },
    ...(cerrada ? [] : [{ id: 'meta', tipo: 'meta' as const, ...fin }]),
  ]
  return (
    <div className="adm-mapa-caja" style={{ height: alto }}>
      <MapaLoja
        trazo={puntos}
        marcas={marcas}
        etiqueta={etiqueta}
        alternativa={<TrazoRuta puntos={puntos} etiqueta={etiqueta} />}
      />
    </div>
  )
}

/** Un punto (SOS o reporte) sobre el mapa real. Sin mapa, el esquema centrado en ese punto. */
export function MapaPunto({
  lat,
  lng,
  etiqueta,
  alto = 180,
}: {
  lat: number
  lng: number
  etiqueta: string
  alto?: number
}) {
  return (
    <div className="adm-mapa-caja" style={{ height: alto }}>
      <MapaLoja
        marcas={[{ id: 'punto', tipo: 'sos', lat, lng }]}
        etiqueta={etiqueta}
        zoomMax={16}
        alternativa={
          <MapaEscenario corredores={[{ lat, lng }]} incidentes={[]} etiqueta={etiqueta} />
        }
      />
    </div>
  )
}
