import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MiniMapa } from '../../../shared/ui/Visual'
import { MapaAdmin } from './MapaAdmin'
import { useEnlaces } from './enlaces'
import { siguienteCaso, motivoDe, idCorto } from './casos'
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

/**
 * Resumen: vista general ligera. Lo urgente (SOS activo y casos por revisar), Loja ahora en el
 * mapa real, cuatro cifras y tres tarjetas que llevan a cada dominio. El detalle vive en cada
 * seccion.
 */
export function Resumen({ f, nombre }: { f: FuenteAdmin; nombre: string; sufijo?: string }) {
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
  const altas = pendientes.filter((r) => r.prioridad === 'alta').length
  const d = m.datos
  const ultimo = ecu.datos?.[0]
  const total = cola.datos ? pendientes.length : (d?.reportes_pendientes ?? 0)
  const hoy = new Date().toLocaleDateString('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const kmDia = (serie.datos?.serie ?? []).map((s) => ({
    etiqueta: s.dia.slice(5).split('-').reverse().join('/'),
    valor: Math.round(s.km),
  }))
  const proximo = (eventos.datos ?? [])
    .filter((e) => e.published && e.starts_at && esProximo(e))
    .sort((a, b) => msEvento(a) - msEvento(b))[0]
  const topId = serie.datos?.rutas_top?.[0]?.id
  const ruta = (rutas.datos ?? []).find((r) => r.id === topId) ?? rutas.datos?.[0]

  return (
    <div className="adm-dom">
      <header className="adm-cab">
        <div>
          <p className="adm-kicker">{hoy} · Loja</p>
          <h1 className="adm-h1">
            {saludo()}, {nombre}
          </h1>
        </div>
      </header>
      <ErrorCarga mensaje={m.error} />

      {activas[0] && (
        <Link
          to={href('en-vivo', { sos: activas[0].id })}
          className="adm-alerta"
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

      <div className="adm-g2 adm-g-espejo">
        <section
          className="adm-card adm-hero adm-cut adm-hero-casos"
          aria-label="Casos por revisar"
        >
          {altas > 0 && (
            <Link
              to={href('moderacion', { prioridad: 'alta' })}
              className="adm-chip c-pri adm-clic"
              style={{ alignSelf: 'flex-start' }}
            >
              {altas} de prioridad alta
            </Link>
          )}
          <h2 className="adm-disp" style={{ fontSize: 'clamp(32px, 3.4vw, 44px)' }}>
            {total > 0 ? (
              <>
                Tienes {entero(total)} {total === 1 ? 'caso' : 'casos'}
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
          <p className="adm-t2" style={{ fontSize: 14, maxWidth: 520, lineHeight: 1.55 }}>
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
          <div className="adm-fila adm-envuelve" style={{ marginTop: 'auto', gap: 10 }}>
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
            <Link to={href('moderacion')} className="adm-btn adm-b-sec" style={{ height: 44 }}>
              Ver la cola
            </Link>
          </div>
        </section>

        <section className="adm-card adm-pad adm-ahora" aria-label="Loja ahora">
          <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
            <h2 className="adm-h2">Loja ahora</h2>
            <Link to={href('en-vivo')} className="adm-link">
              Abrir mapa <Flecha tam={14} />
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
      </div>

      <div className="adm-kpis" data-testid="kpis">
        <Kpi
          etiqueta="Usuarios"
          valor={d ? entero(d.usuarios) : '-'}
          nota={d ? '+' + entero(d.usuarios_7d) + ' en 7 días' : ''}
          a={href('usuarios')}
        />
        <Kpi
          etiqueta="Carreras 7 días"
          valor={d ? entero(d.carreras_7d) : '-'}
          nota={d ? entero(Math.round(d.carreras_7d / 7)) + ' por día' : ''}
          a={href('estadisticas', { rango: 7 })}
        />
        <Kpi
          etiqueta="Eventos próximos"
          valor={d ? entero(d.eventos_proximos) : '-'}
          nota="Publicados"
          tono="pri"
          a={href('eventos')}
        />
        <Kpi
          etiqueta="Clubes"
          valor={d ? entero(d.clubes) : '-'}
          nota={d ? entero(d.rutas) + ' rutas' : ''}
          a={href('clubes')}
        />
      </div>

      <div className="adm-g2 adm-g-espejo-3">
        <section className="adm-card adm-pad adm-col" aria-label="Requiere atención">
          <div className="adm-seccion-t">
            <h2 className="adm-h2">Requiere atención</h2>
            <Link to={href('moderacion')} className="adm-link">
              Ver todo <Flecha tam={14} />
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

        <section className="adm-card adm-pad adm-col" aria-label="Kilómetros por día">
          <Link
            to={href('estadisticas')}
            className="adm-seccion-t"
            style={{ color: 'inherit', textDecoration: 'none' }}
            data-testid="km-a-estadisticas"
          >
            <h2 className="adm-h2">Kilómetros por día</h2>
            <span className="adm-t3 adm-fila" style={{ fontSize: 12, gap: 4 }}>
              14 días <Flecha tam={14} />
            </span>
          </Link>
          <p style={{ margin: '0 0 8px' }}>
            <span className="adm-num" style={{ fontSize: 28 }}>
              {d ? decimal1(d.km_7d) : '-'}
            </span>
            <span className="adm-t2" style={{ fontSize: 12 }}>
              {' '}
              km en 7 días
            </span>
          </p>
          {kmDia.length > 0 ? (
            <BarrasDia datos={kmDia} alto={120} unidad=" km" llenar testId="km-dia" />
          ) : (
            <Vacio
              titulo={serie.error ? 'No se pudo leer la serie' : 'Sin datos de los últimos días'}
            />
          )}
        </section>

        <section className="adm-card adm-pad adm-col" aria-label="Comunidad">
          <div className="adm-seccion-t">
            <h2 className="adm-h2">En la comunidad</h2>
          </div>
          {proximo && (
            <Link to={href('eventos', { evento: proximo.id })} className="adm-mini-fila">
              <FechaCaja iso={proximo.starts_at} chica />
              <span style={{ minWidth: 0 }}>
                <span className="adm-lbl">Próximo evento</span>
                <b className="adm-ell" style={{ display: 'block' }}>
                  {proximo.title}
                </b>
                <span className="adm-t3" style={{ fontSize: 12 }}>
                  {fechaEvento(proximo.starts_at)}
                </span>
              </span>
            </Link>
          )}
          {ruta && (
            <Link to={href('rutas', { ruta: ruta.id })} className="adm-mini-fila">
              <span className="adm-mini-trazo">
                <MiniMapa
                  puntos={ruta.path}
                  ancho={64}
                  alto={44}
                  etiqueta={'Trazado de ' + ruta.name}
                />
              </span>
              <span style={{ minWidth: 0 }}>
                <span className="adm-lbl">Ruta más corrida</span>
                <b className="adm-ell" style={{ display: 'block' }}>
                  {ruta.name}
                </b>
                <span className="adm-t3" style={{ fontSize: 12 }}>
                  {decimal1(ruta.distance_km)} km
                </span>
              </span>
            </Link>
          )}
          <Link
            to={href('estadisticas#ecu911')}
            className="adm-mini-fila"
            aria-label="Importación ECU 911"
            role="link"
          >
            <span className="adm-mini-foto adm-mini-ico c-ok">
              <Icono nombre="database" tam={18} />
            </span>
            <span style={{ minWidth: 0 }}>
              <span className="adm-lbl">Datos ECU 911</span>
              <b style={{ display: 'block' }}>
                {ultimo ? entero(ultimo.agrupaciones) + ' agrupaciones' : 'Sin cargas'}
              </b>
              <span className="adm-t3" style={{ fontSize: 12 }}>
                {ultimo
                  ? 'Al día · ' + MESES[ultimo.mes] + ' ' + ultimo.anio
                  : (ecu.error ?? 'Aún sin datos')}
              </span>
            </span>
            {ultimo && <Chip tono="ok">Al día</Chip>}
          </Link>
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
