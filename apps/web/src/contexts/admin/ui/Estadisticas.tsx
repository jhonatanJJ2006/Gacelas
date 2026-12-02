import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useEnlaces } from './enlaces'
import { Contador } from '../../../shared/ui/Animaciones'
import { aCsv, aPdf, descargar } from '../../analitica/api'
import {
  BarrasDia,
  Boton,
  Cabecera,
  Chip,
  ErrorCarga,
  Flecha,
  Vacio,
  decimal1,
  entero,
  useCarga,
  type Tono,
} from './kit'
import { clicTeclado } from './teclado'
import { MOTIVOS } from './casos'
import type { Estadisticas as Datos, FuenteAdmin } from './fuente'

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

/** Cifra del rango: lleva a su grafico (onClick) o a otra vista (a). */
function Kpi({
  t,
  v,
  s,
  tono,
  a,
  onClick,
}: {
  t: string
  v: string | number
  s?: string
  tono?: Tono
  a?: string
  onClick?: () => void
}) {
  const contenido = (
    <>
      <span className="adm-fila" style={{ justifyContent: 'space-between' }}>
        <span className="adm-t2" style={{ fontSize: 12 }}>
          {t}
        </span>
        <Flecha tam={14} />
      </span>
      <span
        className={`adm-num c-${tono ?? 'neu'}`}
        style={{ fontSize: 26, display: 'block', color: tono ? 'hsl(var(--tt))' : undefined }}
      >
        {typeof v === 'number' ? <Contador valor={v} formato={(n) => entero(Math.round(n))} /> : v}
      </span>
      {s && (
        <span className="adm-t3" style={{ fontSize: 12, display: 'block' }}>
          {s}
        </span>
      )}
    </>
  )
  return a ? (
    <Link to={a} className="adm-kpi adm-clic">
      {contenido}
    </Link>
  ) : (
    <button type="button" className="adm-kpi adm-clic" onClick={onClick}>
      {contenido}
    </button>
  )
}

function Panel({
  titulo,
  nota,
  children,
  id,
}: {
  titulo: string
  nota?: ReactNode
  children: ReactNode
  id?: string
}) {
  return (
    <section className="adm-card adm-pad" id={id} style={{ scrollMarginTop: 16, minWidth: 0 }}>
      <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 className="adm-h2">{titulo}</h2>
        {nota && (
          <span className="adm-t3" style={{ fontSize: 12 }}>
            {nota}
          </span>
        )}
      </div>
      {children}
    </section>
  )
}

/** Barras horizontales con tokens del panel. */
/** Barras horizontales con tokens del panel. Con `a`, cada fila lleva a su detalle. */
function Ranking({
  datos,
  tono = 'pri',
  testId,
}: {
  datos: { etiqueta: string; valor: number; a?: string }[]
  tono?: Tono
  testId?: string
}) {
  const max = Math.max(1, ...datos.map((d) => d.valor))
  return (
    <ul data-testid={testId} style={{ display: 'grid', gap: 4, listStyle: 'none' }}>
      {datos.map((d, i) => {
        const fila = (
          <>
            <span className="adm-fila" style={{ justifyContent: 'space-between', fontSize: 13 }}>
              <span className="adm-ell">{d.etiqueta}</span>
              <span className="adm-fila" style={{ gap: 4 }}>
                <b className="adm-num">{entero(d.valor)}</b>
                {d.a && <Flecha tam={14} />}
              </span>
            </span>
            <span className={`adm-barra c-${tono}`} style={{ marginTop: 4 }}>
              <i style={{ width: `${(d.valor / max) * 100}%` }} />
            </span>
          </>
        )
        return (
          <li key={`${d.etiqueta}-${i}`}>
            {d.a ? (
              <Link
                to={d.a}
                className="adm-li-clic"
                style={{
                  display: 'block',
                  padding: '4px 0',
                  color: 'inherit',
                  textDecoration: 'none',
                }}
              >
                {fila}
              </Link>
            ) : (
              <div style={{ padding: '4px 0' }}>{fila}</div>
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

/** Reportes del panel: rango de fechas, cifras, graficos y exportacion CSV y PDF. */
export function Estadisticas({ f }: { f: FuenteAdmin }) {
  const { href } = useEnlaces()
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

  return (
    <>
      <Cabecera
        kicker="Estadísticas"
        extra={
          <>
            <span
              className="adm-fila adm-envuelve"
              data-testid="rango-estadisticas"
              style={{ gap: 6 }}
            >
              {RANGOS.map(([n, d]) => (
                <button
                  key={n}
                  type="button"
                  className="adm-chip c-neu"
                  aria-pressed={desde === haceDias(d) && hasta === hoy()}
                  onClick={() => {
                    setDesde(haceDias(d))
                    setHasta(hoy())
                  }}
                >
                  {n}
                </button>
              ))}
              <input
                aria-label="Desde"
                type="date"
                value={desde}
                max={hasta}
                onChange={(e) => setDesde(e.target.value)}
                className="adm-input"
                style={{ height: 32 }}
              />
              <input
                aria-label="Hasta"
                type="date"
                value={hasta}
                min={desde}
                max={hoy()}
                onChange={(e) => setHasta(e.target.value)}
                className="adm-input"
                style={{ height: 32 }}
              />
            </span>
            <Boton
              deshabilitado={!datos}
              testId="estadisticas-csv"
              onClick={() =>
                datos &&
                descargar(`${nombre}.csv`, csvEstadisticas(datos), 'text/csv;charset=utf-8')
              }
            >
              Exportar CSV
            </Boton>
            <Boton
              deshabilitado={!datos}
              testId="estadisticas-pdf"
              onClick={() =>
                datos && descargar(`${nombre}.pdf`, pdfEstadisticas(datos), 'application/pdf')
              }
            >
              Exportar PDF
            </Boton>
          </>
        }
      >
        Reportes
      </Cabecera>
      <ErrorCarga mensaje={error} />
      {datos && t && (
        <div style={{ display: 'grid', gap: 16 }} data-testid="estadisticas">
          <div className="adm-cuatro">
            <Kpi
              t="Carreras"
              v={t.carreras}
              s={`${t.usuarios_activos} corredores activos`}
              onClick={() => irA('panel-carreras')}
            />
            <Kpi
              t="Kilómetros"
              v={decimal1(t.km)}
              tono="pri"
              s="en el rango"
              onClick={() => irA('panel-km')}
            />
            <Kpi
              t="Usuarios"
              v={t.usuarios_total}
              s={`${t.usuarios_nuevos} nuevos`}
              a={href('usuarios')}
            />
            <Kpi
              t="Retención"
              v={`${datos.retencion.porcentaje}%`}
              tono="ok"
              s={`${datos.retencion.vuelven} de ${datos.retencion.previos} volvieron`}
              a={href('usuarios')}
            />
          </div>
          <div className="adm-g2 adm-g-rep">
            <Panel titulo={`Kilómetros ${por}`} nota={`${datos.serie.length} días`} id="panel-km">
              <BarrasDia datos={agrupar((s) => s.km)} tono="pri" unidad=" km" testId="grafico-km" />
            </Panel>
            <Panel
              titulo={`Altas ${por}`}
              nota={
                <Link to={href('usuarios')} className="adm-link">
                  Usuarios
                  <Flecha tam={14} />
                </Link>
              }
            >
              <BarrasDia datos={agrupar((s) => s.nuevos)} tono="ok" testId="grafico-nuevos" />
            </Panel>
          </div>
          <div className="adm-g2 adm-g-rep">
            <Panel titulo={`Carreras ${por}`} id="panel-carreras">
              <BarrasDia
                datos={agrupar((s) => s.carreras)}
                tono="warn"
                testId="grafico-carreras"
                resaltarMax
              />
            </Panel>
            <Panel
              titulo="Rutas más corridas"
              nota={
                <Link to={href('rutas')} className="adm-link">
                  Rutas
                  <Flecha tam={14} />
                </Link>
              }
            >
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
                <Vacio titulo="Sin recorridos de rutas en el rango" />
              )}
            </Panel>
          </div>
          <div className="adm-g2 adm-g-rep">
            <Panel titulo="Reportes de moderación" nota={`${t.reportes} en el rango`}>
              <div
                className="adm-g2"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
              >
                <div>
                  <p className="adm-lbl" style={{ marginBottom: 8 }}>
                    Por estado
                  </p>
                  <Ranking
                    tono="info"
                    testId="reportes-por-estado"
                    datos={aBarras(datos.reportes.por_estado, ESTADO).map((b) => ({
                      ...b,
                      a: href('moderacion', { estado: b.clave }),
                    }))}
                  />
                </div>
                <div>
                  <p className="adm-lbl" style={{ marginBottom: 8 }}>
                    Por tipo
                  </p>
                  <Ranking
                    tono="bad"
                    datos={aBarras(datos.reportes.por_tipo, TIPO).map((b) => ({
                      ...b,
                      a: href('moderacion', { tipo: b.clave }),
                    }))}
                  />
                </div>
                <div>
                  <p className="adm-lbl" style={{ marginBottom: 8 }}>
                    Por motivo
                  </p>
                  <Ranking tono="pri" datos={aBarras(datos.reportes.por_motivo, MOTIVOS)} />
                </div>
              </div>
            </Panel>
            <Panel
              titulo="Eventos con más inscritos"
              nota={
                <Link to={href('eventos')} className="adm-link">
                  Eventos
                  <Flecha tam={14} />
                </Link>
              }
            >
              <div
                className="adm-ficha-datos"
                style={{ marginBottom: 14 }}
                data-testid="eventos-rango"
              >
                <div>
                  <p className="adm-lbl">Eventos en el rango</p>
                  <p>{entero(t.eventos)}</p>
                </div>
                <div>
                  <p className="adm-lbl">Inscripciones</p>
                  <p>{entero(t.inscripciones)}</p>
                </div>
              </div>
              {datos.eventos_top.length ? (
                <Ranking
                  tono="ok"
                  testId="eventos-top"
                  datos={datos.eventos_top.map((e) => ({
                    etiqueta: e.titulo,
                    valor: e.inscritos,
                    a: href('eventos', { evento: e.id }),
                  }))}
                />
              ) : proximos.datos && proximos.datos.eventos_top.length ? (
                <>
                  <p className="adm-lbl" style={{ marginBottom: 8 }}>
                    Próximos eventos · inscritos hasta hoy
                  </p>
                  <Ranking
                    tono="ok"
                    testId="eventos-proximos"
                    datos={proximos.datos.eventos_top.map((e) => ({
                      etiqueta: e.titulo,
                      valor: e.inscritos,
                      a: href('eventos', { evento: e.id }),
                    }))}
                  />
                </>
              ) : (
                <Vacio titulo="Sin eventos en el rango" />
              )}
            </Panel>
          </div>
        </div>
      )}
      <div className="adm-g2 adm-g-rep" style={{ marginTop: 16 }}>
        <Panel titulo="Importaciones del ECU 911" nota="Agrupaciones por mes" id="ecu911">
          {ecu.datos && ecu.datos.length > 0 ? (
            <ul
              style={{ display: 'grid', gap: 4, listStyle: 'none' }}
              data-testid="importaciones-ecu"
            >
              {ecu.datos.map((m) => {
                const periodo = `${m.anio}-${String(m.mes).padStart(2, '0')}`
                const maxEcu = Math.max(1, ...ecu.datos!.map((x) => x.agrupaciones))
                return (
                  <li
                    key={periodo}
                    className="adm-li-clic adm-fila"
                    aria-current={periodoEcu === periodo}
                    title="Ver las cargas de este mes"
                    style={{ padding: '6px 0' }}
                    {...clicTeclado(() => setPeriodoEcu((x) => (x === periodo ? null : periodo)))}
                  >
                    <b style={{ width: 70, flex: 'none' }}>{periodo}</b>
                    <span className="adm-t2" style={{ width: 70, flex: 'none', fontSize: 13 }}>
                      {NOMBRE_MES[m.mes]} {m.anio}
                    </span>
                    <span className="adm-barra c-ok adm-grow">
                      <i style={{ width: `${(m.agrupaciones / maxEcu) * 100}%` }} />
                    </span>
                    <span style={{ width: 128, flex: 'none', textAlign: 'right' }}>
                      {m.agrupaciones > 0 ? (
                        <Chip tono="ok">{entero(m.agrupaciones)} agrupaciones</Chip>
                      ) : (
                        <Chip>Sin datos</Chip>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <Vacio
              testId="ecu-reportes-vacio"
              titulo={ecu.error ? 'No se pudo leer la carga del ECU 911' : 'Sin cargas del ECU 911'}
              texto={ecu.error ?? 'Todavía no hay datos en incidentes_agregados.'}
            />
          )}
          <p className="adm-lbl" style={{ marginTop: 14, marginBottom: 8 }}>
            Registro de cargas{periodoEcu ? ` · ${periodoEcu}` : ''}
          </p>
          {registro.datos && registro.datos.length > 0 ? (
            <ul style={{ display: 'grid', gap: 8, listStyle: 'none' }} data-testid="registro-ecu">
              {periodoEcu && !registro.datos.some((r) => r.periodo === periodoEcu) && (
                <li className="adm-t3" style={{ fontSize: 12 }}>
                  Sin cargas registradas para {periodoEcu}.
                </li>
              )}
              {registro.datos
                .filter((r) => !periodoEcu || r.periodo === periodoEcu)
                .map((r) => (
                  <li key={`${r.periodo}-${r.fecha}`} style={{ fontSize: 13 }}>
                    <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
                      <b>{r.periodo}</b>
                      <Chip tono={r.estado === 'ok' ? 'ok' : 'bad'}>
                        {r.estado === 'ok' ? 'Correcta' : 'Con error'}
                      </Chip>
                    </div>
                    <p className="adm-t2">
                      {entero(r.filas)} filas leídas, {entero(r.filas_loja)} de Loja ·{' '}
                      {new Date(r.fecha).toLocaleDateString('es-EC')}
                    </p>
                    {r.mensaje && <p className="adm-t3">{r.mensaje}</p>}
                  </li>
                ))}
            </ul>
          ) : (
            <p className="adm-t3" style={{ fontSize: 12 }}>
              {registro.error ?? 'Sin cargas registradas.'}
            </p>
          )}
        </Panel>
        <Panel
          titulo="Versión de Android"
          nota={
            <Link to={href('ajustes')} className="adm-link">
              Ajustes
              <Flecha tam={14} />
            </Link>
          }
        >
          <p className="adm-num" style={{ fontSize: 26 }}>
            {minima ?? 'Sin definir'}
          </p>
          <p className="adm-t2" style={{ fontSize: 13 }}>
            Versión mínima exigida. Cámbiala en Ajustes.
          </p>
          <p className="adm-lbl" style={{ marginTop: 14, marginBottom: 8 }}>
            En uso (últimos 30 días)
          </p>
          {enUso.datos && enUso.datos.length > 0 ? (
            <ul style={{ display: 'grid', gap: 6, listStyle: 'none' }} data-testid="versiones-uso">
              {enUso.datos.map((v) => (
                <li key={`${v.plataforma}-${v.version_name}`}>
                  <Link
                    to={href('usuarios')}
                    className="adm-fila adm-li-clic"
                    title="Ver usuarios"
                    style={{
                      justifyContent: 'space-between',
                      fontSize: 13,
                      padding: '4px 0',
                      color: 'inherit',
                      textDecoration: 'none',
                    }}
                  >
                    <span>
                      {PLATAFORMA[v.plataforma] ?? v.plataforma} {v.version_name}
                    </span>
                    <b className="adm-num">
                      {entero(v.usuarios)} {v.usuarios === 1 ? 'persona' : 'personas'}
                    </b>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-t3" style={{ fontSize: 12 }}>
              {enUso.error ?? 'Sin registros de uso todavía (se guardan desde Android 1.0.2).'}
            </p>
          )}
          <p className="adm-lbl" style={{ marginTop: 14, marginBottom: 8 }}>
            Publicadas
          </p>
          {publicadas.datos && publicadas.datos.length > 0 ? (
            <ul
              style={{ display: 'grid', gap: 6, listStyle: 'none' }}
              data-testid="versiones-publicadas"
            >
              {publicadas.datos.slice(0, 6).map((v) => (
                <li
                  key={`${v.plataforma}-${v.version_name}`}
                  className="adm-fila"
                  style={{ justifyContent: 'space-between', fontSize: 13 }}
                >
                  <span>
                    <b>{v.version_name}</b>{' '}
                    <span className="adm-t3">
                      {new Date(v.publicada_en).toLocaleDateString('es-EC')}
                      {v.apk_bytes ? ` · ${(v.apk_bytes / 1_048_576).toFixed(1)} MB` : ''}
                    </span>
                  </span>
                  <Chip tono={v.canal === 'estable' ? 'ok' : undefined}>
                    {v.canal === 'estable' ? 'Estable' : 'Prueba'}
                  </Chip>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-t3" style={{ fontSize: 12 }}>
              {publicadas.error ?? 'Sin versiones registradas.'}
            </p>
          )}
        </Panel>
      </div>
    </>
  )
}
