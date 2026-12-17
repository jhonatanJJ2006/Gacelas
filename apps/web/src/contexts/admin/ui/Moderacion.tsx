import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useEnlaces, useParamUrl } from './enlaces'
import { ESTADOS, motivoDe, estaAbierto, idCorto, nombreEstado, siguienteCaso } from './casos'
import {
  Confirmar,
  ErrorCarga,
  Icono,
  entero,
  haceCuanto,
  iniciales,
  useAncho,
  useCarga,
} from './kit'
import { MapaPunto } from './MapaAdmin'
import { clicTeclado } from './teclado'
import { BOTON_BLANCO, BOTON_BORDE, BOTON_VIOLETA, COLOR_PUNTO, type ColorPunto } from './estiloApp'
import { ChipApp } from './ChipApp'
import {
  PRIORIDADES,
  definicionTipo,
  estadoSla,
  ordenarPorSla,
  textoSla,
  tiposRegistrados,
  type Prioridad,
  type RespuestaRapida,
  type AccionModeracion,
  type EstadoReporte,
  type FuenteAdmin,
  type ReporteAdmin,
  type TipoReporte,
} from './fuente'

/*
 * Moderacion con el estilo de la app de usuario: la cola por plazo con cada caso como tarjeta, los
 * filtros de estado, prioridad y tipo en pastillas con su cuenta, y el caso elegido al lado (en
 * pantallas anchas) o a pantalla completa con la decision abajo (en el telefono). Todo en Tailwind
 * con los tokens c2, asi funciona en modo claro y oscuro.
 */

const HISTORIAL: Record<AccionModeracion, string> = {
  en_revision: 'Tomó el caso',
  resuelto: 'Resolvió',
  descartado: 'Descartó',
  reabierto: 'Reabrió',
  ocultar_contenido: 'Ocultó el contenido',
  suspender_usuario: 'Suspendió al autor',
  nota: 'Nota',
}

const etiquetaTipo = (t: TipoReporte) => definicionTipo(t).etiqueta

const PLURAL_ESTADO: Record<EstadoReporte, string> = {
  pendiente: 'Pendientes',
  en_revision: 'En revisión',
  resuelto: 'Resueltos',
  descartado: 'Descartados',
}

const COLOR_PRIORIDAD: Record<Prioridad, ColorPunto> = {
  alta: 'peligro',
  media: 'violeta',
  baja: 'gris',
}

const COLOR_ESTADO: Record<EstadoReporte, ColorPunto> = {
  pendiente: 'ambar',
  en_revision: 'violeta',
  resuelto: 'menta',
  descartado: 'gris',
}

const PASTILLA =
  'shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-bold border transition-colors'
const PASTILLA_ACTIVA = 'bg-text-primary text-c2-bg border-transparent'
const PASTILLA_QUIETA =
  'bg-c2-card text-text-secondary border-c2-linea/70 hover:text-text-primary hover:border-c2-linea'
const CHIP_TIPO =
  'inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap bg-c2-morado/20 text-c2-violeta border border-c2-morado/45'
const CHIP_MOTIVO =
  'inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap bg-rose-500/15 text-rose-300 border border-rose-500/45'

type Pendiente = { accion: AccionModeracion; titulo: string; texto: string; boton: string }

/** Moderacion: cola por plazo y el caso elegido con su decision. */
export function Moderacion({ f }: { f: FuenteAdmin }) {
  const { datos, error, recargar } = useCarga<ReporteAdmin[]>(
    () => f.reportes().then(ordenarPorSla),
    [f]
  )
  // Respuestas rapidas (050); si no cargan, la nota sigue siendo libre.
  const respuestas = useCarga<RespuestaRapida[]>(() => f.respuestasRapidas(), [f])
  const { state } = useLocation() as { state: { caso?: string } | null }
  const [params] = useSearchParams()
  const [casoUrl, setCasoUrl] = useParamUrl('caso')
  const ancho = useAncho()
  const casoInicial = casoUrl ?? state?.caso ?? null
  const estadoUrl = params.get('estado') as EstadoReporte | null
  const [filtro, setFiltro] = useState<EstadoReporte>(
    estadoUrl && ESTADOS.some(([s]) => s === estadoUrl) ? estadoUrl : 'pendiente'
  )
  const [tipo, setTipo] = useState<TipoReporte | null>(
    (params.get('tipo') as TipoReporte | null) ?? null
  )
  const prioridadUrl = params.get('prioridad') as Prioridad | null
  const [prio, setPrio] = useState<Prioridad | null>(
    prioridadUrl && PRIORIDADES.some(([p]) => p === prioridadUrl) ? prioridadUrl : null
  )
  const [elegido, setElegidoLocal] = useState<string | null>(casoInicial)
  const [nota, setNota] = useState('')
  const [porPrioridad, setPorPrioridad] = useState(false)
  const [oculto, setOculto] = useState(!ancho && !casoUrl)
  const [fallo, setFallo] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState<Pendiente | null>(null)
  const setElegido = (id: string | null) => {
    setElegidoLocal(id)
    setCasoUrl(id)
  }

  const todos = useMemo(() => datos ?? [], [datos])
  const enEstado = todos.filter((r) => r.status === filtro)
  const lista = enEstado.filter(
    (r) => (!tipo || r.target_type === tipo) && (!prio || r.prioridad === prio)
  )
  const tipos = [...new Set([...tiposRegistrados(), ...todos.map((r) => r.target_type)])]
  const cuenta = (s: EstadoReporte) => todos.filter((r) => r.status === s).length
  const cuentaTipo = (t: TipoReporte | null) =>
    enEstado.filter((r) => (!t || r.target_type === t) && (!prio || r.prioridad === prio)).length
  const cuentaPrio = (p: Prioridad) =>
    enEstado.filter((r) => r.prioridad === p && (!tipo || r.target_type === tipo)).length
  const urgentes = todos.filter((r) => {
    const e = estadoSla(r)
    return e != null && e.tipo !== 'en_plazo'
  }).length

  // Si el caso llegado desde otra pantalla esta en otro estado o fuera del filtro, se abre en
  // su lista.
  useEffect(() => {
    const llegado = casoInicial && todos.find((r) => r.id === casoInicial)
    if (!llegado) return
    setFiltro(llegado.status)
    if (tipo && llegado.target_type !== tipo) setTipo(null)
    if (prio && llegado.prioridad !== prio) setPrio(null)
    // Solo al cargar los datos por primera vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos === null])

  /** Abre un caso aunque este en otro estado o fuera de los filtros actuales. */
  const abrir = (x: ReporteAdmin) => {
    setFiltro(x.status)
    if (tipo && x.target_type !== tipo) setTipo(null)
    if (prio && x.prioridad !== prio) setPrio(null)
    setElegido(x.id)
  }

  /** Filtra la cola desde las pastillas del detalle (tipo, estado o prioridad). */
  const filtrar = (cambio: {
    estado?: EstadoReporte
    tipo?: TipoReporte
    prioridad?: Prioridad
  }) => {
    if (cambio.estado) setFiltro(cambio.estado)
    if (cambio.tipo) setTipo(cambio.tipo)
    if (cambio.prioridad) setPrio(cambio.prioridad)
  }

  const actual = lista.find((r) => r.id === elegido) ?? lista[0] ?? null
  const siguiente = useMemo(() => siguienteCaso(todos), [todos])

  const hacer = (r: ReporteAdmin, a: AccionModeracion, texto = nota.trim()) => {
    setFallo(null)
    return f.moderar(r, a, texto).then(
      () => {
        setNota('')
        recargar()
      },
      (e: Error) => setFallo(e.message)
    )
  }

  const asignarme = async () => {
    if (!siguiente) return
    await hacer(siguiente, 'en_revision', '')
    setFiltro('en_revision')
    setElegido(siguiente.id)
    setOculto(false)
  }

  const pedir = (r: ReporteAdmin, accion: AccionModeracion) => {
    const def = definicionTipo(r.target_type)
    const usuario = accion === 'suspender_usuario'
    setConfirmar({
      accion,
      titulo: usuario ? 'Suspender al autor' : (def.accionOcultar ?? 'Ocultar contenido'),
      texto: usuario
        ? 'La cuenta del autor queda suspendida y se avisa a quien reportó. Solo un administrador puede hacerlo.'
        : 'El contenido deja de verse para los demás y el caso se marca como resuelto.',
      boton: usuario ? 'Suspender cuenta' : (def.accionOcultar ?? 'Ocultar'),
    })
  }

  const ordenada = porPrioridad
    ? [...lista].sort((a, b) => prioridadOrden(a.prioridad) - prioridadOrden(b.prioridad))
    : lista
  const verCaso = actual != null && (ancho || !oculto)

  return (
    <div className="flex flex-col gap-5 pb-24 xl:pb-8" data-testid="pantalla-moderacion">
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto text-sm text-text-secondary">
          {datos ? (
            <>
              <b className="text-text-primary">
                {entero(cuenta('pendiente'))}{' '}
                {cuenta('pendiente') === 1 ? 'pendiente' : 'pendientes'}
              </b>
              {urgentes > 0 &&
                ' · ' +
                  entero(urgentes) +
                  (urgentes === 1 ? ' vencido o por vencer' : ' vencidos o por vencer')}
              {' · se avisa a quien reportó'}
            </>
          ) : (
            'Cola de reportes'
          )}
        </p>
        <button
          type="button"
          onClick={() => void asignarme()}
          disabled={!siguiente}
          data-testid="asignarme-siguiente"
          className={`${BOTON_VIOLETA} w-full sm:w-auto`}
        >
          {siguiente ? `Tomar el siguiente · ${idCorto(siguiente)}` : 'Sin casos pendientes'}
          {siguiente && <Icono nombre="arrow_forward" tam={18} />}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div
          role="tablist"
          aria-label="Estado de los casos"
          className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1 max-w-full"
        >
          {ESTADOS.map(([s]) => {
            const activo = filtro === s
            return (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => {
                  setFiltro(s)
                  setElegido(null)
                }}
                className={`${PASTILLA} ${activo ? PASTILLA_ACTIVA : PASTILLA_QUIETA}`}
              >
                {PLURAL_ESTADO[s]}{' '}
                <span
                  className={`min-w-6 h-6 px-1.5 rounded-full text-xs font-bold flex items-center justify-center ${
                    activo ? 'bg-c2-morado text-white' : 'bg-c2-s2 text-text-primary'
                  }`}
                >
                  {datos ? entero(cuenta(s)) : '-'}
                </span>
              </button>
            )
          })}
        </div>
        <div
          role="group"
          aria-label="Prioridad"
          className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 pb-1 sm:ml-auto"
        >
          <span className="hidden sm:inline text-[12px] font-bold text-c2-muted">Prioridad</span>
          {PRIORIDADES.map(([p, etiqueta]) => {
            const activo = prio === p
            return (
              <button
                key={p}
                type="button"
                aria-pressed={activo}
                data-testid={`filtro-prioridad-${p}`}
                onClick={() => {
                  setPrio((x) => (x === p ? null : p))
                  setElegido(null)
                }}
                className={`${PASTILLA} h-9 px-3 text-[13px] ${
                  activo ? PASTILLA_ACTIVA : PASTILLA_QUIETA
                }`}
              >
                <span
                  aria-hidden
                  className={`w-2 h-2 rounded-full ${COLOR_PUNTO[COLOR_PRIORIDAD[p]]}`}
                />
                {etiqueta} {cuentaPrio(p)}
              </button>
            )
          })}
        </div>
      </div>

      <div
        role="group"
        aria-label="Tipo de contenido"
        className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1 -mt-2"
      >
        {[null, ...tipos].map((t) => {
          const activo = tipo === t
          return (
            <button
              key={t ?? 'todos'}
              type="button"
              aria-pressed={activo}
              title={`${cuentaTipo(t)} en esta lista`}
              onClick={() => {
                setTipo(t)
                setElegido(null)
              }}
              className={`${PASTILLA} h-9 text-[13px] ${
                activo
                  ? 'bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white border-transparent'
                  : PASTILLA_QUIETA
              }`}
            >
              {t ? etiquetaTipo(t) : 'Todo'}
            </button>
          )
        })}
      </div>

      <ErrorCarga mensaje={error} />

      <div className="grid gap-5 items-start xl:grid-cols-[380px_minmax(0,1fr)]">
        <section aria-label="Cola" className="min-w-0">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-lg font-bold text-text-primary">Cola · {lista.length}</h2>
            <button
              type="button"
              aria-pressed={porPrioridad}
              onClick={() => setPorPrioridad((x) => !x)}
              className={`${PASTILLA} h-8 px-3 text-[12px] ${
                porPrioridad ? PASTILLA_ACTIVA : PASTILLA_QUIETA
              }`}
            >
              Por prioridad
            </button>
          </div>
          {lista.length === 0 ? (
            <Vacio
              titulo="No hay reportes en esta lista"
              texto="Cambia el estado, el tipo o la prioridad para ver otros casos."
            />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {ordenada.map((r, i, arr) => (
                <li key={r.id}>
                  {porPrioridad && arr[i - 1]?.prioridad !== r.prioridad && (
                    <p
                      className={`text-[12px] font-bold uppercase tracking-wider text-c2-muted mb-2 ${
                        i ? 'mt-3' : ''
                      }`}
                    >
                      {r.prioridad === 'alta' ? 'Alta' : r.prioridad === 'media' ? 'Media' : 'Baja'}
                    </p>
                  )}
                  <TarjetaCaso
                    r={r}
                    elegido={actual?.id === r.id && verCaso}
                    onClick={() => {
                      setOculto(false)
                      setElegido(r.id)
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
          {lista.length > 1 && (
            <p className="mt-3 text-center text-[12px] text-c2-muted">
              {porPrioridad
                ? 'Ordenada por prioridad y luego por plazo.'
                : 'Ordenada por plazo: lo que vence primero, arriba.'}
            </p>
          )}
        </section>

        {verCaso && actual ? (
          <Caso
            key={actual.id}
            r={actual}
            pantalla={!ancho}
            onCerrar={() => setOculto(true)}
            detalle={(idTitulo) => (
              <Detalle
                r={actual}
                idTitulo={idTitulo}
                cola={todos}
                filtrar={filtrar}
                elegir={abrir}
                f={f}
              />
            )}
            ajustes={
              <Ajustes
                r={actual}
                setNota={setNota}
                respuestas={respuestas.datos ?? []}
                prioridad={(p) =>
                  f.cambiarPrioridad(actual, p).then(recargar, (e: Error) => setFallo(e.message))
                }
              />
            }
            decision={
              <Decision
                r={actual}
                nota={nota}
                setNota={setNota}
                fallo={fallo}
                hacer={hacer}
                pedir={pedir}
                compacta={!ancho}
              />
            }
          />
        ) : (
          ancho && (
            <section className="p-6 rounded-[24px] bg-c2-card border border-c2-linea/60 flex flex-col items-start gap-3">
              <p className="font-bold text-text-primary">Sin caso seleccionado</p>
              <p className="text-[13px] text-text-secondary">
                Elige un reporte de la cola para ver su detalle y decidir.
              </p>
            </section>
          )
        )}
      </div>

      <Confirmar
        abierto={confirmar != null && actual != null}
        titulo={confirmar?.titulo ?? ''}
        texto={confirmar?.texto ?? ''}
        confirmar={confirmar?.boton ?? ''}
        onCerrar={() => setConfirmar(null)}
        onConfirmar={() => {
          if (confirmar && actual) void hacer(actual, confirmar.accion)
          setConfirmar(null)
        }}
      />
    </div>
  )
}

const prioridadOrden = (p: string | null | undefined) => (p === 'alta' ? 0 : p === 'media' ? 1 : 2)

function Vacio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="p-5 rounded-[20px] border border-dashed border-c2-linea bg-c2-card/50">
      <p className="font-bold text-text-primary">{titulo}</p>
      <p className="mt-1 text-[13px] text-text-secondary">{texto}</p>
    </div>
  )
}

const FRANJA: Record<Prioridad, string> = {
  alta: 'bg-rose-500',
  media: 'bg-c2-morado',
  baja: 'bg-c2-muted',
}

/** Caso de la cola: franja del color de la prioridad, tipo, plazo, resumen y motivo. */
function TarjetaCaso({
  r,
  elegido,
  onClick,
}: {
  r: ReporteAdmin
  elegido: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={elegido}
      data-testid={`reporte-${r.id}`}
      className={`relative w-full text-left pl-6 pr-4 py-3.5 rounded-[20px] bg-c2-card border transition-colors ${
        elegido
          ? 'border-c2-violeta shadow-[0_0_0_1px_rgb(168_85_247/0.6),0_10px_30px_rgb(168_85_247/0.18)]'
          : 'border-c2-linea/60 hover:border-c2-linea'
      }`}
    >
      <span
        aria-hidden
        className={`absolute left-2.5 top-3.5 bottom-3.5 w-1 rounded-full ${
          r.prioridad ? FRANJA[r.prioridad] : 'bg-c2-linea'
        }`}
      />
      <span className="flex items-center gap-1.5 min-w-0">
        <span className="text-[11.5px] font-bold text-c2-muted shrink-0">{idCorto(r)}</span>
        <span className={CHIP_TIPO}>{etiquetaTipo(r.target_type)}</span>
        <ChipSla r={r} />
        <span className="ml-auto pl-2 text-[11.5px] text-c2-muted whitespace-nowrap">
          {haceCuanto(r.created_at)}
        </span>
      </span>
      <span className="block mt-2 text-[15px] font-bold text-text-primary truncate">
        {r.resumen}
      </span>
      <span className="block mt-0.5 text-[12.5px] text-text-secondary truncate">
        {motivoDe(r)} · {r.total_reportes} {r.total_reportes === 1 ? 'reporte' : 'reportes'}
      </span>
    </button>
  )
}

/** El caso elegido: al lado en pantallas anchas, a pantalla completa en el telefono. */
function Caso({
  r,
  pantalla,
  onCerrar,
  detalle,
  ajustes,
  decision,
}: {
  r: ReporteAdmin
  pantalla: boolean
  onCerrar: () => void
  detalle: (idTitulo: string) => ReactNode
  ajustes: ReactNode
  decision: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const idTitulo = useId()
  useEffect(() => {
    if (!pantalla) return
    ref.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [pantalla, onCerrar])

  if (pantalla)
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-labelledby={idTitulo}
        data-testid="detalle-caso"
        className="fixed inset-0 z-50 flex flex-col bg-c2-bg outline-none"
      >
        <div className="flex-1 overflow-y-auto">
          <div className="flex items-center gap-3 px-4 pt-4">
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Volver a la cola"
              className="w-10 h-10 rounded-full bg-c2-card border border-c2-linea/70 flex items-center justify-center text-text-primary"
            >
              <Icono nombre="arrow_back" tam={22} />
            </button>
            <span className="text-[15px] font-bold text-text-primary">Caso {idCorto(r)}</span>
            <span className="ml-auto">
              <ChipSla r={r} />
            </span>
          </div>
          <div className="p-4 flex flex-col gap-5">
            {detalle(idTitulo)}
            {estaAbierto(r) && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display uppercase text-[20px] tracking-wide text-text-primary">
                  Decidir
                </h3>
                {ajustes}
              </div>
            )}
          </div>
        </div>
        <div className="shrink-0 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-c2-card/95 backdrop-blur-md border-t border-c2-linea/60 rounded-t-[24px]">
          {decision}
        </div>
      </div>
    )

  return (
    <aside
      aria-labelledby={idTitulo}
      data-testid="detalle-caso"
      className="relative min-w-0 overflow-hidden rounded-[24px] bg-c2-card border border-c2-linea/60 shadow-[0_20px_50px_rgb(0_0_0/0.25)]"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full bg-fuchsia-500/15 blur-3xl"
      />
      <div className="relative p-5 sm:p-6 flex flex-col gap-5">
        {detalle(idTitulo)}
        <div className="pt-5 border-t border-c2-linea/60 flex flex-col gap-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display uppercase text-[22px] tracking-wide text-text-primary">
              Decidir
            </h3>
            <span className="text-[12px] text-c2-muted">Se avisa a quien reportó</span>
          </div>
          {ajustes}
          {decision}
        </div>
      </div>
    </aside>
  )
}

function Cajita({
  etiqueta,
  children,
  color = 'text-text-primary',
}: {
  etiqueta: string
  children: ReactNode
  color?: string
}) {
  return (
    <div className="p-3 rounded-2xl bg-c2-s2/70 border border-c2-linea/50 min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-c2-muted">{etiqueta}</p>
      <p className={`mt-1 font-display text-[20px] leading-none truncate ${color}`}>{children}</p>
    </div>
  )
}

function Bloque({ titulo, children }: { titulo: ReactNode; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-[13px] font-bold uppercase tracking-wider text-c2-muted">
        {titulo}
      </h3>
      {children}
    </div>
  )
}

const horaCorta = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  const hoy = new Date().toDateString() === d.toDateString()
  return d.toLocaleString(
    'es-EC',
    hoy ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }
  )
}

function Detalle({
  r,
  idTitulo,
  cola,
  filtrar,
  elegir,
  f,
}: {
  r: ReporteAdmin
  idTitulo: string
  cola: ReporteAdmin[]
  filtrar: (c: { estado?: EstadoReporte; tipo?: TipoReporte; prioridad?: Prioridad }) => void
  elegir: (x: ReporteAdmin) => void
  f: FuenteAdmin
}) {
  const [abierto, setAbierto] = useState(true)
  const { href } = useEnlaces()
  // Otros casos abiertos del mismo tipo, para saltar entre ellos sin volver a la cola.
  const relacionados = cola
    .filter((x) => x.id !== r.id && x.target_type === r.target_type && estaAbierto(x))
    .slice(0, 3)
  const sla = estadoSla(r)
  const quien = r.reportante || 'Sin nombre'
  return (
    <section aria-label="Detalle del caso" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={`${CHIP_TIPO} cursor-pointer hover:bg-c2-morado/30`}
            title="Filtrar la cola por este tipo"
            aria-label={`Filtrar la cola por tipo ${etiquetaTipo(r.target_type)}`}
            onClick={() => filtrar({ tipo: r.target_type })}
          >
            {etiquetaTipo(r.target_type)}
          </button>
          <span className={CHIP_MOTIVO}>{motivoDe(r)}</span>
          <button
            type="button"
            className="cursor-pointer rounded-full"
            title="Ver los casos en este estado"
            aria-label={`Ver los casos en estado ${nombreEstado(r.status)}`}
            onClick={() => filtrar({ estado: r.status })}
          >
            <ChipApp color={COLOR_ESTADO[r.status]}>{nombreEstado(r.status)}</ChipApp>
          </button>
          {r.prioridad && (
            <button
              type="button"
              className="cursor-pointer rounded-full"
              title="Filtrar la cola por esta prioridad"
              aria-label={`Filtrar la cola por prioridad ${r.prioridad}`}
              onClick={() => r.prioridad && filtrar({ prioridad: r.prioridad })}
            >
              <ChipApp color={COLOR_PRIORIDAD[r.prioridad]}>Prioridad {r.prioridad}</ChipApp>
            </button>
          )}
        </div>
        <h2
          id={idTitulo}
          className="font-display uppercase text-[32px] sm:text-[38px] leading-[0.95] tracking-wide text-text-primary break-words"
        >
          {r.resumen}
        </h2>
        <p className="text-[13px] text-text-secondary">
          {r.total_reportes === 1
            ? 'Reportado por 1 persona'
            : `Reportado por ${entero(r.total_reportes)} personas`}{' '}
          · caso {idCorto(r)}
        </p>
      </div>

      <div className="relative pl-6 pr-4 py-3.5 rounded-2xl bg-c2-morado/10 border border-c2-morado/35">
        <span
          aria-hidden
          className="absolute left-3 top-3.5 bottom-3.5 w-[3px] rounded-full bg-c2-violeta"
        />
        <p className="text-[11px] font-bold uppercase tracking-wider text-c2-violeta">
          Lo que dice el reporte
        </p>
        <p className="mt-1 text-[15px] font-medium text-text-primary">
          {r.detail ? `\u201C${r.detail}\u201D` : 'Sin detalle'}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" data-testid="ficha-caso">
        <Cajita
          etiqueta="Plazo"
          color={
            sla?.tipo === 'vencido'
              ? 'text-rose-400'
              : sla?.tipo === 'por_vencer'
                ? 'text-amber-300'
                : 'text-text-primary'
          }
        >
          {sla ? textoSla(sla).replace(/^Vence en |^Vencido hace /, '') : 'Sin plazo'}
        </Cajita>
        <Cajita etiqueta="Recibido">{horaCorta(r.created_at)}</Cajita>
        <Cajita etiqueta="Reportes">{entero(r.total_reportes)}</Cajita>
        <Cajita etiqueta="Caso">{idCorto(r)}</Cajita>
      </div>
      {sla && (
        <p className="-mt-3 text-[12.5px] text-text-secondary">
          {textoSla(sla)}
          {sla.tipo === 'vencido' ? ': conviene atenderlo ya.' : '.'}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={href('usuarios', { buscar: r.reportante || undefined })}
          className="flex items-center gap-3 min-w-0 rounded-xl -mx-2 px-2 py-1.5 hover:bg-c2-s2/70"
          title="Buscar a quien reportó en Usuarios"
          data-testid="enlace-reportante"
        >
          <span
            aria-hidden
            className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white text-[13px] font-bold flex items-center justify-center"
          >
            {iniciales(quien)}
          </span>
          <span className="min-w-0">
            <b className="block text-[14px] text-text-primary truncate">{quien}</b>
            <span className="block text-[12px] text-text-secondary">
              Reportó {haceCuanto(r.created_at)}
            </span>
          </span>
        </Link>
        {r.target_type === 'usuario' && (
          <Link
            to={href('usuarios', { usuario: r.target_id })}
            className={`${BOTON_BORDE} h-10 px-4 text-[13px]`}
            data-testid="enlace-usuario-reportado"
          >
            <Icono nombre="person" tam={18} />
            Ver ficha del usuario
          </Link>
        )}
      </div>

      <LugarReporte f={f} r={r} />

      {r.acciones.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setAbierto((x) => !x)}
            aria-expanded={abierto}
            className="flex items-center gap-1 text-[13px] font-bold text-c2-violeta"
          >
            <Icono nombre={abierto ? 'expand_less' : 'expand_more'} tam={18} />
            Historial ({r.acciones.length})
          </button>
          {abierto && (
            <ol
              data-testid="historial"
              className="mt-2 ml-2 pl-4 border-l-2 border-c2-linea/70 flex flex-col gap-1.5"
            >
              {r.acciones.map((h, i) => (
                <li key={i} className="text-[13px] text-text-secondary">
                  <b className="text-text-primary">{h.moderador || 'Moderación'}</b>{' '}
                  {HISTORIAL[h.accion] ?? h.accion}
                  {h.nota ? `: ${h.nota}` : ''}{' '}
                  <span className="text-c2-muted">
                    ({new Date(h.fecha).toLocaleString('es-EC')})
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {relacionados.length > 0 && (
        <div data-testid="casos-relacionados">
          <Bloque titulo={`Otros casos abiertos de ${etiquetaTipo(r.target_type).toLowerCase()}`}>
            <ul className="flex flex-col">
              {relacionados.map((x) => (
                <li
                  key={x.id}
                  className="flex items-center gap-3 py-2 px-2 -mx-2 rounded-xl cursor-pointer text-c2-muted hover:bg-c2-s2/70"
                  {...clicTeclado(() => elegir(x))}
                >
                  <span className="text-[12px] font-bold">{idCorto(x)}</span>
                  <span className="flex-1 min-w-0 truncate text-[13.5px] font-semibold text-text-primary">
                    {x.resumen}
                  </span>
                  <span className="text-[12px]">{haceCuanto(x.created_at)}</span>
                  <Icono nombre="chevron_right" tam={18} />
                </li>
              ))}
            </ul>
          </Bloque>
        </div>
      )}
    </section>
  )
}

/** Foto y lugar del incidente reportado; los otros tipos no traen lugar. */
function LugarReporte({ f, r }: { f: FuenteAdmin; r: ReporteAdmin }) {
  const incidente = r.target_type === 'incidente'
  const vivo = useCarga(() => (incidente ? f.enVivo() : Promise.resolve(null)), [f, incidente])
  if (!incidente) return null
  const inc = vivo.datos?.incidentes.find((i) => i.id === r.target_id)
  if (!vivo.datos) return null
  if (!inc)
    return (
      <p className="p-3 rounded-2xl bg-c2-s2/60 text-[12.5px] text-text-secondary">
        No hay una posición en el mapa para este incidente.
      </p>
    )
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {inc.foto ? (
        <div className="relative rounded-2xl overflow-hidden border border-c2-linea/60 min-h-[180px]">
          <img
            src={inc.foto}
            alt="Foto del reporte"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <span className="absolute left-2 bottom-2 h-6 px-2.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[11px] font-bold flex items-center">
            Foto del reporte
          </span>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-c2-linea p-3 text-[12.5px] text-text-secondary flex items-center">
          El reporte no incluye fotos.
        </div>
      )}
      <div className="rounded-2xl overflow-hidden border border-c2-linea/60">
        <MapaPunto lat={inc.lat} lng={inc.lng} etiqueta="Lugar del reporte" />
      </div>
    </div>
  )
}

/** Prioridad del caso y respuestas rapidas (arriba de la decision). */
function Ajustes({
  r,
  setNota,
  respuestas,
  prioridad,
}: {
  r: ReporteAdmin
  setNota: (n: string) => void
  respuestas: RespuestaRapida[]
  prioridad: (p: Prioridad) => Promise<void>
}) {
  if (!estaAbierto(r)) return null
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      {r.prioridad && (
        <div role="group" aria-label="Prioridad del caso" className="flex items-center gap-2">
          <span className="text-[12px] font-bold text-c2-muted">Prioridad</span>
          <span className="flex p-1 rounded-full bg-c2-s2/80 border border-c2-linea/60">
            {PRIORIDADES.map(([p, etiqueta]) => {
              const activo = r.prioridad === p
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => !activo && void prioridad(p)}
                  data-testid={`prioridad-${p}`}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] transition-colors ${
                    activo
                      ? 'bg-c2-card text-text-primary font-bold border border-c2-linea'
                      : 'text-text-secondary font-medium hover:text-text-primary'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`w-2 h-2 rounded-full ${COLOR_PUNTO[COLOR_PRIORIDAD[p]]}`}
                  />
                  {etiqueta}
                </button>
              )
            })}
          </span>
        </div>
      )}
      {respuestas.length > 0 && (
        <div role="group" aria-label="Respuestas rápidas" className="flex flex-wrap gap-2">
          {respuestas.map((q) => (
            <button
              key={q.id ?? q.titulo}
              type="button"
              title={q.texto}
              onClick={() => setNota(q.texto)}
              data-testid="respuesta-rapida"
              className="h-8 px-3 rounded-full bg-c2-s2 border border-c2-morado/40 text-[12.5px] font-bold text-text-primary hover:border-c2-violeta"
            >
              {q.titulo}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const BOTON_PELIGRO =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-rose-600 text-white text-sm font-bold transition-transform active:scale-[0.98] hover:bg-rose-500'
const BOTON_MENTA =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border border-c2-menta/60 bg-c2-menta/10 text-c2-menta text-sm font-bold transition-colors hover:bg-c2-menta/20 active:scale-[0.98]'

/** Nota y botones para decidir: lo que cada tipo de contenido permite. */
function Decision({
  r,
  nota,
  setNota,
  fallo,
  hacer,
  pedir,
  compacta,
}: {
  r: ReporteAdmin
  nota: string
  setNota: (n: string) => void
  fallo: string | null
  hacer: (r: ReporteAdmin, a: AccionModeracion) => Promise<void>
  pedir: (r: ReporteAdmin, a: AccionModeracion) => void
  /** En el telefono: la barra de abajo, con los botones en dos columnas. */
  compacta: boolean
}) {
  const def = definicionTipo(r.target_type)
  const incidente = r.target_type === 'incidente'
  const abierto = estaAbierto(r)
  const fila = compacta ? 'grid grid-cols-2 gap-2' : 'flex flex-wrap gap-2.5'
  return (
    <div className="flex flex-col gap-3" aria-label="Acciones" role="group">
      <input
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        placeholder={
          compacta ? 'Nota para el historial' : 'Nota para el historial y para quien reportó'
        }
        aria-label="Nota de moderación"
        className="w-full h-11 px-4 rounded-full bg-c2-s2 border border-c2-linea/70 text-sm text-text-primary placeholder:text-c2-muted outline-none focus:border-c2-violeta"
      />
      {abierto ? (
        <div className={fila}>
          {r.status === 'pendiente' && (
            <button
              type="button"
              onClick={() => void hacer(r, 'en_revision')}
              className={BOTON_BLANCO}
            >
              Revisar
            </button>
          )}
          {incidente ? (
            <button
              type="button"
              onClick={() => void hacer(r, 'descartado')}
              className={BOTON_MENTA}
            >
              <Icono nombre="check" tam={18} />
              Verificar incidente
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void hacer(r, 'descartado')}
              className={BOTON_BORDE}
            >
              Descartar
            </button>
          )}
          {def.accionOcultar && (
            <button
              type="button"
              onClick={() =>
                pedir(r, r.target_type === 'usuario' ? 'suspender_usuario' : 'ocultar_contenido')
              }
              className={`${BOTON_PELIGRO} ${compacta ? '' : 'flex-1 min-w-[180px]'}`}
            >
              {def.accionOcultar}
            </button>
          )}
          {r.target_type !== 'usuario' && (
            <button
              type="button"
              onClick={() => pedir(r, 'suspender_usuario')}
              className={BOTON_BORDE}
            >
              Suspender autor
            </button>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => void hacer(r, 'reabierto')} className={BOTON_BORDE}>
          Reabrir
        </button>
      )}
      {nota.trim() && (
        <button
          type="button"
          onClick={() => void hacer(r, 'nota')}
          className="self-start h-9 px-4 rounded-full text-[13px] font-bold text-c2-violeta hover:bg-c2-s2"
        >
          Solo nota
        </button>
      )}
      {incidente && abierto && (
        <p className="text-[12px] text-c2-muted">
          Verificar deja el incidente visible en el mapa; rechazarlo lo quita del índice de
          seguridad.
        </p>
      )}
      {!compacta && abierto && (
        <p className="text-[12px] text-c2-muted">
          Ocultar y suspender piden confirmación antes de aplicarse.
        </p>
      )}
      {fallo && (
        <p role="alert" className="text-[13px] font-semibold text-rose-400">
          {fallo}
        </p>
      )}
    </div>
  )
}

/** Plazo del caso: vencido, por vencer o en plazo (sin chip si esta cerrado o sin plazo). */
function ChipSla({ r }: { r: ReporteAdmin }) {
  const e = estadoSla(r)
  if (!e) return null
  return (
    <span data-testid={`sla-${r.id}`} className="inline-flex shrink-0">
      {e.tipo === 'en_plazo' ? (
        <ChipApp color="gris">{textoSla(e)}</ChipApp>
      ) : (
        <span
          className={`inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
            e.tipo === 'vencido' ? 'bg-rose-600 text-white' : 'bg-amber-300 text-[#2a1a00]'
          }`}
        >
          {textoSla(e)}
        </span>
      )}
    </span>
  )
}
