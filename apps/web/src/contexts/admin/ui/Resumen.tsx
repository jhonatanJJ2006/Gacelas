import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapaEscenario } from './MapaEscenario'
import { siguienteCaso, MOTIVOS, idCorto } from './casos'
import {
  BarrasDia,
  Chip,
  ErrorCarga,
  Icono,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
  type Tono,
} from './kit'
import { definicionTipo, type FuenteAdmin, type Prioridad } from './fuente'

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

/**
 * Resumen (diseno Espejo): banner con los casos por revisar y la accion rapida, Loja en vivo
 * con SOS, y una fila con la cola, los kilometros por dia y la carga del ECU 911.
 */
export function Resumen({ f, nombre, sufijo }: { f: FuenteAdmin; nombre: string; sufijo: string }) {
  const navigate = useNavigate()
  const m = useCarga(() => f.metricas(), [f])
  const cola = useCarga(() => f.reportes(), [f])
  const vivo = useCarga(() => f.enVivo(), [f])
  const ecu = useCarga(() => f.importacionesEcu(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const serie = useCarga(() => f.estadisticas(diaAtras(13), diaAtras(0)), [f])
  const sosActivas = (sos.datos ?? []).filter((a) => a.activa)
  const siguiente = useMemo(() => siguienteCaso(cola.datos ?? []), [cola.datos])
  const pendientes = useMemo(
    () => (cola.datos ?? []).filter((r) => r.status === 'pendiente'),
    [cola.datos]
  )
  const altas = pendientes.filter((r) => r.prioridad === 'alta').length
  const abiertos = pendientes.slice(0, 5)
  const d = m.datos
  const ultimo = ecu.datos?.[0]
  const totalCasos = cola.datos ? pendientes.length : (d?.reportes_pendientes ?? 0)
  const hoy = new Date().toLocaleDateString('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const irACaso = (id?: string) =>
    navigate(`/admin/moderacion${sufijo}`, { state: id ? { caso: id } : undefined })
  const kmDia = (serie.datos?.serie ?? []).map((s) => ({
    etiqueta: s.dia.slice(5).split('-').reverse().join('/'),
    valor: Math.round(s.km),
  }))

  return (
    <>
      <header className="adm-cab">
        <div>
          <p className="adm-kicker">{hoy} · Loja</p>
          <h1 className="adm-h1">
            {saludo()}, {nombre}
          </h1>
        </div>
      </header>
      <ErrorCarga mensaje={m.error} />

      <div className="adm-g2 adm-g-espejo">
        <section
          className="adm-card adm-hero adm-cut"
          style={{ padding: 26 }}
          aria-label="Casos por revisar"
        >
          <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
            {altas > 0 && <Chip tono="pri">{altas} de prioridad alta</Chip>}
            {d && <Chip>{entero(d.reportes_pendientes)} casos abiertos en total</Chip>}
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
              onClick={() => irACaso(siguiente?.id)}
              data-testid="atender-siguiente"
            >
              {siguiente ? 'Atender siguiente caso' : 'Sin casos pendientes'}
              {siguiente && <Icono nombre="arrow_forward" tam={18} />}
            </button>
            <Link
              to={`/admin/moderacion${sufijo}`}
              className="adm-btn adm-b-sec"
              style={{ height: 44, textDecoration: 'none' }}
            >
              <Icono nombre="shield" tam={18} />
              Ver la cola
            </Link>
          </div>
          <div className="adm-stats4" style={{ marginTop: 22 }} data-testid="kpis">
            <Stat
              etiqueta="Usuarios"
              valor={d ? entero(d.usuarios) : '-'}
              nota={d ? `+${entero(d.usuarios_7d)} en 7 días` : ''}
              tonoNota="ok"
            />
            <Stat
              etiqueta="Carreras 7 días"
              valor={d ? entero(d.carreras_7d) : '-'}
              nota={d ? `${entero(Math.round(d.carreras_7d / 7))} por día` : ''}
            />
            <Stat
              etiqueta="Km 7 días"
              valor={d ? entero(Math.round(d.km_7d)) : '-'}
              unidad="km"
              tono="pri"
            />
            <Stat
              etiqueta="Rutas"
              valor={d ? entero(d.rutas) : '-'}
              nota={d ? `${entero(d.eventos_proximos)} eventos · ${entero(d.clubes)} clubes` : ''}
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
          <div className="adm-mapa" style={{ height: 190, borderRadius: 10, overflow: 'hidden' }}>
            <MapaEscenario
              corredores={vivo.datos?.corredores ?? []}
              incidentes={vivo.datos?.incidentes ?? []}
              sos={sosActivas.flatMap((a) =>
                a.lat != null && a.lng != null ? [{ lat: a.lat, lng: a.lng }] : []
              )}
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
          </div>
          {sos.datos && sos.datos.length > 0 && (
            <ul className="adm-lista" data-testid="lista-sos">
              {sos.datos.map((a) => (
                <li key={a.id}>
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
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
              marginTop: 'auto',
            }}
            data-testid="escenario-cifras"
          >
            <Mini
              etiqueta="Corriendo"
              valor={vivo.datos ? entero(vivo.datos.corredores.length) : '-'}
              tono="ok"
            />
            <Mini
              etiqueta="Incidentes"
              valor={vivo.datos ? entero(vivo.datos.incidentes.length) : '-'}
              tono="pri"
            />
            <Mini
              etiqueta="SOS 24 h"
              valor={sos.datos ? entero(sos.datos.length) : '-'}
              tono={sosActivas.length > 0 ? 'bad' : undefined}
            />
          </div>
        </section>
      </div>

      <div className="adm-g2 adm-g-espejo-3" style={{ marginTop: 16 }}>
        <section className="adm-card adm-pad" aria-label="Requiere atención">
          <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 className="adm-h2">Requiere atención</h2>
            <Link
              to={`/admin/moderacion${sufijo}`}
              style={{ color: 'hsl(var(--primario-texto))', fontWeight: 700, fontSize: 12.5 }}
            >
              Ver cola completa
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
                <li key={r.id} data-testid="caso-resumen">
                  <span
                    className={`adm-sev c-${r.prioridad ? TONO_PRIORIDAD[r.prioridad] : 'neu'}`}
                  />
                  <button
                    type="button"
                    onClick={() => irACaso(r.id)}
                    className="adm-grow"
                    style={{
                      background: 'none',
                      border: 0,
                      padding: 0,
                      textAlign: 'left',
                      color: 'inherit',
                      cursor: 'pointer',
                      minWidth: 0,
                      overflow: 'hidden',
                    }}
                  >
                    <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                      {r.resumen}
                    </b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {definicionTipo(r.target_type).etiqueta} · {MOTIVOS[r.reason] ?? r.reason} ·{' '}
                      {haceCuanto(r.created_at)}
                    </span>
                  </button>
                  {r.prioridad && (
                    <Chip tono={TONO_PRIORIDAD[r.prioridad]}>
                      {r.prioridad[0].toUpperCase() + r.prioridad.slice(1)}
                    </Chip>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="adm-card adm-pad"
          aria-label="Kilómetros por día"
          style={{ display: 'flex', flexDirection: 'column' }}
        >
          <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
            <h2 className="adm-h2">Kilómetros por día</h2>
            <span className="adm-t2" style={{ fontSize: 12 }}>
              Últimos 14 días
            </span>
          </div>
          <div className="adm-fila" style={{ alignItems: 'baseline', margin: '12px 0 14px' }}>
            <span className="adm-num" style={{ fontSize: 30 }}>
              {d ? decimal1(d.km_7d) : '-'}
            </span>
            <span className="adm-t2" style={{ fontSize: 12 }}>
              km en 7 días
            </span>
          </div>
          {kmDia.length > 0 ? (
            <div style={{ marginTop: 'auto' }}>
              <BarrasDia datos={kmDia} alto={170} unidad=" km" />
            </div>
          ) : (
            <Vacio
              titulo={serie.error ? 'No se pudo leer la serie' : 'Sin datos de los últimos días'}
              texto={serie.error ?? undefined}
            />
          )}
        </section>

        <section className="adm-card adm-pad" aria-label="Importación ECU 911">
          <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
            <h2 className="adm-h2">Datos ECU 911</h2>
            {ultimo && (
              <Chip tono="ok">
                Al día · {MESES[ultimo.mes]} {ultimo.anio}
              </Chip>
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
                <ul className="adm-lista" style={{ marginTop: 14 }}>
                  {ecu.datos!.slice(1).map((e) => (
                    <li key={`${e.anio}-${e.mes}`}>
                      <span className="adm-num adm-grow" style={{ fontSize: 15 }}>
                        {e.anio}-{String(e.mes).padStart(2, '0')}
                      </span>
                      <span className="adm-t2" style={{ fontSize: 12.5 }}>
                        {entero(e.agrupaciones)} agrupaciones
                      </span>
                    </li>
                  ))}
                </ul>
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
    </>
  )
}

function Stat({
  etiqueta,
  valor,
  unidad,
  nota,
  tono,
  tonoNota,
}: {
  etiqueta: string
  valor: string
  unidad?: string
  nota?: string
  tono?: Tono
  tonoNota?: Tono
}) {
  return (
    <div className={`adm-stat${tono ? ` c-${tono}` : ''}`}>
      <p className="adm-lbl">{etiqueta}</p>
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

function Mini({ etiqueta, valor, tono }: { etiqueta: string; valor: string; tono?: Tono }) {
  return (
    <div className={`adm-stat${tono ? ` c-${tono}` : ''}`} style={{ padding: '9px 10px' }}>
      <p className="adm-lbl" style={{ fontSize: 11 }}>
        {etiqueta}
      </p>
      <span
        className="adm-num"
        style={{ fontSize: 18, marginTop: 4, color: tono ? 'hsl(var(--tt))' : undefined }}
      >
        {valor}
      </span>
    </div>
  )
}
