import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapaTrazo } from './MapaAdmin'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Boton,
  Cabecera,
  Chip,
  ErrorCarga,
  FotoAvatar,
  Kpi,
  PanelLateral,
  PilaAvatares,
  Seccion,
  Vacio,
  decimal1,
  entero,
  useAncho,
  useCarga,
} from './kit'
import {
  Dato,
  EditorEvento,
  FechaCaja,
  enDias,
  esProximo,
  fechaEvento,
  ordenarEventos,
  primeraMayuscula,
} from './contenido'
import { FichaPanel, type Seleccion } from './Fichas'
import { clicTeclado } from './teclado'
import type { ClubAdmin, EventoAdmin, FuenteAdmin, RutaAdmin } from './fuente'

type Filtro = 'proximos' | 'borradores' | 'finalizados' | 'todos'

const cumple = (e: EventoAdmin, f: Filtro, ahora = Date.now()) =>
  f === 'proximos'
    ? e.published && esProximo(e, ahora)
    : f === 'borradores'
      ? !e.published
      : f === 'finalizados'
        ? !esProximo(e, ahora)
        : true

const TITULOS: Record<Filtro, string> = {
  proximos: 'Próximos publicados',
  borradores: 'Borradores sin publicar',
  finalizados: 'Eventos finalizados',
  todos: 'Todos los eventos',
}

/**
 * Eventos: cuatro cifras que filtran, la lista por fecha y la ficha del evento elegido con su
 * punto de salida sobre el mapa (si tiene ruta), inscritos con su foto y el club que lo organiza.
 */
export function Eventos({ f }: { f: FuenteAdmin }) {
  const ancho = useAncho()
  const eventos = useCarga<EventoAdmin[]>(() => f.eventos(), [f])
  const clubes = useCarga<ClubAdmin[]>(() => f.clubes(), [f])
  const inscritosRango = useCarga(() => f.estadisticas(enDias(-365), enDias(365)), [f])
  const [filtroUrl, setFiltroUrl] = useParamUrl('filtro')
  const filtro: Filtro =
    filtroUrl === 'borradores' || filtroUrl === 'finalizados' || filtroUrl === 'todos'
      ? filtroUrl
      : filtroUrl === 'proximos'
        ? 'proximos'
        : 'todos'
  const [elegido, setElegido] = useParamUrl('evento')
  const [abierto, setAbierto] = useState(Boolean(elegido))
  const [editando, setEditando] = useState<Partial<EventoAdmin> | null>(null)
  const [persona, setPersona] = useState<Seleccion>(null)
  const inscritos = useMemo(
    () => new Map((inscritosRango.datos?.eventos_top ?? []).map((e) => [e.id, e.inscritos])),
    [inscritosRango.datos]
  )
  const todos = ordenarEventos(eventos.datos ?? [])
  const lista = todos.filter((e) => cumple(e, filtro))
  const cuenta = (k: Filtro) => todos.filter((e) => cumple(e, k)).length
  const proximos = todos.filter((e) => cumple(e, 'proximos'))
  const inscritosProx = proximos.reduce((a, e) => a + (inscritos.get(e.id) ?? 0), 0)
  const actual = todos.find((e) => e.id === elegido) ?? (ancho ? (lista[0] ?? null) : null) ?? null
  const verFicha = actual != null && (ancho || abierto)
  const nombreClub = (id?: string | null) => (clubes.datos ?? []).find((c) => c.id === id)?.name
  const poner = (k: Filtro) => setFiltroUrl(k === 'todos' ? null : k)

  return (
    <div className="adm-dom">
      <Cabecera
        kicker="Comunidad · Loja"
        extra={
          <Boton tipo="pri" onClick={() => setEditando({ title: '' })}>
            Crear evento
          </Boton>
        }
      >
        Eventos
      </Cabecera>

      <div className="adm-kpis" data-testid="contenido-kpis">
        <Kpi
          etiqueta="Próximos"
          valor={eventos.datos ? entero(proximos.length) : '-'}
          nota={inscritosRango.datos ? entero(inscritosProx) + ' inscritos' : 'Publicados'}
          tono="pri"
          activo={filtro === 'proximos'}
          onClick={() => poner('proximos')}
        />
        <Kpi
          etiqueta="Borradores"
          valor={eventos.datos ? entero(cuenta('borradores')) : '-'}
          nota="Aún no se ven en la app"
          tono={cuenta('borradores') > 0 ? 'warn' : undefined}
          activo={filtro === 'borradores'}
          onClick={() => poner('borradores')}
        />
        <Kpi
          etiqueta="Finalizados"
          valor={eventos.datos ? entero(cuenta('finalizados')) : '-'}
          nota="Con resultados e historial"
          activo={filtro === 'finalizados'}
          onClick={() => poner('finalizados')}
        />
        <Kpi
          etiqueta="Todos"
          valor={eventos.datos ? entero(todos.length) : '-'}
          nota="Del más cercano al más antiguo"
          activo={filtro === 'todos'}
          onClick={() => poner('todos')}
        />
      </div>

      <ErrorCarga mensaje={eventos.error} />
      {eventos.datos?.length === 0 ? (
        <Vacio titulo="Aún no hay eventos" texto="Crea el primero con el botón Crear evento." />
      ) : (
        <div className="adm-maestro">
          <Seccion
            titulo={TITULOS[filtro]}
            extra={<span className="adm-t3">{entero(lista.length)} eventos</span>}
          >
            {lista.length === 0 ? (
              <Vacio titulo="Ningún evento en este filtro" texto="Elige otra cifra arriba." />
            ) : (
              <ul className="adm-eventos" data-testid="eventos-lista">
                {lista.map((e) => (
                  <li key={e.id}>
                    <TarjetaEvento
                      e={e}
                      club={nombreClub(e.club_id)}
                      inscritos={inscritos.get(e.id)}
                      elegido={actual?.id === e.id}
                      onClick={() => {
                        setElegido(e.id)
                        setAbierto(true)
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Seccion>
          {actual && (
            <PanelLateral
              abierto={verFicha}
              anclado={ancho}
              titulo={actual.title}
              onCerrar={() => setAbierto(false)}
              testId="ficha-evento"
            >
              <FichaEventoCuerpo
                f={f}
                e={actual}
                club={nombreClub(actual.club_id)}
                inscritos={inscritos.get(actual.id)}
                onEditar={() => setEditando(actual)}
                onPublicar={() =>
                  void f
                    .guardarEvento({ ...actual, published: !actual.published })
                    .then(eventos.recargar)
                }
                onPersona={(id) => setPersona({ tipo: 'usuario', id })}
              />
            </PanelLateral>
          )}
        </div>
      )}
      <FichaPanel f={f} seleccion={persona} onCerrar={() => setPersona(null)} />
      <EditorEvento
        f={f}
        editando={editando}
        setEditando={setEditando}
        alGuardar={() => {
          setEditando(null)
          eventos.recargar()
        }}
      />
    </div>
  )
}

function TarjetaEvento({
  e,
  club,
  inscritos,
  elegido,
  onClick,
}: {
  e: EventoAdmin
  club?: string
  inscritos?: number
  elegido: boolean
  onClick: () => void
}) {
  const pasado = Boolean(e.starts_at) && !esProximo(e)
  return (
    <button
      type="button"
      className="adm-card adm-clic adm-evento"
      aria-pressed={elegido}
      onClick={onClick}
      data-testid="tarjeta-evento"
    >
      <FechaCaja iso={e.starts_at} />
      <span className="adm-grow" style={{ minWidth: 0 }}>
        <b className="adm-ell" style={{ display: 'block', fontSize: 15 }}>
          {e.title}
        </b>
        <span className="adm-t2 adm-ell" style={{ display: 'block', fontSize: 13 }}>
          {fechaEvento(e.starts_at)} · {e.location || 'Sin lugar'}
        </span>
        <span className="adm-t3" style={{ display: 'block', fontSize: 12, marginTop: 2 }}>
          {decimal1(e.distance_km)} km{club ? ' · ' + club : ''}
        </span>
      </span>
      <span className="adm-evento-lado">
        {!e.published ? (
          <Chip tono="warn">Borrador</Chip>
        ) : pasado ? (
          <Chip>Finalizado</Chip>
        ) : (
          <Chip tono="ok">Publicado</Chip>
        )}
        {inscritos != null && (
          <span className="adm-t2" style={{ fontSize: 12 }}>
            {entero(inscritos)} inscritos
          </span>
        )}
      </span>
    </button>
  )
}

function FichaEventoCuerpo({
  f,
  e,
  club,
  inscritos,
  onEditar,
  onPublicar,
  onPersona,
}: {
  f: FuenteAdmin
  e: EventoAdmin
  club?: string
  inscritos?: number
  onEditar: () => void
  onPublicar: () => void
  onPersona: (id: string) => void
}) {
  const { href } = useEnlaces()
  const ficha = useCarga(() => f.eventoFicha(e.id), [f, e.id])
  const rutas = useCarga<RutaAdmin[]>(() => f.rutas(), [f])
  const usuarios = useCarga(() => f.usuarios(), [f])
  const d = ficha.datos?.id === e.id ? ficha.datos : null
  const ruta = d?.route_id ? (rutas.datos ?? []).find((r) => r.id === d.route_id) : undefined
  const foto = (id: string) => (usuarios.datos ?? []).find((u) => u.id === id)?.avatar_url ?? null
  const pasado = Boolean(e.starts_at) && !esProximo(e)
  return (
    <div className="adm-ficha">
      <div className="adm-fila" style={{ alignItems: 'center', gap: 12 }}>
        <FechaCaja iso={e.starts_at} />
        <div className="adm-grow">
          <p style={{ fontWeight: 700 }}>{primeraMayuscula(fechaEvento(e.starts_at, true))}</p>
          <p className="adm-t2" style={{ fontSize: 13 }}>
            {e.location || 'Sin lugar'}
          </p>
        </div>
        {!e.published ? (
          <Chip tono="warn">Borrador</Chip>
        ) : pasado ? (
          <Chip>Finalizado</Chip>
        ) : (
          <Chip tono="ok">Publicado</Chip>
        )}
      </div>
      {ruta && ruta.path.length > 1 ? (
        <div>
          <MapaTrazo puntos={ruta.path} etiqueta={'Salida y recorrido de ' + e.title} alto={200} />
          <p className="adm-t3" style={{ fontSize: 12, marginTop: 6 }}>
            Salida en el punto verde. Recorrido: {ruta.name}.
          </p>
        </div>
      ) : (
        d && (
          <p className="adm-t3 adm-nota">
            Este evento no tiene una ruta asociada: el punto de salida es{' '}
            {e.location || 'por confirmar'}.
          </p>
        )
      )}
      <div className="adm-ficha-datos">
        <Dato etiqueta="Distancia">{decimal1(e.distance_km)} km</Dato>
        <Dato etiqueta="Inscritos">
          {inscritos != null ? entero(inscritos) : d ? entero(d.inscritos.length) : '-'}
          {d?.cupo ? ' de ' + entero(d.cupo) : ''}
        </Dato>
        <Dato etiqueta="Organiza">
          {club ? (
            <Link to={href('clubes', { club: e.club_id })} className="adm-link">
              {club}
            </Link>
          ) : (
            'Runcity'
          )}
        </Dato>
        <Dato etiqueta="Visible en la app">{e.published ? 'Sí' : 'No'}</Dato>
      </div>
      <div>
        <p className="adm-lbl" style={{ marginBottom: 4 }}>
          Descripción
        </p>
        <p className="adm-t2" style={{ fontSize: 13.5, lineHeight: 1.55 }}>
          {e.description || 'Sin descripción.'}
        </p>
      </div>
      {d && d.inscritos.length > 0 && (
        <div>
          <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <p className="adm-lbl">Inscritos</p>
            <PilaAvatares
              personas={d.inscritos.map((p) => ({ nombre: p.nombre, url: foto(p.id) }))}
              tam={26}
            />
          </div>
          <ul className="adm-lista">
            {d.inscritos.slice(0, 4).map((p) => (
              <li
                key={p.id}
                className="adm-li-clic"
                aria-label={'Ver a ' + p.nombre}
                {...clicTeclado(() => onPersona(p.id))}
              >
                <FotoAvatar nombre={p.nombre} url={foto(p.id)} tam={30} />
                <span className="adm-grow" style={{ minWidth: 0 }}>
                  <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                    {p.nombre}
                  </b>
                  <span className="adm-t3" style={{ fontSize: 12 }}>
                    {p.estado === 'waitlist' ? 'Lista de espera' : 'Confirmado'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {d && d.resultados.length > 0 && (
        <div>
          <p className="adm-lbl" style={{ marginBottom: 6 }}>
            Resultados
          </p>
          <ol className="adm-lista">
            {d.resultados.slice(0, 5).map((r, i) => (
              <li key={i}>
                <b style={{ width: 28 }}>{r.puesto ?? '-'}</b>
                <span className="adm-grow">{r.nombre}</span>
                {r.km != null && <span className="adm-t3">{decimal1(r.km)} km</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
        <Boton chico onClick={onEditar}>
          Editar
        </Boton>
        <Boton chico tipo={e.published ? 'sec' : 'pri'} onClick={onPublicar}>
          {e.published ? 'Despublicar' : 'Publicar'}
        </Boton>
      </div>
    </div>
  )
}
