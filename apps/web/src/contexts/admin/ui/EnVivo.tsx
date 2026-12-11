import { useState } from 'react'
import { nombreTipo } from '../../seguridad'
import { MapaAdmin, MapaPunto } from './MapaAdmin'
import type { CapaMapa } from './MapaEscenario'
import { useParamUrl } from './enlaces'
import {
  Cabecera,
  Chip,
  ErrorCarga,
  FotoAvatar,
  Icono,
  Kpi,
  PanelLateral,
  Vacio,
  entero,
  haceCuanto,
  useCarga,
} from './kit'
import { FichaPanel, type Seleccion } from './Fichas'
import { clicTeclado } from './teclado'
import { urlImagen } from './contenido'
import type { AlertaSos, FuenteAdmin } from './fuente'

type Lista = 'sos' | 'corredores' | 'incidentes'

const coord = (lat: number, lng: number) => lat.toFixed(4) + ', ' + lng.toFixed(4)
const hora = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('es-EC', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-'

/**
 * SOS y en vivo: el mapa real de Loja (el del login) con quien comparte su posicion, los
 * incidentes sin verificar y los SOS activos. Las tres cifras resaltan una capa; a la derecha,
 * una lista a la vez (SOS, corredores o incidentes) para no amontonar.
 */
export function EnVivo({ f }: { f: FuenteAdmin }) {
  const vivo = useCarga(() => f.enVivo(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const [capaUrl, setCapaUrl] = useParamUrl('capa')
  const [sosUrl, setSosUrl] = useParamUrl('sos')
  const capa: CapaMapa | null =
    capaUrl === 'corredores' || capaUrl === 'incidentes' || capaUrl === 'sos' ? capaUrl : null
  const [lista, setLista] = useState<Lista | null>(capa)
  const [sel, setSel] = useState<Seleccion>(null)
  const alertas = sos.datos ?? []
  const activas = alertas.filter((a) => a.activa)
  const corredores = vivo.datos?.corredores ?? []
  const incidentes = vivo.datos?.incidentes ?? []
  const vista: Lista = lista ?? (activas.length > 0 ? 'sos' : 'corredores')
  const elegida = alertas.find((a) => a.id === sosUrl) ?? null
  const alternar = (c: CapaMapa) => {
    setCapaUrl(capa === c ? null : c)
    setLista(c)
  }
  const verIncidente = (i: (typeof incidentes)[number], k: number) =>
    setSel({
      tipo: 'incidente',
      id: i.id ?? String(k),
      tipoId: i.tipo,
      estado: i.estado,
      ocurridoMs: i.ocurridoMs,
      foto: i.foto,
    })

  return (
    <div className="adm-dom">
      <Cabecera
        kicker="Seguridad · Loja"
        extra={
          <Chip tono={vivo.datos ? 'ok' : 'neu'}>{vivo.datos ? 'En vivo' : 'Sin fuente'}</Chip>
        }
      >
        SOS y en vivo
      </Cabecera>
      <ErrorCarga mensaje={vivo.error ?? sos.error} />
      <div className="adm-kpis" data-testid="escenario-cifras">
        <Kpi
          etiqueta="Corriendo"
          valor={vivo.datos ? entero(corredores.length) : '-'}
          nota="Comparten su ubicación ahora"
          tono="ok"
          activo={capa === 'corredores'}
          onClick={() => alternar('corredores')}
        />
        <Kpi
          etiqueta="Incidentes"
          valor={vivo.datos ? entero(incidentes.length) : '-'}
          nota="Reportados y sin verificar"
          tono="warn"
          activo={capa === 'incidentes'}
          onClick={() => alternar('incidentes')}
        />
        <Kpi
          etiqueta="SOS 24 h"
          valor={sos.datos ? entero(alertas.length) : '-'}
          nota={
            sos.datos ? entero(activas.length) + ' activo' + (activas.length === 1 ? '' : 's') : ''
          }
          tono={activas.length > 0 ? 'bad' : undefined}
          activo={capa === 'sos'}
          onClick={() => alternar('sos')}
        />
      </div>
      {capa && vivo.datos && (
        <p className="adm-t2" style={{ fontSize: 13, marginTop: -8 }} data-testid="capa-mapa">
          {capa === 'corredores' &&
            entero(corredores.length) + ' corredores con la posición visible ahora.'}
          {capa === 'incidentes' &&
            entero(incidentes.length) + ' incidentes de corredores sin verificar.'}
          {capa === 'sos' &&
            entero(alertas.length) + ' alertas SOS en 24 h. Elige una para ver su detalle.'}
        </p>
      )}
      <div className="adm-vivo">
        <div className="adm-vivo-mapa">
          <MapaAdmin
            corredores={corredores}
            incidentes={incidentes}
            sos={activas.flatMap((a) =>
              a.lat != null && a.lng != null
                ? [{ id: a.id, lat: a.lat, lng: a.lng, titulo: a.nombre }]
                : []
            )}
            capa={capa}
            sosElegida={sosUrl}
            inclinado
            interactivo
            onSos={(id) => setSosUrl(id)}
            onCorredor={(p) => {
              const c = corredores.find((x) => x.lat === p.lat && x.lng === p.lng)
              if (c?.id) setSel({ tipo: 'usuario', id: c.id })
            }}
            onIncidente={(p) => {
              const k = incidentes.findIndex((x) => x.lat === p.lat && x.lng === p.lng)
              if (k >= 0) verIncidente(incidentes[k], k)
            }}
            etiqueta="Mapa de Loja con corredores en vivo, incidentes y SOS"
          />
          <span className="adm-mapa-chip" style={{ left: 14 }} data-testid="sos-chip">
            <Icono nombre="warning" tam={16} />
            {sos.datos ? 'SOS activos: ' + activas.length : 'SOS: sin lectura'}
          </span>
          <span className="adm-vivo-leyenda" aria-hidden>
            <i className="c-ok" /> Corredor <i className="c-warn" /> Incidente{' '}
            <i className="c-bad" /> SOS
          </span>
        </div>
        <aside className="adm-card adm-vivo-lado" aria-label="Detalle en vivo">
          <div className="adm-subnav" role="tablist" aria-label="Lista en vivo">
            {(
              [
                ['sos', 'SOS', alertas.length],
                ['corredores', 'Corredores', corredores.length],
                ['incidentes', 'Incidentes', incidentes.length],
              ] as [Lista, string, number][]
            ).map(([k, t, n]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={vista === k}
                onClick={() => setLista(k)}
              >
                {t}
                <span className="adm-subnav-n">{entero(n)}</span>
              </button>
            ))}
          </div>
          {vista === 'sos' &&
            (alertas.length === 0 ? (
              <Vacio titulo="Sin SOS en 24 horas" texto={sos.error ?? 'Nadie pidió ayuda.'} />
            ) : (
              <ul className="adm-lista" data-testid="lista-sos">
                {alertas.map((a) => (
                  <li
                    key={a.id}
                    className="adm-li-clic"
                    aria-current={sosUrl === a.id}
                    aria-label={'Ver detalle del SOS de ' + a.nombre}
                    data-testid="fila-sos"
                    {...clicTeclado(() => setSosUrl(sosUrl === a.id ? null : a.id))}
                  >
                    <FotoAvatar nombre={a.nombre} tam={36} tono={a.activa ? 'bad' : 'neu'} />
                    <span className="adm-grow" style={{ minWidth: 0 }}>
                      <b style={{ display: 'block', fontSize: 14 }}>{a.nombre}</b>
                      <span className="adm-t2" style={{ fontSize: 12 }}>
                        {a.activa
                          ? 'Activa · ' + haceCuanto(a.started_at)
                          : 'Cerrada ' + haceCuanto(a.ended_at ?? a.started_at)}
                      </span>
                    </span>
                    <Chip tono={a.activa ? 'bad' : undefined}>
                      {a.activa ? 'Activa' : 'Cerrada'}
                    </Chip>
                  </li>
                ))}
              </ul>
            ))}
          {vista === 'corredores' &&
            (corredores.length === 0 ? (
              <Vacio titulo="Nadie corriendo" texto="Nadie comparte su ubicación ahora." />
            ) : (
              <ul className="adm-lista" data-testid="lista-corredores">
                {corredores.map((c, k) => {
                  const nombre = c.nombre && c.nombre !== 'Corredor' ? c.nombre : 'Corredor anónimo'
                  return (
                    <li
                      key={c.id ?? k}
                      className={c.id ? 'adm-li-clic' : undefined}
                      {...(c.id ? clicTeclado(() => setSel({ tipo: 'usuario', id: c.id! })) : {})}
                    >
                      <FotoAvatar nombre={nombre} url={c.avatarUrl} tam={34} tono="ok" />
                      <span className="adm-grow" style={{ minWidth: 0 }}>
                        <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                          {nombre}
                        </b>
                        <span className="adm-t3" style={{ fontSize: 12 }}>
                          {coord(c.lat, c.lng)}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            ))}
          {vista === 'incidentes' &&
            (incidentes.length === 0 ? (
              <Vacio titulo="Sin incidentes" texto="No hay reportes pendientes." />
            ) : (
              <ul className="adm-lista" data-testid="lista-incidentes">
                {incidentes.map((i, k) => {
                  const foto = urlImagen(i.foto)
                  return (
                    <li
                      key={i.id ?? k}
                      className="adm-li-clic"
                      {...clicTeclado(() => verIncidente(i, k))}
                    >
                      {foto ? (
                        <img src={foto} alt="" className="adm-mini-foto" loading="lazy" />
                      ) : (
                        <span className="adm-mini-foto adm-mini-ico c-warn">
                          <Icono nombre="report" tam={18} />
                        </span>
                      )}
                      <span className="adm-grow" style={{ minWidth: 0 }}>
                        <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                          {nombreTipo(i.tipo ?? '')}
                        </b>
                        <span className="adm-t3" style={{ fontSize: 12 }}>
                          {i.ocurridoMs ? haceCuanto(i.ocurridoMs) : 'Sin hora'}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            ))}
          <p className="adm-t3 adm-nota">
            Solo aparece quien comparte su ubicación. La posición de un SOS se oculta al cerrarse.
          </p>
        </aside>
      </div>
      {elegida && (
        <PanelLateral
          abierto
          titulo={elegida.nombre}
          onCerrar={() => setSosUrl(null)}
          testId="detalle-sos"
        >
          <DetalleSos a={elegida} />
        </PanelLateral>
      )}
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
    </div>
  )
}

function DetalleSos({ a }: { a: AlertaSos }) {
  return (
    <div className="adm-ficha">
      <p style={{ fontWeight: 700 }}>SOS de {a.nombre}</p>
      {a.activa && a.lat != null && a.lng != null && (
        <MapaPunto lat={a.lat} lng={a.lng} etiqueta={'SOS de ' + a.nombre} alto={220} />
      )}
      <div className="adm-ficha-datos">
        <div>
          <p className="adm-lbl">Estado</p>
          <p>{a.activa ? 'Activa' : 'Cerrada'}</p>
        </div>
        <div>
          <p className="adm-lbl">Inicio</p>
          <p>{hora(a.started_at)}</p>
        </div>
        <div>
          <p className="adm-lbl">{a.activa ? 'Última señal' : 'Cierre'}</p>
          <p>
            {a.activa
              ? a.last_at
                ? haceCuanto(a.last_at)
                : '-'
              : hora(a.ended_at ?? a.started_at)}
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
      <p className="adm-t3" style={{ fontSize: 12 }}>
        {entero(a.puntos)} {a.puntos === 1 ? 'posición enviada' : 'posiciones enviadas'} durante la
        alerta.
      </p>
    </div>
  )
}
