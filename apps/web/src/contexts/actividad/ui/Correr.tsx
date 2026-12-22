import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { Ruta } from '../../../mocks/data'
import { useRutaSugerida } from '../../../app/inicio/SeccionesInicio'
import type { CarreraGuardada } from '../../../shared/kernel/tipos'
import { inicioSemana } from '../../../shared/kernel/semana'
import { decimal, Unidades } from '../../../shared/lib/geo'
import { pedirPermisoBrujula } from '../../../shared/lib/rumbo'
import { ModalC2 } from '../../../shared/ui/modales'
import { MensajeError } from '../../../shared/ui/ui'
import { MiniMapa } from '../../../shared/ui/Visual'
import { useIdentidad } from '../../identidad/api'
import {
  historial,
  otorgado,
  registrarConsentimiento,
  sincronizarConsentimientos,
} from '../../legal/api'
import { useRutas } from '../../rutas/api'
import {
  empezarSeguimiento,
  geolocalizacionDisponible,
  mensajeErrorGps,
  tracker,
} from '../application/carreraStore'
import { useActividad } from '../application/estado'
import {
  cambiarObjetivo,
  objetivoActivo,
  objetivoDe,
  objetivoPredeterminado,
  textoObjetivo,
  TIPOS_OBJETIVO,
  type ObjetivoCarrera,
} from '../domain/objetivo'
import { estaActiva } from '../domain/runTracker'
import { CuentaRegresiva } from './CuentaRegresiva'
import { useRacha } from './useRacha'

type EstadoGps =
  { tipo: 'buscando' } | { tipo: 'listo'; precisionM: number } | { tipo: 'error'; mensaje: string }

type Modo = 'ruta' | 'objetivo' | 'libre'

/** Segundos de cuenta que se van alternando al tocar el chip (0 = sin cuenta). */
export const OPCIONES_CUENTA = [0, 3, 5, 10]
export const siguienteCuenta = (seg: number) =>
  OPCIONES_CUENTA[(Math.max(0, OPCIONES_CUENTA.indexOf(seg)) + 1) % OPCIONES_CUENTA.length]!

/** Ritmo medio (s/km) de las ultimas 10 carreras con algo de distancia; null sin historial. */
export function ritmoMedio(carreras: CarreraGuardada[]): number | null {
  const ultimas = [...carreras]
    .sort((a, b) => b.inicioMs - a.inicioMs)
    .slice(0, 10)
    .filter((c) => c.distanciaKm > 0.2 && c.segundos > 0)
  const km = ultimas.reduce((s, c) => s + c.distanciaKm, 0)
  return km > 0 ? Math.round(ultimas.reduce((s, c) => s + c.segundos, 0) / km) : null
}

/** Esquinas cortadas de la marca, como los botones de la cuenta 3 2 1. */
const CORTE =
  '[clip-path:polygon(14px_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%,0_14px)]'
const PANEL = 'rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm'

/**
 * Antes de correr: una sola pantalla con el estado del GPS, los tres modos (Ruta del dia, Objetivo
 * y Libre) con su detalle debajo, Voz, En vivo y SOS, el efecto sobre la meta semanal, la cuenta
 * regresiva y EMPEZAR. Usa el fondo de la cuenta 3 2 1 (oscuro, rayas finas y banda diagonal) y la
 * cuenta nace en un circulo desde el boton, asi el paso es continuo. Igual que en Android.
 * `incrustado`: dentro del panel de preparar carrera en escritorio (sin pantalla completa ni cerrar).
 */
export function Correr({ incrustado = false }: { incrustado?: boolean } = {}) {
  const navigate = useNavigate()
  const ajustes = useIdentidad((s) => s.ajustes)
  const actualizarAjustes = useIdentidad((s) => s.actualizarAjustes)
  const precisa = ajustes.ubicacionPrecisa
  const m = ajustes.unidadesMetricas
  const [gps, setGps] = useState<EstadoGps>({ tipo: 'buscando' })
  const [errorCarrera, setErrorCarrera] = useState<string | null>(null)
  const [pedirGps, setPedirGps] = useState(false)
  const [permisoDenegado, setPermisoDenegado] = useState(false)
  const [denegado, setDenegado] = useState(false)

  useEffect(() => {
    if (!geolocalizacionDisponible()) {
      setGps({ tipo: 'error', mensaje: 'Este navegador no tiene GPS.' })
      return
    }
    let vivo = true
    navigator.geolocation.getCurrentPosition(
      (p) => vivo && setGps({ tipo: 'listo', precisionM: Math.round(p.coords.accuracy) }),
      (e) => {
        if (!vivo) return
        setGps({ tipo: 'error', mensaje: mensajeErrorGps(e) })
        if (e.code === 1) {
          setPermisoDenegado(true)
          setDenegado(true)
        }
      },
      { enableHighAccuracy: precisa, timeout: 15_000, maximumAge: 5_000 }
    )
    return () => {
      vivo = false
    }
  }, [precisa])

  const rutas = useRutas((s) => s.rutas)
  const carreras = useActividad((s) => s.carreras)
  const racha = useRacha()
  const sugerida = useRutaSugerida(rutas, carreras)
  const ruta = sugerida?.estado === 'ok' ? sugerida.ruta : null
  const ritmo = useMemo(() => ritmoMedio(carreras), [carreras])
  const kmSemana = useMemo(() => {
    const desde = inicioSemana(Date.now())
    return carreras.filter((c) => c.inicioMs >= desde).reduce((s, c) => s + c.distanciaKm, 0)
  }, [carreras])

  const objetivo = objetivoDe(ajustes.objetivoTipo, ajustes.objetivoValor)
  const elegir = (o: ObjetivoCarrera) =>
    void actualizarAjustes({ objetivoTipo: o.tipo, objetivoValor: o.valor })
  // Sin eleccion explicita: la ruta del dia si existe; si no, el objetivo guardado o Libre.
  const [modoElegido, setModoElegido] = useState<Modo | null>(null)
  const modo: Modo =
    modoElegido === 'ruta' && !ruta
      ? 'libre'
      : (modoElegido ?? (ruta ? 'ruta' : objetivo.tipo !== 'libre' ? 'objetivo' : 'libre'))
  const objetivoVisible =
    objetivo.tipo === 'libre' ? objetivoPredeterminado('distancia', ritmo) : objetivo

  const cuentaSeg = ajustes.cuentaRegresivaSeg ?? 0
  const [cuenta, setCuenta] = useState<number | null>(null)
  const [origen, setOrigen] = useState<{ x: number; y: number } | null>(null)
  const boton = useRef<HTMLButtonElement>(null)

  if (estaActiva(tracker.estado)) return <Navigate to="/correr/en-curso" replace />

  const arrancar = () => {
    setCuenta(null)
    setErrorCarrera(null)
    empezarSeguimiento({ precisa, onError: setErrorCarrera })
    navigate('/correr/en-curso')
  }
  const iniciar = () => (cuentaSeg > 0 ? setCuenta(cuentaSeg) : arrancar())
  // El consentimiento de GPS se pide una sola vez por cuenta: se mira el historial local y, si no
  // esta, el de Supabase (otro navegador o la app). Se revoca solo desde Privacidad.
  const handleStart = async () => {
    if (otorgado(historial(), 'gps_carrera')) return iniciar()
    if (otorgado(await sincronizarConsentimientos(), 'gps_carrera')) return iniciar()
    setPedirGps(true)
  }
  const empezar = () => {
    // La cuenta nace en un circulo desde el centro del boton.
    const r = boton.current?.getBoundingClientRect()
    setOrigen(r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null)
    // Dentro del toque: el iPhone solo da la brujula si se pide aqui.
    void pedirPermisoBrujula()
    void handleStart()
  }

  const etiquetaEmpezar =
    modo === 'ruta'
      ? 'Empezar ruta'
      : modo === 'objetivo' && objetivoActivo(objetivo)
        ? `Empezar · ${textoObjetivo(objetivo, m)}`
        : 'Empezar'

  const sumaKm = modo !== 'libre' && objetivo.tipo === 'distancia' ? objetivo.valor / 1000 : null
  const km = (v: number, d = 1) => `${Unidades.texto(v, m, d)} ${Unidades.etiquetaDistancia(m)}`
  const meta = ajustes.metaKmSemana
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const corrioHoy = racha.ultimoDiaMs !== null && racha.ultimoDiaMs >= hoy.getTime()
  const textoMeta =
    (sumaKm != null
      ? `Con ${km(sumaKm)} llegas a ${Unidades.texto(kmSemana + sumaKm, m, 1)} de ${km(meta, 0)} esta semana`
      : `Llevas ${Unidades.texto(kmSemana, m, 1)} de ${km(meta, 0)} esta semana`) +
    (corrioHoy
      ? '. Hoy ya sumaste a tu racha.'
      : racha.diaria > 0
        ? ` y mantienes tu racha de ${racha.diaria} ${racha.diaria === 1 ? 'día' : 'días'}.`
        : '.')

  const contactos = ajustes.contactosEmergencia.length

  return (
    <div
      className={
        incrustado
          ? 'relative w-full overflow-hidden rounded-2xl bg-[#0B0813] text-white flex flex-col'
          : 'relative w-full min-h-[100dvh] overflow-hidden bg-[#0B0813] text-white flex flex-col'
      }
      data-testid="pantalla-correr"
    >
      <FondoAntesDeCorrer />

      <div
        className={`relative flex-1 w-full max-w-md mx-auto flex flex-col gap-4 px-5 ${
          incrustado ? 'pt-4 pb-3' : 'pt-[max(16px,env(safe-area-inset-top))] pb-3'
        }`}
      >
        <div className="flex items-center gap-3">
          {!incrustado && (
            <button
              type="button"
              onClick={() => navigate('/inicio')}
              aria-label="Cerrar"
              className="w-10 h-10 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          )}
          <span className="flex-1" />
          <ChipGps gps={gps} onClick={denegado ? () => setPermisoDenegado(true) : undefined} />
        </div>

        {gps.tipo === 'error' && (
          <p className="font-body-sm text-body-sm text-white/70 -mt-1 text-right">{gps.mensaje}</p>
        )}

        <div className="flex flex-col gap-1" data-testid="listo-para-correr">
          <span className="font-label-md text-label-md font-extrabold uppercase tracking-[0.32em] text-c2-violeta">
            Prepárate
          </span>
          <h1 className="font-display italic uppercase leading-[0.95] text-[44px] max-w-[260px] -skew-x-[6deg] origin-left">
            ¿Listo para correr?
          </h1>
          <p className="font-body-md text-body-md text-white/70">
            Elige cómo corres y arranca cuando quieras.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Modo de carrera"
          className="grid grid-flow-col auto-cols-fr gap-2"
        >
          {ruta && (
            <BotonModo
              titulo="Ruta del día"
              detalle={km(ruta.distanciaKm)}
              icono="map"
              activo={modo === 'ruta'}
              onClick={() => {
                setModoElegido('ruta')
                elegir({
                  tipo: 'distancia',
                  valor: Math.max(1000, Math.round(ruta.distanciaKm * 1000)),
                })
              }}
            />
          )}
          <BotonModo
            titulo="Objetivo"
            detalle={`${TIPOS_OBJETIVO.find((t) => t.tipo === objetivoVisible.tipo)?.titulo ?? ''} ${textoObjetivo(objetivoVisible, m)}`}
            icono="flag"
            activo={modo === 'objetivo'}
            onClick={() => {
              if (modo === 'objetivo') return
              setModoElegido('objetivo')
              elegir(objetivoVisible)
            }}
          />
          <BotonModo
            titulo="Libre"
            detalle="Sin meta"
            icono="play_arrow"
            activo={modo === 'libre'}
            onClick={() => {
              setModoElegido('libre')
              elegir({ tipo: 'libre', valor: 0 })
            }}
          />
        </div>

        {/* Detalle del modo elegido, en el mismo lugar: cambia con un fundido corto. */}
        <div key={modo} className="animate-cr-detalle motion-reduce:animate-none">
          {modo === 'ruta' && ruta ? (
            <PanelRuta
              ruta={ruta}
              ritmo={ritmo}
              m={m}
              onVer={() => navigate(`/rutas/${ruta.id}`)}
            />
          ) : modo === 'objetivo' ? (
            <PanelObjetivo objetivo={objetivo} ritmo={ritmo} m={m} onCambiar={elegir} />
          ) : (
            <div className={PANEL} data-testid="panel-libre">
              <p className="font-title-md text-title-md uppercase">Corre sin meta</p>
              <p className="font-body-sm text-body-sm text-white/70 mt-1">
                Se graban el tiempo, la distancia y el ritmo. Terminas cuando quieras.
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <EstadoCorrer
            titulo="Voz"
            valor={ajustes.anunciosVoz ? 'Cada km' : 'Apagada'}
            icono="volume_up"
            activo={ajustes.anunciosVoz}
            onClick={() => void actualizarAjustes({ anunciosVoz: !ajustes.anunciosVoz })}
          />
          <EstadoCorrer
            titulo="En vivo"
            valor={
              ajustes.compartirEnVivo === true
                ? 'Seguidores'
                : ajustes.compartirEnVivo === false
                  ? 'No compartes'
                  : 'Se pregunta'
            }
            icono="sensors"
            activo={ajustes.compartirEnVivo === true}
            to="/ajustes/privacidad"
          />
          <EstadoCorrer
            titulo="SOS"
            valor={
              contactos === 0 ? 'Solo 911' : `${contactos} contacto${contactos === 1 ? '' : 's'}`
            }
            icono="shield"
            activo
            to="/ajustes/privacidad"
          />
        </div>

        <p
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 font-body-sm text-[11.5px] text-white/85"
          data-testid="efecto-meta"
        >
          <span className="material-symbols-outlined text-[16px] text-amber-400" aria-hidden="true">
            emoji_events
          </span>
          {textoMeta}
        </p>

        <MensajeError mensaje={errorCarrera} />
      </div>

      {/* Abajo, siempre a la vista: la cuenta regresiva y EMPEZAR. */}
      <div
        className={`relative w-full max-w-md mx-auto px-5 pt-2 ${
          incrustado
            ? 'pb-4'
            : 'sticky bottom-0 pb-[max(20px,env(safe-area-inset-bottom))] bg-[linear-gradient(180deg,transparent,#0B0813_40%)]'
        }`}
      >
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            onClick={() =>
              void actualizarAjustes({ cuentaRegresivaSeg: siguienteCuenta(cuentaSeg) })
            }
            aria-label={`Cuenta regresiva: ${cuentaSeg === 0 ? 'sin cuenta' : `${cuentaSeg} segundos`}. Toca para cambiarla`}
            data-testid="correr-cuenta"
            className={`w-[68px] shrink-0 flex flex-col items-center justify-center bg-white/10 border border-white/15 hover:bg-white/15 transition-colors ${CORTE}`}
          >
            <span className="font-display text-[24px] leading-none">
              {cuentaSeg === 0 ? 'YA' : cuentaSeg}
            </span>
            <span className="font-label-md text-[8.5px] font-extrabold uppercase tracking-wider text-white/60">
              {cuentaSeg === 0 ? 'Sin cuenta' : 'Seg'}
            </span>
          </button>
          <button
            ref={boton}
            type="button"
            onClick={empezar}
            aria-label="Comenzar carrera"
            data-testid="boton-empezar"
            className={`group flex-1 h-16 flex items-center justify-center gap-2 bg-[linear-gradient(100deg,#7B1FA2,#A855F7_55%,#EC4899)] shadow-[0_14px_30px_-8px_rgba(168,85,247,0.6)] active:scale-[0.98] transition-transform ${CORTE}`}
          >
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              play_arrow
            </span>
            <span className="font-display italic uppercase text-[22px] leading-none tracking-wide">
              {etiquetaEmpezar}
            </span>
          </button>
        </div>
        <p className="mt-2 text-center font-body-sm text-[11px] text-white/55">
          {gps.tipo === 'listo'
            ? 'Toca la cuenta para cambiarla: sin cuenta, 3, 5 o 10 s'
            : 'Puedes empezar; la distancia se suma cuando llegue la señal'}
        </p>
      </div>

      <ModalC2
        abierto={permisoDenegado}
        icono="location_off"
        titulo="Permiso de ubicación denegado"
        texto="El navegador bloqueó el acceso a tu ubicación. Sin él no podemos medir la distancia ni dibujar tu recorrido. Actívalo desde el candado de la barra de direcciones, en Permisos del sitio, y vuelve a cargar la página."
        primario="Entendido"
        onPrimario={() => setPermisoDenegado(false)}
        onCerrar={() => setPermisoDenegado(false)}
      />
      <ModalC2
        abierto={pedirGps}
        icono="my_location"
        titulo="Usar tu ubicación durante la carrera"
        texto="Runcity usa el GPS del dispositivo solo mientras grabas una carrera, para medir distancia, ritmo y dibujar tu recorrido. La ruta se guarda en tu historial y solo se comparte si tú la publicas. Nadie te ve en el mapa en vivo salvo que actives ese permiso aparte. Puedes revocarlo cuando quieras en Ajustes, Privacidad."
        primario="Aceptar y empezar"
        onPrimario={() => {
          setPedirGps(false)
          void pedirPermisoBrujula()
          void registrarConsentimiento('gps_carrera', true)
          iniciar()
        }}
        secundario="Ahora no"
        onCerrar={() => setPedirGps(false)}
      />

      {cuenta !== null && <CuentaRegresiva total={cuenta} origen={origen} onTerminar={arrancar} />}
    </div>
  )
}

/** Fondo de la cuenta 3 2 1, mas tenue: resplandor, rayas finas y banda diagonal. */
function FondoAntesDeCorrer() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_8%,rgba(168,85,247,0.28),transparent_55%)]" />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(112deg,transparent_0_32px,rgba(255,255,255,0.03)_32px_34px)]" />
      <div className="absolute left-[-40%] top-[30%] w-[180%] -rotate-[18deg]">
        <div className="h-[2px] mb-10 bg-c2-violeta/25" />
        <div className="h-[110px] bg-[linear-gradient(90deg,#7B1FA2,#EC4899)] opacity-[0.12]" />
      </div>
    </div>
  )
}

function ChipGps({ gps, onClick }: { gps: EstadoGps; onClick?: () => void }) {
  const [texto, punto] =
    gps.tipo === 'listo'
      ? gps.precisionM <= 30
        ? [`GPS listo · ± ${gps.precisionM} m`, 'bg-c2-menta']
        : [`GPS débil · ± ${gps.precisionM} m`, 'bg-amber-400']
      : gps.tipo === 'error'
        ? ['GPS no disponible', 'bg-c2-peligro']
        : ['Buscando señal GPS', 'bg-white/50 animate-pulse']
  const clase =
    'flex items-center gap-2 h-9 px-3.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md font-label-md text-label-md text-white'
  const contenido = (
    <>
      <span className={`w-2 h-2 rounded-full ${punto}`} aria-hidden="true" />
      <span data-testid="estado-gps">{texto}</span>
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} className={`${clase} hover:bg-white/15`}>
      {contenido}
    </button>
  ) : (
    <div className={clase} role="status">
      {contenido}
    </div>
  )
}

function BotonModo({
  titulo,
  detalle,
  icono,
  activo,
  onClick,
}: {
  titulo: string
  detalle: string
  icono: string
  activo: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={activo}
      onClick={onClick}
      className={`flex min-w-0 flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-colors ${
        activo
          ? 'border-c2-violeta bg-[linear-gradient(160deg,rgba(168,85,247,0.35),rgba(123,31,162,0.18))] shadow-[0_10px_24px_-12px_rgba(168,85,247,0.8)]'
          : 'border-white/10 bg-white/[0.05] hover:bg-white/10'
      }`}
    >
      <span
        className={`material-symbols-outlined text-[20px] ${activo ? 'text-white' : 'text-c2-violeta'}`}
        aria-hidden="true"
      >
        {icono}
      </span>
      <span className="w-full break-words font-label-lg text-label-lg font-bold leading-tight">
        {titulo}
      </span>
      <span className="w-full break-words font-body-sm text-[11px] leading-tight text-white/70">
        {detalle}
      </span>
    </button>
  )
}

function PanelRuta({
  ruta,
  ritmo,
  m,
  onVer,
}: {
  ruta: Ruta
  ritmo: number | null
  m: boolean
  onVer: () => void
}) {
  const minutos = Math.max(1, Math.floor((ruta.distanciaKm * (ritmo ?? 390)) / 60))
  return (
    <div className={`${PANEL} flex items-center gap-3`} data-testid="panel-ruta">
      <MiniMapa
        puntos={ruta.puntos}
        ancho={88}
        alto={88}
        grosor={3}
        etiqueta={`Trazo de ${ruta.nombre}`}
        className="shrink-0 rounded-xl bg-white/[0.06]"
      />
      <div className="min-w-0 flex-1">
        <p className="font-label-md text-[10.5px] font-extrabold uppercase tracking-wider text-c2-violeta">
          Ruta del día
        </p>
        <p className="font-title-md text-title-md uppercase break-words line-clamp-2">
          {ruta.nombre}
        </p>
        <p className="font-body-sm text-body-sm text-white/70">
          {`${Unidades.texto(ruta.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)} · unos ${minutos} min a tu ritmo`}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-c2-menta/15 px-2 py-0.5 font-label-md text-[10.5px] font-bold text-c2-menta">
            Ruta segura hoy
          </span>
          <button
            type="button"
            onClick={onVer}
            className="font-label-lg text-label-lg font-bold text-c2-violeta hover:underline"
          >
            Ver ruta
          </button>
        </div>
      </div>
    </div>
  )
}

function PanelObjetivo({
  objetivo,
  ritmo,
  m,
  onCambiar,
}: {
  objetivo: ObjetivoCarrera
  ritmo: number | null
  m: boolean
  onCambiar: (o: ObjetivoCarrera) => void
}) {
  const sub =
    objetivo.tipo === 'ritmo'
      ? `por ${Unidades.etiquetaDistancia(m)}, de media`
      : objetivo.tipo === 'tiempo'
        ? 'de carrera'
        : 'para hoy'
  const estimado =
    ritmo == null
      ? null
      : objetivo.tipo === 'distancia'
        ? `Unos ${Math.max(1, Math.round(((objetivo.valor / 1000) * ritmo) / 60))} min a tu ritmo`
        : objetivo.tipo === 'tiempo'
          ? `Unos ${decimal(Unidades.distancia(objetivo.valor / ritmo, m))} ${Unidades.etiquetaDistancia(m)} a tu ritmo`
          : null
  return (
    <div className={PANEL} data-testid="panel-objetivo">
      <div
        role="radiogroup"
        aria-label="Tipo de objetivo"
        className="grid grid-cols-3 gap-1 rounded-full bg-black/30 p-1"
      >
        {TIPOS_OBJETIVO.map((t) => (
          <button
            key={t.tipo}
            type="button"
            role="radio"
            aria-checked={objetivo.tipo === t.tipo}
            onClick={() =>
              objetivo.tipo !== t.tipo && onCambiar(objetivoPredeterminado(t.tipo, ritmo))
            }
            className={`h-8 rounded-full font-label-md text-label-md font-bold transition-colors ${
              objetivo.tipo === t.tipo
                ? 'bg-c2-violeta text-white'
                : 'text-white/70 hover:text-white'
            }`}
          >
            {t.titulo}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center">
        <BotonPaso
          icono="remove"
          etiqueta="Menos"
          onClick={() => onCambiar(cambiarObjetivo(objetivo, -1))}
        />
        <div className="flex-1 text-center">
          <p
            className="font-display italic text-[40px] leading-[1.15] -skew-x-[6deg]"
            data-testid="objetivo-valor"
            aria-live="polite"
          >
            {textoObjetivo(objetivo, m)}
          </p>
          <p className="font-body-sm text-body-sm text-white/60">{sub}</p>
        </div>
        <BotonPaso
          icono="add"
          etiqueta="Más"
          onClick={() => onCambiar(cambiarObjetivo(objetivo, 1))}
        />
      </div>
      {estimado && (
        <p className="mt-2 text-center font-body-sm text-[11.5px] text-white/60">{estimado}</p>
      )}
    </div>
  )
}

function BotonPaso({
  icono,
  etiqueta,
  onClick,
}: {
  icono: string
  etiqueta: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      className="w-11 h-11 rounded-full bg-white/10 border border-white/15 flex items-center justify-center hover:bg-white/20 active:scale-95 transition"
    >
      <span className="material-symbols-outlined">{icono}</span>
    </button>
  )
}

function EstadoCorrer({
  titulo,
  valor,
  icono,
  activo,
  onClick,
  to,
}: {
  titulo: string
  valor: string
  icono: string
  activo: boolean
  onClick?: () => void
  to?: string
}) {
  const clase =
    'flex flex-col items-start gap-0.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-left hover:bg-white/10 transition-colors'
  const contenido: ReactNode = (
    <>
      <span className="flex items-center gap-1.5">
        <span
          className={`material-symbols-outlined text-[16px] ${activo ? 'text-c2-menta' : 'text-white/45'}`}
          aria-hidden="true"
        >
          {icono}
        </span>
        <span className="font-label-md text-label-md font-bold">{titulo}</span>
      </span>
      <span className="font-body-sm text-[11px] text-white/65">{valor}</span>
    </>
  )
  return to ? (
    <Link to={to} className={clase}>
      {contenido}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-pressed={activo} className={clase}>
      {contenido}
    </button>
  )
}
