import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapaTrazo } from './MapaAdmin'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Boton,
  Cabecera,
  Chip,
  Confirmar,
  ErrorCarga,
  FotoAvatar,
  Icono,
  iniciales,
  useCargaImagen,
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
import { EditorEvento } from './editores'
import { CargandoLista, Paginador, useDeshacer, usePagina } from './crud'
import {
  Dato,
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
  const [clubSel, setClubSel] = useState<string | null>(null)
  const [buscarUrl, setBuscarUrl] = useParamUrl('buscar')
  const q = buscarUrl ?? ''
  const [, setVista] = useParamUrl('vista')
  const pagos = useCarga(() => f.comprobantes('pendiente'), [f])
  const [borrar, setBorrar] = useState<EventoAdmin | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const borrado = useDeshacer(eventos.recargar)
  const inscritos = useMemo(
    () => new Map((inscritosRango.datos?.eventos_top ?? []).map((e) => [e.id, e.inscritos])),
    [inscritosRango.datos]
  )
  const todos = ordenarEventos((eventos.datos ?? []).filter((e) => e.id !== borrado.oculto))
  const porEstado = todos.filter((e) => cumple(e, filtro))
  const norm = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const lista = (
    clubSel ? porEstado.filter((e) => (e.club_id ?? 'sin') === clubSel) : porEstado
  ).filter((e) => !q.trim() || norm(e.title + ' ' + e.location).includes(norm(q.trim())))
  const pag = usePagina(lista, 12, [filtro, clubSel, q])
  const cuenta = (k: Filtro) => todos.filter((e) => cumple(e, k)).length
  const proximos = todos.filter((e) => cumple(e, 'proximos'))
  const inscritosProx = proximos.reduce((a, e) => a + (inscritos.get(e.id) ?? 0), 0)
  const actual = todos.find((e) => e.id === elegido) ?? (ancho ? (lista[0] ?? null) : null) ?? null
  const verFicha = actual != null && (ancho || abierto)
  const nombreClub = (id?: string | null) => (clubes.datos ?? []).find((c) => c.id === id)?.name
  const poner = (k: Filtro) => setFiltroUrl(k === 'todos' ? null : k)
  const historias = useMemo(() => {
    const m = new Map<string, { id: string; nombre: string; n: number }>()
    for (const e of todos) {
      const id = e.club_id ?? 'sin'
      const nombre = nombreClub(e.club_id) ?? 'Runcity'
      const h = m.get(id)
      m.set(id, { id, nombre, n: (h?.n ?? 0) + 1 })
    }
    return [...m.values()]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventos.datos, clubes.datos])

  return (
    <div className="adm-dom">
      <Cabecera
        kicker="Comunidad · Loja"
        extra={
          <>
            <input
              aria-label="Buscar eventos"
              value={q}
              onChange={(e) => setBuscarUrl(e.target.value || null)}
              placeholder="Buscar evento o lugar"
              className="adm-input adm-buscar"
            />
            <Boton onClick={() => setVista('pagos')} testId="ir-pagos">
              {'Pagos' + (pagos.datos?.length ? ' · ' + pagos.datos.length + ' por revisar' : '')}
            </Boton>
            <Boton
              tipo="pri"
              onClick={() => setEditando({ title: '', published: false, distance_km: 0 })}
            >
              Crear evento
            </Boton>
          </>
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
      {errorAccion && (
        <p role="alert" className="adm-campo-error adm-form-error">
          {errorAccion}
        </p>
      )}

      {historias.length > 0 && (
        <div
          className="adm-historias"
          role="group"
          aria-label="Eventos por club"
          data-testid="historias-clubes"
        >
          <button
            type="button"
            className="adm-historia"
            aria-pressed={clubSel == null}
            onClick={() => setClubSel(null)}
          >
            <span className="adm-historia-aro">
              <span className="adm-historia-in todos">{entero(todos.length)}</span>
            </span>
            <span className="adm-historia-n">Todos</span>
          </button>
          {historias.map((h) => (
            <button
              key={h.id}
              type="button"
              className="adm-historia"
              aria-pressed={clubSel === h.id}
              onClick={() => setClubSel(clubSel === h.id ? null : h.id)}
            >
              <span className="adm-historia-aro">
                <span className="adm-historia-in">{iniciales(h.nombre)}</span>
              </span>
              <span className="adm-historia-n">{h.nombre}</span>
            </button>
          ))}
        </div>
      )}
      {!eventos.datos && !eventos.error ? (
        <CargandoLista etiqueta="Cargando eventos" />
      ) : eventos.datos?.length === 0 ? (
        <Vacio titulo="Aún no hay eventos" texto="Crea el primero con el botón Crear evento." />
      ) : (
        <div className="adm-maestro">
          <Seccion
            titulo={TITULOS[filtro]}
            extra={<span className="adm-t3">{entero(lista.length)} eventos</span>}
          >
            {lista.length === 0 ? (
              <Vacio
                titulo={q ? 'Ningún evento coincide' : 'Ningún evento en este filtro'}
                texto={q ? 'Prueba con otro nombre o lugar.' : 'Elige otra cifra arriba.'}
              />
            ) : (
              <ul className="adm-eventos" data-testid="eventos-lista">
                {pag.visibles.map((e) => (
                  <li key={e.id}>
                    <FlyerEvento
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
            <Paginador {...pag} nombre="eventos" />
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
                onBorrar={() => setBorrar(actual)}
                onPublicar={() => {
                  setErrorAccion(null)
                  void f
                    .guardarEvento({ ...actual, published: !actual.published })
                    .then(eventos.recargar, (x: Error) =>
                      setErrorAccion('No se pudo cambiar la publicación: ' + x.message)
                    )
                }}
                onPersona={(id) => setPersona({ tipo: 'usuario', id })}
              />
            </PanelLateral>
          )}
        </div>
      )}
      <FichaPanel f={f} seleccion={persona} onCerrar={() => setPersona(null)} />
      <Confirmar
        abierto={borrar != null}
        titulo="¿Eliminar el evento?"
        texto={
          'Se elimina ' +
          (borrar?.title ?? '') +
          ' con sus inscripciones. Tendrás unos segundos para deshacerlo; si solo quieres ocultarlo, despublícalo.'
        }
        confirmar="Eliminar"
        onCerrar={() => setBorrar(null)}
        onConfirmar={() => {
          if (borrar) {
            const e = borrar
            if (elegido === e.id) setElegido(null)
            borrado.programar(e.id, 'Evento eliminado: ' + e.title, () => f.borrarEvento(e.id))
          }
          setBorrar(null)
        }}
      />
      {borrado.aviso}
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

const DIAS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

/** "DOM, 20 DIC 2026" como en los flyers del grupo. */
function fechaFlyer(iso: string | null) {
  if (!iso) return 'Fecha por confirmar'
  const d = new Date(iso)
  return DIAS[d.getDay()] + ', ' + d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear()
}

/** "07H30". */
function horaFlyer(iso: string | null) {
  if (!iso) return '--H--'
  const d = new Date(iso)
  return String(d.getHours()).padStart(2, '0') + 'H' + String(d.getMinutes()).padStart(2, '0')
}

function partirTitulo(titulo: string) {
  const palabras = titulo.trim().split(/\s+/)
  if (palabras.length > 1 && /^(carrera|trail|reto|nocturna|media|marat[oó]n)$/i.test(palabras[0]))
    return { arriba: palabras[0], nombre: palabras.slice(1).join(' ') }
  return { arriba: 'Evento', nombre: titulo }
}

function FlyerEvento({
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
  const { arriba, nombre } = partirTitulo(e.title)
  const portada = useCargaImagen(e.cover_url)
  return (
    <button
      type="button"
      className={
        'adm-flyer ' +
        (portada.estado === 'sin' || portada.estado === 'error' ? 'sin-foto' : 'con-foto')
      }
      data-portada={portada.estado}
      aria-pressed={elegido}
      onClick={onClick}
      data-testid="tarjeta-evento"
    >
      {e.cover_url && portada.estado !== 'error' && (
        <>
          {portada.estado === 'cargando' && (
            <span
              className="adm-skeleton adm-flyer-skeleton"
              data-testid="flyer-skeleton"
              aria-hidden
            />
          )}
          <img
            ref={portada.ref}
            src={e.cover_url}
            alt=""
            loading="lazy"
            className="adm-flyer-img"
            data-listo={portada.estado === 'listo'}
            onLoad={portada.onLoad}
            onError={portada.onError}
          />
          <span className="adm-flyer-velo" aria-hidden />
        </>
      )}
      <span className="adm-flyer-estela a" aria-hidden />
      <span className="adm-flyer-estela b" aria-hidden />
      <span className="adm-flyer-marca">Runcity</span>
      <span className="adm-flyer-estado">
        {e.is_official && <Chip tono="ok">Gacelas oficial</Chip>}
        {!e.published ? (
          <Chip tono="warn">Borrador</Chip>
        ) : pasado ? (
          <Chip>Finalizado</Chip>
        ) : (
          <Chip tono="ok">Publicado</Chip>
        )}
      </span>
      <span className="adm-flyer-cuerpo">
        <span className="adm-flyer-arriba">{arriba}</span>
        <span className="adm-flyer-titulo adm-disp">{nombre}</span>
        <span className="adm-flyer-cuando">
          <span className="adm-flyer-fecha">
            <Icono nombre="calendar_month" tam={20} />
            {fechaFlyer(e.starts_at)}
          </span>
          <span className="adm-flyer-hora adm-disp">{horaFlyer(e.starts_at)}</span>
        </span>
        <span className="adm-flyer-lugar">
          <Icono nombre="location_on" tam={18} />
          {e.location || 'Lugar por confirmar'}
        </span>
        <span className="adm-flyer-mini">
          <span>
            <small>Distancia</small>
            <b className="adm-num">{decimal1(e.distance_km)} km</b>
          </span>
          <span>
            <small>Inscritos</small>
            <b className="adm-num">{inscritos != null ? entero(inscritos) : '-'}</b>
          </span>
        </span>
        {club && <span className="adm-flyer-club">Organiza {club}</span>}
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
  onBorrar,
  onPublicar,
  onPersona,
}: {
  f: FuenteAdmin
  e: EventoAdmin
  club?: string
  inscritos?: number
  onEditar: () => void
  onBorrar: () => void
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
        <Boton
          chico
          tipo="bad"
          aria={'Eliminar ' + e.title}
          onClick={onBorrar}
          testId="eliminar-evento"
        >
          Eliminar
        </Boton>
      </div>
    </div>
  )
}
