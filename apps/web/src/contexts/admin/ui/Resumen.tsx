import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Contador } from '../../../shared/ui/Animaciones'
import { MapaEscenario, type CapaMapa } from './MapaEscenario'
import { useEnlaces } from './enlaces'
import { siguienteCaso, motivoDe, idCorto } from './casos'
import {
  BarrasDia,
  Chip,
  ErrorCarga,
  Flecha,
  Icono,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
  type Tono,
} from './kit'
import { clicTeclado } from './teclado'
import {
  PRIORIDADES,
  definicionTipo,
  type AlertaSos,
  type FuenteAdmin,
  type Prioridad,
  type TipoReporte,
} from './fuente'

const MESES = [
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

const TONO_PRIORIDAD: Record<Prioridad, Tono> = { alta: 'bad', media: 'pri', baja: 'info' }

function saludo(h = new Date().getHours()) {
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

/** Fecha local aaaa-mm-dd, n dias atras. */
const diaAtras = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toLocaleDateString('en-CA')
}

const coord = (lat: number, lng: number) => `${lat.toFixed(4)}, ${lng.toFixed(4)}`
const horaLocal = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('es-EC', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-'

/**
 * Resumen (diseno Espejo): banner con los casos por revisar y la accion rapida, Loja en vivo
 * con SOS, y una fila con la cola, los kilometros por dia y la carga del ECU 911. Cada cifra,
 * fila y tarjeta lleva a su vista o abre su detalle.
 */
export function Resumen({ f, nombre }: { f: FuenteAdmin; nombre: string; sufijo?: string }) {
  const { href, ir } = useEnlaces()
  const m = useCarga(() => f.metricas(), [f])
  const cola = useCarga(() => f.reportes(), [f])
  const vivo = useCarga(() => f.enVivo(), [f])
  const ecu = useCarga(() => f.importacionesEcu(), [f])
  const registro = useCarga(() => f.registroEcu(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const serie = useCarga(() => f.estadisticas(diaAtras(13), diaAtras(0)), [f])
  const [sosElegida, setSosElegida] = useState<string | null>(null)
  const [capa, setCapa] = useState<CapaMapa | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const sosActivas = (sos.datos ?? []).filter((a) => a.activa)
  const siguiente = useMemo(() => siguienteCaso(cola.datos ?? []), [cola.datos])
  const pendientes = useMemo(
    () => (cola.datos ?? []).filter((r) => r.status === 'pendiente'),
    [cola.datos]
  )
  const altas = pendientes.filter((r) => r.prioridad === 'alta').length
  const abiertos = pendientes.slice(0, 5)
  const porTipo = useMemo(() => {
    const c = new Map<TipoReporte, number>()
    for (const r of pendientes) c.set(r.target_type, (c.get(r.target_type) ?? 0) + 1)
    return [...c.entries()].sort((a, b) => b[1] - a[1])
  }, [pendientes])
  const rachas = useCarga(() => f.rachas(), [f])
  const d = m.datos
  const mejorRacha = Math.max(
    0,
    ...(rachas.datos?.vigentes ?? []).map((r) => r.actual),
    ...(rachas.datos?.en_riesgo ?? []).map((r) => r.actual)
  )
  const ultimo = ecu.datos?.[0]
  const maxEcu = Math.max(1, ...(ecu.datos ?? []).map((e) => e.agrupaciones))
  const carga = registro.datos?.[0]
  const totalCasos = cola.datos ? pendientes.length : (d?.reportes_pendientes ?? 0)
  const hoy = new Date().toLocaleDateString('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const kmDia = (serie.datos?.serie ?? []).map((s) => ({
    etiqueta: s.dia.slice(5).split('-').reverse().join('/'),
    valor: Math.round(s.km),
  }))
  const elegida = (sos.datos ?? []).find((a) => a.id === sosElegida) ?? null
  const alternarCapa = (c: CapaMapa) => {
    setAviso(null)
    setCapa((x) => (x === c ? null : c))
  }

  return (
    <div className="adm-pulso">
      <header className="adm-cab">
        <div>
          <p className="adm-kicker">{hoy} · Loja</p>
          <h1 className="adm-h1">
            {saludo()}, {nombre}
          </h1>
        </div>
      </header>
      <ErrorCarga mensaje={m.error} />
      <section className="adm-anillos" aria-label="Pulso de la semana">
        <Anillo
          etiqueta="Km 7 días"
          fraccion={d ? Math.min(1, d.km_7d / 10000) : 0}
          texto={d ? <Contador valor={Math.round(d.km_7d)} formato={entero} /> : '–'}
        />
        <Anillo
          etiqueta="Carreras"
          fraccion={d ? Math.min(1, d.carreras_7d / 2000) : 0}
          texto={d ? <Contador valor={d.carreras_7d} formato={entero} /> : '–'}
        />
        <Anillo
          etiqueta="Mejor racha"
          fraccion={rachas.datos ? Math.min(1, mejorRacha / 30) : 0}
          texto={rachas.datos ? <Contador valor={mejorRacha} formato={entero} /> : '–'}
        />
      </section>

      <div className="adm-g2 adm-g-espejo">
        <section
          className="adm-card adm-hero adm-cut"
          style={{ padding: 26, display: 'flex', flexDirection: 'column' }}
          aria-label="Casos por revisar"
        >
          <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
            {altas > 0 && (
              <Link
                to={href('moderacion', { prioridad: 'alta' })}
                className="adm-chip c-pri adm-clic"
              >
                {altas} de prioridad alta
              </Link>
            )}
            {d && (
              <Link to={href('moderacion')} className="adm-chip c-neu adm-clic">
                {entero(d.reportes_pendientes)} casos abiertos en total
              </Link>
            )}
          </div>
          <h2 className="adm-disp" style={{ fontSize: 'clamp(34px, 3.6vw, 46px)', marginTop: 16 }}>
            {totalCasos > 0 ? (
              <>
                Tienes {entero(totalCasos)} {totalCasos === 1 ? 'caso' : 'casos'}
                <br />
                <span style={{ color: 'hsl(var(--primario-texto))' }}>por revisar hoy</span>
              </>
            ) : (
              <>
                La cola
                <br />
                <span style={{ color: 'hsl(var(--primario-texto))' }}>está al día</span>
              </>
            )}
          </h2>
          <p
            className="adm-t2"
            style={{ fontSize: 14, marginTop: 12, maxWidth: 560, lineHeight: 1.5 }}
          >
            {siguiente
              ? `El más antiguo: ${siguiente.resumen} (${idCorto(siguiente)}, ${definicionTipo(siguiente.target_type).etiqueta.toLowerCase()}, ${haceCuanto(siguiente.created_at)}).`
              : 'Cuando alguien reporte contenido aparecerá aquí.'}
          </p>
          <div className="adm-fila adm-envuelve" style={{ marginTop: 18 }}>
            <button
              type="button"
              className="adm-btn adm-b-pri"
              style={{ height: 44 }}
              disabled={!siguiente}
              onClick={() => siguiente && ir('moderacion', { caso: siguiente.id })}
              data-testid="atender-siguiente"
            >
              {siguiente ? 'Atender siguiente caso' : 'Sin casos pendientes'}
              {siguiente && <Icono nombre="arrow_forward" tam={18} />}
            </button>
            <Link
              to={href('moderacion')}
              className="adm-btn adm-b-sec"
              style={{ height: 44, textDecoration: 'none' }}
            >
              <Icono nombre="shield" tam={18} />
              Ver la cola
            </Link>
          </div>
          {porTipo.length > 0 && (
            <div
              className="adm-fila adm-envuelve"
              style={{ gap: 6, marginTop: 16 }}
              data-testid="pendientes-por-tipo"
            >
              <span className="adm-lbl" style={{ marginRight: 4 }}>
                Pendientes por tipo
              </span>
              {porTipo.map(([t, n]) => (
                <Link
                  key={t}
                  to={href('moderacion', { tipo: t })}
                  className="adm-chip c-neu adm-clic"
                >
                  {definicionTipo(t).etiqueta} · {entero(n)}
                </Link>
              ))}
            </div>
          )}
          <div
            className="adm-stats4"
            style={{ marginTop: 'auto', paddingTop: 22 }}
            data-testid="kpis"
          >
            <Stat
              etiqueta="Usuarios"
              valor={d ? entero(d.usuarios) : '-'}
              nota={d ? `+${entero(d.usuarios_7d)} en 7 días` : ''}
              tonoNota="ok"
              a={href('usuarios')}
            />
            <Stat
              etiqueta="Carreras 7 días"
              valor={d ? entero(d.carreras_7d) : '-'}
              nota={d ? `${entero(Math.round(d.carreras_7d / 7))} por día` : ''}
              a={href('estadisticas', { rango: 7 })}
            />
            <Stat
              etiqueta="Km 7 días"
              valor={d ? entero(Math.round(d.km_7d)) : '-'}
              unidad="km"
              tono="pri"
              a={href('estadisticas', { rango: 7 })}
            />
            <Stat
              etiqueta="Rutas"
              valor={d ? entero(d.rutas) : '-'}
              a={href('rutas')}
              nota={
                d ? (
                  <>
                    <Link to={href('rutas', { tab: 'eventos' })} className="adm-sobre adm-link">
                      {entero(d.eventos_proximos)} eventos
                    </Link>{' '}
                    ·{' '}
                    <Link to={href('rutas', { tab: 'clubes' })} className="adm-sobre adm-link">
                      {entero(d.clubes)} clubes
                    </Link>
                  </>
                ) : (
                  ''
                )
              }
            />
          </div>
        </section>

        <section
          className={`adm-card adm-pad${sosActivas.length > 0 ? ' adm-sos' : ''}`}
          aria-label="Escenario de Loja"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
            <h2 className="adm-h2">{sosActivas.length > 0 ? 'SOS activo' : 'Loja en vivo'}</h2>
            <Chip tono={vivo.datos ? 'ok' : 'neu'}>{vivo.datos ? 'En vivo' : 'Sin fuente'}</Chip>
          </div>
          <div
            className="adm-mapa"
            style={{ flex: '1 1 190px', minHeight: 170, borderRadius: 10, overflow: 'hidden' }}
          >
            <MapaEscenario
              corredores={vivo.datos?.corredores ?? []}
              incidentes={vivo.datos?.incidentes ?? []}
              sos={sosActivas.flatMap((a) =>
                a.lat != null && a.lng != null
                  ? [{ lat: a.lat, lng: a.lng, id: a.id, titulo: a.nombre }]
                  : []
              )}
              capa={capa}
              sosElegida={sosElegida}
              onSos={(id) => {
                setAviso(null)
                setSosElegida((x) => (x === id ? null : id))
              }}
              onIncidente={() => ir('moderacion', { tipo: 'incidente' })}
              onCorredor={(p) => setAviso(`Corredor en vivo · ${coord(p.lat, p.lng)}`)}
              etiqueta="Esquema de Loja con corredores visibles e incidentes por revisar"
            />
            <span
              className="adm-mapa-chip"
              style={{ right: 10, top: 10 }}
              title="Alertas SOS de las últimas 24 horas. La posición solo se muestra mientras la alerta está activa."
              data-testid="sos-chip"
            >
              <Icono nombre="warning" tam={16} />{' '}
              {sos.datos ? `SOS activos: ${sosActivas.length}` : 'SOS: sin lectura'}
            </span>
            {aviso && (
              <span
                className="adm-mapa-chip"
                style={{ left: 10, top: 'auto', bottom: 10 }}
                data-testid="aviso-mapa"
              >
                {aviso}
              </span>
            )}
          </div>
          {capa && vivo.datos && (
            <p className="adm-t2" style={{ fontSize: 12 }} data-testid="capa-mapa">
              {capa === 'corredores' &&
                `${entero(vivo.datos.corredores.length)} corredores con la posición visible ahora.`}
              {capa === 'incidentes' && (
                <>
                  {entero(vivo.datos.incidentes.length)} incidentes de corredores sin verificar.{' '}
                  <Link to={href('moderacion', { tipo: 'incidente' })} className="adm-link">
                    Revisar en Moderación
                  </Link>
                </>
              )}
              {capa === 'sos' &&
                `${entero(sos.datos?.length ?? 0)} alertas SOS en 24 h, ${entero(sosActivas.length)} activa${sosActivas.length === 1 ? '' : 's'}. Elige una para ver su detalle.`}
            </p>
          )}
          {sos.datos && sos.datos.length > 0 && (
            <ul className="adm-lista" data-testid="lista-sos">
              {sos.datos.map((a) => (
                <li
                  key={a.id}
                  className="adm-li-clic"
                  aria-current={sosElegida === a.id}
                  aria-label={`Ver detalle del SOS de ${a.nombre}`}
                  data-testid="fila-sos"
                  {...clicTeclado(() => setSosElegida((x) => (x === a.id ? null : a.id)))}
                >
                  <span className="adm-grow" style={{ minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 13.5 }}>{a.nombre}</b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {a.activa
                        ? `Activa · ${haceCuanto(a.started_at)}`
                        : `Cerrada ${haceCuanto(a.ended_at ?? a.started_at)}`}
                    </span>
                  </span>
                  <Chip tono={a.activa ? 'bad' : undefined}>{a.activa ? 'Activa' : 'Cerrada'}</Chip>
                </li>
              ))}
            </ul>
          )}
          {elegida && <DetalleSos a={elegida} onCerrar={() => setSosElegida(null)} />}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
            }}
            data-testid="escenario-cifras"
          >
            <Mini
              etiqueta="Corriendo"
              valor={vivo.datos ? entero(vivo.datos.corredores.length) : '-'}
              tono="ok"
              activo={capa === 'corredores'}
              onClick={() => alternarCapa('corredores')}
            />
            <Mini
              etiqueta="Incidentes"
              valor={vivo.datos ? entero(vivo.datos.incidentes.length) : '-'}
              tono="pri"
              activo={capa === 'incidentes'}
              onClick={() => alternarCapa('incidentes')}
            />
            <Mini
              etiqueta="SOS 24 h"
              valor={sos.datos ? entero(sos.datos.length) : '-'}
              tono={sosActivas.length > 0 ? 'bad' : undefined}
              activo={capa === 'sos'}
              onClick={() => alternarCapa('sos')}
            />
          </div>
        </section>
      </div>

      <div className="adm-g2 adm-g-espejo-3" style={{ marginTop: 16 }}>
        <section
          className="adm-card adm-pad"
          aria-label="Requiere atención"
          style={{ display: 'flex', flexDirection: 'column' }}
        >
          <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 className="adm-h2">Requiere atención</h2>
            <Link to={href('moderacion')} className="adm-link">
              Ver cola completa
              <Flecha tam={14} />
            </Link>
          </div>
          {abiertos.length === 0 ? (
            <Vacio
              titulo="No hay casos pendientes"
              texto="Cuando alguien reporte contenido aparecerá aquí."
            />
          ) : (
            <ul className="adm-lista">
              {abiertos.map((r) => (
                <li key={r.id} data-testid="caso-resumen" className="adm-li-clic adm-estira">
                  <span
                    className={`adm-sev c-${r.prioridad ? TONO_PRIORIDAD[r.prioridad] : 'neu'}`}
                  />
                  <Link
                    to={href('moderacion', { caso: r.id })}
                    className="adm-grow adm-estira-a"
                    style={{ minWidth: 0, overflow: 'hidden' }}
                  >
                    <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                      {r.resumen}
                    </b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {definicionTipo(r.target_type).etiqueta} · {motivoDe(r)} ·{' '}
                      {haceCuanto(r.created_at)}
                    </span>
                  </Link>
                  {r.prioridad && (
                    <Chip tono={TONO_PRIORIDAD[r.prioridad]}>
                      {r.prioridad[0].toUpperCase() + r.prioridad.slice(1)}
                    </Chip>
                  )}
                </li>
              ))}
            </ul>
          )}
          {pendientes.length > 0 && (
            <div
              className="adm-fila adm-envuelve"
              style={{ gap: 6, marginTop: 'auto', paddingTop: 14 }}
              data-testid="pendientes-por-prioridad"
            >
              {PRIORIDADES.map(([p, etiqueta]) => {
                const n = pendientes.filter((r) => r.prioridad === p).length
                return (
                  <Link
                    key={p}
                    to={href('moderacion', { prioridad: p })}
                    className={`adm-chip c-${n > 0 ? TONO_PRIORIDAD[p] : 'neu'} adm-clic`}
                  >
                    {etiqueta} · {entero(n)}
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        <section
          className="adm-card adm-pad"
          aria-label="Kilómetros por día"
          style={{ display: 'flex', flexDirection: 'column' }}
        >
          <Link
            to={href('estadisticas')}
            className="adm-fila"
            style={{ justifyContent: 'space-between', color: 'inherit', textDecoration: 'none' }}
            data-testid="km-a-estadisticas"
          >
            <h2 className="adm-h2">Kilómetros por día</h2>
            <span className="adm-t2 adm-fila" style={{ fontSize: 12, gap: 4 }}>
              Últimos 14 días
              <Flecha tam={14} />
            </span>
          </Link>
          <div className="adm-fila" style={{ alignItems: 'baseline', margin: '12px 0 10px' }}>
            <span className="adm-num" style={{ fontSize: 30 }}>
              {d ? decimal1(d.km_7d) : '-'}
            </span>
            <span className="adm-t2" style={{ fontSize: 12 }}>
              km en 7 días
            </span>
          </div>
          {kmDia.length > 0 ? (
            <BarrasDia datos={kmDia} alto={150} unidad=" km" llenar testId="km-dia" />
          ) : (
            <Vacio
              titulo={serie.error ? 'No se pudo leer la serie' : 'Sin datos de los últimos días'}
              texto={serie.error ?? undefined}
            />
          )}
        </section>

        <section
          className="adm-card adm-pad adm-estira adm-clic"
          aria-label="Importación ECU 911"
          style={{ display: 'flex', flexDirection: 'column' }}
        >
          <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
            <Link to={href('estadisticas#ecu911')} className="adm-estira-a">
              <h2 className="adm-h2">Datos ECU 911</h2>
            </Link>
            {ultimo ? (
              <Chip tono="ok">
                Al día · {MESES[ultimo.mes]} {ultimo.anio}
              </Chip>
            ) : (
              <Flecha />
            )}
          </div>
          {ultimo ? (
            <>
              <p className="adm-num" style={{ fontSize: 30, margin: '12px 0 2px' }}>
                {entero(ultimo.agrupaciones)}
              </p>
              <p className="adm-t2" style={{ fontSize: 12 }}>
                agrupaciones de {MESES[ultimo.mes]} {ultimo.anio}, por parroquia y día
              </p>
              {(ecu.datos?.length ?? 0) > 1 && (
                <ul className="adm-lista" style={{ marginTop: 14 }} data-testid="ecu-meses">
                  {ecu.datos!.slice(1).map((e) => (
                    <li key={`${e.anio}-${e.mes}`} style={{ padding: '9px 0' }}>
                      <span className="adm-num" style={{ fontSize: 15, width: 64, flex: 'none' }}>
                        {e.anio}-{String(e.mes).padStart(2, '0')}
                      </span>
                      <span className="adm-barra c-ok adm-grow" style={{ height: 6 }}>
                        <i style={{ width: `${(e.agrupaciones / maxEcu) * 100}%` }} />
                      </span>
                      <span
                        className="adm-t2"
                        style={{ fontSize: 12.5, width: 108, flex: 'none', textAlign: 'right' }}
                      >
                        {e.agrupaciones > 0 ? `${entero(e.agrupaciones)} agrup.` : 'Sin datos'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {carga && (
                <div
                  className="adm-card-el"
                  style={{ padding: '10px 12px', marginTop: 'auto' }}
                  data-testid="ecu-ultima-carga"
                >
                  <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
                    <span className="adm-lbl">Última carga · {carga.periodo}</span>
                    <Chip tono={carga.estado === 'ok' ? 'ok' : 'bad'}>
                      {carga.estado === 'ok' ? 'Correcta' : 'Con error'}
                    </Chip>
                  </div>
                  <p className="adm-t2" style={{ fontSize: 12, marginTop: 4 }}>
                    {entero(carga.filas)} filas, {entero(carga.filas_loja)} de Loja ·{' '}
                    {haceCuanto(carga.fecha)}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div style={{ marginTop: 12 }}>
              <Vacio
                testId="ecu-vacio"
                titulo={
                  ecu.error ? 'No se pudo leer la carga del ECU 911' : 'Sin cargas del ECU 911'
                }
                texto={ecu.error ?? 'Todavía no hay datos en incidentes_agregados.'}
              />
            </div>
          )}
        </section>
      </div>
      {f.demo && (
        <p
          className="adm-t3"
          style={{
            fontSize: 11,
            marginTop: 24,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
          }}
        >
          Datos de ejemplo (solo desarrollo)
        </p>
      )}
    </div>
  )
}

function Anillo({
  etiqueta,
  texto,
  fraccion,
}: {
  etiqueta: string
  texto: ReactNode
  fraccion: number
}) {
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <div className="adm-anillo">
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle className="adm-anillo-fondo" cx="36" cy="36" r={r} />
        <circle
          className="adm-anillo-trazo"
          cx="36"
          cy="36"
          r={r}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - fraccion)}
        />
      </svg>
      <div className="adm-num">{texto}</div>
      <p className="adm-lbl">{etiqueta}</p>
    </div>
  )
}

/** Detalle de una alerta SOS elegida en la lista o en el mapa. */
function DetalleSos({ a, onCerrar }: { a: AlertaSos; onCerrar: () => void }) {
  return (
    <div className="adm-card-el" style={{ padding: 12 }} data-testid="detalle-sos">
      <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <b style={{ fontSize: 13.5 }}>SOS de {a.nombre}</b>
        <button
          type="button"
          className="adm-plano adm-fila"
          aria-label="Cerrar detalle del SOS"
          onClick={onCerrar}
          style={{ color: 'hsl(var(--texto-2))' }}
        >
          <Icono nombre="close" tam={18} />
        </button>
      </div>
      <div className="adm-ficha-datos">
        <div>
          <p className="adm-lbl">Estado</p>
          <p>{a.activa ? 'Activa' : 'Cerrada'}</p>
        </div>
        <div>
          <p className="adm-lbl">Inicio</p>
          <p>{horaLocal(a.started_at)}</p>
        </div>
        <div>
          <p className="adm-lbl">{a.activa ? 'Última señal' : 'Cierre'}</p>
          <p>
            {a.activa
              ? a.last_at
                ? haceCuanto(a.last_at)
                : '-'
              : horaLocal(a.ended_at ?? a.started_at)}
          </p>
        </div>
        <div>
          <p className="adm-lbl">Posición</p>
          <p>
            {a.activa && a.lat != null && a.lng != null
              ? coord(a.lat, a.lng)
              : 'Oculta al cerrarse'}
          </p>
        </div>
      </div>
      <p className="adm-t3" style={{ fontSize: 11.5, marginTop: 8 }}>
        {entero(a.puntos)} {a.puntos === 1 ? 'posición enviada' : 'posiciones enviadas'} durante la
        alerta.
      </p>
    </div>
  )
}

function Stat({
  etiqueta,
  valor,
  unidad,
  nota,
  tono,
  tonoNota,
  a,
}: {
  etiqueta: string
  valor: string
  unidad?: string
  nota?: ReactNode
  tono?: Tono
  tonoNota?: Tono
  a: string
}) {
  return (
    <div className={`adm-stat adm-clic adm-estira${tono ? ` c-${tono}` : ''}`}>
      <Link to={a} className="adm-estira-a adm-fila" style={{ justifyContent: 'space-between' }}>
        <span className="adm-lbl">{etiqueta}</span>
        <Flecha tam={14} />
      </Link>
      <span className="adm-num" style={tono ? { color: 'hsl(var(--tt))' } : undefined}>
        {valor}
        {unidad && (
          <small
            className="adm-t2"
            style={{ fontFamily: 'Archivo', fontStyle: 'normal', fontSize: 12, marginLeft: 4 }}
          >
            {unidad}
          </small>
        )}
      </span>
      {nota && (
        <p
          className={tonoNota ? `c-${tonoNota}` : 'adm-t2'}
          style={{ fontSize: 11.5, marginTop: 4, color: tonoNota ? 'hsl(var(--tt))' : undefined }}
        >
          {nota}
        </p>
      )}
    </div>
  )
}

function Mini({
  etiqueta,
  valor,
  tono,
  activo,
  onClick,
}: {
  etiqueta: string
  valor: string
  tono?: Tono
  activo: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`adm-stat adm-clic${tono ? ` c-${tono}` : ''}`}
      style={{ padding: '9px 10px', cursor: 'pointer' }}
      aria-pressed={activo}
      onClick={onClick}
    >
      <span className="adm-lbl" style={{ fontSize: 11, display: 'block' }}>
        {etiqueta}
      </span>
      <span
        className="adm-num"
        style={{ fontSize: 18, marginTop: 4, color: tono ? 'hsl(var(--tt))' : undefined }}
      >
        {valor}
      </span>
    </button>
  )
}
