import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapaEscenario } from './MapaEscenario'
import { FichaPanel, type Seleccion } from './Fichas'
import { siguienteCaso, motivoDe, idCorto } from './casos'
import { Contador } from '../../../shared/ui/Animaciones'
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

const diaAtras = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toLocaleDateString('en-CA')
}

const ritmo = (seg: number | null) => {
  if (!seg) return '-'
  const s = Math.round(seg)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * Resumen (mesa de guardia): cola, mapa con nombres y actividad real.
 * Cada bloque abre la ficha lateral.
 */
export function Resumen({ f, nombre, sufijo }: { f: FuenteAdmin; nombre: string; sufijo: string }) {
  const navigate = useNavigate()
  const [sel, setSel] = useState<Seleccion>(null)
  const m = useCarga(() => f.metricas(), [f])
  const cola = useCarga(() => f.reportes(), [f])
  const vivo = useCarga(() => f.enVivo(), [f])
  const ecu = useCarga(() => f.importacionesEcu(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const serie = useCarga(() => f.estadisticas(diaAtras(13), diaAtras(0)), [f])
  const reciente = useCarga(() => f.actividadReciente(), [f])
  const rachas = useCarga(() => f.rachas(), [f])
  const clubes = useCarga(() => f.clubes(), [f])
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
  const retencion = serie.datos?.retencion
  const corredores = vivo.datos?.corredores ?? []
  const sosMapa = sosActivas.flatMap((a) =>
    a.lat != null && a.lng != null ? [{ ...a, lat: a.lat, lng: a.lng }] : []
  )

  const rachaTope = Math.max(
    1,
    ...(rachas.datos?.vigentes ?? []).map((r) => r.actual),
    ...(rachas.datos?.en_riesgo ?? []).map((r) => r.actual),
  )
  const rachaAhora = rachas.datos?.vigentes[0]?.actual ?? rachas.datos?.en_riesgo[0]?.actual ?? 0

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
      <div className="adm-anillos" aria-label="Cifras de la semana">
        <Anillo valor={d ? Math.round(d.km_7d) : 0} tope={8000} etiqueta="Km 7 días" listo={!!d} />
        <Anillo valor={d?.carreras_7d ?? 0} tope={1600} etiqueta="Carreras" listo={!!d} />
        <Anillo valor={rachaAhora} tope={rachaTope} etiqueta="Racha" listo={!!rachas.datos} />
      </div>

      <div className="adm-mesa">
        <section className="adm-card adm-pad" aria-label="Casos por revisar">
          <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
            {altas > 0 && <Chip tono="pri">{altas} de prioridad alta</Chip>}
            {d && <Chip>{entero(d.reportes_pendientes)} casos abiertos en total</Chip>}
          </div>
          <h2 className="adm-h2" style={{ fontSize: 22, marginTop: 10 }}>
            {totalCasos > 0 ? (
              <>
                Tienes {entero(totalCasos)} {totalCasos === 1 ? 'caso' : 'casos'}{' '}
                <span style={{ color: 'hsl(var(--primario-texto))' }}>por revisar hoy</span>
              </>
            ) : (
              <>
                La cola <span style={{ color: 'hsl(var(--primario-texto))' }}>está al día</span>
              </>
            )}
          </h2>
          <p className="adm-t2" style={{ fontSize: 13, marginTop: 8 }}>
            {siguiente
              ? `El más antiguo: ${siguiente.resumen} (${idCorto(siguiente)}, ${definicionTipo(siguiente.target_type).etiqueta.toLowerCase()}, ${haceCuanto(siguiente.created_at)}).`
              : 'Cuando alguien reporte contenido aparecerá aquí.'}
          </p>
          <div className="adm-fila adm-envuelve" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="adm-btn adm-b-pri"
              style={{ height: 40 }}
              disabled={!siguiente}
              onClick={() => irACaso(siguiente?.id)}
              data-testid="atender-siguiente"
            >
              {siguiente ? 'Atender siguiente caso' : 'Sin casos pendientes'}
              {siguiente && <Icono nombre="arrow_forward" tam={18} />}
            </button>
            <Link to={`/admin/moderacion${sufijo}`} className="adm-btn adm-b-sec" style={{ height: 40, textDecoration: 'none' }}>
              Ver la cola
            </Link>
          </div>
          <div className="adm-stats4" style={{ marginTop: 14 }} data-testid="kpis">
            <Stat
              href={`/admin/usuarios${sufijo}`}
              etiqueta="Usuarios"
              valor={d ? entero(d.usuarios) : '-'}
              nota={d ? `+${entero(d.usuarios_7d)} en 7 días` : ''}
              tonoNota="ok"
            />
            <Stat
              href={`/admin/estadisticas${sufijo}`}
              etiqueta="Carreras 7 días"
              valor={d ? entero(d.carreras_7d) : '-'}
              nota={d ? `${entero(Math.round(d.carreras_7d / 7))} por día` : ''}
            />
            <Stat
              href={`/admin/estadisticas${sufijo}`}
              etiqueta="Km 7 días"
              valor={d ? entero(Math.round(d.km_7d)) : '-'}
              unidad="km"
              tono="pri"
            />
            <Stat
              href={`/admin/rutas${sufijo}`}
              etiqueta="Rutas"
              valor={d ? entero(d.rutas) : '-'}
              nota={d ? `${entero(d.eventos_proximos)} eventos · ${entero(d.clubes)} clubes` : ''}
            />
          </div>
          {abiertos.length === 0 ? (
            <Vacio titulo="No hay casos pendientes" texto="Cuando alguien reporte contenido aparecerá aquí." />
          ) : (
            <ul className="adm-lista">
              {abiertos.map((r) => (
                <li key={r.id} data-testid="caso-resumen">
                  <span className={`adm-sev c-${r.prioridad ? TONO_PRIORIDAD[r.prioridad] : 'neu'}`} />
                  <button
                    type="button"
                    onClick={() => setSel({ tipo: 'caso', reporte: r })}
                    className="adm-fila-btn adm-grow"
                  >
                    <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                      {r.resumen}
                    </b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {definicionTipo(r.target_type).etiqueta} · {motivoDe(r)} · {haceCuanto(r.created_at)}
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
          className={`adm-card adm-pad${sosActivas.length > 0 ? ' adm-sos' : ''}`}
          aria-label="Escenario de Loja"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
            <h2 className="adm-h2">{sosActivas.length > 0 ? 'SOS activo' : 'Loja en vivo'}</h2>
            <Chip tono={vivo.datos ? 'ok' : 'neu'}>{vivo.datos ? 'En vivo' : 'Sin fuente'}</Chip>
          </div>
          <div className="adm-mapa adm-mapa-pulso">
            <MapaEscenario
              corredores={corredores}
              incidentes={vivo.datos?.incidentes ?? []}
              sos={sosMapa}
              onCorredor={(i) => {
                const c = corredores[i]
                if (c?.id) setSel({ tipo: 'usuario', id: c.id })
              }}
              onIncidente={(i) => {
                const inc = vivo.datos?.incidentes[i]
                if (!inc) return
                setSel({
                  tipo: 'incidente',
                  id: inc.id ?? String(i),
                  tipoId: inc.tipo,
                  estado: inc.estado,
                  ocurridoMs: inc.ocurridoMs,
                  foto: inc.foto,
                })
              }}
              onSos={(i) => {
                const a = sosMapa[i]
                if (a) setSel({ tipo: 'sos', alerta: a })
              }}
              etiqueta="Esquema de Loja con corredores visibles e incidentes por revisar"
            />
            <span className="adm-mapa-chip" style={{ right: 10, top: 10 }} data-testid="sos-chip">
              <Icono nombre="warning" tam={16} />{' '}
              {sos.datos ? `SOS activos: ${sosActivas.length}` : 'SOS: sin lectura'}
            </span>
          </div>
          <div className="adm-fila adm-envuelve">
            {corredores
              .filter((c) => c.id && c.nombre && c.nombre !== 'Corredor')
              .slice(0, 6)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="adm-chip c-ok"
                  onClick={() => c.id && setSel({ tipo: 'usuario', id: c.id })}
                >
                  {c.nombre}
                </button>
              ))}
          </div>
          {sos.datos && sos.datos.length > 0 && (
            <ul className="adm-lista" data-testid="lista-sos">
              {sos.datos.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="adm-fila-btn adm-grow"
                    onClick={() => setSel({ tipo: 'sos', alerta: a })}
                  >
                    <b style={{ display: 'block', fontSize: 13.5 }}>{a.nombre}</b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {a.activa
                        ? `Activa · ${haceCuanto(a.started_at)}`
                        : `Cerrada ${haceCuanto(a.ended_at ?? a.started_at)}`}
                    </span>
                  </button>
                  <Chip tono={a.activa ? 'bad' : undefined}>{a.activa ? 'Activa' : 'Cerrada'}</Chip>
                </li>
              ))}
            </ul>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }} data-testid="escenario-cifras">
            <Mini etiqueta="Corriendo" valor={vivo.datos ? entero(vivo.datos.corredores.length) : '-'} tono="ok" />
            <Mini etiqueta="Incidentes" valor={vivo.datos ? entero(vivo.datos.incidentes.length) : '-'} tono="pri" />
            <Mini etiqueta="SOS 24 h" valor={sos.datos ? entero(sos.datos.length) : '-'} tono={sosActivas.length > 0 ? 'bad' : undefined} />
          </div>
        </section>

        <section className="adm-card adm-pad" aria-label="Actividad reciente">
          <h2 className="adm-h2">Rachas en riesgo</h2>
          <ErrorCarga mensaje={rachas.error} />
          {(rachas.datos?.en_riesgo.length ?? 0) === 0 ? (
            <p className="adm-t2" style={{ fontSize: 13 }}>
              {rachas.datos ? 'Nadie pierde la racha mañana.' : rachas.error ? '' : 'Sin lectura de rachas.'}
            </p>
          ) : (
            <ul className="adm-lista">
              {rachas.datos!.en_riesgo.map((r) => (
                <li key={r.id}>
                  <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'usuario', id: r.id })}>
                    <b style={{ fontSize: 13.5 }}>{r.nombre}</b>
                    <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                      {entero(r.actual)} días · última carrera ayer
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <h2 className="adm-h2" style={{ marginTop: 16 }}>
            Últimas carreras
          </h2>
          <ErrorCarga mensaje={reciente.error} />
          {(reciente.datos?.length ?? 0) === 0 ? (
            <Vacio titulo={reciente.error ? 'No se pudo leer la actividad' : 'Sin carreras recientes'} texto={reciente.error ?? undefined} />
          ) : (
            <ul className="adm-lista">
              {reciente.datos!.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'usuario', id: a.usuario_id })}>
                    <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                      {a.titulo}
                    </b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {a.nombre} · {decimal1(a.km)} km · {ritmo(a.ritmo_seg)} /km
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <h2 className="adm-h2" style={{ marginTop: 16 }}>
            Clubes
          </h2>
          <ul className="adm-lista">
            {(clubes.datos ?? []).slice(0, 4).map((c) => (
              <li key={c.id}>
                <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'club', id: c.id })}>
                  <b style={{ fontSize: 13.5 }}>{c.name}</b>
                  <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                    {c.description || 'Sin descripción'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="adm-g2 adm-g-espejo-3" style={{ marginTop: 16 }}>
        <section className="adm-card adm-pad" aria-label="Kilómetros por día" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
            <h2 className="adm-h2">Kilómetros por día</h2>
            <Link to={`/admin/estadisticas${sufijo}`} style={{ color: 'hsl(var(--primario-texto))', fontWeight: 700, fontSize: 12.5 }}>
              Últimos 14 días
            </Link>
          </div>
          <div className="adm-fila" style={{ alignItems: 'baseline', margin: '12px 0 8px' }}>
            <span className="adm-num" style={{ fontSize: 30 }}>
              {d ? decimal1(d.km_7d) : '-'}
            </span>
            <span className="adm-t2" style={{ fontSize: 12 }}>
              km en 7 días
            </span>
          </div>
          {retencion && (
            <p className="adm-t2" style={{ fontSize: 12, marginBottom: 8 }}>
              Retención {decimal1(retencion.porcentaje)}% ({entero(retencion.vuelven)} de {entero(retencion.previos)} volvieron a correr).
            </p>
          )}
          {kmDia.length > 0 ? (
            <BarrasDia datos={kmDia} alto={140} unidad=" km" />
          ) : (
            <Vacio titulo={serie.error ? 'No se pudo leer la serie' : 'Sin datos de los últimos días'} texto={serie.error ?? undefined} />
          )}
        </section>

        <section className="adm-card adm-pad" aria-label="Rutas y eventos del periodo">
          <h2 className="adm-h2">Más corridas</h2>
          {(serie.datos?.rutas_top.length ?? 0) === 0 ? (
            <p className="adm-t2" style={{ fontSize: 13 }}>Sin recorridos en estos 14 días.</p>
          ) : (
            <ul className="adm-lista">
              {serie.datos!.rutas_top.slice(0, 4).map((r) => (
                <li key={r.id}>
                  <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'ruta', id: r.id })}>
                    <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                      {r.nombre}
                    </b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {entero(r.corridas)} recorridos · {entero(r.corredores)} personas
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(serie.datos?.eventos_top.length ?? 0) > 0 && (
            <>
              <h2 className="adm-h2" style={{ marginTop: 12 }}>
                Eventos
              </h2>
              <ul className="adm-lista">
                {serie.datos!.eventos_top.slice(0, 3).map((e) => (
                  <li key={e.id}>
                    <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'evento', id: e.id })}>
                      <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                        {e.titulo}
                      </b>
                      <span className="adm-t2" style={{ fontSize: 12 }}>
                        {entero(e.inscritos)} inscritos
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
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
              <Link to={`/admin/estadisticas${sufijo}`} style={{ color: 'hsl(var(--primario-texto))', fontWeight: 700, fontSize: 12.5 }}>
                Ver el registro de cargas
              </Link>
            </>
          ) : (
            <div style={{ marginTop: 12 }}>
              <Vacio
                testId="ecu-vacio"
                titulo={ecu.error ? 'No se pudo leer la carga del ECU 911' : 'Sin cargas del ECU 911'}
                texto={ecu.error ?? 'Todavía no hay datos en incidentes_agregados.'}
              />
            </div>
          )}
        </section>
      </div>

      <FichaPanel f={f} seleccion={sel} onCerrar={() => setSel(null)} onPersona={(id) => setSel({ tipo: 'usuario', id })} />

      {f.demo && (
        <p className="adm-t3" style={{ fontSize: 11, marginTop: 8, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Datos de ejemplo (solo desarrollo)
        </p>
      )}
    </div>
  )
}

function Anillo({ valor, tope, etiqueta, listo }: { valor: number; tope: number; etiqueta: string; listo: boolean }) {
  const r = 26
  const c = 2 * Math.PI * r
  const p = listo && tope > 0 ? Math.min(1, valor / tope) : 0
  return (
    <div className="adm-anillo">
      <svg viewBox="0 0 72 72" aria-hidden>
        <circle cx="36" cy="36" r={r} className="adm-anillo-fondo" />
        <circle
          cx="36"
          cy="36"
          r={r}
          className="adm-anillo-trazo"
          style={{ strokeDasharray: c, strokeDashoffset: c * (1 - p) }}
        />
      </svg>
      <p className="adm-num">
        {listo ? <Contador valor={valor} /> : '-'}
      </p>
      <p className="adm-lbl">{etiqueta}</p>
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
  href,
}: {
  etiqueta: string
  valor: string
  unidad?: string
  nota?: string
  tono?: Tono
  tonoNota?: Tono
  href: string
}) {
  return (
    <Link to={href} className={`adm-stat${tono ? ` c-${tono}` : ''}`}>
      <p className="adm-lbl">{etiqueta}</p>
      <span className="adm-num" style={tono ? { color: 'hsl(var(--tt))' } : undefined}>
        {valor}
        {unidad && (
          <small className="adm-t2" style={{ fontFamily: 'Archivo', fontStyle: 'normal', fontSize: 12, marginLeft: 4 }}>
            {unidad}
          </small>
        )}
      </span>
      {nota && (
        <p className={tonoNota ? `c-${tonoNota}` : 'adm-t2'} style={{ fontSize: 11.5, marginTop: 4, color: tonoNota ? 'hsl(var(--tt))' : undefined }}>
          {nota}
        </p>
      )}
    </Link>
  )
}

function Mini({ etiqueta, valor, tono }: { etiqueta: string; valor: string; tono?: Tono }) {
  return (
    <div className={`adm-stat${tono ? ` c-${tono}` : ''}`} style={{ padding: '9px 10px' }}>
      <p className="adm-lbl" style={{ fontSize: 11 }}>
        {etiqueta}
      </p>
      <span className="adm-num" style={{ fontSize: 18, marginTop: 4, color: tono ? 'hsl(var(--tt))' : undefined }}>
        {valor}
      </span>
    </div>
  )
}
