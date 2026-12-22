import { estiloEscalon } from '../../../shared/lib/movimiento'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { eventoPorId } from '../../../mocks/data'
import { decimal, formatearHms, formatearMs } from '../../../shared/lib/geo'
import { MapaCorredores } from '../../../shared/ui/MapaEditable'
import { elegirEventoEnVivo } from '../../actividad/api'
import {
  clasificacion,
  clubes,
  colorCorredor,
  corredoresEvento,
  suscribirEvento,
  useEventos,
  type CorredorEvento,
} from '../../eventos/api'
import {
  filasVisibles,
  repeticionPorTiempo,
  resumenEvento,
  textoDistanciaAlPrimero,
} from '../domain/transmision'
import { PastillaVivo } from './EnVivo'

const VELOCIDADES = [1, 4, 10]
/** Con x1 toda la carrera se repite en un minuto. */
const SEGUNDOS_A_X1 = 60

/**
 * Evento en vivo (igual en Android): todos en el mapa con su color, clasificación con la distancia
 * al primero y la tuya resaltada, y una repetición con línea de tiempo, play y velocidad.
 */
export function EventoEnVivo() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const creados = useEventos((s) => s.eventosCreados)
  const evento = creados.find((e) => e.id === id) ?? eventoPorId(id)
  const [corredores, setCorredores] = useState<CorredorEvento[]>([])
  const [miId, setMiId] = useState<string | null>(null)
  const [todas, setTodas] = useState(false)
  const [repeticion, setRepeticion] = useState<number | null>(null)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [velocidad, setVelocidad] = useState(4)

  useEffect(() => {
    const cargar = () => void corredoresEvento(id).then(setCorredores)
    cargar()
    void clubes
      .uid()
      .then(setMiId)
      .catch(() => undefined)
    const fin = suscribirEvento(id, cargar)
    const t = setInterval(cargar, 15000)
    return () => {
      fin()
      clearInterval(t)
    }
  }, [id])

  useEffect(() => {
    if (repeticion === null || !reproduciendo) return
    if (repeticion >= 1) {
      setReproduciendo(false)
      return
    }
    const t = setTimeout(
      () =>
        setRepeticion((r) =>
          r === null ? null : Math.min(1, r + (0.1 / SEGUNDOS_A_X1) * velocidad)
        ),
      100
    )
    return () => clearTimeout(t)
  }, [repeticion, reproduciendo, velocidad])

  const tabla = clasificacion(corredores)
  const { corriendo, terminaron } = resumenEvento(tabla)
  const enVivo = corriendo > 0
  const estado = useMemo(
    () => (repeticion === null ? null : repeticionPorTiempo(tabla, repeticion)),
    [tabla, repeticion]
  )
  const marcadores = useMemo(() => {
    if (estado) {
      return tabla.map((c) => {
        const p = estado.posiciones.find((x) => x.usuarioId === c.usuarioId)
        return {
          id: c.usuarioId,
          nombre: c.nombre,
          punto: p ? { lat: p.lat, lng: p.lng } : null,
          trazo: c.puntos.slice(0, p?.trazo ?? 1),
        }
      })
    }
    return tabla.map((c) => ({
      id: c.usuarioId,
      nombre: c.nombre,
      punto: c.lat != null && c.lng != null ? { lat: c.lat, lng: c.lng } : null,
      trazo: c.puntos,
    }))
  }, [tabla, estado])
  const lider = tabla[0]
  const filas = filasVisibles(tabla, miId, todas)
  const hayRepeticion = tabla.some((c) => c.puntos.length > 1)
  const titulo = evento?.titulo ?? 'Evento'

  const salirRepeticion = () => {
    setRepeticion(null)
    setReproduciendo(false)
  }

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-c2-bg">
      <div className="absolute inset-0">
        <MapaCorredores corredores={marcadores} className="w-full h-full bg-c2-card" />
      </div>
      <header className="absolute top-0 inset-x-0 z-10 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-8 bg-gradient-to-b from-[#080b14]/95 to-transparent">
        <div className="flex items-center gap-3">
          <button
            onClick={() =>
              repeticion !== null ? salirRepeticion() : navigate(`/comunidad/eventos/${id}`)
            }
            aria-label={repeticion !== null ? 'Salir de la repetición' : 'Volver'}
            className="w-11 h-11 shrink-0 rounded-full bg-black/50 border border-white/15 backdrop-blur flex items-center justify-center text-white"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display italic uppercase text-[28px] leading-none text-white truncate">
              {repeticion !== null ? 'Repetición' : titulo}
            </h1>
            <div className="mt-1.5 flex items-center gap-2 text-[12px] text-white/80">
              {repeticion !== null ? (
                <span>
                  {titulo} · {enVivo ? 'en curso' : 'terminado'}
                </span>
              ) : (
                <>
                  <PastillaVivo activa={enVivo} testId="estado-evento-en-vivo">
                    {enVivo ? 'En vivo' : tabla.length ? 'Terminado' : 'Sin corredores'}
                  </PastillaVivo>
                  <span>
                    {tabla.length === 0
                      ? 'Aún no hay corredores en vivo'
                      : `${corriendo} corriendo · ${terminaron} ${terminaron === 1 ? 'terminó' : 'terminaron'}`}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <section
        style={estiloEscalon(0)}
        className="mov-escalon absolute z-10 bottom-0 inset-x-0 max-h-[62vh] overflow-y-auto rounded-t-[28px] bg-c2-bg/[0.98] border-t border-white/10 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 lg:max-w-md lg:left-6 lg:bottom-6 lg:rounded-[28px] lg:border"
      >
        <span className="mx-auto block w-9 h-1 rounded-full bg-white/20" aria-hidden="true" />

        {estado ? (
          <div className="space-y-4" data-testid="panel-repeticion">
            <div className="flex items-end gap-3">
              <span className="cifra-c2 text-[52px] leading-none text-text-primary">
                {formatearMs(estado.segundo)}
              </span>
              <span className="pb-1 text-[13px] text-c2-muted">
                minuto {Math.floor(estado.segundo / 60)} de {Math.ceil(estado.total / 60)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (repeticion !== null && repeticion >= 1) setRepeticion(0)
                  setReproduciendo(!reproduciendo)
                }}
                aria-label={reproduciendo ? 'Pausar' : 'Reproducir'}
                className="w-12 h-12 shrink-0 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white flex items-center justify-center"
              >
                <span className="material-symbols-outlined">
                  {reproduciendo ? 'pause' : 'play_arrow'}
                </span>
              </button>
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round((repeticion ?? 0) * 1000)}
                onChange={(e) => setRepeticion(Number(e.target.value) / 1000)}
                aria-label="Progreso de la repetición"
                className="flex-1 accent-fuchsia-500"
              />
            </div>
            <div className="flex items-center gap-2">
              {VELOCIDADES.map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={velocidad === v}
                  onClick={() => setVelocidad(v)}
                  className={`h-9 px-3 rounded-full border text-[13px] font-semibold text-text-primary ${
                    velocidad === v
                      ? 'bg-c2-violeta/20 border-c2-violeta'
                      : 'bg-c2-s2 border-white/10'
                  }`}
                >
                  x{v}
                </button>
              ))}
              <span className="ml-auto text-[13px] text-c2-muted" data-testid="lider-repeticion">
                {estado.lider
                  ? `En ese momento: ${estado.lider.split(' ')[0]} 1.º`
                  : 'Todavía en la salida'}
              </span>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h2
                id="titulo-clasificacion"
                className="font-display italic uppercase text-[24px] leading-none text-text-primary"
              >
                Clasificación
              </h2>
              {tabla.length > filas.length || todas ? (
                <button
                  type="button"
                  onClick={() => setTodas(!todas)}
                  className="text-[13px] font-semibold text-c2-violeta"
                >
                  {todas ? 'Ver menos' : `Ver los ${tabla.length}`}
                </button>
              ) : null}
            </div>
            {tabla.length === 0 ? (
              <p className="text-sm text-c2-muted">
                Cuando los inscritos empiecen a correr con "Compartir en vivo", aparecerán aquí.
              </p>
            ) : (
              <ol
                className="space-y-2"
                data-testid="clasificacion"
                aria-labelledby="titulo-clasificacion"
              >
                {filas.map(({ c, puesto }) => {
                  const mio = c.usuarioId === miId
                  const detras = lider ? lider.distanciaM - c.distanciaM : 0
                  return (
                    <li
                      key={c.sesionId}
                      className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${
                        mio ? 'bg-c2-morado/15 border-c2-violeta/60' : 'bg-c2-card border-white/10'
                      }`}
                    >
                      <span
                        className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[13px] font-bold text-[#0b0813]"
                        style={{ background: colorCorredor(puesto - 1) }}
                      >
                        {puesto}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold text-text-primary truncate">
                          {mio ? 'Tú' : c.nombre}
                        </span>
                        <span className="block text-[12px] text-c2-muted truncate">
                          {puesto === 1
                            ? 'Primero'
                            : `${mio ? `${puesto}.º · ` : ''}${textoDistanciaAlPrimero(detras)}${mio ? ' del primero' : ''}`}
                          {c.terminado && ' · terminó'}
                          {c.oculto && ' · ubicación oculta'}
                        </span>
                      </span>
                      <span className="text-[14px] font-bold text-text-primary whitespace-nowrap">
                        {decimal(c.distanciaM / 1000, 2)} km
                      </span>
                      <span className="text-[12px] text-c2-muted whitespace-nowrap">
                        {formatearHms(c.segundos)}
                      </span>
                    </li>
                  )
                })}
              </ol>
            )}
          </>
        )}

        <div className="flex gap-2 pt-1">
          {hayRepeticion && (
            <button
              data-testid="repeticion"
              onClick={() => {
                if (repeticion === null) {
                  setRepeticion(0)
                  setReproduciendo(true)
                } else salirRepeticion()
              }}
              className="h-[54px] px-5 rounded-[18px] bg-c2-s2 border border-white/10 text-text-primary font-semibold"
            >
              {repeticion === null ? 'Repetición' : 'Volver al vivo'}
            </button>
          )}
          {!evento?.pasado && (
            <button
              data-testid="correr-evento"
              onClick={() => {
                elegirEventoEnVivo(id)
                navigate('/correr')
              }}
              className="flex-1 h-[54px] rounded-[18px] bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(168,85,247,0.45)]"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" aria-hidden="true" />
              Correr en el evento
            </button>
          )}
        </div>
      </section>
    </main>
  )
}
