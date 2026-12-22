import { EstadoVacio } from '../../../shared/ui/Portada'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { formatearHms, formatearRitmo, Unidades } from '../../../shared/lib/geo'
import { colorCorredor } from '../../../shared/lib/colores'
import { MapaGoogle } from '../../../shared/ui/MapaGoogle'
import { TrazadoRuta } from '../../../shared/ui/TrazadoRuta'
import { MiniMapa } from '../../../shared/ui/Visual'
import {
  aPuntosGps,
  leerSesion,
  listarEnVivo,
  sesionActiva,
  sesionDesdeFila,
  suscribirLista,
  suscribirSesion,
  type SesionEnVivo,
} from '../../actividad/api'
import { useIdentidad } from '../../identidad/api'
import { Esqueleto } from '../../../shared/ui/Esqueletos'
import { hace, horaLocal, ritmoSesion } from '../domain/transmision'

/** Hora actual que se renueva cada [cadaMs], para que "hace 12 s" avance solo. */
export function useAhora(cadaMs = 5000) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cadaMs)
    return () => clearInterval(t)
  }, [cadaMs])
  return ahora
}

function BotonVolver({ sobreMapa = false }: { sobreMapa?: boolean }) {
  const navigate = useNavigate()
  return (
    <button
      onClick={() => navigate(-1)}
      aria-label="Volver"
      className={`w-11 h-11 shrink-0 rounded-full border border-white/15 flex items-center justify-center text-white ${
        sobreMapa ? 'bg-black/50 backdrop-blur' : 'bg-white/5'
      }`}
    >
      <span className="material-symbols-outlined">arrow_back</span>
    </button>
  )
}

/** Pastilla roja "EN VIVO" (o gris si ya terminó). */
export function PastillaVivo({
  activa,
  children,
  testId,
}: {
  activa: boolean
  children: ReactNode
  testId?: string
}) {
  return (
    <span
      role="status"
      data-testid={testId}
      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border text-[11px] font-bold uppercase tracking-wide ${
        activa
          ? 'bg-rose-500/15 border-rose-400/60 text-rose-300'
          : 'bg-white/5 border-white/15 text-c2-muted'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${activa ? 'bg-rose-500 animate-pulse' : 'bg-c2-muted'}`}
        aria-hidden="true"
      />
      {children}
    </span>
  )
}

const iniciales = (n: string) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase() || '?'

/** Lista de corredores en vivo que puedo ver (igual en Android). */
export function ListaEnVivo() {
  const [sesiones, setSesiones] = useState<SesionEnVivo[] | null>(null)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const ahora = useAhora()
  useEffect(() => {
    let vivo = true
    const cargar = () => void listarEnVivo().then((l) => vivo && setSesiones(l))
    cargar()
    const salir = suscribirLista(cargar)
    const t = setInterval(cargar, 30_000)
    return () => {
      vivo = false
      salir()
      clearInterval(t)
    }
  }, [])
  const activas = (sesiones ?? []).filter((s) => sesionActiva(s, ahora)).length
  const posiciones = (sesiones ?? []).flatMap((s, i) =>
    s.posicion ? [{ ...s.posicion, color: colorCorredor(i), titulo: s.nombre }] : []
  )
  return (
    <main className="w-full min-h-screen bg-c2-bg lg:max-w-2xl lg:mx-auto">
      <header className="px-4 pt-[max(env(safe-area-inset-top),14px)] pb-2 space-y-4">
        <BotonVolver />
        <div className="space-y-2">
          <h1 className="font-display italic uppercase text-[40px] leading-none text-text-primary">
            En vivo ahora
          </h1>
          {sesiones !== null && (
            <PastillaVivo activa={activas > 0} testId="contador-en-vivo">
              {activas === 1 ? '1 corriendo' : `${activas} corriendo`}
            </PastillaVivo>
          )}
        </div>
      </header>
      <div className="px-4 pb-24 space-y-5">
        <Link
          to="/comunidad/mapa"
          data-testid="ir-mapa-vivo"
          className="block relative h-[150px] rounded-[22px] overflow-hidden border border-white/10 bg-c2-card"
        >
          <MiniMapa
            puntos={[]}
            marcadores={posiciones}
            ancho={360}
            alto={150}
            className="absolute inset-0 w-full h-full"
            etiqueta="Corredores visibles"
          />
          <span className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-2xl bg-c2-bg/95 border border-white/10 px-4 py-2.5">
            <span className="flex-1 text-[14px] font-semibold text-text-primary">
              Mapa de corredores visibles cerca de ti
            </span>
            <span className="material-symbols-outlined text-c2-violeta" aria-hidden="true">
              chevron_right
            </span>
          </span>
        </Link>

        <section className="space-y-3">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-c2-muted">
            A quienes sigues
          </h2>
          {sesiones === null && (
            <div className="space-y-3" aria-busy="true" data-testid="cargando-lista-en-vivo">
              {[0, 1, 2].map((i) => (
                <Esqueleto key={i} className="h-[124px] w-full rounded-[22px]" />
              ))}
            </div>
          )}
          {sesiones?.length === 0 && (
            <EstadoVacio
              className="tarjeta-c2"
              icono="sensors"
              titulo="Nadie a quien sigues está corriendo en vivo ahora."
              texto="Cuando alguien comparta su carrera en vivo aparecerá aquí con su recorrido."
            />
          )}
          <ul className="space-y-3">
            {sesiones?.map((s, i) => {
              const activa = sesionActiva(s, ahora)
              return (
                <li key={s.id}>
                  <Link
                    to={`/comunidad/en-vivo/${s.id}`}
                    data-testid="sesion-en-vivo"
                    className="flex gap-3 rounded-[22px] bg-c2-card border border-white/10 p-3"
                  >
                    <MiniMapa
                      puntos={s.puntos}
                      ancho={120}
                      alto={100}
                      grosor={3}
                      className="w-[120px] h-[100px] shrink-0 rounded-2xl bg-c2-bg"
                      etiqueta={`Recorrido de ${s.nombre}`}
                    />
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="w-7 h-7 shrink-0 rounded-full border-2 flex items-center justify-center text-[10px] font-bold"
                          style={{ borderColor: colorCorredor(i), color: colorCorredor(i) }}
                        >
                          {iniciales(s.nombre)}
                        </span>
                        <span className="font-semibold text-text-primary truncate">{s.nombre}</span>
                      </span>
                      <span className="mt-1 flex items-end gap-3">
                        <span className="flex items-baseline gap-1">
                          <span className="cifra-c2 text-[30px] leading-none text-text-primary">
                            {Unidades.texto(s.distanciaKm, m, 2)}
                          </span>
                          <span className="text-[12px] text-c2-muted">
                            {Unidades.etiquetaDistancia(m)}
                          </span>
                        </span>
                        <span className="leading-tight">
                          <span className="block font-bold text-text-primary">
                            {formatearHms(s.segundos)}
                          </span>
                          <span className="block text-[12px] text-c2-menta">
                            {formatearRitmo(
                              Unidades.ritmo(ritmoSesion(s.distanciaKm, s.segundos), m)
                            )}{' '}
                            {Unidades.etiquetaRitmo(m)}
                          </span>
                        </span>
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-[12px] text-c2-muted">
                        <span
                          aria-hidden="true"
                          className={`w-2 h-2 rounded-full ${activa ? 'bg-rose-500' : 'bg-c2-muted'}`}
                        />
                        {!activa
                          ? 'Terminó'
                          : s.ultimaMs
                            ? `Actualizado ${hace(s.ultimaMs, ahora)}`
                            : `Empezó ${horaLocal(s.inicioMs)}`}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </main>
  )
}

/** Mapa en vivo de un corredor a pantalla completa, actualizado por Supabase Realtime. */
export function DetalleEnVivo() {
  const { id = '' } = useParams()
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const [s, setS] = useState<SesionEnVivo | null | undefined>(undefined)
  const ahora = useAhora()
  useEffect(() => {
    let vivo = true
    void leerSesion(id).then((x) => vivo && setS(x))
    const salir = suscribirSesion(id, (f) =>
      setS((prev) => (prev ? sesionDesdeFila(f, prev.nombre) : prev))
    )
    return () => {
      vivo = false
      salir()
    }
  }, [id])

  if (s === undefined)
    return (
      <main className="w-full min-h-screen bg-c2-bg p-4 space-y-3">
        <BotonVolver />
        <div aria-busy="true" data-testid="cargando-en-vivo" className="space-y-3">
          <Esqueleto className="h-8 w-28 rounded-full" />
          <Esqueleto className="h-[360px] w-full rounded-2xl" />
          <div className="grid grid-cols-3 gap-3">
            <Esqueleto className="h-16 rounded-xl" />
            <Esqueleto className="h-16 rounded-xl" />
            <Esqueleto className="h-16 rounded-xl" />
          </div>
        </div>
      </main>
    )
  if (s === null)
    return (
      <main className="w-full min-h-screen bg-c2-bg p-4 space-y-4">
        <BotonVolver />
        <p className="text-text-secondary">
          Esta carrera en vivo no existe o no tienes permiso para verla.
        </p>
      </main>
    )
  const activa = sesionActiva(s, ahora)
  const puntos = aPuntosGps(s.puntos)
  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-c2-bg">
      <div className="absolute inset-0">
        <MapaGoogle
          puntos={s.puntos}
          seguir
          className="w-full h-full"
          alternativa={<TrazadoRuta puntos={puntos} className="w-full h-full" />}
        />
      </div>
      <header className="absolute top-0 inset-x-0 z-10 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-8 bg-gradient-to-b from-[#080b14]/95 to-transparent">
        <div className="flex items-center gap-3">
          <BotonVolver sobreMapa />
          <div className="min-w-0">
            <h1 className="font-display italic uppercase text-[28px] leading-none text-white truncate">
              {s.nombre}
            </h1>
            <div className="mt-1.5 flex items-center gap-2">
              <PastillaVivo activa={activa} testId="estado-en-vivo">
                {activa ? 'En vivo' : 'Carrera terminada'}
              </PastillaVivo>
              {s.ultimaMs && (
                <span className="text-[12px] text-white/80">
                  Actualizado {hace(s.ultimaMs, ahora)}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>
      <section className="absolute z-10 bottom-0 inset-x-0 rounded-t-[28px] bg-c2-bg/[0.98] border-t border-white/10 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] space-y-4 lg:max-w-md lg:left-6 lg:bottom-6 lg:rounded-[28px] lg:border">
        <span className="mx-auto block w-9 h-1 rounded-full bg-white/20" aria-hidden="true" />
        <div className="grid grid-cols-[1.2fr_1fr] gap-4 items-end">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-c2-muted">
              Distancia
            </span>
            <span className="flex items-baseline gap-1">
              <span
                className="cifra-c2 text-[60px] leading-none text-text-primary"
                data-testid="en-vivo-distancia"
              >
                {Unidades.texto(s.distanciaKm, m, 2)}
              </span>
              <span className="text-[14px] text-c2-muted">{Unidades.etiquetaDistancia(m)}</span>
            </span>
          </div>
          <div className="space-y-2">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-c2-muted">
                Tiempo
              </span>
              <span
                className="cifra-c2 text-[26px] leading-none text-text-primary"
                data-testid="en-vivo-tiempo"
              >
                {formatearHms(s.segundos)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-c2-muted">
                Ritmo
              </span>
              <span
                className="cifra-c2 text-[26px] leading-none text-c2-menta"
                data-testid="en-vivo-ritmo"
              >
                {formatearRitmo(Unidades.ritmo(ritmoSesion(s.distanciaKm, s.segundos), m))}{' '}
                <span className="text-[14px]">{Unidades.etiquetaRitmo(m)}</span>
              </span>
            </div>
          </div>
        </div>
        <div className="rounded-2xl bg-c2-card border border-white/10 px-4 py-3">
          <p className="text-[14px] font-semibold text-text-primary">
            Empezó a las {horaLocal(s.inicioMs)}
          </p>
          <p className="text-[12px] text-c2-muted">
            {s.audiencia === 'public' ? 'Lo puede ver cualquiera' : 'Solo lo ven quienes lo siguen'}
          </p>
        </div>
        <p
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-[13px] ${
            s.oculta
              ? 'bg-c2-morado/15 border-c2-violeta/50 text-text-primary'
              : 'bg-c2-card border-white/10 text-c2-muted'
          }`}
        >
          <span
            className="material-symbols-outlined text-[18px] text-c2-violeta"
            aria-hidden="true"
          >
            home_pin
          </span>
          {s.oculta
            ? 'Ubicación oculta cerca de casa por privacidad'
            : 'Cerca de su casa la ubicación se oculta sola'}
        </p>
      </section>
    </main>
  )
}
