import { claveMapas } from '../../../shared/lib/mapas'
import { MapaCorredores } from '../../../shared/ui/MapaEditable'
import { MapaGoogle } from '../../../shared/ui/MapaGoogle'
import { MapaEscenario, TrazoRuta, type CapaMapa, type PuntoSos } from './MapaEscenario'
import type { PuntoGeo } from './fuente'

type PuntoNombrado = PuntoGeo & { id?: string; nombre?: string }

/** Mapa de Google de la app. Sin clave, el esquema que ya usan los tests. */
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
  className = '',
}: {
  corredores: PuntoNombrado[]
  incidentes: PuntoGeo[]
  sos?: PuntoSos[]
  etiqueta: string
  capa?: CapaMapa | null
  sosElegida?: string | null
  onSos?: (id: string) => void
  onIncidente?: (p: PuntoGeo) => void
  onCorredor?: (p: PuntoGeo) => void
  className?: string
}) {
  if (!claveMapas())
    return (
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
    )
  return (
    <div className={className} style={{ height: '100%', minHeight: 180 }}>
      <MapaCorredores
        className="h-full"
        corredores={corredores.map((c, i) => ({
          id: c.id ?? String(i),
          nombre: c.nombre && c.nombre !== 'Corredor' ? c.nombre : 'Corredor',
          punto: { lat: c.lat, lng: c.lng },
          trazo: [],
        }))}
        incidentes={incidentes.map((p, i) => ({
          id: String(('id' in p && p.id) || i),
          lat: p.lat,
          lng: p.lng,
        }))}
        sos={sos.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, titulo: s.titulo }))}
      />
    </div>
  )
}

/** Un trazo real. Sin clave de Google queda el dibujo de la ruta. */
export function MapaTrazo({ puntos, etiqueta }: { puntos: PuntoGeo[]; etiqueta: string }) {
  if (puntos.length < 2) return null
  return (
    <div style={{ height: 180 }}>
      <MapaGoogle
        puntos={puntos}
        controles={false}
        className="h-full"
        alternativa={<TrazoRuta puntos={puntos} etiqueta={etiqueta} />}
      />
    </div>
  )
}

/** Un punto (SOS o reporte). Sin clave, el esquema centrado en ese punto. */
export function MapaPunto({ lat, lng, etiqueta }: { lat: number; lng: number; etiqueta: string }) {
  return (
    <div style={{ height: 180 }}>
      <MapaGoogle
        puntos={[{ lat, lng }]}
        controles={false}
        zoom={16}
        className="h-full"
        alternativa={
          <MapaEscenario
            corredores={[{ lat, lng }]}
            incidentes={[]}
            etiqueta={etiqueta}
          />
        }
      />
    </div>
  )
}
