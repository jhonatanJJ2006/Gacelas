import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useEnlaces } from './enlaces'
import { Contador } from '../../../shared/ui/Animaciones'
import { aCsv, aPdf, descargar } from '../../analitica/api'
import { ErrorCarga, Icono, decimal1, entero, useAncho, useCarga } from './kit'
import { clicTeclado } from './teclado'
import { MOTIVOS } from './casos'
import { BOTON_BORDE, COLOR_PUNTO, type ColorPunto } from './estiloApp'
import { ChipApp } from './ChipApp'
import type { Estadisticas as Datos, FuenteAdmin } from './fuente'

/*
 * Estadisticas con el estilo de la app de usuario: el rango en pastillas arriba, cuatro cifras
 * grandes que llevan a su grafico o seccion, graficos de barras de colores (km en violeta,
 * carreras en ambar, altas en menta) con el dia mas alto marcado, y tarjetas con rutas, eventos,
 * reportes, cargas del ECU 911 y versiones de Android que abren su detalle. Todo en Tailwind.
 */

const hoy = () => new Date().toLocaleDateString('en-CA')
const enDias = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA')
}
const irA = (id: string) =>
  document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
const haceDias = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toLocaleDateString('en-CA')
}
const RANGOS: [string, number][] = [
  ['7 días', 6],
  ['14 días', 13],
  ['30 días', 29],
  ['90 días', 89],
  ['1 año', 364],
]
const ESTADO: Record<string, string> = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  resuelto: 'Resuelto',
  descartado: 'Descartado',
}
const COLOR_ESTADO: Record<string, string> = {
  resuelto: 'bg-c2-menta',
  pendiente: 'bg-amber-300',
  descartado: 'bg-c2-muted',
  en_revision: 'bg-c2-cielo',
}
const TIPO: Record<string, string> = {
  post: 'Publicación',
  usuario: 'Usuario',
  comentario: 'Comentario',
  evento: 'Evento',
}

const aBarras = (o: Record<string, number>, nombres: Record<string, string> = {}) =>
  Object.entries(o)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({ clave: k, etiqueta: nombres[k] ?? k, valor: v }))

export function csvEstadisticas(d: Datos): string {
  return aCsv(
    ['Día', 'Usuarios nuevos', 'Corredores activos', 'Carreras', 'Km'],
    d.serie.map((s) => [s.dia, s.nuevos, s.activos, s.carreras, s.km])
  )
}

export function pdfEstadisticas(d: Datos): Uint8Array {
  const t = d.totales
  return aPdf(`Estadísticas Runcity ${d.desde} a ${d.hasta}`, [
    {
      titulo: 'Resumen',
      lineas: [
        `Usuarios nuevos: ${t.usuarios_nuevos}   Total: ${t.usuarios_total}`,
        `Corredores activos: ${t.usuarios_activos}   Carreras: ${t.carreras}   Km: ${t.km}`,
        `Eventos: ${t.eventos}   Inscripciones: ${t.inscripciones}   Reportes: ${t.reportes}`,
        `Retención: ${d.retencion.porcentaje}% (${d.retencion.vuelven} de ${d.retencion.previos} volvieron a correr)`,
      ],
    },
    {
      titulo: 'Rutas más corridas',
      barras: d.rutas_top.map((r) => ({ etiqueta: r.nombre, valor: r.corridas })),
    },
    {
      titulo: 'Eventos con más inscritos',
      barras: d.eventos_top.map((e) => ({ etiqueta: e.titulo, valor: e.inscritos })),
    },
    { titulo: 'Reportes por estado', barras: aBarras(d.reportes.por_estado, ESTADO) },
    { titulo: 'Reportes por tipo', barras: aBarras(d.reportes.por_tipo, TIPO) },
    {
      titulo: 'Detalle diario',
      lineas: d.serie.map(
        (s) =>
          `${s.dia}  nuevos ${s.nuevos}  activos ${s.activos}  carreras ${s.carreras}  km ${s.km}`
      ),
    },
  ])
}

type Color = 'violeta' | 'ambar' | 'menta'

const DEGRADADO: Record<Color, string> = {
  violeta: 'from-c2-morado to-fuchsia-500',
  ambar: 'from-amber-500 to-amber-300',
  menta: 'from-emerald-500 to-c2-menta',
}

const TARJETA = 'min-w-0 scroll-mt-4 rounded-[22px] bg-c2-card border border-c2-linea/70 p-4 lg:p-5'

function Flechita() {
  return <Icono nombre="arrow_forward" tam={15} />
}

function Ver({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="shrink-0 inline-flex items-center gap-1 text-[13px] font-bold text-c2-violeta hover:underline"
    >
      {children}
      <Flechita />
    </Link>
  )
}

function Tarjeta({
  titulo,
  accion,
  id,
  children,
  className = '',
}: {
  titulo: string
  accion?: ReactNode
  id?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section id={id} aria-label={titulo} className={`${TARJETA} ${className}`}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-[15px] font-bold text-text-primary">{titulo}</h2>
        {accion &&
          (typeof accion === 'string' ? (
            <span className="text-xs text-text-secondary">{accion}</span>
          ) : (
            accion
          ))}
      </div>
      {children}
    </section>
  )
}

/** Cifra grande del rango: lleva a su grafico (onClick) o a otra vista (a). */
function Kpi({
  t,
  v,
  s,
  color,
  a,
  onClick,
  anillo,
}: {
  t: string
  v: number | string
  s: string
  color?: 'violeta' | 'menta'
  a?: string
  onClick?: () => void
  anillo?: number
}) {
  const tono =
    color === 'violeta'
      ? 'text-c2-violeta'
      : color === 'menta'
        ? 'text-c2-menta'
        : 'text-text-primary'
  const clase = `relative overflow-hidden text-left flex flex-col gap-1 p-4 rounded-[22px] bg-c2-card border transition-colors hover:bg-c2-s2 ${
    color === 'violeta' ? 'border-c2-morado/50' : 'border-c2-linea/70'
  }`
  const contenido = (
    <>
      {color === 'violeta' && (
        <span
          aria-hidden
          className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-c2-morado/25 blur-2xl"
        />
      )}
      <span className="relative flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-text-secondary">
        {t}
        <Flechita />
      </span>
      <span className="relative flex items-center justify-between gap-2">
        <span className={`font-display text-[30px] lg:text-[36px] leading-tight ${tono}`}>
          {typeof v === 'number' ? (
            <Contador valor={v} formato={(n) => entero(Math.round(n))} />
          ) : (
            v
          )}
        </span>
        {anillo != null && <Anillo valor={anillo} />}
      </span>
      <span className="relative text-xs text-text-secondary">{s}</span>
    </>
  )
  return a ? (
    <Link to={a} className={clase}>
      {contenido}
    </Link>
  ) : (
    <button type="button" className={clase} onClick={onClick}>
      {contenido}
    </button>
  )
}

function Anillo({ valor }: { valor: number }) {
  const r = 20
  const largo = 2 * Math.PI * r
  return (
    <svg aria-hidden viewBox="0 0 52 52" className="w-12 h-12 shrink-0 -rotate-90">
      <circle cx="26" cy="26" r={r} fill="none" strokeWidth="6" className="stroke-c2-s2" />
      <circle
        cx="26"
        cy="26"
        r={r}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        className="stroke-c2-menta"
        strokeDasharray={`${(largo * Math.min(100, Math.max(0, valor))) / 100} ${largo}`}
      />
    </svg>
  )
}

/** Barras por dia (o semana) con degradado; la mas alta lleva su cifra en una pastilla blanca. */
function Barras({
  datos,
  color,
  unidad = '',
  testId,
}: {
  datos: { etiqueta: string; valor: number }[]
  color: Color
  unidad?: string
  testId: string
}) {
  const max = Math.max(1, ...datos.map((d) => d.valor))
  const pico = datos.reduce((m, d, i) => (d.valor > datos[m].valor ? i : m), 0)
  const cada = Math.max(1, Math.ceil(datos.length / 7))
  if (!datos.length) return <p className="text-sm text-text-secondary">Sin datos en el rango.</p>
  return (
    <figure data-testid={testId} className="w-full">
      <div
        role="img"
        aria-label={datos.map((d) => `${d.etiqueta}: ${d.valor}${unidad}`).join(', ')}
        className="relative h-[150px] mt-7 flex items-end gap-1 sm:gap-1.5 border-b border-c2-linea/60"
      >
        {datos.map((d, i) => (
          <span
            key={`${d.etiqueta}-${i}`}
            title={`${d.etiqueta}: ${cifra(d.valor)}${unidad}`}
            className={`relative flex-1 rounded-t-md bg-gradient-to-t ${DEGRADADO[color]} ${
              i === pico ? '' : 'opacity-60'
            }`}
            style={{ height: `${Math.max(3, (d.valor / max) * 100)}%` }}
          >
            {i === pico && (
              <span className="absolute left-1/2 -translate-x-1/2 -top-7 h-[22px] px-2 rounded-full bg-white text-[#28164f] text-[11px] font-bold leading-[22px] whitespace-nowrap">
                {cifra(d.valor)}
                {unidad}
              </span>
            )}
          </span>
        ))}
      </div>
      <div aria-hidden className="flex gap-1 sm:gap-1.5 mt-1.5">
        {datos.map((d, i) => (
          <span
            key={`${d.etiqueta}-${i}`}
            className="flex-1 text-center text-[10px] text-text-secondary/70 whitespace-nowrap overflow-visible"
          >
            {i % cada === 0 ? d.etiqueta : ''}
          </span>
        ))}
      </div>
    </figure>
  )
}

const cifra = (n: number) => (Number.isInteger(n) ? entero(n) : decimal1(n))

/** Lista con barra bajo cada fila; con `a`, la fila lleva a su detalle. */
function Ranking({
  datos,
  color = 'violeta',
  testId,
}: {
  datos: { etiqueta: string; valor: number; a?: string }[]
  color?: Color
  testId?: string
}) {
  const max = Math.max(1, ...datos.map((d) => d.valor))
  return (
    <ul data-testid={testId} className="grid gap-1">
      {datos.map((d, i) => {
        const fila = (
          <>
            <span className="flex items-center justify-between gap-2 text-[13px]">
              <span className="truncate text-text-primary">{d.etiqueta}</span>
              <span className="shrink-0 inline-flex items-center gap-1 font-bold">
                {entero(d.valor)}
                {d.a && (
                  <span className="text-text-secondary">
                    <Flechita />
                  </span>
                )}
              </span>
            </span>
            <span className="block h-[7px] mt-1.5 rounded-full bg-c2-s2 overflow-hidden">
              <span
                className={`block h-full rounded-full bg-gradient-to-r ${DEGRADADO[color]}`}
                style={{ width: `${(d.valor / max) * 100}%` }}
              />
            </span>
          </>
        )
        return (
          <li key={`${d.etiqueta}-${i}`}>
            {d.a ? (
              <Link to={d.a} className="block py-1.5 rounded-lg hover:bg-c2-s2/60">
                {fila}
              </Link>
            ) : (
              <div className="py-1.5">{fila}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

const NOMBRE_MES = [
  '',
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
]

const PLATAFORMA: Record<string, string> = { android: 'Android', ios: 'iOS', web: 'Web' }
const COLOR_VERSION: ColorPunto[] = ['menta', 'ambar', 'violeta', 'gris']

const fechaLarga = (dia: string) =>
  new Date(dia + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })

/** Reportes del panel: rango de fechas, cifras, graficos y exportacion CSV y PDF. */
export function Estadisticas({ f }: { f: FuenteAdmin }) {
  const { href } = useEnlaces()
  const ancho = useAncho(1024)
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const rangoUrl = Number(params.get('rango'))
  const [desde, setDesde] = useState(
    haceDias(Number.isInteger(rangoUrl) && rangoUrl > 0 && rangoUrl <= 366 ? rangoUrl - 1 : 13)
  )
  const [hasta, setHasta] = useState(hoy())
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState<string | null>(null)
  const ecu = useCarga(() => f.importacionesEcu(), [f])
  const registro = useCarga(() => f.registroEcu(), [f])
  const publicadas = useCarga(() => f.versionesPublicadas(), [f])
  const enUso = useCarga(() => f.versionesEnUso(), [f])
  const ajustes = useCarga(() => f.ajustes(), [f])
  // Si el rango no tiene eventos, se muestran los proximos con sus inscritos hasta hoy.
  const proximos = useCarga(() => f.estadisticas(hoy(), enDias(180)), [f])
  const [periodoEcu, setPeriodoEcu] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    setError(null)
    if (hasta < desde) {
      setError('La fecha final es anterior a la inicial')
      return
    }
    f.estadisticas(desde, hasta).then(
      (d) => vivo && setDatos(d),
      (e: Error) => vivo && setError(e.message)
    )
    return () => {
      vivo = false
    }
  }, [f, desde, hasta])

  // /admin/estadisticas#ecu911 (desde el Resumen) baja hasta las importaciones.
  const cargado = datos !== null
  useEffect(() => {
    if (!hash) return
    const t = window.setTimeout(() => irA(hash.slice(1)), 120)
    return () => window.clearTimeout(t)
  }, [hash, cargado])

  const corta = (dia: string) => dia.slice(5).split('-').reverse().join('/')
  const t = datos?.totales
  const nombre = `gacelas-estadisticas-${desde}-a-${hasta}`
  const semanal = datos && datos.serie.length > 45
  // En rangos largos las barras se agrupan por semana para que sigan legibles.
  const agrupar = (valor: (s: Datos['serie'][number]) => number) =>
    datos
      ? semanal
        ? datos.serie.reduce<{ etiqueta: string; valor: number }[]>((acc, s, i) => {
            if (i % 7 === 0) acc.push({ etiqueta: corta(s.dia), valor: 0 })
            acc[acc.length - 1].valor += valor(s)
            return acc
          }, [])
        : datos.serie.map((s) => ({ etiqueta: corta(s.dia), valor: valor(s) }))
      : []
  const por = semanal ? 'por semana' : 'por día'
  const minima = (ajustes.datos ?? []).find((a) => a.key === 'version_minima_android')?.value as
    string | undefined
  const dias = Math.round((Date.parse(hasta) - Date.parse(desde)) / 86_400_000) + 1

  const exportar = (
    <div className="flex gap-2">
      <button
        type="button"
        data-testid="estadisticas-csv"
        disabled={!datos}
        className={`${BOTON_BORDE} flex-1 lg:flex-none disabled:opacity-50`}
        onClick={() =>
          datos && descargar(`${nombre}.csv`, csvEstadisticas(datos), 'text/csv;charset=utf-8')
        }
      >
        <Icono nombre="download" tam={18} />
        Exportar CSV
      </button>
      <button
        type="button"
        data-testid="estadisticas-pdf"
        disabled={!datos}
        className={`${BOTON_BORDE} flex-1 lg:flex-none disabled:opacity-50`}
        onClick={() =>
          datos && descargar(`${nombre}.pdf`, pdfEstadisticas(datos), 'application/pdf')
        }
      >
        <Icono nombre="picture_as_pdf" tam={18} />
        Exportar PDF
      </button>
    </div>
  )

  const eventosRango = datos?.eventos_top.length ? datos.eventos_top : null
  const eventos = eventosRango ?? proximos.datos?.eventos_top ?? []
  const maxEventos = Math.max(1, ...eventos.map((e) => e.inscritos))
  const estados = datos ? aBarras(datos.reportes.por_estado, ESTADO) : []
  const totalEstados = estados.reduce((a, b) => a + b.valor, 0)

  return (
    <div className="flex flex-col gap-4" data-testid="pantalla-estadisticas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-secondary">
          {hasta >= desde ? (
            <>
              Del {fechaLarga(desde)} al {fechaLarga(hasta)} · {entero(dias)}{' '}
              {dias === 1 ? 'día' : 'días'}
            </>
          ) : (
            'Revisa las fechas del rango'
          )}
        </p>
        {ancho && exportar}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div
          role="group"
          aria-label="Rango de fechas"
          data-testid="rango-estadisticas"
          className="flex gap-2 overflow-x-auto pb-1 -mb-1 [scrollbar-width:none] lg:flex-1"
        >
          {RANGOS.map(([n, d]) => {
            const activo = desde === haceDias(d) && hasta === hoy()
            return (
              <button
                key={n}
                type="button"
                aria-pressed={activo}
                onClick={() => {
                  setDesde(haceDias(d))
                  setHasta(hoy())
                }}
                className={`shrink-0 h-10 px-4 rounded-full text-[13px] font-bold border transition-colors ${
                  activo
                    ? 'bg-white text-[#28164f] border-white'
                    : 'bg-c2-card text-text-primary border-c2-linea/70 hover:bg-c2-s2'
                }`}
              >
                {n}
              </button>
            )
          })}
        </div>
        <div className="flex gap-2">
          {(
            [
              ['Desde', desde, setDesde, undefined, hasta],
              ['Hasta', hasta, setHasta, desde, hoy()],
            ] as const
          ).map(([etiqueta, valor, cambiar, min, max]) => (
            <label
              key={etiqueta}
              className="flex-1 lg:flex-none flex items-center gap-2 h-10 pl-4 pr-2 rounded-full bg-c2-card border border-c2-linea/70 focus-within:border-c2-morado/70"
            >
              <span className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
                {etiqueta}
              </span>
              <input
                aria-label={etiqueta}
                type="date"
                value={valor}
                min={min}
                max={max}
                onChange={(e) => cambiar(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-[13px] font-bold text-text-primary outline-none [color-scheme:dark]"
              />
            </label>
          ))}
        </div>
      </div>

      <ErrorCarga mensaje={error} />

      {datos && t ? (
        <div className="flex flex-col gap-3" data-testid="estadisticas">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <Kpi
              t="Carreras"
              v={t.carreras}
              s={`${entero(t.usuarios_activos)} corredores activos`}
              onClick={() => irA('panel-carreras')}
            />
            <Kpi
              t="Kilómetros"
              v={decimal1(t.km)}
              color="violeta"
              s="en el rango"
              onClick={() => irA('panel-km')}
            />
            <Kpi
              t="Usuarios"
              v={t.usuarios_total}
              s={`+${entero(t.usuarios_nuevos)} nuevos`}
              a={href('usuarios')}
            />
            <Kpi
              t="Retención"
              v={`${datos.retencion.porcentaje} %`}
              color="menta"
              anillo={datos.retencion.porcentaje}
              s={`${entero(datos.retencion.vuelven)} de ${entero(datos.retencion.previos)} volvieron`}
              a={href('usuarios')}
            />
          </div>

          <div className="grid gap-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Tarjeta
              titulo={`Kilómetros ${por}`}
              accion={`${entero(datos.serie.length)} días`}
              id="panel-km"
            >
              <Barras
                datos={agrupar((s) => s.km)}
                color="violeta"
                unidad=" km"
                testId="grafico-km"
              />
            </Tarjeta>
            <Tarjeta titulo="Rutas más corridas" accion={<Ver to={href('rutas')}>Rutas</Ver>}>
              {datos.rutas_top.length ? (
                <Ranking
                  testId="rutas-top"
                  datos={datos.rutas_top.map((r) => ({
                    etiqueta: r.nombre,
                    valor: r.corridas,
                    a: href('rutas', { ruta: r.id }),
                  }))}
                />
              ) : (
                <p className="text-sm text-text-secondary">Sin recorridos de rutas en el rango.</p>
              )}
            </Tarjeta>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,1fr)]">
            <Tarjeta titulo={`Carreras ${por}`} id="panel-carreras">
              <Barras datos={agrupar((s) => s.carreras)} color="ambar" testId="grafico-carreras" />
            </Tarjeta>
            <Tarjeta titulo={`Altas ${por}`} accion={<Ver to={href('usuarios')}>Usuarios</Ver>}>
              <Barras datos={agrupar((s) => s.nuevos)} color="menta" testId="grafico-nuevos" />
            </Tarjeta>
            <Tarjeta
              titulo={eventosRango ? 'Eventos con más inscritos' : 'Próximos eventos'}
              accion={<Ver to={href('eventos')}>Eventos</Ver>}
              className="md:col-span-2 xl:col-span-1"
            >
              <p className="-mt-1 mb-2 text-xs text-text-secondary" data-testid="eventos-rango">
                {entero(t.eventos)} {t.eventos === 1 ? 'evento' : 'eventos'} en el rango ·{' '}
                {entero(t.inscripciones)} inscripciones
                {!eventosRango && eventos.length > 0 && ' · abajo, inscritos hasta hoy'}
              </p>
              {eventos.length ? (
                <ul
                  className="grid gap-1"
                  data-testid={eventosRango ? 'eventos-top' : 'eventos-proximos'}
                >
                  {eventos.map((e) => {
                    const fecha = new Date(e.fecha)
                    return (
                      <li key={e.id}>
                        <Link
                          to={href('eventos', { evento: e.id })}
                          className="flex items-center gap-3 py-1.5 rounded-lg hover:bg-c2-s2/60"
                        >
                          <span className="shrink-0 w-10 h-10 rounded-xl bg-c2-morado/25 border border-c2-violeta/40 flex flex-col items-center justify-center leading-none">
                            <span className="font-display text-[17px]">{fecha.getDate()}</span>
                            <span className="text-[9px] font-bold uppercase text-c2-violeta">
                              {NOMBRE_MES[fecha.getMonth() + 1]}
                            </span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2 text-[13px]">
                              <span className="truncate font-bold">{e.titulo}</span>
                              <span className="shrink-0 font-bold text-c2-menta">
                                {entero(e.inscritos)}
                              </span>
                            </span>
                            <span className="block h-1.5 mt-1.5 rounded-full bg-c2-s2 overflow-hidden">
                              <span
                                className={`block h-full rounded-full bg-gradient-to-r ${DEGRADADO.menta}`}
                                style={{ width: `${(e.inscritos / maxEventos) * 100}%` }}
                              />
                            </span>
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-sm text-text-secondary">Sin eventos en el rango.</p>
              )}
            </Tarjeta>
          </div>
        </div>
      ) : (
        !error && (
          <div aria-hidden className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-[108px] rounded-[22px] bg-c2-card animate-pulse" />
            ))}
          </div>
        )
      )}

      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)]">
        {datos && t && (
          <Tarjeta
            titulo="Reportes de moderación"
            accion={<Ver to={href('moderacion')}>Moderación</Ver>}
            className="lg:col-span-2 xl:col-span-1"
          >
            <p className="flex items-baseline gap-2">
              <span className="font-display text-[34px] leading-none">{entero(t.reportes)}</span>
              <span className="text-xs text-text-secondary">reportes en el rango</span>
            </p>
            {totalEstados > 0 && (
              <div aria-hidden className="flex h-2.5 mt-3 rounded-full overflow-hidden gap-0.5">
                {estados.map((b) => (
                  <span
                    key={b.clave}
                    className={COLOR_ESTADO[b.clave] ?? 'bg-c2-violeta'}
                    style={{ width: `${(b.valor / totalEstados) * 100}%` }}
                  />
                ))}
              </div>
            )}
            <ul data-testid="reportes-por-estado" className="flex flex-wrap gap-x-3 gap-y-1 mt-2.5">
              {estados.map((b) => (
                <li key={b.clave}>
                  <Link
                    to={href('moderacion', { estado: b.clave })}
                    className="inline-flex items-center gap-1.5 text-xs font-bold hover:underline"
                  >
                    <span
                      aria-hidden
                      className={`w-2 h-2 rounded-full ${COLOR_ESTADO[b.clave] ?? 'bg-c2-violeta'}`}
                    />
                    {b.etiqueta} {entero(b.valor)}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <ListaCorta
                titulo="Por tipo"
                datos={aBarras(datos.reportes.por_tipo, TIPO).map((b) => ({
                  ...b,
                  a: href('moderacion', { tipo: b.clave }),
                }))}
              />
              <ListaCorta titulo="Por motivo" datos={aBarras(datos.reportes.por_motivo, MOTIVOS)} />
            </div>
          </Tarjeta>
        )}

        <Tarjeta titulo="Importaciones del ECU 911" accion="Por mes" id="ecu911">
          {ecu.datos && ecu.datos.length > 0 ? (
            <ul className="grid gap-0.5" data-testid="importaciones-ecu">
              {ecu.datos.map((m) => {
                const periodo = `${m.anio}-${String(m.mes).padStart(2, '0')}`
                const maxEcu = Math.max(1, ...ecu.datos!.map((x) => x.agrupaciones))
                const elegido = periodoEcu === periodo
                return (
                  <li
                    key={periodo}
                    aria-current={elegido}
                    title="Ver las cargas de este mes"
                    className={`flex items-center gap-3 px-2 -mx-2 py-1.5 rounded-lg cursor-pointer ${
                      elegido ? 'bg-c2-s2' : 'hover:bg-c2-s2/60'
                    }`}
                    {...clicTeclado(() => setPeriodoEcu((x) => (x === periodo ? null : periodo)))}
                  >
                    <b className="w-[68px] shrink-0 text-[13px]">
                      {NOMBRE_MES[m.mes]} {m.anio}
                    </b>
                    <span className="flex-1 h-[7px] rounded-full bg-c2-s2 overflow-hidden">
                      <span
                        className={`block h-full rounded-full bg-gradient-to-r ${DEGRADADO.menta}`}
                        style={{ width: `${(m.agrupaciones / maxEcu) * 100}%` }}
                      />
                    </span>
                    <span
                      className={`w-[72px] shrink-0 text-right text-[13px] font-bold ${
                        m.agrupaciones > 0 ? 'text-c2-menta' : 'text-text-secondary'
                      }`}
                    >
                      {m.agrupaciones > 0 ? entero(m.agrupaciones) : 'Sin datos'}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-sm text-text-secondary" data-testid="ecu-reportes-vacio">
              <b className="block text-text-primary">
                {ecu.error ? 'No se pudo leer la carga del ECU 911' : 'Sin cargas del ECU 911'}
              </b>
              {ecu.error ?? 'Todavía no hay datos en incidentes_agregados.'}
            </p>
          )}
          <p className="mt-4 mb-2 text-[11px] font-bold uppercase tracking-wide text-text-secondary">
            Registro de cargas{periodoEcu ? ` · ${periodoEcu}` : ''}
          </p>
          {registro.datos && registro.datos.length > 0 ? (
            <ul className="grid gap-2" data-testid="registro-ecu">
              {periodoEcu && !registro.datos.some((r) => r.periodo === periodoEcu) && (
                <li className="text-xs text-text-secondary">
                  Sin cargas registradas para {periodoEcu}.
                </li>
              )}
              {registro.datos
                .filter((r) => !periodoEcu || r.periodo === periodoEcu)
                .map((r) => (
                  <li
                    key={`${r.periodo}-${r.fecha}`}
                    className="p-3 rounded-2xl bg-c2-s2/70 border border-c2-linea/50 text-[13px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <b>{r.periodo}</b>
                      <ChipApp color={r.estado === 'ok' ? 'menta' : 'peligro'}>
                        {r.estado === 'ok' ? 'Correcta' : 'Con error'}
                      </ChipApp>
                    </div>
                    <p className="mt-1 text-text-secondary">
                      {entero(r.filas)} filas leídas, {entero(r.filas_loja)} de Loja ·{' '}
                      {new Date(r.fecha).toLocaleDateString('es-EC')}
                    </p>
                    {r.mensaje && <p className="mt-0.5 text-xs text-text-secondary">{r.mensaje}</p>}
                  </li>
                ))}
            </ul>
          ) : (
            <p className="text-xs text-text-secondary">
              {registro.error ?? 'Sin cargas registradas.'}
            </p>
          )}
        </Tarjeta>

        <Tarjeta titulo="Versión de Android" accion={<Ver to={href('ajustes')}>Ajustes</Ver>}>
          <p className="flex items-baseline gap-2">
            <span className="font-display text-[34px] leading-none">{minima ?? 'Sin definir'}</span>
            <span className="text-xs text-text-secondary">versión mínima exigida</span>
          </p>
          <p className="mt-4 mb-1.5 text-[11px] font-bold uppercase tracking-wide text-text-secondary">
            En uso · últimos 30 días
          </p>
          {enUso.datos && enUso.datos.length > 0 ? (
            <ul className="grid gap-0.5" data-testid="versiones-uso">
              {enUso.datos.map((v, i) => (
                <li key={`${v.plataforma}-${v.version_name}`}>
                  <Link
                    to={href('usuarios')}
                    title="Ver usuarios"
                    className="flex items-center gap-2 py-1.5 rounded-lg text-[13px] hover:bg-c2-s2/60"
                  >
                    <span
                      aria-hidden
                      className={`w-2 h-2 rounded-full ${COLOR_PUNTO[COLOR_VERSION[i % COLOR_VERSION.length]]}`}
                    />
                    <span className="flex-1">
                      {PLATAFORMA[v.plataforma] ?? v.plataforma} {v.version_name}
                    </span>
                    <b className="text-text-secondary">
                      {entero(v.usuarios)} {v.usuarios === 1 ? 'persona' : 'personas'}
                    </b>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-text-secondary">
              {enUso.error ?? 'Sin registros de uso todavía (se guardan desde Android 1.0.2).'}
            </p>
          )}
          <p className="mt-4 mb-1.5 text-[11px] font-bold uppercase tracking-wide text-text-secondary">
            Publicadas
          </p>
          {publicadas.datos && publicadas.datos.length > 0 ? (
            <ul className="flex flex-wrap gap-2" data-testid="versiones-publicadas">
              {publicadas.datos.slice(0, 6).map((v) => (
                <li
                  key={`${v.plataforma}-${v.version_name}`}
                  title={new Date(v.publicada_en).toLocaleDateString('es-EC')}
                >
                  <ChipApp color={v.canal === 'estable' ? 'menta' : 'ambar'}>
                    {v.version_name} {v.canal === 'estable' ? 'estable' : 'de prueba'}
                    {v.apk_bytes ? ` · ${(v.apk_bytes / 1_048_576).toFixed(0)} MB` : ''}
                  </ChipApp>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-text-secondary">
              {publicadas.error ?? 'Sin versiones registradas.'}
            </p>
          )}
        </Tarjeta>
      </div>

      {!ancho && exportar}
    </div>
  )
}

function ListaCorta({
  titulo,
  datos,
}: {
  titulo: string
  datos: { clave: string; etiqueta: string; valor: number; a?: string }[]
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-secondary">
        {titulo}
      </p>
      <ul className="grid">
        {datos.map((d) => {
          const fila = (
            <>
              <span className="truncate text-text-secondary">{d.etiqueta}</span>
              <b>{entero(d.valor)}</b>
            </>
          )
          return (
            <li key={d.clave}>
              {d.a ? (
                <Link
                  to={d.a}
                  className="flex items-center justify-between gap-2 py-0.5 text-[13px] hover:underline"
                >
                  {fila}
                </Link>
              ) : (
                <span className="flex items-center justify-between gap-2 py-0.5 text-[13px]">
                  {fila}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
