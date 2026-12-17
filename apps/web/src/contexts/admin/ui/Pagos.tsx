import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useParamUrl } from './enlaces'
import { ErrorCarga, haceCuanto, iniciales, useAncho, useCarga } from './kit'
import { CargandoLista } from './crud'
import { Eventos } from './Eventos'
import { primeraMayuscula, urlImagen } from './contenido'
import {
  esPdf,
  type ComprobanteAdmin,
  type EstadoComprobante,
  type EventoAdmin,
  type FuenteAdmin,
} from './fuente'
import {
  MOTIVOS_RAPIDOS,
  agruparPorEvento,
  comparar,
  montoCorto,
  nombreArchivo,
  ordenRevision,
  primerNombre,
  resumenMes,
  textoComparacion,
  textoMotivo,
  type Comparacion,
  type GrupoPagos,
  type MotivoRapido,
} from './pagosAdmin'

/*
 * Pagos de eventos con el estilo de la app de usuario: los comprobantes agrupados por evento, con
 * lo que declaro cada corredor comparado con el valor del evento. En pantallas anchas la lista, la
 * captura y la revision van una al lado de la otra; en el telefono la revision se abre a pantalla
 * completa, el rechazo en una hoja y la aprobacion termina en el mismo pase verde del corredor.
 * El servidor inscribe y notifica al corredor (admin_revisar_comprobante, migracion 058).
 */

type Filtro = EstadoComprobante | 'todos'
const FILTROS: { k: Filtro; t: string }[] = [
  { k: 'pendiente', t: 'Por revisar' },
  { k: 'aprobado', t: 'Aprobados' },
  { k: 'rechazado', t: 'Rechazados' },
  { k: 'todos', t: 'Todos' },
]
const ETIQUETA = { pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado' } as const
export const MOTIVO_MIN = 5

export function dinero(n: number | null | undefined, moneda = 'USD'): string {
  if (n == null) return 'Sin monto'
  return new Intl.NumberFormat('es-EC', { style: 'currency', currency: moneda }).format(n)
}

const BOTON_PRINCIPAL =
  'w-full min-h-[52px] rounded-[18px] font-bold text-[15px] text-white flex items-center justify-center gap-2 bg-[linear-gradient(90deg,#7B1FA2,#A855F7,#D946EF)] shadow-[0_10px_24px_-8px_rgb(168_85_247/0.7)] hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60'
const BOTON_RECHAZO =
  'w-full min-h-[46px] rounded-[16px] font-bold text-[14px] text-rose-400 flex items-center justify-center gap-2 border border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 transition disabled:opacity-60'
const BOTON_SECUNDARIO =
  'w-full min-h-[46px] rounded-[16px] font-bold text-[14px] text-text-primary bg-c2-s2 border border-c2-linea hover:bg-c2-linea transition'
const NEON =
  'bg-[radial-gradient(90%_60%_at_70%_20%,rgb(168_85_247/0.45),transparent_65%),linear-gradient(180deg,#1d0b26,#0a050d)]'
const ETIQUETA_DATO = 'text-[10.5px] font-bold uppercase tracking-wide text-c2-muted'

function Icono({ n, className = '' }: { n: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`material-symbols-outlined ${className}`}>
      {n}
    </span>
  )
}

const fechaCorta = (iso: string) =>
  primeraMayuscula(
    new Date(iso).toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short' })
  ).replace(/\./g, '')
const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })

/** Ruta /admin/eventos: la lista de eventos o, con ?vista=pagos, los comprobantes. */
export function EventosYPagos({ f }: { f: FuenteAdmin }) {
  const [vista] = useParamUrl('vista')
  return vista === 'pagos' ? <Pagos f={f} /> : <Eventos f={f} />
}

export function Pagos({ f }: { f: FuenteAdmin }) {
  const todos = useCarga(() => f.comprobantes(null), [f])
  const eventos = useCarga(() => f.eventos(), [f])
  const ancho = useAncho(1100)
  const [, setVista] = useParamUrl('vista')
  const [filtroUrl, setFiltroUrl] = useParamUrl('estado')
  const filtro: Filtro = FILTROS.some((x) => x.k === filtroUrl)
    ? (filtroUrl as Filtro)
    : 'pendiente'
  const [elegido, setElegido] = useParamUrl('comprobante')
  const [aviso, setAviso] = useState<string | null>(null)
  const [aprobado, setAprobado] = useState<{ c: ComprobanteAdmin; espera: boolean } | null>(null)

  const datos = useMemo(() => todos.datos ?? [], [todos.datos])
  const listaEventos = useMemo(() => eventos.datos ?? [], [eventos.datos])
  const pendientes = datos.filter((c) => c.estado === 'pendiente')
  const grupos = useMemo(
    () =>
      agruparPorEvento(
        datos.filter((c) => filtro === 'todos' || c.estado === filtro),
        listaEventos
      ),
    [datos, filtro, listaEventos]
  )
  const orden = ordenRevision(grupos)
  const mes = resumenMes(datos)
  const masAntiguo = pendientes.reduce<string | null>(
    (a, c) => (!a || c.created_at < a ? c.created_at : a),
    null
  )
  // En pantallas anchas siempre hay un pago a la vista: el elegido o el primero de la lista.
  const actual = datos.find((c) => c.id === elegido) ?? (ancho ? (orden[0] ?? null) : null)
  const indice = actual ? orden.findIndex((c) => c.id === actual.id) : -1
  const siguientePendiente = (desde: ComprobanteAdmin) =>
    orden.find((c) => c.id !== desde.id && c.estado === 'pendiente') ?? null

  const terminar = (c: ComprobanteAdmin, texto: string) => {
    setAviso(texto)
    const sig = siguientePendiente(c)
    setElegido(ancho && sig ? sig.id : null)
    todos.recargar()
  }
  const avisoAprobado = (c: ComprobanteAdmin, espera: boolean) =>
    `Pago de ${c.nombre} aprobado${espera ? ' (evento lleno: quedó en lista de espera)' : ''}. Se le notificó.`
  const avisoRechazado = (c: ComprobanteAdmin) =>
    `Comprobante de ${c.nombre} rechazado. Se le notificó el motivo.`

  return (
    <div className="text-text-primary" data-testid="vista-pagos">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => setVista(null)}
            data-testid="volver-eventos"
            className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-c2-muted hover:text-text-primary"
          >
            <Icono n="arrow_back" className="text-[18px]" />
            Ver eventos
          </button>
          <h1 className="font-display uppercase text-[40px] leading-none">
            {filtro === 'pendiente' ? 'Por revisar' : 'Pagos'}
          </h1>
          <p className="mt-2 text-[13px] text-c2-muted" data-testid="resumen-pagos">
            {pendientes.length === 0
              ? 'No hay pagos por revisar'
              : `${pendientes.length} ${pendientes.length === 1 ? 'pago' : 'pagos'}${
                  masAntiguo ? ` · el más antiguo llegó ${haceCuanto(masAntiguo)}` : ''
                }`}
          </p>
        </div>
        <div
          className="relative overflow-hidden min-w-[260px] rounded-[22px] px-5 py-4 text-white bg-[linear-gradient(120deg,#5E1781,#9333EA_55%,#C026D3)]"
          data-testid="recaudado-mes"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(135deg,transparent_0_18px,rgb(255_255_255/0.35)_18px_20px)]"
          />
          <p className="relative text-[11px] font-bold uppercase tracking-wide text-white/80">
            Recaudado este mes
          </p>
          <div className="relative mt-1 flex items-end justify-between gap-4">
            <span className="font-display text-[40px] leading-none">
              {montoCorto(mes.total) ?? '$0'}
            </span>
            <span className="text-right text-[12px] text-white/80">
              {mes.aprobados} {mes.aprobados === 1 ? 'aprobado' : 'aprobados'} · {mes.rechazados}{' '}
              {mes.rechazados === 1 ? 'rechazado' : 'rechazados'}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Estado">
        {FILTROS.map((x) => (
          <button
            key={x.k}
            type="button"
            aria-pressed={filtro === x.k}
            onClick={() => {
              setFiltroUrl(x.k === 'pendiente' ? null : x.k)
              setElegido(null)
            }}
            className={`h-10 px-4 rounded-full text-sm font-bold border transition-colors ${
              filtro === x.k
                ? 'bg-[linear-gradient(90deg,#A855F7,#D946EF)] text-white border-transparent'
                : 'bg-c2-card text-text-secondary border-c2-linea/70 hover:text-text-primary'
            }`}
          >
            {x.t}
            {x.k === 'pendiente' && pendientes.length > 0 && ` · ${pendientes.length}`}
          </button>
        ))}
      </div>

      {aviso && (
        <p
          role="status"
          className="mt-4 rounded-2xl bg-c2-menta/15 border border-c2-menta/40 px-4 py-3 text-[13px] font-semibold"
          data-testid="aviso-pago"
        >
          {aviso}
        </p>
      )}
      <ErrorCarga mensaje={todos.error} />

      <div
        className={`mt-5 grid gap-5 ${ancho ? 'grid-cols-[minmax(300px,400px)_minmax(0,1fr)]' : ''}`}
      >
        <div>
          {!todos.datos && !todos.error ? (
            <CargandoLista etiqueta="Cargando comprobantes" />
          ) : grupos.length === 0 ? (
            <div className="rounded-[22px] bg-c2-card border border-c2-linea/60 p-6 text-center">
              <Icono n="task_alt" className="text-[36px] text-c2-menta" />
              <p className="mt-2 font-bold">
                {filtro === 'pendiente' ? 'Todo revisado' : 'Sin comprobantes'}
              </p>
              <p className="mt-1 text-[13px] text-c2-muted">
                Cuando un corredor envíe su captura en un evento pagado aparecerá aquí.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {grupos.map((g) => (
                <GrupoEvento
                  key={g.eventId}
                  g={g}
                  elegido={actual?.id ?? null}
                  onElegir={(id) => {
                    setAprobado(null)
                    setElegido(id)
                  }}
                />
              ))}
              <p className="text-center text-[12px] text-c2-muted">
                Los más antiguos primero · {ancho ? 'haz clic' : 'toca'} en uno para revisarlo
              </p>
            </div>
          )}
        </div>

        {ancho && actual && (
          <Revision
            key={actual.id}
            f={f}
            c={actual}
            inline
            posicion={indice + 1}
            total={orden.length}
            onCerrar={() => setElegido(null)}
            onSiguiente={() => {
              const sig = orden[indice + 1]
              if (sig) setElegido(sig.id)
            }}
            onAprobado={(c, espera) => terminar(c, avisoAprobado(c, espera))}
            onRechazado={(c) => terminar(c, avisoRechazado(c))}
          />
        )}
      </div>

      {!ancho && actual && !aprobado && (
        <Revision
          key={actual.id}
          f={f}
          c={actual}
          posicion={indice + 1}
          total={orden.length}
          onCerrar={() => setElegido(null)}
          onSiguiente={() => undefined}
          onAprobado={(c, espera) => {
            setAprobado({ c, espera })
            setElegido(null)
            todos.recargar()
          }}
          onRechazado={(c) => terminar(c, avisoRechazado(c))}
        />
      )}
      {!ancho && aprobado && (
        <PagoAprobado
          c={aprobado.c}
          espera={aprobado.espera}
          evento={listaEventos.find((e) => e.id === aprobado.c.event_id) ?? null}
          quedan={pendientes.filter((p) => p.id !== aprobado.c.id).length}
          onSiguiente={() => {
            const sig = siguientePendiente(aprobado.c)
            setAprobado(null)
            setElegido(sig?.id ?? null)
          }}
          onLista={() => setAprobado(null)}
        />
      )}
    </div>
  )
}

function Avatar({ nombre, url, tam = 40 }: { nombre: string; url: string | null; tam?: number }) {
  const [fallo, setFallo] = useState(false)
  const caja = { width: tam, height: tam }
  if (url && !fallo)
    return (
      <img
        src={url}
        alt=""
        style={caja}
        className="shrink-0 rounded-full object-cover ring-2 ring-c2-linea"
        onError={() => setFallo(true)}
      />
    )
  return (
    <span
      aria-hidden="true"
      style={caja}
      className="shrink-0 rounded-full bg-c2-morado/30 text-c2-violeta font-bold text-[13px] flex items-center justify-center"
    >
      {iniciales(nombre)}
    </span>
  )
}

const TONO_CHIP: Record<string, string> = {
  coincide: 'text-c2-menta border-c2-menta/50 bg-c2-menta/10',
  falta: 'text-amber-300 border-amber-300/50 bg-amber-300/10',
  sobra: 'text-amber-300 border-amber-300/50 bg-amber-300/10',
  'sin-monto': 'text-c2-muted border-c2-linea bg-c2-s2',
  pendiente: 'text-amber-300 border-amber-300/50 bg-amber-300/10',
  aprobado: 'text-c2-menta border-c2-menta/50 bg-c2-menta/10',
  rechazado: 'text-rose-400 border-rose-500/50 bg-rose-500/10',
}

function ChipPago({
  tono,
  children,
  icono,
}: {
  tono: string
  children: ReactNode
  icono?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${TONO_CHIP[tono]}`}
    >
      {icono && <Icono n={icono} className="text-[14px]" />}
      {children}
    </span>
  )
}

function ChipComparacion({ k, moneda }: { k: Comparacion; moneda: string }) {
  return (
    <ChipPago tono={k.tipo} icono={k.tipo === 'coincide' ? 'check_circle' : undefined}>
      {textoComparacion(k, moneda)}
    </ChipPago>
  )
}

function GrupoEvento({
  g,
  elegido,
  onElegir,
}: {
  g: GrupoPagos
  elegido: string | null
  onElegir: (id: string) => void
}) {
  const p0 = g.pagos[0]
  const portada = urlImagen(g.evento?.cover_url)
  const detalle = [
    g.evento?.starts_at ? fechaCorta(g.evento.starts_at) : null,
    montoCorto(p0.precio, p0.moneda),
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <section
      className="rounded-[22px] bg-c2-card border border-c2-linea/60 p-2"
      aria-label={g.titulo}
      data-testid={`grupo-${g.eventId}`}
    >
      <div className="flex items-center gap-3 p-2">
        {portada ? (
          <img src={portada} alt="" className="w-14 h-14 rounded-2xl object-cover shrink-0" />
        ) : (
          <span aria-hidden="true" className={`w-14 h-14 rounded-2xl shrink-0 ${NEON}`} />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-bold text-[15px] truncate">{g.titulo}</p>
          <p className="text-[12px] text-c2-muted">{detalle || 'Evento pagado'}</p>
        </div>
        {g.pendientes > 0 && <ChipPago tono="pendiente">{g.pendientes} por revisar</ChipPago>}
      </div>
      <ul className="divide-y divide-c2-linea/50">
        {g.pagos.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onElegir(c.id)}
              aria-current={elegido === c.id || undefined}
              data-testid={`pago-${c.id}`}
              className={`w-full flex items-center gap-3 px-2 py-3 text-left rounded-2xl transition-colors ${
                elegido === c.id ? 'bg-c2-morado/20 ring-1 ring-c2-violeta/60' : 'hover:bg-c2-s2'
              }`}
            >
              <Avatar nombre={c.nombre} url={c.avatar_url} />
              <span className="min-w-0 flex-1">
                <b className="block text-[14px] truncate">{c.nombre}</b>
                <span className="block text-[12px] text-c2-muted">
                  Declaró {montoCorto(c.monto, c.moneda) ?? 'sin monto'} ·{' '}
                  {haceCuanto(c.created_at)}
                </span>
              </span>
              {c.estado === 'pendiente' ? (
                <ChipComparacion k={comparar(c)} moneda={c.moneda} />
              ) : (
                <ChipPago tono={c.estado}>{ETIQUETA[c.estado]}</ChipPago>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** URL temporal del archivo; los PDF de la demo (data:) pasan a blob: para verse en un iframe. */
function useUrlComprobante(f: FuenteAdmin, path: string) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setUrl(null)
    setError(null)
    let vivo = true
    let blob: string | null = null
    f.urlComprobante(path).then(
      (u) => {
        if (!vivo) return
        if (
          u.startsWith('data:application/pdf;base64,') &&
          typeof URL.createObjectURL === 'function'
        ) {
          const bytes = Uint8Array.from(atob(u.split(',')[1]), (ch) => ch.charCodeAt(0))
          blob = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
          return setUrl(blob)
        }
        setUrl(u)
      },
      (e: Error) => vivo && setError(e.message)
    )
    return () => {
      vivo = false
      if (blob) URL.revokeObjectURL(blob)
    }
  }, [f, path])
  return { url, error }
}

function Captura({
  c,
  url,
  error,
}: {
  c: ComprobanteAdmin
  url: string | null
  error: string | null
}) {
  const pdf = esPdf(c.comprobante_path)
  return (
    <div className="flex flex-col rounded-[22px] bg-c2-card border border-c2-linea/60 p-3">
      <div className="relative flex-1 flex items-center justify-center rounded-2xl bg-c2-s2 overflow-hidden min-h-[280px]">
        {error ? (
          <p role="alert" className="p-4 text-[13px] text-c2-muted">
            No se pudo abrir el archivo: {error}
          </p>
        ) : !url ? (
          <p className="text-[13px] text-c2-muted">Cargando comprobante...</p>
        ) : pdf ? (
          <iframe
            src={url}
            title={`Comprobante PDF de ${c.nombre}`}
            className="w-full h-full min-h-[420px] bg-white"
            data-testid="visor-pdf"
          />
        ) : (
          <a href={url} target="_blank" rel="noreferrer" title="Abrir en grande">
            <img
              src={url}
              alt={`Comprobante de ${c.nombre}`}
              className="max-h-[560px] w-auto object-contain"
              data-testid="visor-imagen"
            />
          </a>
        )}
        {url && (
          <span className="pointer-events-none absolute top-3 left-3 h-7 px-3 rounded-full bg-black/70 text-white text-[11px] font-bold flex items-center">
            {pdf ? 'PDF' : 'Toca para ampliar'}
          </span>
        )}
      </div>
      <p className="mt-2 text-center text-[12px] text-c2-muted">
        {nombreArchivo(c.comprobante_path)} · {pdf ? 'PDF' : 'imagen'}
      </p>
    </div>
  )
}

function Revision({
  f,
  c,
  inline = false,
  posicion,
  total,
  onCerrar,
  onSiguiente,
  onAprobado,
  onRechazado,
}: {
  f: FuenteAdmin
  c: ComprobanteAdmin
  inline?: boolean
  posicion: number
  total: number
  onCerrar: () => void
  onSiguiente: () => void
  onAprobado: (c: ComprobanteAdmin, espera: boolean) => void
  onRechazado: (c: ComprobanteAdmin) => void
}) {
  const archivo = useUrlComprobante(f, c.comprobante_path)
  const [motivo, setMotivo] = useState('')
  const [rapido, setRapido] = useState<MotivoRapido | null>(null)
  const [hoja, setHoja] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pendiente = c.estado === 'pendiente'
  const k = comparar(c)

  const revisar = async (aprobar: boolean) => {
    if (!aprobar && motivo.trim().length < MOTIVO_MIN)
      return setError(
        `Elige o escribe el motivo (al menos ${MOTIVO_MIN} caracteres); el corredor lo verá.`
      )
    setEnviando(true)
    setError(null)
    try {
      const r = await f.revisarComprobante(c.id, aprobar, aprobar ? undefined : motivo.trim())
      if (aprobar) onAprobado(c, r === 'waitlist')
      else onRechazado(c)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setEnviando(false)
    }
  }

  // Teclas en escritorio: A aprueba, R rechaza, flecha abajo pasa al siguiente.
  useEffect(() => {
    if (!inline) return
    const tecla = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.metaKey || e.ctrlKey || e.altKey || enviando) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        onSiguiente()
      } else if (pendiente && e.key.toLowerCase() === 'a') void revisar(true)
      else if (pendiente && e.key.toLowerCase() === 'r') void revisar(false)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  const motivos = (
    <MotivosRechazo
      c={c}
      rapido={rapido}
      motivo={motivo}
      onElegir={(m) => {
        setRapido(m)
        setMotivo(textoMotivo(m, c))
        setError(null)
      }}
      onMotivo={(t) => {
        setMotivo(t)
        setError(null)
      }}
    />
  )
  const avisoError = error && (
    <p role="alert" className="text-[13px] font-semibold text-rose-400">
      {error}
    </p>
  )

  const detalle = (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar nombre={c.nombre} url={c.avatar_url} tam={48} />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-[18px] truncate">{c.nombre}</p>
          <p className="text-[12.5px] text-c2-muted truncate">
            {c.evento}
            {c.username && ` · @${c.username}`}
          </p>
        </div>
        <ChipPago tono={c.estado}>{ETIQUETA[c.estado]}</ChipPago>
      </div>

      <div
        className={`rounded-[20px] border p-4 ${
          k.tipo === 'coincide'
            ? 'border-c2-menta/50 bg-c2-menta/5'
            : 'border-amber-300/40 bg-amber-300/5'
        }`}
        data-testid="comparar-monto"
      >
        <div className="flex flex-wrap items-start gap-6">
          <div>
            <p className={ETIQUETA_DATO}>Valor del evento</p>
            <p className="font-display text-[34px] leading-none mt-1">
              {montoCorto(c.precio, c.moneda) ?? '—'}
            </p>
          </div>
          <div>
            <p className={ETIQUETA_DATO}>Declaró</p>
            <p className="font-display text-[34px] leading-none mt-1">
              {montoCorto(c.monto, c.moneda) ?? '—'}
            </p>
          </div>
          <span className="ml-auto">
            <ChipComparacion k={k} moneda={c.moneda} />
          </span>
        </div>
        <p className="mt-2 text-[12px] text-c2-muted">
          Mira también el monto que se ve en la captura
        </p>
      </div>

      <dl className="rounded-[20px] bg-c2-card border border-c2-linea/60 divide-y divide-c2-linea/50 text-[13px]">
        {(
          [
            ['N.º de transferencia', c.referencia ?? 'Sin número'],
            ['Enviado', fechaHora(c.created_at)],
            ...(c.revisado_at ? [['Revisado', fechaHora(c.revisado_at)]] : []),
            ...(c.motivo_rechazo ? [['Motivo del rechazo', c.motivo_rechazo]] : []),
          ] as [string, string][]
        ).map(([t, v]) => (
          <div key={t} className="flex items-start justify-between gap-4 px-4 py-3">
            <dt className="text-c2-muted">{t}</dt>
            <dd className="font-bold text-right">{v}</dd>
          </div>
        ))}
      </dl>

      {pendiente && inline && motivos}
      {!hoja && avisoError}

      {pendiente ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            className={BOTON_PRINCIPAL}
            onClick={() => void revisar(true)}
            disabled={enviando}
            data-testid="aprobar-pago"
          >
            <Icono n="check_circle" className="text-[20px]" />
            {enviando ? 'Enviando...' : 'Aprobar e inscribir'}
          </button>
          <button
            type="button"
            className={BOTON_RECHAZO}
            onClick={() => (inline ? void revisar(false) : setHoja(true))}
            disabled={enviando}
            data-testid="rechazar-pago"
          >
            <Icono n="close" className="text-[20px]" />
            Rechazar
          </button>
          {inline && (
            <p className="text-center text-[12px] text-c2-muted">
              Teclas: A aprueba · R rechaza · ↓ siguiente
            </p>
          )}
        </div>
      ) : (
        !inline && (
          <button type="button" className={BOTON_SECUNDARIO} onClick={onCerrar}>
            Volver a la lista
          </button>
        )
      )}
    </div>
  )

  if (inline)
    return (
      <div
        className="grid gap-5 grid-cols-[minmax(0,1fr)_minmax(300px,380px)] items-start"
        data-testid="visor-comprobante"
        role="region"
        aria-label={`Revisar pago de ${c.nombre}`}
      >
        <Captura c={c} url={archivo.url} error={archivo.error} />
        {detalle}
      </div>
    )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Revisar pago"
      className="fixed inset-0 z-50 overflow-y-auto bg-c2-bg text-text-primary"
      data-testid="visor-comprobante"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between px-4 h-14 bg-c2-bg/90 backdrop-blur">
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Volver a la lista"
          className="w-10 h-10 rounded-full bg-c2-s2 flex items-center justify-center"
        >
          <Icono n="arrow_back" className="text-[20px]" />
        </button>
        <p className="font-bold text-[15px]">Revisar pago</p>
        <p className="w-14 text-right text-[12px] text-c2-muted">
          {posicion > 0 ? `${posicion} de ${total}` : ''}
        </p>
      </div>
      <div className="px-4 pb-8 flex flex-col gap-4">
        <Captura c={c} url={archivo.url} error={archivo.error} />
        {detalle}
      </div>
      {hoja && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Rechaza el pago"
            className="w-full max-h-[90vh] overflow-y-auto rounded-t-[28px] bg-c2-bg border-t border-c2-linea p-5 flex flex-col gap-4"
            data-testid="hoja-rechazo"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display uppercase text-[26px] leading-none">Rechaza el pago</p>
                <p className="mt-1 text-[12.5px] text-c2-muted">
                  {primerNombre(c.nombre)} verá el motivo y podrá enviar otra captura
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHoja(false)}
                aria-label="Cerrar"
                className="w-9 h-9 rounded-full bg-c2-s2 flex items-center justify-center"
              >
                <Icono n="close" className="text-[18px]" />
              </button>
            </div>
            {motivos}
            {avisoError}
            <button
              type="button"
              onClick={() => void revisar(false)}
              disabled={enviando}
              data-testid="confirmar-rechazo"
              className="w-full min-h-[52px] rounded-[18px] font-bold text-[15px] text-white flex items-center justify-center gap-2 bg-[linear-gradient(90deg,#BE123C,#F43F5E,#FB7185)] disabled:opacity-60"
            >
              <Icono n="close" className="text-[20px]" />
              {enviando ? 'Enviando...' : `Rechazar y avisar a ${primerNombre(c.nombre)}`}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function MotivosRechazo({
  c,
  rapido,
  motivo,
  onElegir,
  onMotivo,
}: {
  c: ComprobanteAdmin
  rapido: MotivoRapido | null
  motivo: string
  onElegir: (m: MotivoRapido) => void
  onMotivo: (t: string) => void
}) {
  return (
    <div className="flex flex-col gap-3" data-testid="motivos-rechazo">
      <p className={ETIQUETA_DATO}>Si lo rechazas, elige o escribe el motivo</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Motivos rápidos">
        {MOTIVOS_RAPIDOS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={rapido === m}
            onClick={() => onElegir(m)}
            className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold border transition-colors ${
              rapido === m
                ? 'bg-c2-morado/30 border-c2-violeta text-text-primary'
                : 'bg-c2-s2 border-c2-linea text-text-secondary hover:text-text-primary'
            }`}
          >
            {m}
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor={`motivo-${c.id}`}>
        Motivo del rechazo
      </label>
      <textarea
        id={`motivo-${c.id}`}
        rows={3}
        maxLength={300}
        value={motivo}
        onChange={(e) => onMotivo(e.target.value)}
        placeholder="Escribe el motivo; el corredor lo verá"
        className="w-full rounded-2xl bg-c2-card border border-c2-linea px-4 py-3 text-[13px] text-text-primary placeholder:text-c2-muted focus:outline-none focus:ring-2 focus:ring-c2-violeta"
      />
      {motivo.trim() && (
        <div>
          <p className={ETIQUETA_DATO}>Así lo ve {primerNombre(c.nombre)}</p>
          <div
            className="mt-1.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3"
            data-testid="vista-corredor"
          >
            <p className="text-[12.5px] font-bold text-rose-400 line-clamp-2">
              Pago rechazado: {motivo.trim()}
            </p>
            <p className="text-[11.5px] text-c2-muted">Enviar otra captura</p>
          </div>
        </div>
      )}
    </div>
  )
}

function PagoAprobado({
  c,
  espera,
  evento,
  quedan,
  onSiguiente,
  onLista,
}: {
  c: ComprobanteAdmin
  espera: boolean
  evento: EventoAdmin | null
  quedan: number
  onSiguiente: () => void
  onLista: () => void
}) {
  const portada = urlImagen(evento?.cover_url)
  const inicio = evento?.starts_at ? new Date(evento.starts_at) : null
  const nombre = primerNombre(c.nombre)
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pago aprobado"
      className="fixed inset-0 z-50 overflow-y-auto bg-c2-bg text-text-primary bg-[radial-gradient(90%_40%_at_50%_0%,rgb(168_85_247/0.35),transparent_70%)]"
      data-testid="pago-aprobado"
    >
      <div className="min-h-full px-5 pt-12 pb-6 flex flex-col gap-5">
        <div className="text-center">
          <p className="font-display uppercase text-[40px] leading-none">
            {espera ? 'En lista de espera' : '¡Pago aprobado!'}
          </p>
          <p className="mt-2 text-[13px] text-c2-muted">
            {espera
              ? `El evento está lleno: ${nombre} quedó en la lista de espera y le avisamos`
              : `${nombre} ya tiene su cupo y le avisamos`}
          </p>
        </div>
        <div className="rounded-[24px] overflow-hidden bg-c2-card border border-c2-linea/60">
          <div className="relative h-36">
            {portada ? (
              <img src={portada} alt="" className="absolute inset-0 w-full h-full object-cover" />
            ) : (
              <span aria-hidden="true" className={`absolute inset-0 ${NEON}`} />
            )}
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"
            />
            <span className="absolute top-3 left-3">
              <ChipPago tono={espera ? 'pendiente' : 'aprobado'}>
                {espera ? 'En espera' : 'Inscrito'}
              </ChipPago>
            </span>
            <p className="absolute left-4 right-4 bottom-3 font-display uppercase text-[24px] leading-[1.05] text-white line-clamp-2">
              {c.evento}
            </p>
          </div>
          <div className="p-4 border-t border-dashed border-c2-linea">
            {inicio && evento && (
              <dl className="grid grid-cols-3 gap-2 text-[13px]">
                <div>
                  <dt className={ETIQUETA_DATO}>Fecha</dt>
                  <dd className="font-bold">{fechaCorta(evento.starts_at as string)}</dd>
                </div>
                <div>
                  <dt className={ETIQUETA_DATO}>Salida</dt>
                  <dd className="font-bold">
                    {inicio.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}
                  </dd>
                </div>
                <div>
                  <dt className={ETIQUETA_DATO}>Distancia</dt>
                  <dd className="font-bold">{evento.distance_km} km</dd>
                </div>
              </dl>
            )}
            <p className="mt-3 text-[13px] font-bold">
              {c.nombre} · pagó {montoCorto(c.monto ?? c.precio, c.moneda) ?? 'sin monto'}
            </p>
            <p className="text-[11.5px] text-c2-muted">Su pase ya se ve en verde en Mis eventos</p>
          </div>
        </div>
        <div className="mt-auto flex flex-col gap-2.5">
          {quedan > 0 && (
            <button
              type="button"
              className={BOTON_PRINCIPAL}
              onClick={onSiguiente}
              data-testid="siguiente-pago"
            >
              <Icono n="arrow_forward" className="text-[20px]" />
              Siguiente pago · {quedan === 1 ? 'queda 1' : `quedan ${quedan}`}
            </button>
          )}
          <button type="button" className={BOTON_SECUNDARIO} onClick={onLista}>
            Volver a la lista
          </button>
        </div>
      </div>
    </div>
  )
}
