import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { FiltroGps } from '../../../shared/lib/filtroGps'
import { formatearHms, formatearRitmo, Unidades, type PosicionVivo } from '../../../shared/lib/geo'
import { claveMapas, trazoDeOpcion } from '../../../shared/lib/mapas'
import { pedirPermisoBrujula } from '../../../shared/lib/rumbo'
import { MapaGoogle } from '../../../shared/ui/MapaGoogle'
import { BotonVolverMapa } from '../../../shared/ui/BotonesMapa'
import { BannerGiro, BotonRedondoMapa } from '../../../shared/ui/carrera/BannerGiro'
import { metrosTexto } from '../../../shared/ui/carrera/metrosTexto'
import { HojaCarrera } from '../../../shared/ui/carrera/HojaCarrera'
import { LineaPunteada } from '../../../shared/ui/mapa/MapaBase'
import {
  empezarSeguimiento,
  estaActiva,
  finalizarCarrera,
  observarPosicion,
  tracker,
  useCarrera,
} from '../../actividad/api'
import { useIdentidad } from '../../identidad/api'
import { useRutas } from '../application/estado'
import {
  calcular,
  caminoAlInicio,
  debePedirCamino,
  DESVIO_M,
  haciaDonde,
  longitudM,
  type CaminoCalles,
} from '../domain/guia'
import { ATRIBUCION_CAMINO, buscarCaminoAPie } from '../infrastructure/caminoAPie'
import { EsqueletoEscena3D } from '../../../shared/ui/Esqueletos'

const Runner3D = lazy(() =>
  import('../../../shared/ui/Runner3D').then((m) => ({ default: m.Runner3D }))
)

/** Lecturas peores no sirven para decidir si el corredor ya llego al inicio. */
const PRECISION_LLEGADA_M = 35
/** Lecturas peores ni siquiera mueven el punto antes de empezar. */
const PRECISION_VISTA_M = 60

export function NavegacionRuta() {
  const navigate = useNavigate()
  const location = useLocation()
  const estado = location.state as { ruta?: string; trazoId?: string } | null
  const nombreRuta = estado?.ruta ?? 'Ruta libre'
  const rutas = useRutas((s) => s.rutas)
  const rutaActivaId = useRutas((s) => s.rutaActivaId)
  const plan = useMemo(
    () =>
      estado?.trazoId
        ? trazoDeOpcion(estado.trazoId)
        : (rutas.find((r) => r.id === rutaActivaId)?.puntos ?? []),
    [estado?.trazoId, rutas, rutaActivaId]
  )
  const conMapa = !!claveMapas()
  const [mapa3d, setMapa3d] = useState(conMapa)
  const e = useCarrera()
  const ajustes = useIdentidad((s) => s.ajustes)
  const m = ajustes.unidadesMetricas
  const [errorGps, setErrorGps] = useState<string | null>(null)
  const [animacion, setAnimacion] = useState<'Jog' | 'Run'>('Jog')
  const [hojaAbierta, setHojaAbierta] = useState(false)
  const [recentrar, setRecentrar] = useState(0)
  const [bloqueo, setBloqueo] = useState(false)

  // Con ruta, la carrera no se graba hasta llegar a su inicio (o hasta que el corredor decida
  // empezar donde esta). Sin ruta, o si ya habia una carrera en curso, se graba desde ya.
  const [fase, setFase] = useState<'ir-al-inicio' | 'carrera'>(() =>
    plan.length >= 2 && !estaActiva(tracker.estado) ? 'ir-al-inicio' : 'carrera'
  )
  const [antes, setAntes] = useState<{ vivo: PosicionVivo; lectura: PosicionVivo } | null>(null)
  const filtro = useRef(new FiltroGps())

  const empezar = () => {
    if (!estaActiva(tracker.estado))
      empezarSeguimiento({ precisa: ajustes.ubicacionPrecisa, onError: setErrorGps })
    setFase('carrera')
  }

  useEffect(() => {
    if (fase === 'carrera') {
      // La navegacion graba la carrera; si ya habia una en curso, la reutiliza.
      if (!estaActiva(tracker.estado))
        empezarSeguimiento({ precisa: ajustes.ubicacionPrecisa, onError: setErrorGps })
      return
    }
    // Camino al inicio: solo se observa la posicion, sin grabar.
    return observarPosicion({
      precisa: ajustes.ubicacionPrecisa,
      alError: setErrorGps,
      alPunto: (l) => {
        if (l.precisionM > PRECISION_VISTA_M) return
        const f = filtro.current.procesar(l)
        const base = {
          tiempoMs: l.tiempoMs,
          precisionM: l.precisionM,
          velocidadMs: l.velocidadMs ?? null,
          rumboGps: l.rumboGps ?? null,
        }
        setErrorGps(null)
        setAntes({
          vivo: { ...base, lat: f.lat, lng: f.lng },
          lectura: { ...base, lat: l.lat, lng: l.lng },
        })
      },
    })
  }, [fase]) // eslint-disable-line react-hooks/exhaustive-deps

  // Camino a pie por calles hasta el inicio. Sin red o si el servicio falla, linea recta.
  const [calles, setCalles] = useState<CaminoCalles | null>(null)
  const ultimoPedido = useRef<{ ms: number; fallo: boolean } | null>(null)
  const pidiendo = useRef(false)
  useEffect(() => {
    const inicio = plan[0]
    if (fase !== 'ir-al-inicio' || !antes || !inicio || pidiendo.current) return
    const ahora = Date.now()
    if (!debePedirCamino(calles, inicio, antes.lectura, ultimoPedido.current, ahora)) return
    pidiendo.current = true
    ultimoPedido.current = { ms: ahora, fallo: false }
    void buscarCaminoAPie(antes.lectura, inicio)
      .then((c) => {
        ultimoPedido.current = { ms: ahora, fallo: !c }
        if (c) setCalles(c)
      })
      .finally(() => {
        pidiendo.current = false
      })
  }, [fase, antes, plan, calles])

  // Para decidir la llegada vale la lectura cruda (el filtro va unos metros por detras).
  const alInicio =
    fase === 'ir-al-inicio' && antes ? caminoAlInicio(plan, antes.lectura, calles) : null
  const llego = !!alInicio?.llegaste && (antes?.lectura.precisionM ?? 99) <= PRECISION_LLEGADA_M
  // Al llegar al inicio la carrera empieza sola.
  useEffect(() => {
    if (llego) empezar()
  }, [llego]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (e.puntos.length) setErrorGps(null)
  }, [e.puntos.length])

  const ultimo = e.puntos.at(-1)
  const posicionCarrera: PosicionVivo | null =
    e.posicion ?? (ultimo ? { ...ultimo, velocidadMs: null, rumboGps: null } : null)
  const guia = fase === 'carrera' ? calcular(plan, posicionCarrera) : null
  const totalM = useMemo(() => longitudM(plan), [plan])

  const cerrar = () => {
    if (estaActiva(tracker.estado) && tracker.estado.segundos > 0) {
      finalizarCarrera()
      navigate('/correr/resumen')
    } else {
      navigate('/rutas')
    }
  }

  const pausada = e.fase === 'pausada'
  let banner = null
  if (fase === 'ir-al-inicio') {
    banner = alInicio ? (
      <BannerGiro
        icono="navigation"
        rotarIcono={alInicio.rumbo}
        tono="menta"
        metros={metrosTexto(alInicio.distanciaM)}
        detalle={`${alInicio.minutosCaminando} min a pie`}
        texto={
          alInicio.porCalles
            ? `Sigue el camino ${haciaDonde(alInicio.rumbo)} hasta el inicio`
            : `Camina ${haciaDonde(alInicio.rumbo)} hasta el inicio`
        }
        testIdMetros="distancia-inicio"
      />
    ) : (
      <BannerGiro
        icono="location_searching"
        tono="menta"
        metros="Ir al inicio"
        texto={errorGps ?? 'Buscando tu ubicación…'}
      />
    )
  } else if (guia?.llegada) {
    banner = <BannerGiro icono="flag" tono="menta" metros="¡Llegaste!" texto={guia.texto} />
  } else if (guia && posicionCarrera && guia.desvioM > DESVIO_M) {
    banner = (
      <BannerGiro
        icono="u_turn_left"
        tono="peligro"
        metros={metrosTexto(guia.desvioM)}
        texto="Te saliste de la ruta: vuelve a la línea"
        detalle={`Faltan ${metrosTexto(guia.restanteM)}`}
      />
    )
  } else if (guia) {
    banner = (
      <BannerGiro
        icono={
          guia.lado === 'derecha'
            ? 'turn_right'
            : guia.lado === 'izquierda'
              ? 'turn_left'
              : 'straight'
        }
        metros={metrosTexto(guia.hastaGiroM)}
        texto={guia.texto}
        detalle={`Faltan ${metrosTexto(guia.restanteM)}`}
        testIdMetros="giro-metros"
      />
    )
  }

  return (
    <main className="w-full min-h-screen bg-c2-bg relative overflow-hidden">
      <h1 className="sr-only">Navegación de ruta</h1>

      <div className="absolute inset-0 w-full h-full z-0">
        <Suspense fallback={<EsqueletoEscena3D texto="Cargando navegación 3D" />}>
          {conMapa ? (
            <MapaGoogle
              puntos={e.puntos}
              posicion={fase === 'ir-al-inicio' ? (antes?.vivo ?? null) : posicionCarrera}
              plan={plan}
              inicioPlan
              seguir
              modo3d={fase === 'carrera' && mapa3d}
              zoom={16}
              adelanteM={-140}
              ritmoSegKm={e.ritmoActualSegKm}
              className="w-full h-full"
              alternativa={null}
              controles={false}
              recentrar={recentrar}
              hijos={
                fase === 'ir-al-inicio' && antes && alInicio ? (
                  <LineaPunteada camino={[antes.vivo, ...alInicio.linea.slice(1)]} />
                ) : null
              }
            />
          ) : (
            <Runner3D animation={animacion} cameraPosition={[0, 3.8, 6.2]} />
          )}
        </Suspense>
      </div>
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-c2-bg/85 to-transparent pointer-events-none z-10" />

      <div className="absolute top-[max(env(safe-area-inset-top),12px)] inset-x-3 z-30 flex items-center gap-2">
        <BotonVolverMapa />
        <span className="flex-1 min-w-0 truncate text-[13px] font-bold text-text-primary">
          {nombreRuta}
        </span>
        {!conMapa &&
          (['Jog', 'Run'] as const).map((a) => (
            <button
              key={a}
              onClick={() => setAnimacion(a)}
              aria-pressed={animacion === a}
              className={`h-9 px-3 rounded-full text-[12px] font-bold ${animacion === a ? 'bg-c2-violeta text-c2-sobre-violeta' : 'bg-c2-card/95 border border-c2-linea text-text-primary'}`}
            >
              {a === 'Jog' ? 'Trote' : 'Carrera'}
            </button>
          ))}
        <button
          onClick={cerrar}
          aria-label="Terminar navegación"
          className="w-9 h-9 rounded-full bg-c2-card/95 border border-c2-linea text-text-primary flex items-center justify-center shadow-lg"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {banner && (
        <div className="absolute top-[calc(max(env(safe-area-inset-top),12px)+52px)] left-3 right-[64px] z-20 lg:right-auto lg:w-[420px]">
          {banner}
        </div>
      )}

      <div className="absolute right-3 top-[calc(max(env(safe-area-inset-top),12px)+52px)] z-20 flex flex-col gap-2">
        {conMapa && (
          <BotonRedondoMapa
            icono="my_location"
            descripcion="Centrar el mapa en tu posición"
            onClick={() => setRecentrar((n) => n + 1)}
          />
        )}
        {conMapa && fase === 'carrera' && (
          <BotonRedondoMapa
            texto={mapa3d ? '3D' : '2D'}
            descripcion={mapa3d ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'}
            onClick={() => {
              void pedirPermisoBrujula()
              setMapa3d(!mapa3d)
            }}
            activo={mapa3d}
            testId="mapa-3d"
          />
        )}
        {fase === 'carrera' && (
          <BotonRedondoMapa
            icono="timer"
            descripcion="Ver cronómetro"
            onClick={() => navigate('/correr/cronometro')}
          />
        )}
      </div>

      {fase === 'ir-al-inicio' ? (
        <section
          aria-label="Ir al inicio de la ruta"
          className="absolute inset-x-0 bottom-0 z-20 rounded-t-[24px] bg-c2-card/95 backdrop-blur-xl border-t border-x border-c2-linea px-4 pt-4 pb-[max(env(safe-area-inset-bottom),16px)] lg:left-1/2 lg:-translate-x-1/2 lg:w-[440px] lg:bottom-4 lg:rounded-[24px] lg:border"
        >
          <h2 className="text-[18px] font-black italic text-text-primary">
            Ir al inicio de la ruta
          </h2>
          <p className="mt-1 text-[13px] text-c2-muted">
            {alInicio?.porCalles
              ? 'Sigue el camino punteado por las calles hasta la bandera verde.'
              : 'Sigue la línea punteada hasta la bandera verde.'}{' '}
            La carrera empieza sola cuando llegas al inicio.
          </p>
          {alInicio?.porCalles && (
            <p className="mt-1 text-[10px] text-c2-muted/80" data-testid="atribucion-camino">
              {ATRIBUCION_CAMINO}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              void pedirPermisoBrujula()
              empezar()
            }}
            className="mt-4 w-full h-[54px] rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[15px] font-black italic uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(168,85,247,0.45)]"
          >
            <span className="material-symbols-outlined">play_arrow</span>
            Empezar desde aquí
          </button>
        </section>
      ) : (
        <HojaCarrera
          distancia={Unidades.texto(e.distanciaKm, m)}
          unidad={m ? 'km' : 'mi'}
          ritmo={formatearRitmo(Unidades.ritmo(e.ritmoActualSegKm, m))}
          tiempo={e.segundos < 3600 ? formatearHms(e.segundos).slice(3) : formatearHms(e.segundos)}
          pausada={pausada}
          progreso={
            guia && totalM > 0
              ? {
                  fraccion: guia.avanceM / totalM,
                  izquierda: nombreRuta,
                  derecha: `${metrosTexto(guia.avanceM)} de ${metrosTexto(totalM)}`,
                }
              : null
          }
          expandida={hojaAbierta}
          onExpandir={setHojaAbierta}
          onBloquear={() => setBloqueo(true)}
          onPausa={() => tracker.alternarPausa()}
          onTerminar={cerrar}
        />
      )}

      {bloqueo && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center pb-16"
          data-testid="bloqueo-toque"
        >
          <button
            onClick={() => setBloqueo(false)}
            className="h-12 px-6 rounded-full bg-c2-card text-text-primary flex items-center gap-2"
          >
            <span className="material-symbols-outlined">lock_open</span>Desbloquear
          </button>
        </div>
      )}
    </main>
  )
}
