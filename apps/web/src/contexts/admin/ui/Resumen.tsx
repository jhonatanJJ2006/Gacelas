import { useMemo, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { MiniMapa } from '../../../shared/ui/Visual'
import { MapaAdmin } from './MapaAdmin'
import { useEnlaces } from './enlaces'
import { siguienteCaso, motivoDe, idCorto } from './casos'
import { LanzadorSecciones, type Destino } from './NavegacionAdmin'
import {
  BarrasDia,
  Chip,
  ErrorCarga,
  Flecha,
  Icono,
  Kpi,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
  type Tono,
} from './kit'
import { Anillos, Cifra, Dona, LineaDia, type AnilloDato } from './tablero'
import { FechaCaja, enDias, esProximo, fechaEvento, hoyISO, msEvento } from './contenido'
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

const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
/** Meta semanal: 10 % mas que la semana anterior. */
const meta = (anterior: number) => Math.max(1, Math.round(anterior * 1.1))
const orden = (n: number) => ({ '--e': n }) as CSSProperties

/**
 * Resumen en forma de tablero: una tarjeta principal con el pulso de Loja, anillos de la semana
 * frente a la anterior, la cola por prioridad, cuatro cifras, dos graficos por dia, la comunidad,
 * el mapa real y la cola de casos. Las tarjetas entran escalonadas y las cifras cuentan; con
 * "reducir movimiento" todo aparece quieto.
 */
export function Resumen({
  f,
  nombre,
  sufijo = '',
  secciones,
}: {
  f: FuenteAdmin
  nombre: string
  sufijo?: string
  /** Destinos del panel para el lanzador movil (las 9 secciones a la vista). */
  secciones?: Destino[]
}) {
  const { href, ir } = useEnlaces()
  const m = useCarga(() => f.metricas(), [f])
  const cola = useCarga(() => f.reportes(), [f])
  const vivo = useCarga(() => f.enVivo(), [f])
  const ecu = useCarga(() => f.importacionesEcu(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const serie = useCarga(() => f.estadisticas(enDias(-13), hoyISO()), [f])
  const eventos = useCarga(() => f.eventos(), [f])
  const rutas = useCarga(() => f.rutas(), [f])
  const activas = (sos.datos ?? []).filter((a) => a.activa)
  const siguiente = useMemo(() => siguienteCaso(cola.datos ?? []), [cola.datos])
  const pendientes = useMemo(
    () => (cola.datos ?? []).filter((r) => r.status === 'pendiente'),
    [cola.datos]
  )
  const porPrioridad = (p: Prioridad) => pendientes.filter((r) => r.prioridad === p).length
  const altas = porPrioridad('alta')
  const d = m.datos
  const ultimo = ecu.datos?.[0]
  const total = cola.datos ? pendientes.length : (d?.reportes_pendientes ?? 0)
  const hoy = new Date().toLocaleDateString('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const dias = serie.datos?.serie ?? []
  const etiquetaDia = (dia: string) => dia.slice(5).split('-').reverse().join('/')
  const kmDia = dias.map((s) => ({ etiqueta: etiquetaDia(s.dia), valor: Math.round(s.km) }))
  const carrerasDia = dias.map((s) => ({ etiqueta: etiquetaDia(s.dia), valor: s.carreras }))
  // Semana actual frente a una meta: la semana anterior mas un 10 % (los 14 dias de la serie).
  const esta = dias.slice(-7)
  const antes = dias.slice(-14, -7)
  const anillos: AnilloDato[] = [
    {
      etiqueta: 'Km',
      valor: Math.round(suma(esta.map((s) => s.km))),
      referencia: meta(suma(antes.map((s) => s.km))),
      unidad: 'km',
      icono: 'route',
      tono: 'pri',
    },
    {
      etiqueta: 'Carreras',
      valor: suma(esta.map((s) => s.carreras)),
      referencia: meta(suma(antes.map((s) => s.carreras))),
      icono: 'directions_run',
      tono: 'bad',
    },
    {
      etiqueta: 'Nuevos',
      valor: suma(esta.map((s) => s.nuevos)),
      referencia: meta(suma(antes.map((s) => s.nuevos))),
      icono: 'person_add',
      tono: 'info',
    },
  ]
  const activosHoy = dias.length ? dias[dias.length - 1].activos : null
  const proximos = (eventos.datos ?? [])
    .filter((e) => e.published && e.starts_at && esProximo(e))
    .sort((a, b) => msEvento(a) - msEvento(b))
    .slice(0, 2)
  const topId = serie.datos?.rutas_top?.[0]?.id
  const ruta = (rutas.datos ?? []).find((r) => r.id === topId) ?? rutas.datos?.[0]
  const segmentos = [
    { etiqueta: 'Alta', valor: altas, tono: 'bad' as Tono },
    { etiqueta: 'Media', valor: porPrioridad('media'), tono: 'pri' as Tono },
    { etiqueta: 'Baja', valor: porPrioridad('baja'), tono: 'info' as Tono },
  ]
  const sinPrioridad = pendientes.length - suma(segmentos.map((s) => s.valor))
  if (sinPrioridad > 0)
    segmentos.push({ etiqueta: 'Sin prioridad', valor: sinPrioridad, tono: 'neu' })

  return (
    <div className="adm-dom adm-tablero">
      <ErrorCarga mensaje={m.error} />

      {activas[0] && (
        <Link
          to={href('en-vivo', { sos: activas[0].id })}
          className="adm-alerta adm-tb-entra"
          style={orden(0)}
          data-testid="alerta-sos"
        >
          <Icono nombre="sos" tam={22} />
          <span className="adm-grow">
            <b>SOS activo de {activas[0].nombre}</b>
            <span className="adm-t2"> · desde {haceCuanto(activas[0].started_at)}</span>
          </span>
          <span className="adm-fila" style={{ gap: 6, fontWeight: 700 }}>
            Ver en el mapa <Flecha tam={16} />
          </span>
        </Link>
      )}

      {secciones && <LanzadorSecciones destinos={secciones} sufijo={sufijo} />}

      <div className="adm-tb">
        <section
          className="adm-card adm-tb-card adm-tb-hero adm-tb-entra"
          style={orden(1)}
          aria-label="Pulso de Loja"
        >
          <div className="adm-tb-hero-txt">
            <p className="adm-kicker">
              {saludo()}, {nombre} · {hoy}
            </p>
            <h1 className="adm-tb-titulo">
              Pulso de Loja
              <span className="adm-tb-insignia" aria-hidden>
                <Icono nombre="ecg_heart" tam={20} />
              </span>
            </h1>
            <p className="adm-t2 adm-tb-sub">
              La comunidad sigue en movimiento. Esto es lo que pasa ahora en la ciudad.
            </p>
            <div className="adm-tb-mini3">
              <Link to={href('en-vivo', { capa: 'corredores' })} className="adm-tb-mini">
                <span className="adm-tb-ico">
                  <Icono nombre="directions_run" tam={16} />
                </span>
                <span className="adm-lbl">Corriendo</span>
                <b className="adm-num">
                  {vivo.datos ? <Cifra valor={vivo.datos.corredores.length} /> : '-'}
                </b>
                <small className="adm-tb-ok">Ahora</small>
              </Link>
              <Link to={href('estadisticas', { rango: 7 })} className="adm-tb-mini">
                <span className="adm-tb-ico">
                  <Icono nombre="route" tam={16} />
                </span>
                <span className="adm-lbl">Km 7 días</span>
                <b className="adm-num">
                  {d ? <Cifra valor={d.km_7d} formato={(n) => decimal1(n)} /> : '-'}
                </b>
                <small className="adm-tb-ok">En la ciudad</small>
              </Link>
              <Link to={href('estadisticas')} className="adm-tb-mini">
                <span className="adm-tb-ico">
                  <Icono nombre="bolt" tam={16} />
                </span>
                <span className="adm-lbl">Activos hoy</span>
                <b className="adm-num">{activosHoy != null ? <Cifra valor={activosHoy} /> : '-'}</b>
                <small className="adm-tb-ok">Corredores</small>
              </Link>
            </div>
          </div>
          <div className="adm-tb-hero-vis" aria-hidden>
            <span className="adm-tb-hero-img" />
            <svg className="adm-tb-hero-ruta" viewBox="0 0 220 220">
              <path
                d="M30 170 C 60 120, 50 90, 95 80 S 150 40, 175 60 S 200 120, 160 150 S 90 190, 70 150"
                pathLength={1}
              />
            </svg>
            <span className="adm-tb-latido" />
          </div>
        </section>

        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col3"
          style={orden(2)}
          aria-label="Actividad semanal"
        >
          <div className="adm-tb-cab">
            <h2 className="adm-h2">Actividad</h2>
            <span className="adm-tb-pild">
              <Icono nombre="calendar_today" tam={14} /> 7 días
            </span>
          </div>
          <div className="adm-tb-centro-caja">
            <Anillos
              datos={anillos}
              testId="anillos-semana"
              centro={<Icono nombre="directions_run" tam={22} />}
            />
          </div>
          <div className="adm-tb-leyenda3">
            {anillos.map((a, i) => (
              <span key={a.etiqueta} className={'adm-tb-ley adm-tb-a' + i}>
                <span className="adm-tb-ley-ico">
                  <Icono nombre={a.icono} tam={14} />
                </span>
                <span className="adm-lbl">{a.etiqueta}</span>
                <b className="adm-num">
                  {serie.datos ? <Cifra valor={a.valor} /> : '-'}
                  <small> / {entero(a.referencia)}</small>
                </b>
              </span>
            ))}
          </div>
          <p className="adm-t3 adm-tb-nota">Meta: 10 % más que la semana anterior</p>
        </section>

        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col3"
          style={orden(3)}
          aria-label="Cola por prioridad"
        >
          <div className="adm-tb-cab">
            <h2 className="adm-h2">Prioridades</h2>
            <Link to={href('moderacion')} className="adm-tb-pild">
              Ver cola <Flecha tam={12} />
            </Link>
          </div>
          <div className="adm-tb-centro-caja">
            <Dona
              segmentos={segmentos}
              total={<Cifra valor={total} />}
              unidad={total === 1 ? 'caso' : 'casos'}
              testId="dona-prioridad"
            />
          </div>
          <div className="adm-tb-leyenda3">
            {segmentos.slice(0, 3).map((s) => (
              <span key={s.etiqueta} className={'adm-tb-ley c-' + s.tono}>
                <span className="adm-lbl">
                  <i className="adm-tb-bola" /> {s.etiqueta}
                </span>
                <b className="adm-num">
                  {pendientes.length ? Math.round((s.valor / pendientes.length) * 100) : 0}%
                </b>
                <small className="adm-t3">
                  {s.valor} {s.valor === 1 ? 'caso' : 'casos'}
                </small>
              </span>
            ))}
          </div>
        </section>
      </div>

      <div className="adm-kpis adm-tb-kpis" data-testid="kpis">
        <Kpi
          etiqueta="Usuarios"
          valor={d ? <Cifra valor={d.usuarios} /> : '-'}
          nota={d ? '+' + entero(d.usuarios_7d) + ' en 7 días' : ''}
          a={href('usuarios')}
        />
        <Kpi
          etiqueta="Carreras 7 días"
          valor={d ? <Cifra valor={d.carreras_7d} /> : '-'}
          nota={d ? entero(Math.round(d.carreras_7d / 7)) + ' por día' : ''}
          a={href('estadisticas', { rango: 7 })}
        />
        <Kpi
          etiqueta="Eventos próximos"
          valor={d ? <Cifra valor={d.eventos_proximos} /> : '-'}
          nota="Publicados"
          tono="pri"
          a={href('eventos')}
        />
        <Kpi
          etiqueta="Clubes"
          valor={d ? <Cifra valor={d.clubes} /> : '-'}
          nota={d ? entero(d.rutas) + ' rutas' : ''}
          a={href('clubes')}
        />
      </div>

      <div className="adm-tb">
        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col4"
          style={orden(4)}
          aria-label="Kilómetros por día"
        >
          <Link
            to={href('estadisticas')}
            className="adm-tb-cab"
            style={{ color: 'inherit', textDecoration: 'none' }}
            data-testid="km-a-estadisticas"
          >
            <h2 className="adm-h2">Kilómetros por día</h2>
            <span className="adm-tb-pild">
              14 días <Flecha tam={12} />
            </span>
          </Link>
          <p className="adm-tb-grande">
            <span className="adm-num">
              {d ? <Cifra valor={d.km_7d} formato={(n) => decimal1(n)} /> : '-'}
            </span>
            <span className="adm-t2"> km en 7 días</span>
          </p>
          {kmDia.length > 0 ? (
            <BarrasDia datos={kmDia} alto={120} unidad=" km" llenar testId="km-dia" />
          ) : (
            <Vacio
              titulo={serie.error ? 'No se pudo leer la serie' : 'Sin datos de los últimos días'}
            />
          )}
        </section>

        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col4"
          style={orden(5)}
          aria-label="Carreras por día"
        >
          <div className="adm-tb-cab">
            <h2 className="adm-h2">Carreras por día</h2>
            <span className="adm-tb-pild">14 días</span>
          </div>
          <p className="adm-tb-grande">
            <span className="adm-num">
              {serie.datos ? <Cifra valor={suma(esta.map((s) => s.carreras))} /> : '-'}
            </span>
            <span className="adm-t2"> esta semana</span>
          </p>
          {carrerasDia.length > 1 ? (
            <LineaDia datos={carrerasDia} alto={130} testId="carreras-dia" />
          ) : (
            <Vacio titulo="Sin datos de los últimos días" />
          )}
        </section>

        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col4"
          style={orden(6)}
          aria-label="Comunidad"
        >
          <div className="adm-tb-cab">
            <h2 className="adm-h2">En la comunidad</h2>
            <Link to={href('eventos')} className="adm-tb-pild">
              Ver todo <Flecha tam={12} />
            </Link>
          </div>
          <div className="adm-tb-lista">
            {proximos.map((e) => (
              <Link key={e.id} to={href('eventos', { evento: e.id })} className="adm-tb-fila">
                <span
                  className={'adm-tb-miniatura' + (e.cover_url ? '' : ' neon')}
                  style={e.cover_url ? { backgroundImage: `url(${e.cover_url})` } : undefined}
                  aria-hidden
                >
                  {!e.cover_url && <FechaCaja iso={e.starts_at} chica />}
                </span>
                <span style={{ minWidth: 0 }} className="adm-grow">
                  <b className="adm-ell" style={{ display: 'block' }}>
                    {e.title}
                  </b>
                  <span className="adm-t3" style={{ fontSize: 12 }}>
                    {fechaEvento(e.starts_at)}
                  </span>
                </span>
                <Chip tono="pri">Evento</Chip>
              </Link>
            ))}
            {ruta && (
              <Link to={href('rutas', { ruta: ruta.id })} className="adm-tb-fila">
                <span className="adm-tb-miniatura trazo" aria-hidden>
                  <MiniMapa
                    puntos={ruta.path}
                    ancho={52}
                    alto={40}
                    etiqueta={'Trazado de ' + ruta.name}
                  />
                </span>
                <span style={{ minWidth: 0 }} className="adm-grow">
                  <b className="adm-ell" style={{ display: 'block' }}>
                    {ruta.name}
                  </b>
                  <span className="adm-t3" style={{ fontSize: 12 }}>
                    Ruta más corrida · {decimal1(ruta.distance_km)} km
                  </span>
                </span>
                <Chip>Ruta</Chip>
              </Link>
            )}
            <Link
              to={href('estadisticas#ecu911')}
              className="adm-tb-fila"
              aria-label="Importación ECU 911"
              role="link"
            >
              <span className="adm-tb-miniatura ico c-ok" aria-hidden>
                <Icono nombre="database" tam={18} />
              </span>
              <span style={{ minWidth: 0 }} className="adm-grow">
                <b style={{ display: 'block' }}>
                  {ultimo ? entero(ultimo.agrupaciones) + ' agrupaciones' : 'Sin cargas'}
                </b>
                <span className="adm-t3" style={{ fontSize: 12 }}>
                  {ultimo
                    ? 'Datos ECU 911 · ' + MESES[ultimo.mes] + ' ' + ultimo.anio
                    : (ecu.error ?? 'Datos ECU 911 aún sin cargar')}
                </span>
              </span>
              {ultimo && <Chip tono="ok">Al día</Chip>}
            </Link>
          </div>
        </section>
      </div>

      <div className="adm-tb">
        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col5 adm-ahora"
          style={orden(7)}
          aria-label="Loja ahora"
        >
          <div className="adm-tb-cab">
            <h2 className="adm-h2">Loja ahora</h2>
            <Link to={href('en-vivo')} className="adm-tb-pild">
              Abrir mapa <Flecha tam={12} />
            </Link>
          </div>
          <div className="adm-mapa-caja adm-ahora-mapa">
            <MapaAdmin
              corredores={vivo.datos?.corredores ?? []}
              incidentes={vivo.datos?.incidentes ?? []}
              sos={activas.flatMap((a) =>
                a.lat != null && a.lng != null
                  ? [{ id: a.id, lat: a.lat, lng: a.lng, titulo: a.nombre }]
                  : []
              )}
              onSos={(id) => ir('en-vivo', { sos: id })}
              onIncidente={() => ir('en-vivo', { capa: 'incidentes' })}
              onCorredor={() => ir('en-vivo', { capa: 'corredores' })}
              etiqueta="Mapa de Loja con corredores visibles, incidentes y SOS"
            />
          </div>
          <div className="adm-ahora-cifras">
            <Link to={href('en-vivo', { capa: 'corredores' })}>
              <b className="adm-num c-ok">
                {vivo.datos ? entero(vivo.datos.corredores.length) : '-'}
              </b>
              <span className="adm-lbl">Corriendo</span>
            </Link>
            <Link to={href('en-vivo', { capa: 'incidentes' })}>
              <b className="adm-num c-warn">
                {vivo.datos ? entero(vivo.datos.incidentes.length) : '-'}
              </b>
              <span className="adm-lbl">Incidentes</span>
            </Link>
            <Link to={href('en-vivo', { capa: 'sos' })}>
              <b className={'adm-num ' + (activas.length ? 'c-bad' : '')}>
                {sos.datos ? entero(sos.datos.length) : '-'}
              </b>
              <span className="adm-lbl">SOS 24 h</span>
            </Link>
          </div>
        </section>

        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col3 adm-tb-banner"
          style={orden(8)}
          aria-label="Casos por revisar"
        >
          <span className="adm-tb-banner-brillo" aria-hidden />
          <p className="adm-tb-banner-k">Moderación</p>
          {altas > 0 && (
            <Link
              to={href('moderacion', { prioridad: 'alta' })}
              className="adm-chip c-pri adm-clic"
              style={{ alignSelf: 'flex-start' }}
            >
              {altas} de prioridad alta
            </Link>
          )}
          <h2 className="adm-disp adm-tb-banner-t">
            {total > 0 ? (
              <>
                Tienes {entero(total)} {total === 1 ? 'caso' : 'casos'} <span>por revisar hoy</span>
              </>
            ) : (
              <>
                La cola <span>está al día</span>
              </>
            )}
          </h2>
          <p className="adm-t2" style={{ fontSize: 13, lineHeight: 1.5 }}>
            {siguiente
              ? 'El más antiguo: ' +
                siguiente.resumen +
                ' (' +
                idCorto(siguiente) +
                ', ' +
                haceCuanto(siguiente.created_at) +
                ').'
              : 'Cuando alguien reporte contenido aparecerá aquí.'}
          </p>
          <div className="adm-fila adm-envuelve" style={{ marginTop: 'auto', gap: 8 }}>
            <button
              type="button"
              className="adm-btn adm-b-pri"
              style={{ height: 42 }}
              disabled={!siguiente}
              onClick={() => siguiente && ir('moderacion', { caso: siguiente.id })}
              data-testid="atender-siguiente"
            >
              {siguiente ? 'Atender siguiente caso' : 'Sin casos pendientes'}
              {siguiente && <Icono nombre="arrow_forward" tam={18} />}
            </button>
            <Link to={href('moderacion')} className="adm-btn adm-b-sec" style={{ height: 42 }}>
              Ver la cola
            </Link>
          </div>
        </section>

        <section
          className="adm-card adm-tb-card adm-tb-entra adm-tb-col4"
          style={orden(9)}
          aria-label="Requiere atención"
        >
          <div className="adm-tb-cab">
            <h2 className="adm-h2">Requiere atención</h2>
            <Link to={href('moderacion')} className="adm-tb-pild">
              Ver todo <Flecha tam={12} />
            </Link>
          </div>
          {pendientes.length === 0 ? (
            <Vacio titulo="No hay casos pendientes" />
          ) : (
            <ul className="adm-lista">
              {pendientes.slice(0, 3).map((r) => (
                <li key={r.id} data-testid="caso-resumen" className="adm-li-clic adm-estira">
                  <span
                    className={'adm-sev c-' + (r.prioridad ? TONO_PRIORIDAD[r.prioridad] : 'neu')}
                  />
                  <Link
                    to={href('moderacion', { caso: r.id })}
                    className="adm-grow adm-estira-a"
                    style={{ minWidth: 0 }}
                  >
                    <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                      {r.resumen}
                    </b>
                    <span className="adm-t3" style={{ fontSize: 12 }}>
                      {definicionTipo(r.target_type).etiqueta} · {motivoDe(r)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {f.demo && (
        <p
          className="adm-t3"
          style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase' }}
        >
          Datos de ejemplo (solo desarrollo)
        </p>
      )}
    </div>
  )
}
