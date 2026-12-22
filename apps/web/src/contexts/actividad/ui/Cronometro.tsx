import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatearMs, formatearRitmo, Unidades } from '../../../shared/lib/geo'
import { Interruptor } from '../../../shared/ui/ui'
import { useIdentidad } from '../../identidad/api'
import {
  empezarSeguimiento,
  finalizarCarrera,
  tracker,
  useCarrera,
} from '../application/carreraStore'
import {
  ajustarDescanso,
  ajustarObjetivoRitmo,
  ajustarPasos,
  ajustarRondas,
  ajustarTrabajo,
  faltanEntreno,
  indiceTramo,
  inicioTramoSiguiente,
  lecturaRitmo,
  resumenEntreno,
  textoDiferencia,
  textoTramoSiguiente,
  tramoEnCurso,
  tramosEntreno,
  vueltasComparadas,
  type VueltaComparada,
} from '../domain/cronometro'
import {
  duracionTotalSeg,
  estadoIntervalo,
  intervaloMetronomoMs,
  type ConfigIntervalos,
} from '../domain/intervalos'
import { estaActiva } from '../domain/runTracker'
import { cambioFase, tick } from './sonidos'

type Pestana = 'libre' | 'intervalos' | 'ritmo'
type FaseFondo = 'trabajo' | 'descanso' | null

const PESTANAS: { id: Pestana; etiqueta: string }[] = [
  { id: 'libre', etiqueta: 'Libre' },
  { id: 'intervalos', etiqueta: 'Intervalos' },
  { id: 'ritmo', etiqueta: 'Ritmo' },
]

const icono = (nombre: string, clase = 'text-[22px]') => (
  <span className={`material-symbols-outlined ${clase}`} aria-hidden="true">
    {nombre}
  </span>
)

/** Boton redondo lateral (Vuelta, Saltar, Terminar). */
function BotonLado({
  texto,
  etiqueta,
  onClick,
  disabled,
}: {
  texto: string
  etiqueta?: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta ?? texto}
      className="w-[76px] h-[76px] rounded-full bg-c2-card border border-white/10 text-text-primary text-[14px] font-bold active:scale-95 transition disabled:opacity-35"
    >
      {texto}
    </button>
  )
}

/** Boton central grande con degradado (empezar, pausar, seguir). */
function BotonCentral({
  etiqueta,
  pausa,
  onClick,
}: {
  etiqueta: string
  pausa: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      className="w-[96px] h-[96px] rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white flex items-center justify-center shadow-[0_10px_30px_rgba(168,85,247,0.5)] active:scale-95 transition"
    >
      {icono(pausa ? 'pause' : 'play_arrow', 'text-[48px]')}
    </button>
  )
}

function Controles({ children }: { children: ReactNode }) {
  return <div className="px-6 py-6 flex items-center justify-between">{children}</div>
}

/** Anillo del tramo en curso con el tiempo total en el centro. */
function Anillo({
  progreso,
  arriba,
  tiempo,
  abajo,
}: {
  progreso: number
  arriba: string
  tiempo: string
  abajo: string
}) {
  const r = 104
  const largo = 2 * Math.PI * r
  const angulo = progreso * 2 * Math.PI - Math.PI / 2
  return (
    <div className="relative w-[272px] h-[272px] mx-auto">
      <svg viewBox="0 0 240 240" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="anillo-crono" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#d946ef" />
          </linearGradient>
        </defs>
        <circle
          cx="120"
          cy="120"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="10"
        />
        <circle
          cx="120"
          cy="120"
          r={r}
          fill="none"
          stroke="url(#anillo-crono)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={largo}
          strokeDashoffset={largo * (1 - progreso)}
          transform="rotate(-90 120 120)"
          className="transition-[stroke-dashoffset] duration-500"
        />
        <circle
          cx={120 + r * Math.cos(angulo)}
          cy={120 + r * Math.sin(angulo)}
          r="9"
          fill="white"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-c2-muted">
          {arriba}
        </span>
        <span
          className="font-display text-[76px] leading-none text-white tabular-nums mt-1"
          data-testid="crono-tiempo"
        >
          {tiempo}
        </span>
        <span className="mt-2 text-[16px] font-semibold text-c2-violeta tabular-nums">{abajo}</span>
      </div>
    </div>
  )
}

function ListaVueltas({
  titulo,
  vueltas,
  km,
}: {
  titulo: string
  vueltas: VueltaComparada[]
  km: boolean
}) {
  if (vueltas.length === 0) return null
  return (
    <section className="px-4 space-y-2">
      <h2 className="text-[12px] font-bold uppercase tracking-[0.1em] text-c2-muted">{titulo}</h2>
      {[...vueltas].reverse().map((v) => (
        <div
          key={v.numero}
          className={`h-14 px-4 rounded-2xl flex items-center gap-3 ${v.mejor ? 'bg-c2-menta/10 border border-c2-menta/40' : 'bg-c2-card'}`}
        >
          <span className="text-[16px] font-semibold text-text-primary">
            {km ? `Km ${v.numero}` : `Vuelta ${v.numero}`}
          </span>
          {v.mejor && (
            <span className="px-2 py-0.5 rounded-md bg-c2-menta/20 text-c2-menta text-[11px] font-bold uppercase">
              Mejor
            </span>
          )}
          <span className="ml-auto text-[17px] font-semibold text-text-primary tabular-nums">
            {formatearMs(v.segundos)}
          </span>
          <span
            className={`w-14 text-right text-[15px] tabular-nums ${v.diferencia == null ? 'text-c2-muted' : v.diferencia > 0 ? 'text-peligro-texto' : 'text-c2-menta'}`}
          >
            {v.diferencia == null ? '' : textoDiferencia(v.diferencia)}
          </span>
        </div>
      ))}
    </section>
  )
}

function Paso({
  etiqueta,
  valor,
  onMenos,
  onMas,
}: {
  etiqueta: string
  valor: string
  onMenos: () => void
  onMas: () => void
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-[15px] text-text-primary">{etiqueta}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Menos ${etiqueta}`}
          onClick={onMenos}
          className="w-10 h-10 rounded-full bg-c2-s2 text-text-primary flex items-center justify-center"
        >
          {icono('remove', 'text-[18px]')}
        </button>
        <span className="w-14 text-center tabular-nums text-[16px] font-bold text-text-primary">
          {valor}
        </span>
        <button
          type="button"
          aria-label={`Más ${etiqueta}`}
          onClick={onMas}
          className="w-10 h-10 rounded-full bg-c2-s2 text-text-primary flex items-center justify-center"
        >
          {icono('add', 'text-[18px]')}
        </button>
      </div>
    </div>
  )
}

/** Barra del entreno completo: un tramo por segmento, proporcional a su duracion. */
function BarraEntreno({
  config,
  transcurrido,
}: {
  config: ConfigIntervalos
  transcurrido: number
}) {
  const tramos = tramosEntreno(config)
  const actual = indiceTramo(config, transcurrido)
  const inicios = tramos.map((_, i) => tramos.slice(0, i).reduce((s, t) => s + t.segundos, 0))
  return (
    <div className="flex gap-1 h-2.5" data-testid="barra-entreno" aria-hidden="true">
      {tramos.map((t, i) => {
        const lleno = i < actual ? 1 : i === actual ? (transcurrido - inicios[i]) / t.segundos : 0
        const color = t.fase === 'trabajo' ? 'bg-c2-violeta' : 'bg-c2-menta'
        return (
          <div
            key={i}
            className="relative min-w-[3px] rounded-full bg-white/10 overflow-hidden"
            style={{ flexGrow: t.segundos }}
          >
            <div
              className={`absolute inset-y-0 left-0 ${color}`}
              style={{ width: `${lleno * 100}%` }}
            />
          </div>
        )
      })}
    </div>
  )
}

const textoAvisos = (c: ConfigIntervalos) =>
  c.sonido && c.vibracion
    ? 'Aviso con sonido y vibración al cambiar'
    : c.sonido
      ? 'Aviso con sonido al cambiar'
      : c.vibracion
        ? 'Aviso con vibración al cambiar'
        : 'Sin avisos al cambiar'

/** Entrenamiento por intervalos con su propio reloj, fase a todo color y avisos al cambiar. */
export function PanelIntervalos({ onFase }: { onFase?: (f: FaseFondo) => void }) {
  const config = useIdentidad((s) => s.ajustes.intervalos)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const [transcurrido, setTranscurrido] = useState<number | null>(null)
  const [corriendo, setCorriendo] = useState(false)
  const [editando, setEditando] = useState(false)
  const faseAnterior = useRef<string | null>(null)
  const estado = transcurrido == null ? null : estadoIntervalo(config, transcurrido)

  const cambiar = (c: Partial<ConfigIntervalos>) =>
    void actualizar((a) => ({ intervalos: { ...a.intervalos, ...c } }))

  useEffect(() => {
    if (!corriendo) return
    const id = setInterval(() => setTranscurrido((t) => (t == null ? t : t + 1)), 1000)
    return () => clearInterval(id)
  }, [corriendo])

  useEffect(() => {
    onFase?.(estado && estado.fase !== 'terminado' ? estado.fase : null)
    if (!estado) {
      faseAnterior.current = null
      return
    }
    const clave = `${estado.fase}-${estado.ronda}`
    if (faseAnterior.current !== null && faseAnterior.current !== clave)
      cambioFase(config.sonido, config.vibracion)
    faseAnterior.current = clave
    if (estado.fase === 'terminado') {
      setCorriendo(false)
      setTranscurrido(null)
    }
  }, [estado?.fase, estado?.ronda]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => onFase?.(null), []) // eslint-disable-line react-hooks/exhaustive-deps

  const central = () => {
    if (transcurrido == null) {
      cambioFase(config.sonido, config.vibracion)
      faseAnterior.current = null
      setEditando(false)
      setTranscurrido(0)
      setCorriendo(true)
    } else setCorriendo((c) => !c)
  }
  const terminar = () => {
    setCorriendo(false)
    setTranscurrido(null)
  }
  const saltar = () => setTranscurrido((t) => (t == null ? t : inicioTramoSiguiente(config, t)))

  const t = transcurrido ?? 0
  const enCurso = estado != null && estado.fase !== 'terminado'
  return (
    <div data-testid="panel-intervalos">
      <div className="px-4 pt-8 text-center">
        {enCurso ? (
          <>
            <h2 className="font-display italic uppercase text-[48px] leading-none text-white">
              {estado.fase === 'trabajo' ? 'Trabajo' : 'Descanso'}
            </h2>
            <p className="mt-2 text-[16px] font-semibold text-white/85">
              Ronda {estado.ronda} de {config.rondas} ·{' '}
              {estado.fase === 'trabajo' ? 'ritmo fuerte' : 'trotando suave'}
            </p>
            <div
              className="font-display text-[132px] leading-none text-white tabular-nums mt-4"
              data-testid="intervalo-restante"
            >
              {formatearMs(estado.restanteSeg)}
            </div>
            <p className="mt-4 text-[16px] font-semibold text-c2-menta">
              {corriendo ? textoTramoSiguiente(config, t) : 'En pausa'}
            </p>
          </>
        ) : (
          <>
            <h2 className="font-display italic uppercase text-[48px] leading-none text-white">
              Listo
            </h2>
            <p className="mt-2 text-[16px] font-semibold text-c2-muted">
              {config.rondas} rondas · empieza con trabajo
            </p>
            <div className="font-display text-[96px] leading-none text-white tabular-nums mt-4">
              {formatearMs(duracionTotalSeg(config))}
            </div>
            <p className="mt-4 text-[15px] text-c2-muted">Duración total del entreno</p>
          </>
        )}
      </div>

      <div className="px-4 mt-6 space-y-2">
        <BarraEntreno config={config} transcurrido={t} />
        <div className="flex items-center gap-4 text-[13px] font-semibold">
          <span className="text-c2-violeta">Trabajo</span>
          <span className="text-c2-menta">Descanso</span>
          <span className="ml-auto text-white/75 tabular-nums">
            faltan {formatearMs(faltanEntreno(config, t))}
          </span>
        </div>
      </div>

      <Controles>
        <BotonLado
          texto="Saltar"
          etiqueta="Saltar tramo"
          onClick={saltar}
          disabled={transcurrido == null}
        />
        <BotonCentral
          etiqueta={
            transcurrido == null
              ? 'Iniciar intervalos'
              : corriendo
                ? 'Pausar intervalos'
                : 'Seguir intervalos'
          }
          pausa={corriendo}
          onClick={central}
        />
        <BotonLado
          texto="Terminar"
          etiqueta="Terminar intervalos"
          onClick={terminar}
          disabled={transcurrido == null}
        />
      </Controles>

      <section className="mx-4 p-4 rounded-3xl bg-c2-card/90 border border-white/5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-c2-muted">
              Este entreno
            </h3>
            <p
              className="mt-1 text-[17px] font-bold text-text-primary"
              data-testid="resumen-entreno"
            >
              {resumenEntreno(config)}
            </p>
            <p className="mt-0.5 text-[13px] text-c2-muted">{textoAvisos(config)}</p>
          </div>
          {transcurrido == null && (
            <button
              type="button"
              onClick={() => setEditando((v) => !v)}
              aria-expanded={editando}
              className="text-[15px] font-bold text-c2-violeta"
            >
              {editando ? 'Listo' : 'Editar'}
            </button>
          )}
        </div>
        {editando && transcurrido == null && (
          <div className="mt-3 pt-3 border-t border-white/10" data-testid="editar-entreno">
            <Paso
              etiqueta="Trabajo"
              valor={formatearMs(config.trabajoSeg)}
              onMenos={() => cambiar({ trabajoSeg: ajustarTrabajo(config, -10) })}
              onMas={() => cambiar({ trabajoSeg: ajustarTrabajo(config, 10) })}
            />
            <Paso
              etiqueta="Descanso"
              valor={formatearMs(config.descansoSeg)}
              onMenos={() => cambiar({ descansoSeg: ajustarDescanso(config, -10) })}
              onMas={() => cambiar({ descansoSeg: ajustarDescanso(config, 10) })}
            />
            <Paso
              etiqueta="Rondas"
              valor={`${config.rondas}`}
              onMenos={() => cambiar({ rondas: ajustarRondas(config, -1) })}
              onMas={() => cambiar({ rondas: ajustarRondas(config, 1) })}
            />
            <div className="flex items-center justify-between py-2">
              <span className="text-[15px] text-text-primary">Vibración</span>
              <Interruptor
                etiqueta="Vibración"
                activo={config.vibracion}
                onCambiar={(v) => cambiar({ vibracion: v })}
              />
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-[15px] text-text-primary">Sonido</span>
              <Interruptor
                etiqueta="Sonido"
                activo={config.sonido}
                onCambiar={(v) => cambiar({ sonido: v })}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

/** Metronomo con tick audible; el BPM se guarda en ajustes. */
export function PanelMetronomo() {
  const bpm = useIdentidad((s) => s.ajustes.metronomoBpm)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const [sonando, setSonando] = useState(false)

  useEffect(() => {
    if (!sonando) return
    let n = 0
    const id = setInterval(() => {
      tick(n % 4 === 0)
      n++
    }, intervaloMetronomoMs(bpm))
    return () => clearInterval(id)
  }, [sonando, bpm])

  const fijar = (v: number) => void actualizar({ metronomoBpm: v })

  return (
    <section
      className="mx-4 p-4 rounded-3xl bg-c2-card border border-white/5"
      data-testid="panel-metronomo"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-c2-muted">
            Metrónomo
          </h3>
          <p className="mt-1 text-[17px] font-bold text-text-primary">
            <span data-testid="bpm">{bpm}</span> pasos por minuto
          </p>
          <p className="mt-0.5 text-[13px] text-c2-muted">Un toque suave en cada paso</p>
        </div>
        <Interruptor etiqueta="Metrónomo" activo={sonando} onCambiar={setSonando} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          aria-label="Menos pasos"
          onClick={() => fijar(ajustarPasos(bpm, -2))}
          className="w-10 h-10 rounded-full bg-c2-s2 text-text-primary flex items-center justify-center"
        >
          {icono('remove', 'text-[18px]')}
        </button>
        {[160, 170, 180].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => fijar(v)}
            aria-pressed={bpm === v}
            className={`flex-1 h-10 rounded-full text-[14px] font-bold ${bpm === v ? 'bg-c2-violeta/25 text-c2-violeta' : 'bg-c2-s2 text-c2-muted'}`}
          >
            {v}
          </button>
        ))}
        <button
          type="button"
          aria-label="Más pasos"
          onClick={() => fijar(ajustarPasos(bpm, 2))}
          className="w-10 h-10 rounded-full bg-c2-s2 text-text-primary flex items-center justify-center"
        >
          {icono('add', 'text-[18px]')}
        </button>
      </div>
    </section>
  )
}

/** Medidor semicircular: izquierda lento, centro en ritmo, derecha rapido. */
function Medidor({ aguja }: { aguja: number }) {
  const cx = 120
  const cy = 120
  const r = 96
  const punto = (a: number, radio = r): [number, number] => {
    const ang = Math.PI - ((a + 1) / 2) * Math.PI
    return [cx + radio * Math.cos(ang), cy - radio * Math.sin(ang)]
  }
  const arco = (desde: number, hasta: number) => {
    const [x1, y1] = punto(desde)
    const [x2, y2] = punto(hasta)
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`
  }
  const [ax, ay] = punto(aguja, r - 14)
  return (
    <svg viewBox="0 0 240 136" className="w-[280px] mx-auto" aria-hidden="true">
      <path
        d={arco(-1, -0.34)}
        stroke="#b04a5a"
        strokeWidth="12"
        fill="none"
        strokeLinecap="round"
      />
      <path d={arco(-0.3, 0.3)} stroke="#3f9a76" strokeWidth="12" fill="none" />
      <path d={arco(0.34, 1)} stroke="#5a86b0" strokeWidth="12" fill="none" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={ax} y2={ay} stroke="white" strokeWidth="4" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="9" fill="white" />
    </svg>
  )
}

export function Cronometro() {
  const navigate = useNavigate()
  const e = useCarrera()
  const ajustes = useIdentidad((s) => s.ajustes)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const m = ajustes.unidadesMetricas
  const [pestana, setPestana] = useState<Pestana>('libre')
  const [fase, setFase] = useState<FaseFondo>(null)
  const [errorGps, setErrorGps] = useState<string | null>(null)
  const activa = estaActiva(e)
  const objetivo = ajustes.ritmoObjetivoSeg

  const tramo = tramoEnCurso(e.segundos, e.parciales)
  const vueltas = vueltasComparadas(e.parciales, true)
  const kms = vueltasComparadas(e.parciales, false)
  const lectura = lecturaRitmo(e.ritmoActualSegKm, objetivo)

  const principal = () => {
    if (!activa) empezarSeguimiento({ precisa: ajustes.ubicacionPrecisa, onError: setErrorGps })
    else tracker.alternarPausa()
  }
  const fin = () => {
    if (!activa) return
    finalizarCarrera()
    navigate('/correr/resumen')
  }
  const cambiarObjetivo = (d: number) =>
    void actualizar({ ritmoObjetivoSeg: ajustarObjetivoRitmo(objetivo, d) })
  const etiquetaCentral = !activa ? 'Iniciar' : e.fase === 'pausada' ? 'Reanudar' : 'Pausar'
  const controlesCarrera = (
    <Controles>
      <BotonLado texto="Vuelta" onClick={() => tracker.vuelta()} disabled={!activa} />
      <BotonCentral etiqueta={etiquetaCentral} pausa={e.fase === 'corriendo'} onClick={principal} />
      <BotonLado texto="Terminar" onClick={fin} disabled={!activa} />
    </Controles>
  )

  const fondo =
    pestana === 'intervalos' && fase === 'trabajo'
      ? 'bg-gradient-to-b from-[#5b2a8c] via-[#3a1f63] to-c2-bg'
      : pestana === 'intervalos' && fase === 'descanso'
        ? 'bg-gradient-to-b from-[#0f5148] via-[#123a3a] to-c2-bg'
        : 'bg-c2-bg'
  const colorRitmo =
    lectura.estado === 'dentro'
      ? 'text-c2-menta'
      : lectura.estado === 'lento'
        ? 'text-peligro-texto'
        : lectura.estado === 'rapido'
          ? 'text-c2-cielo'
          : 'text-c2-muted'

  return (
    <div className={`w-full min-h-screen ${fondo} transition-colors duration-500`}>
      <div className="lg:max-w-xl lg:mx-auto pb-24">
        <header className="px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(activa ? '/correr/en-curso' : '/correr')}
            aria-label="Volver"
            className="w-11 h-11 rounded-full bg-c2-card/80 border border-white/10 text-text-primary flex items-center justify-center"
          >
            {icono('arrow_back')}
          </button>
          <h1 className="font-display italic uppercase text-[34px] leading-none text-text-primary">
            Cronómetro
          </h1>
        </header>

        <div className="px-4">
          <div role="tablist" className="p-1 rounded-full bg-c2-card/90 border border-white/5 flex">
            {PESTANAS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={pestana === p.id}
                onClick={() => setPestana(p.id)}
                className={`flex-1 h-11 rounded-full text-[15px] font-bold transition ${pestana === p.id ? 'bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white shadow-[0_6px_18px_rgba(168,85,247,0.4)]' : 'text-c2-muted'}`}
              >
                {p.etiqueta}
              </button>
            ))}
          </div>
        </div>

        {errorGps && (
          <p role="alert" className="px-4 mt-3 text-sm text-peligro-texto text-center">
            {errorGps}
          </p>
        )}

        {pestana === 'libre' && (
          <>
            <div className="pt-8">
              <Anillo
                progreso={tramo.progreso}
                arriba={
                  e.fase === 'corriendo'
                    ? 'Tiempo total'
                    : e.fase === 'pausada'
                      ? 'En pausa'
                      : 'Listo'
                }
                tiempo={formatearMs(e.segundos)}
                abajo={`${tramo.tipo === 'vuelta' ? 'Vuelta' : 'Km'} ${tramo.numero} · ${formatearMs(tramo.segundos)}`}
              />
              <p
                className="mt-3 text-center text-[14px] text-c2-muted tabular-nums"
                data-testid="crono-datos"
              >
                {Unidades.texto(e.distanciaKm, m)} {Unidades.etiquetaDistancia(m)} ·{' '}
                {formatearRitmo(Unidades.ritmo(e.ritmoActualSegKm, m))} {Unidades.etiquetaRitmo(m)}
              </p>
            </div>
            {controlesCarrera}
            <div className="space-y-5">
              <ListaVueltas titulo="Vueltas" vueltas={vueltas} km={false} />
              <ListaVueltas titulo="Kilómetros" vueltas={kms} km />
              {vueltas.length === 0 && kms.length === 0 && (
                <p className="px-6 text-center text-[14px] text-c2-muted">
                  Toca Vuelta para marcar un tramo. Cada kilómetro se anota solo.
                </p>
              )}
            </div>
          </>
        )}

        {pestana === 'intervalos' && <PanelIntervalos onFase={setFase} />}

        {pestana === 'ritmo' && (
          <>
            <div className="pt-8 px-4 text-center">
              <h2 className="text-[12px] font-bold uppercase tracking-[0.12em] text-c2-muted">
                Ritmo objetivo
              </h2>
              <div className="mt-2 flex items-center justify-center gap-8">
                <button
                  type="button"
                  aria-label="Objetivo más rápido"
                  onClick={() => cambiarObjetivo(-5)}
                  className="w-14 h-14 rounded-full bg-c2-card border border-white/10 text-text-primary flex items-center justify-center"
                >
                  {icono('remove')}
                </button>
                <div>
                  <div
                    className="font-display text-[64px] leading-none text-white tabular-nums"
                    data-testid="objetivo-ritmo"
                  >
                    {formatearRitmo(Unidades.ritmo(objetivo, m))}
                  </div>
                  <div className="text-[14px] text-c2-muted">por {m ? 'km' : 'milla'}</div>
                </div>
                <button
                  type="button"
                  aria-label="Objetivo más lento"
                  onClick={() => cambiarObjetivo(5)}
                  className="w-14 h-14 rounded-full bg-c2-card border border-white/10 text-text-primary flex items-center justify-center"
                >
                  {icono('add')}
                </button>
              </div>
              <div className="mt-6 relative">
                <Medidor aguja={lectura.aguja} />
                <span className="absolute left-6 bottom-3 text-[13px] text-peligro-texto">
                  lento
                </span>
                <span className="absolute right-6 bottom-3 text-[13px] text-c2-cielo">rápido</span>
              </div>
              <div
                className={`font-display text-[52px] leading-none tabular-nums ${colorRitmo}`}
                data-testid="ritmo-actual"
              >
                {formatearRitmo(Unidades.ritmo(e.ritmoActualSegKm, m))}
              </div>
              <p
                className="mt-2 text-[15px] font-semibold text-text-primary"
                data-testid="lectura-ritmo"
              >
                {lectura.texto}
              </p>
            </div>
            {controlesCarrera}
            <PanelMetronomo />
          </>
        )}
      </div>
    </div>
  )
}
