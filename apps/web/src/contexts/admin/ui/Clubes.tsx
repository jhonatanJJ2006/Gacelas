import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Boton,
  Cabecera,
  Confirmar,
  ErrorCarga,
  FotoAvatar,
  Kpi,
  PanelLateral,
  PilaAvatares,
  Seccion,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  iniciales,
  useAncho,
  useCarga,
} from './kit'
import { Dato, FechaCaja, esProximo, fechaEvento, urlImagen } from './contenido'
import { FichaPanel, type Seleccion } from './Fichas'
import { EditorClub } from './editores'
import { CargandoLista, Paginador, useDeshacer, usePagina } from './crud'
import { clicTeclado } from './teclado'
import type { ClubAdmin, EventoAdmin, FichaClub, FuenteAdmin } from './fuente'

const DIAS = ['', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const entrenan = (c: FichaClub) =>
  (c.training_days ?? []).length
    ? (c.training_days ?? []).map((d) => DIAS[d] ?? d).join(', ') +
      (c.training_time ? ' · ' + String(c.training_time).slice(0, 5) : '')
    : 'Sin horario'

/**
 * Clubes: portadas y logos reales de cada club, cifras de la comunidad y la ficha del club
 * elegido con sus miembros, sus proximos eventos y lo ultimo que publicaron.
 */
export function Clubes({ f }: { f: FuenteAdmin }) {
  const ancho = useAncho()
  const clubes = useCarga<ClubAdmin[]>(() => f.clubes(), [f])
  const eventos = useCarga<EventoAdmin[]>(() => f.eventos(), [f])
  // Fichas de los clubes (portada, logo, miembros, km). Se piden juntas al cargar la lista.
  const fichas = useCarga(async () => {
    const lista = await f.clubes()
    const todas = await Promise.all(
      lista.slice(0, 24).map((c) => f.clubFicha(c.id).catch(() => null))
    )
    return new Map(todas.flatMap((x) => (x ? [[x.id, x] as const] : [])))
  }, [f])
  const [q, setQ] = useState('')
  const [elegido, setElegido] = useParamUrl('club')
  const [abierto, setAbierto] = useState(Boolean(elegido))
  const [borrar, setBorrar] = useState<ClubAdmin | null>(null)
  const [sel, setSel] = useState<Seleccion>(null)
  const [editando, setEditando] = useState<Partial<ClubAdmin> | null>(null)
  const [verArchivados, setVerArchivados] = useState(false)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const borrado = useDeshacer(clubes.recargar)
  const archivar = (c: ClubAdmin) => {
    setErrorAccion(null)
    void f
      .archivarClub(c.id, !c.hidden_at)
      .then(clubes.recargar, (x: Error) => setErrorAccion('No se pudo archivar: ' + x.message))
  }
  const todos = (clubes.datos ?? []).filter((c) => c.id !== borrado.oculto)
  const archivados = todos.filter((c) => c.hidden_at).length
  const lista = todos
    .filter((c) => (verArchivados ? Boolean(c.hidden_at) : true))
    .filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))
  const pag = usePagina(lista, 12, [q, verArchivados])
  const actual = todos.find((c) => c.id === elegido) ?? (ancho ? (lista[0] ?? null) : null) ?? null
  const verFicha = actual != null && (ancho || abierto)
  const mapa = fichas.datos
  const miembros = mapa
    ? [...mapa.values()].reduce((a, c) => a + Number(c.members_count || 0), 0)
    : null
  const km = mapa ? [...mapa.values()].reduce((a, c) => a + Number(c.km_4sem || 0), 0) : null
  const delClub = useMemo(
    () => (eventos.datos ?? []).filter((e) => e.club_id && esProximo(e)),
    [eventos.datos]
  )

  return (
    <div className="adm-dom">
      <Cabecera
        kicker="Comunidad · Loja"
        extra={
          <>
            <input
              aria-label="Buscar clubes"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar club"
              className="adm-input adm-buscar"
            />
            <button
              type="button"
              className="adm-chip c-neu"
              aria-pressed={verArchivados}
              onClick={() => setVerArchivados(!verArchivados)}
            >
              Archivados {archivados > 0 ? '(' + entero(archivados) + ')' : ''}
            </button>
            <Boton tipo="pri" onClick={() => setEditando({ name: '', city: 'Loja' })}>
              Crear club
            </Boton>
          </>
        }
      >
        Clubes
      </Cabecera>
      <div className="adm-kpis" data-testid="contenido-kpis">
        <Kpi
          etiqueta="Clubes"
          valor={clubes.datos ? entero(todos.length) : '-'}
          nota="Grupos activos"
        />
        <Kpi
          etiqueta="Miembros"
          valor={miembros != null ? entero(miembros) : '-'}
          nota="Sumando todos los clubes"
          tono="pri"
        />
        <Kpi
          etiqueta="Km en 4 semanas"
          valor={km != null ? entero(Math.round(km)) : '-'}
          unidad="km"
          nota="Corridos por sus miembros"
          tono="ok"
        />
        <Kpi
          etiqueta="Eventos próximos"
          valor={eventos.datos ? entero(delClub.length) : '-'}
          nota="Organizados por clubes"
        />
      </div>
      <ErrorCarga mensaje={clubes.error} />
      {errorAccion && (
        <p role="alert" className="adm-campo-error adm-form-error">
          {errorAccion}
        </p>
      )}
      {!clubes.datos && !clubes.error ? (
        <CargandoLista etiqueta="Cargando clubes" />
      ) : clubes.datos?.length === 0 ? (
        <Vacio
          titulo="Aún no hay clubes"
          texto="Crea uno con Crear club o espera a que los corredores creen los suyos."
        />
      ) : (
        <div className="adm-maestro">
          <Seccion
            titulo="Clubes de Loja"
            extra={<span className="adm-t3">{entero(lista.length)} clubes</span>}
          >
            {lista.length === 0 ? (
              <Vacio titulo="Sin clubes" texto="Ningún club coincide con la búsqueda." />
            ) : (
              <div className="adm-rejilla" data-testid="clubes-lista">
                {pag.visibles.map((c) => (
                  <TarjetaClub
                    key={c.id}
                    c={c}
                    ficha={mapa?.get(c.id)}
                    elegido={actual?.id === c.id}
                    onClick={() => {
                      setElegido(c.id)
                      setAbierto(true)
                    }}
                  />
                ))}
              </div>
            )}
            <Paginador {...pag} nombre="clubes" />
          </Seccion>
          {actual && (
            <PanelLateral
              abierto={verFicha}
              anclado={ancho}
              titulo={actual.name}
              onCerrar={() => setAbierto(false)}
              testId="ficha-club"
            >
              <FichaClubCuerpo
                c={actual}
                ficha={mapa?.get(actual.id)}
                eventos={(eventos.datos ?? []).filter((e) => e.club_id === actual.id)}
                onPersona={(id) => setSel({ tipo: 'usuario', id })}
                onEvento={(id) => setSel({ tipo: 'evento', id })}
                onBorrar={() => setBorrar(actual)}
                onEditar={() => setEditando(actual)}
                onArchivar={() => archivar(actual)}
              />
            </PanelLateral>
          )}
        </div>
      )}
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
      <Confirmar
        abierto={borrar != null}
        titulo="¿Eliminar el club?"
        texto={
          'Se elimina ' +
          (borrar?.name ?? '') +
          ' con sus miembros y eventos. Tendrás unos segundos para deshacerlo; si solo quieres ocultarlo, archívalo.'
        }
        confirmar="Eliminar"
        onCerrar={() => setBorrar(null)}
        onConfirmar={() => {
          if (borrar) {
            const c = borrar
            if (elegido === c.id) setElegido(null)
            borrado.programar(c.id, 'Club eliminado: ' + c.name, () => f.borrarClub(c.id))
          }
          setBorrar(null)
        }}
      />
      {borrado.aviso}
      <EditorClub
        f={f}
        editando={editando}
        setEditando={setEditando}
        alGuardar={() => {
          setEditando(null)
          clubes.recargar()
          fichas.recargar()
        }}
      />
    </div>
  )
}

function Portada({ c, ficha, alto }: { c: ClubAdmin; ficha?: FichaClub; alto: number }) {
  const portada = urlImagen(ficha?.cover_path)
  const logo = urlImagen(ficha?.logo_path)
  return (
    <span className="adm-portada" style={{ height: alto }}>
      {portada ? (
        <img src={portada} alt="" loading="lazy" />
      ) : (
        <span className="adm-portada-vacia" />
      )}
      <span className="adm-portada-logo">
        {logo ? <img src={logo} alt="" loading="lazy" /> : iniciales(c.name)}
      </span>
    </span>
  )
}

function TarjetaClub({
  c,
  ficha,
  elegido,
  onClick,
}: {
  c: ClubAdmin
  ficha?: FichaClub
  elegido: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className="adm-card adm-clic adm-tarjeta"
      aria-pressed={elegido}
      onClick={onClick}
      data-testid={'club-' + c.id}
    >
      <Portada c={c} ficha={ficha} alto={110} />
      <span className="adm-tarjeta-cuerpo" style={{ paddingTop: 24 }}>
        <b className="adm-ell">
          {c.name}
          {c.hidden_at ? ' · Archivado' : ''}
        </b>
        <span className="adm-t2 adm-ell">{c.description || 'Sin descripción'}</span>
        <span className="adm-t3">
          {ficha
            ? entero(Number(ficha.members_count)) + ' miembros · ' + entrenan(ficha)
            : 'Cargando ficha'}
        </span>
      </span>
    </button>
  )
}

function FichaClubCuerpo({
  c,
  ficha,
  eventos,
  onPersona,
  onEvento,
  onBorrar,
  onEditar,
  onArchivar,
}: {
  c: ClubAdmin
  ficha?: FichaClub
  eventos: EventoAdmin[]
  onPersona: (id: string) => void
  onEvento: (id: string) => void
  onBorrar: () => void
  onEditar: () => void
  onArchivar: () => void
}) {
  const { href } = useEnlaces()
  const proximos = eventos.filter((e) => esProximo(e))
  return (
    <div className="adm-ficha">
      <Portada c={c} ficha={ficha} alto={150} />
      {c.hidden_at && (
        <p className="adm-chip c-warn" style={{ marginTop: 10 }} data-testid="club-archivado">
          Archivado: no se ve en la app
        </p>
      )}
      <p className="adm-t2" style={{ fontSize: 14, lineHeight: 1.55, marginTop: 14 }}>
        {c.description || 'Sin descripción.'}
      </p>
      {ficha && (
        <div className="adm-ficha-datos">
          <Dato etiqueta="Miembros">{entero(Number(ficha.members_count))}</Dato>
          <Dato etiqueta="Km 4 semanas">{decimal1(Number(ficha.km_4sem))}</Dato>
          <Dato etiqueta="Entrenan">{entrenan(ficha)}</Dato>
          <Dato etiqueta="Punto de encuentro">{ficha.meeting_place || ficha.city || '-'}</Dato>
        </div>
      )}
      {ficha && ficha.miembros.length > 0 && (
        <div>
          <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <p className="adm-lbl">Miembros</p>
            <PilaAvatares personas={ficha.miembros.map((m) => ({ nombre: m.nombre }))} tam={26} />
          </div>
          <ul className="adm-lista">
            {ficha.miembros.slice(0, 4).map((m) => (
              <li
                key={m.id}
                className="adm-li-clic"
                aria-label={'Ver a ' + m.nombre}
                {...clicTeclado(() => onPersona(m.id))}
              >
                <FotoAvatar nombre={m.nombre} tam={30} />
                <span className="adm-grow" style={{ minWidth: 0 }}>
                  <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                    {m.nombre}
                  </b>
                  <span className="adm-t3" style={{ fontSize: 12 }}>
                    {m.role === 'owner'
                      ? 'Fundador'
                      : m.role === 'admin'
                        ? 'Administra'
                        : 'Miembro'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <p className="adm-lbl">Próximos eventos</p>
          <Link to={href('eventos')} className="adm-link">
            Ver eventos
          </Link>
        </div>
        {proximos.length === 0 ? (
          <p className="adm-t3" style={{ fontSize: 13 }}>
            Sin eventos próximos.
          </p>
        ) : (
          <ul className="adm-lista">
            {proximos.slice(0, 3).map((e) => (
              <li
                key={e.id}
                className="adm-li-clic"
                aria-label={'Ver ' + e.title}
                {...clicTeclado(() => onEvento(e.id))}
              >
                <FechaCaja iso={e.starts_at} chica />
                <span className="adm-grow" style={{ minWidth: 0 }}>
                  <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                    {e.title}
                  </b>
                  <span className="adm-t3" style={{ fontSize: 12 }}>
                    {fechaEvento(e.starts_at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {ficha && ficha.posts.length > 0 && (
        <div>
          <p className="adm-lbl" style={{ marginBottom: 6 }}>
            Lo último del club
          </p>
          {ficha.posts.slice(0, 2).map((p, i) => (
            <blockquote key={i} className="adm-resena">
              <p>{p.body}</p>
              <cite className="adm-t3">
                {p.autor} · {haceCuanto(p.fecha)}
              </cite>
            </blockquote>
          ))}
        </div>
      )}
      <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
        <Boton chico onClick={onEditar} testId="editar-club">
          Editar
        </Boton>
        <Boton chico tipo="gho" onClick={onArchivar} testId="archivar-club">
          {c.hidden_at ? 'Reactivar' : 'Archivar'}
        </Boton>
        <Boton chico tipo="bad" aria={'Eliminar ' + c.id} onClick={onBorrar}>
          Eliminar club
        </Boton>
      </div>
    </div>
  )
}
