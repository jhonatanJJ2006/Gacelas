import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useComunidad, repositoriosComunidad } from '../../comunidad/api'
import { useIdentidad } from '../../identidad/api'
import { Interruptor } from '../../../shared/ui/ui'
import { BotonReportarMapa } from '../../../shared/ui/BotonesMapa'
import { claveMapas } from '../../../shared/lib/mapas'
import { MapaCorredores } from '../../../shared/ui/MapaEditable'
import { ModalC2 } from '../../../shared/ui/modales'
import { tracker } from '../../actividad'
import { historial, otorgado } from '../../legal/api'
import {
  HojaReportarIncidente,
  ListaIncidentes,
  useIncidentesRecientes,
  type IncidentePublico,
} from '../../seguridad'
import {
  listarCorredores,
  publicarPosicion,
  suscribirCorredores,
  type CorredorEnMapa,
} from '../api'

const iniciales = (n: string) =>
  n
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('') || '?'
const colorEstado = (corriendo: boolean) =>
  corriendo ? 'rgb(var(--c-c2-menta))' : 'rgb(var(--c-c2-cielo))'
export const haceCuanto = (ms: number, ahora: number) => {
  const s = Math.max(0, Math.floor((ahora - ms) / 1000))
  return s < 60 ? `hace ${s} s` : `hace ${Math.floor(s / 60)} min`
}

function Avatar({ c, grande = false }: { c: CorredorEnMapa; grande?: boolean }) {
  return (
    <span
      className={`${grande ? 'w-11 h-11' : 'w-10 h-10'} shrink-0 rounded-full bg-c2-s2 border-2 flex items-center justify-center text-sm font-bold text-text-primary overflow-hidden`}
      style={{ borderColor: colorEstado(c.corriendo) }}
    >
      {c.avatarUrl ? (
        <img src={c.avatarUrl} alt="" className="w-full h-full object-cover" />
      ) : (
        iniciales(c.nombre)
      )}
    </span>
  )
}

/** Alternativa sin Google Maps: posiciones relativas sobre una rejilla. */
function Esquema({
  lista,
  onTocar,
  incidentes = [],
}: {
  lista: CorredorEnMapa[]
  onTocar: (c: CorredorEnMapa) => void
  incidentes?: IncidentePublico[]
}) {
  const lats = [...lista, ...incidentes].map((c) => c.lat)
  const lngs = [...lista, ...incidentes].map((c) => c.lng)
  const [minLat, maxLat, minLng, maxLng] = [
    Math.min(...lats),
    Math.max(...lats),
    Math.min(...lngs),
    Math.max(...lngs),
  ]
  return (
    <div
      className="relative w-full h-full"
      style={{
        backgroundImage:
          'linear-gradient(rgb(var(--c-c2-linea)) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--c-c2-linea)) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
    >
      {incidentes.map((i) => {
        const x = maxLng > minLng ? (i.lng - minLng) / (maxLng - minLng) : 0.5
        const y = maxLat > minLat ? 1 - (i.lat - minLat) / (maxLat - minLat) : 0.5
        return (
          <span
            key={i.id}
            data-testid={`marcador-incidente-${i.id}`}
            title="Incidente reportado"
            className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#F5C451] text-[#0B1220] flex items-center justify-center shadow-lg"
            style={{ left: `${10 + x * 80}%`, top: `${10 + y * 80}%` }}
          >
            <span className="material-symbols-outlined text-[16px]">warning</span>
          </span>
        )
      })}
      {lista.map((c) => {
        const x = maxLng > minLng ? (c.lng - minLng) / (maxLng - minLng) : 0.5
        const y = maxLat > minLat ? 1 - (c.lat - minLat) / (maxLat - minLat) : 0.5
        return (
          <button
            key={c.userId}
            data-testid={`marcador-${c.userId}`}
            onClick={() => onTocar(c)}
            aria-label={`${c.nombre}, ${c.corriendo ? 'corriendo' : 'visible, sin correr'}`}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1.5"
            style={{
              left: `${10 + x * 80}%`,
              top: `${10 + y * 80}%`,
              background: c.corriendo
                ? 'rgb(var(--c-c2-menta) / .18)'
                : 'rgb(var(--c-c2-cielo) / .15)',
            }}
          >
            <Avatar c={c} />
          </button>
        )
      })}
    </div>
  )
}

/**
 * Mapa en vivo de corredores. Solo aparecen quienes activaron "Ubicación visible" y publicaron
 * en los ultimos 2 minutos (RLS de runner_positions). Se actualiza con Supabase Realtime.
 */
export function MapaVivo({
  inicial,
  incidentesIniciales,
}: {
  inicial?: CorredorEnMapa[]
  incidentesIniciales?: IncidentePublico[]
}) {
  const incidentes = useIncidentesRecientes(incidentesIniciales)
  const [reportando, setReportando] = useState(false)
  const [miPos, setMiPos] = useState<{ lat: number; lng: number } | null>(null)
  const [avisoReporte, setAvisoReporte] = useState<string | null>(null)
  const abrirReporte = () => {
    const p = tracker.estado.puntos.at(-1)
    if (p) setMiPos({ lat: p.lat, lng: p.lng })
    else
      navigator.geolocation?.getCurrentPosition(
        (g) => setMiPos({ lat: g.coords.latitude, lng: g.coords.longitude }),
        () => setMiPos(null),
        { maximumAge: 30_000, timeout: 10_000 }
      )
    setReportando(true)
  }
  const [lista, setLista] = useState<CorredorEnMapa[]>(inicial ?? [])
  const [ahora, setAhora] = useState(Date.now())
  const [elegido, setElegido] = useState<CorredorEnMapa | null>(null)
  const [filtro, setFiltro] = useState<'Todos' | 'Siguiendo'>('Todos')
  const siguiendoStore = useComunidad((s) => s.siguiendo)
  const [siguiendo, setSiguiendo] = useState<string[]>(siguiendoStore)
  const avisar = useIdentidad((s) => s.ajustes.notifEnVivo)
  const actualizarAjustes = useIdentidad((s) => s.actualizarAjustes)
  const visible = otorgado(historial(), 'ubicacion_visible')
  useEffect(() => {
    if (inicial) return
    let vivo = true
    const cargar = () =>
      void listarCorredores().then((l) => {
        if (!vivo) return
        setLista(l)
        setAhora(Date.now())
      })
    cargar()
    const salir = suscribirCorredores(cargar)
    const t = setInterval(cargar, 30_000)
    return () => {
      vivo = false
      salir()
      clearInterval(t)
    }
  }, [inicial])
  useEffect(() => {
    // A quien sigues, para el filtro (una consulta; el feed puede no haberse abierto aun).
    let vivo = true
    void repositoriosComunidad()
      .comunidad?.siguiendo()
      .then((ids) => vivo && setSiguiendo(ids))
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [])
  const mostrados =
    filtro === 'Siguiendo' ? lista.filter((c) => siguiendo.includes(c.userId)) : lista

  return (
    <main className="w-full min-h-screen bg-c2-bg contenedor-escritorio lg:max-w-3xl">
      <div
        className="relative h-[64vh] min-h-[420px] lg:h-[560px] lg:rounded-b-3xl overflow-hidden bg-c2-card"
        data-testid="mapa-vivo"
      >
        {claveMapas() && !inicial ? (
          <MapaCorredores
            className="w-full h-full"
            incidentes={incidentes}
            corredores={mostrados.map((c) => ({
              id: c.userId,
              nombre: c.nombre,
              punto: { lat: c.lat, lng: c.lng },
              trazo: [],
            }))}
          />
        ) : (
          <Esquema lista={mostrados} onTocar={setElegido} incidentes={incidentes} />
        )}
        <div className="absolute inset-x-0 top-0 p-4 space-y-3 bg-gradient-to-b from-c2-bg/90 to-transparent pointer-events-none">
          <div className="flex items-center gap-3 pointer-events-auto">
            <Link
              to="/comunidad/en-vivo"
              aria-label="Volver"
              className="w-11 h-11 shrink-0 rounded-full bg-c2-bg/80 backdrop-blur border border-white/10 flex items-center justify-center text-text-primary"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </Link>
            <div
              className="flex items-center gap-2 h-11 px-4 rounded-full bg-c2-bg/80 backdrop-blur border border-white/10"
              data-testid="titulo-en-vivo"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-c2-peligro animate-pulse" aria-hidden />
              <h1 className="font-display text-[22px] leading-none uppercase text-text-primary">
                En vivo
              </h1>
              <span className="text-sm text-c2-muted">
                <span aria-hidden="true">· </span>
                <span className="sr-only">, </span>
                {mostrados.length}
                <span className="sr-only"> en el mapa</span>
              </span>
            </div>
          </div>
          <div
            role="group"
            aria-label="Filtrar corredores en el mapa"
            className="flex gap-2 pointer-events-auto"
          >
            {(['Todos', 'Siguiendo'] as const).map((f) => (
              <button
                key={f}
                aria-pressed={filtro === f}
                onClick={() => setFiltro(f)}
                className={`h-9 px-4 rounded-full text-sm font-semibold ${filtro === f ? 'bg-white text-black' : 'bg-c2-bg/80 backdrop-blur border border-white/10 text-text-primary'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <BotonReportarMapa onClick={abrirReporte} className="absolute right-4 top-4 z-10" />
      </div>

      <div className="px-margin pb-24 -mt-16 relative z-10 space-y-4">
        {mostrados.length === 0 ? (
          <section
            data-testid="nadie-en-vivo"
            className="rounded-[24px] bg-c2-card/95 backdrop-blur border border-white/10 p-5 text-center space-y-3"
          >
            <span className="mx-auto w-16 h-16 rounded-full border border-c2-menta/30 flex items-center justify-center">
              <span className="w-8 h-8 rounded-full border-2 border-c2-menta flex items-center justify-center">
                <span className="w-3 h-3 rounded-full bg-c2-menta" />
              </span>
            </span>
            <h2 className="font-display text-[24px] leading-none uppercase text-text-primary">
              {filtro === 'Siguiendo' ? 'Nadie de los que sigues' : 'Nadie corriendo ahora'}
            </h2>
            <p className="text-sm text-c2-muted">
              Cuando alguien que sigues salga a correr, aparecerá aquí en el mapa.
            </p>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-c2-s2/70 px-4 py-3 text-left">
              <span className="text-sm font-semibold text-text-primary">
                Avisarme cuando salgan
              </span>
              <Interruptor
                etiqueta="Avisarme cuando salgan"
                activo={avisar}
                onCambiar={(v) => void actualizarAjustes({ notifEnVivo: v })}
              />
            </div>
            <Link
              to="/correr"
              className="flex items-center justify-center gap-2 h-12 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white font-semibold"
            >
              <span className="material-symbols-outlined">directions_run</span>
              Salir a correr
            </Link>
          </section>
        ) : (
          <ul
            aria-label="Corredores en vivo"
            className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-margin px-margin"
          >
            {mostrados.map((c) => (
              <li key={c.userId} className="snap-start shrink-0 w-[78%] max-w-[300px]">
                <button
                  onClick={() => setElegido(c)}
                  data-testid={`corredor-${c.userId}`}
                  className="w-full text-left rounded-[22px] bg-c2-card/95 backdrop-blur border p-4 space-y-3"
                  style={{ borderColor: colorEstado(c.corriendo) }}
                >
                  <span className="flex items-center gap-3">
                    <Avatar c={c} grande />
                    <span className="min-w-0">
                      <span className="block text-text-primary font-semibold truncate">
                        {c.nombre}
                      </span>
                      <span
                        className="block text-[13px]"
                        style={{ color: colorEstado(c.corriendo) }}
                      >
                        {c.corriendo ? 'Corriendo' : 'Visible, sin correr'}
                      </span>
                    </span>
                  </span>
                  <span className="flex items-center justify-between text-xs text-c2-muted">
                    Actualizado {haceCuanto(c.actualizadoMs, ahora)}
                    <span className="h-8 px-4 rounded-full bg-white text-black text-sm font-semibold flex items-center">
                      Ver
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {visible ? (
          <p className="inline-flex items-center gap-2 px-3 h-8 rounded-full bg-c2-menta/15 text-c2-menta text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-c2-menta" /> Tú: visible mientras corres
          </p>
        ) : (
          <Link
            to="/ajustes/privacidad"
            data-testid="aviso-no-visible"
            className="flex items-center gap-2 p-3 rounded-2xl bg-c2-card border border-white/10 text-sm text-c2-muted"
          >
            <span className="material-symbols-outlined text-c2-violeta">location_off</span>
            No estás visible. Actívalo en Privacidad si quieres que otros te vean.
          </Link>
        )}
        {avisoReporte && (
          <p role="status" className="text-sm text-c2-menta">
            {avisoReporte}
          </p>
        )}
        <HojaReportarIncidente
          abierta={reportando}
          ubicacion={miPos}
          onCerrar={() => setReportando(false)}
          onEnviado={setAvisoReporte}
        />
        <ListaIncidentes lista={incidentes} />
      </div>
      <ModalC2
        abierto={elegido != null}
        icono="person"
        titulo={elegido?.nombre ?? ''}
        texto={
          elegido
            ? `${elegido.corriendo ? 'Está corriendo' : 'Visible, sin correr'} · actualizado ${haceCuanto(elegido.actualizadoMs, ahora)}`
            : ''
        }
        primario="Cerrar"
        onPrimario={() => setElegido(null)}
        onCerrar={() => setElegido(null)}
      />
    </main>
  )
}

/** Publica la posicion propia mientras la app esta abierta, solo con el consentimiento vigente. */
export function PublicadorUbicacion() {
  useEffect(() => {
    const t = setInterval(() => {
      if (!otorgado(historial(), 'ubicacion_visible')) return
      const e = tracker.estado
      const ultimo = e.puntos.at(-1)
      const activa = e.fase === 'corriendo' || e.fase === 'pausada'
      if (activa && ultimo)
        return void publicarPosicion(ultimo.lat, ultimo.lng, e.fase === 'corriendo')
      navigator.geolocation?.getCurrentPosition(
        (p) => void publicarPosicion(p.coords.latitude, p.coords.longitude, false),
        () => undefined,
        { maximumAge: 60_000, timeout: 10_000 }
      )
    }, 15_000)
    return () => clearInterval(t)
  }, [])
  return null
}
