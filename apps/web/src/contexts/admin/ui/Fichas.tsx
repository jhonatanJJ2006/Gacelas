import type { ReactNode } from 'react'
import { nombreTipo } from '../../seguridad'
import { MapaPunto, MapaTrazo } from './MapaAdmin'
import {
  Chip,
  ErrorCarga,
  PanelLateral,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
} from './kit'
import type {
  AlertaSos,
  FichaClub,
  FichaEvento,
  FichaRuta,
  FichaUsuario,
  FuenteAdmin,
  PublicacionAdmin,
  PuntoGeo,
  ReporteAdmin,
} from './fuente'
import { definicionTipo } from './fuente'
import { motivoDe } from './casos'

export type Seleccion =
  | { tipo: 'usuario'; id: string }
  | { tipo: 'ruta'; id: string }
  | { tipo: 'evento'; id: string }
  | { tipo: 'club'; id: string }
  | { tipo: 'caso'; reporte: ReporteAdmin }
  | { tipo: 'sos'; alerta: AlertaSos }
  | { tipo: 'publicacion'; post: PublicacionAdmin }
  | {
      tipo: 'incidente'
      id: string
      tipoId?: string
      estado?: string
      ocurridoMs?: number
      foto?: string | null
    }
  | null

const ritmo = (seg: number | null | undefined) => {
  if (!seg) return '-'
  const s = Math.round(seg)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function urlFoto(path: string | null | undefined) {
  return path && (path.startsWith('http') || path.startsWith('/')) ? path : ''
}

function Foto({ src, alt }: { src: string; alt: string }) {
  if (!src) return null
  return (
    <img
      src={src}
      alt={alt}
      style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 10, margin: '8px 0' }}
    />
  )
}

function Cifras({ celdas }: { celdas: [string, string][] }) {
  return (
    <div
      className="adm-tres"
      style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, margin: '12px 0' }}
    >
      {celdas.map(([v, e]) => (
        <div key={e} className="adm-stat" style={{ padding: '8px 10px' }}>
          <p className="adm-num" style={{ fontSize: 20 }}>
            {v}
          </p>
          <p className="adm-lbl">{e}</p>
        </div>
      ))}
    </div>
  )
}

function Trazo({ puntos, nombre }: { puntos: PuntoGeo[]; nombre: string }) {
  return <MapaTrazo puntos={puntos} etiqueta={`Trazado de ${nombre}`} />
}

function CuerpoUsuario({ u }: { u: FichaUsuario }) {
  return (
    <>
      <p className="adm-t2" style={{ fontSize: 13 }}>
        @{u.username}
        {u.location ? ` · ${u.location}` : ''}
      </p>
      {u.avatar_url && (
        <img
          src={u.avatar_url}
          alt=""
          className="adm-foto-av"
          style={{ width: 72, height: 72, margin: '10px 0' }}
        />
      )}
      {u.bio && <p style={{ fontSize: 14 }}>{u.bio}</p>}
      <Cifras
        celdas={[
          [u.racha ? String(u.racha.actual) : '-', 'Racha'],
          [decimal1(u.km), 'Km'],
          [entero(u.carreras), 'Carreras'],
        ]}
      />
      <p className="adm-t3" style={{ fontSize: 12 }}>
        Seguidores {entero(u.seguidores)} · siguiendo {entero(u.siguiendo)}
        {u.racha
          ? ` · mejor racha ${u.racha.mejor} · semana ${u.racha.carreras_semana}/${u.racha.meta}`
          : ''}
        {u.racha?.en_riesgo ? ' · se corta si hoy no corre' : ''}
      </p>
      {u.logros.length > 0 && (
        <div className="adm-fila adm-envuelve" style={{ marginTop: 8 }}>
          {u.logros.map((l) => (
            <Chip key={l.codigo} tono="pri">
              {l.titulo}
            </Chip>
          ))}
        </div>
      )}
      <h3 className="adm-h2" style={{ fontSize: 15, marginTop: 14 }}>
        Últimas carreras
      </h3>
      {u.carreras_recientes.length === 0 ? (
        <Vacio titulo="Sin carreras guardadas" />
      ) : (
        <ul className="adm-lista">
          {u.carreras_recientes.map((c) => (
            <li key={c.id}>
              <span className="adm-grow">
                <b style={{ fontSize: 13.5 }}>{c.titulo}</b>
                <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                  {decimal1(c.km)} km · {ritmo(c.ritmo_seg)} /km
                  {c.duracion_seg ? ` · ${Math.round(c.duracion_seg / 60)} min` : ''} ·{' '}
                  {haceCuanto(c.inicio)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {u.carreras_recientes[0] && (
        <Trazo puntos={u.carreras_recientes[0].puntos} nombre={u.carreras_recientes[0].titulo} />
      )}
      <h3 className="adm-h2" style={{ fontSize: 15, marginTop: 14 }}>
        Rutas
      </h3>
      {(u.rutas ?? []).length === 0 ? (
        <Vacio titulo="Sin rutas" texto="No hay recorridos asociados a una ruta." />
      ) : (
        <ul className="adm-lista">
          {(u.rutas ?? []).map((r) => (
            <li key={r.id}>
              <span>
                <b style={{ fontSize: 13.5 }}>{r.nombre}</b>
                <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                  {entero(r.veces)} veces{r.ultima ? ` · ${haceCuanto(r.ultima)}` : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <h3 className="adm-h2" style={{ fontSize: 15, marginTop: 14 }}>
        Eventos
      </h3>
      {(u.eventos ?? []).length === 0 ? (
        <Vacio titulo="Sin eventos" texto="No se inscribió a ningún evento." />
      ) : (
        <ul className="adm-lista">
          {(u.eventos ?? []).map((e) => (
            <li key={e.id}>
              <span>
                <b style={{ fontSize: 13.5 }}>{e.titulo}</b>
                <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                  {e.lugar || 'Sin lugar'}
                  {e.inicio ? ` · ${haceCuanto(e.inicio)}` : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function CuerpoRuta({ r, onPersona }: { r: FichaRuta; onPersona?: (id: string) => void }) {
  const foto = urlFoto(r.fotos[0]?.path)
  return (
    <>
      <p className="adm-t2" style={{ fontSize: 13 }}>
        {decimal1(Number(r.distance_km))} km · +{entero(Number(r.elevation_m))} m · {r.difficulty}
        {r.rating_avg != null
          ? ` · ${decimal1(Number(r.rating_avg))} (${entero(r.rating_count)})`
          : ''}
      </p>
      <Chip tono={r.is_official ? 'ok' : 'neu'}>{r.is_official ? 'Oficial' : 'Comunitaria'}</Chip>
      <Foto src={foto} alt={`Foto de ${r.name}`} />
      {!foto && (
        <p className="adm-t3" style={{ fontSize: 12 }}>
          Sin fotos en esta ruta.
        </p>
      )}
      <Trazo puntos={r.path} nombre={r.name} />
      {r.corredores.length > 0 && (
        <>
          <h3 className="adm-h2" style={{ fontSize: 15, marginTop: 12 }}>
            Quién la corrió
          </h3>
          <ul className="adm-lista">
            {r.corredores.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className="adm-fila-btn adm-grow"
                  onClick={() => onPersona?.(c.id)}
                >
                  <b style={{ fontSize: 13.5 }}>{c.nombre}</b>
                  <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                    {entero(c.veces)} veces · {haceCuanto(c.ultima)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {r.resenas.length > 0 && (
        <>
          <h3 className="adm-h2" style={{ fontSize: 15 }}>
            Reseñas
          </h3>
          <ul className="adm-lista">
            {r.resenas.map((x, i) => (
              <li key={i}>
                <span>
                  <b style={{ fontSize: 13.5 }}>
                    {x.nombre} · {x.rating}/5
                  </b>
                  <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                    {x.comment}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function CuerpoEvento({ e, onPersona }: { e: FichaEvento; onPersona?: (id: string) => void }) {
  return (
    <>
      <p className="adm-t2" style={{ fontSize: 13 }}>
        {e.location} · {decimal1(Number(e.distance_km))} km
        {e.cupo ? ` · cupo ${entero(e.cupo)}` : ''}
      </p>
      {e.description && <p style={{ fontSize: 14 }}>{e.description}</p>}
      <h3 className="adm-h2" style={{ fontSize: 15 }}>
        Inscritos ({e.inscritos.length})
      </h3>
      {e.inscritos.length === 0 ? (
        <Vacio titulo="Nadie inscrito" />
      ) : (
        <ul className="adm-lista">
          {e.inscritos.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="adm-fila-btn adm-grow"
                onClick={() => onPersona?.(p.id)}
              >
                <b style={{ fontSize: 13.5 }}>{p.nombre}</b>
                <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                  {p.estado === 'waitlist' ? 'Lista de espera' : 'Confirmado'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {e.resultados.length > 0 && (
        <>
          <h3 className="adm-h2" style={{ fontSize: 15 }}>
            Resultados
          </h3>
          <ul className="adm-lista">
            {e.resultados.map((r, i) => (
              <li key={i}>
                <b>
                  {r.puesto ?? '-'} · {r.nombre}
                </b>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function CuerpoClub({ c, onPersona }: { c: FichaClub; onPersona?: (id: string) => void }) {
  const dias = ['', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
  return (
    <>
      <p className="adm-t2" style={{ fontSize: 13 }}>
        {c.city || c.location} · {c.kind} · {decimal1(Number(c.km_4sem))} km en 4 semanas
      </p>
      {c.meeting_place && <p style={{ fontSize: 14 }}>Quedan en {c.meeting_place}.</p>}
      {c.training_days?.length > 0 && (
        <p className="adm-t3" style={{ fontSize: 12 }}>
          {c.training_days.map((d) => dias[d] ?? d).join(', ')}
          {c.training_time ? ` · ${String(c.training_time).slice(0, 5)}` : ''} · {c.level}
        </p>
      )}
      <Foto src={urlFoto(c.cover_path)} alt="" />
      <h3 className="adm-h2" style={{ fontSize: 15 }}>
        Miembros ({entero(c.members_count)})
      </h3>
      <ul className="adm-lista">
        {c.miembros.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              className="adm-fila-btn adm-grow"
              onClick={() => onPersona?.(m.id)}
            >
              <b style={{ fontSize: 13.5 }}>{m.nombre}</b>
              <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                {m.role}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {c.posts.length > 0 && (
        <ul className="adm-lista">
          {c.posts.map((p, i) => (
            <li key={i}>
              <span>
                <b style={{ fontSize: 13.5 }}>{p.autor}</b>
                <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                  {p.body}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function CuerpoCaso({ r }: { r: ReporteAdmin }) {
  return (
    <>
      <div className="adm-fila adm-envuelve" style={{ gap: 6 }}>
        <Chip tono="pri">{definicionTipo(r.target_type).etiqueta}</Chip>
        <Chip tono="bad">{motivoDe(r)}</Chip>
        {r.prioridad && <Chip>{r.prioridad}</Chip>}
      </div>
      <p style={{ fontSize: 15, marginTop: 10 }}>{r.detail ? `“${r.detail}”` : 'Sin detalle'}</p>
      <p className="adm-t2" style={{ fontSize: 13 }}>
        {r.resumen} · {haceCuanto(r.created_at)} · reportó {r.reportante || 'alguien'}
      </p>
      {r.acciones.length > 0 && (
        <ul className="adm-lista">
          {r.acciones.map((a, i) => (
            <li key={i}>
              <span className="adm-t2" style={{ fontSize: 12 }}>
                {a.accion}
                {a.nota ? ` · ${a.nota}` : ''} · {haceCuanto(a.fecha)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="adm-t3" style={{ fontSize: 12 }}>
        Resolver el caso sigue en Moderación.
      </p>
    </>
  )
}

function CuerpoSos({ a }: { a: AlertaSos }) {
  return (
    <>
      <Chip tono={a.activa ? 'bad' : 'neu'}>{a.activa ? 'Activa' : 'Cerrada'}</Chip>
      <p style={{ fontSize: 14 }}>
        {a.activa
          ? `Abierta ${haceCuanto(a.started_at)}. Última señal ${a.last_at ? haceCuanto(a.last_at) : 'sin hora'}.`
          : `Cerrada ${haceCuanto(a.ended_at ?? a.started_at)}. Sin coordenadas: la posición solo sale mientras está activa.`}
      </p>
      <p className="adm-t3" style={{ fontSize: 12 }}>
        {entero(a.puntos)} puntos de recorrido
        {a.activa && a.lat != null ? ` · ${a.lat.toFixed(4)}, ${a.lng?.toFixed(4)}` : ''}
      </p>
      {a.activa && a.lat != null && a.lng != null && (
        <MapaPunto lat={a.lat} lng={a.lng} etiqueta={`SOS de ${a.nombre}`} />
      )}
    </>
  )
}

/** Ficha lateral compartida por Resumen, Usuarios, Rutas y Moderación. */
export function FichaPanel({
  f,
  seleccion,
  onCerrar,
  anclado = false,
  testId,
  extra,
  onPersona,
}: {
  f: FuenteAdmin
  seleccion: Seleccion
  onCerrar: () => void
  anclado?: boolean
  testId?: string
  extra?: ReactNode
  onPersona?: (id: string) => void
}) {
  const clave = !seleccion
    ? ''
    : seleccion.tipo === 'caso'
      ? `caso:${seleccion.reporte.id}`
      : seleccion.tipo === 'sos'
        ? `sos:${seleccion.alerta.id}`
        : seleccion.tipo === 'incidente'
          ? `inc:${seleccion.id}`
          : seleccion.tipo === 'publicacion'
            ? `post:${seleccion.post.id}`
            : `${seleccion.tipo}:${seleccion.id}`
  const carga = useCarga(async () => {
    const marca = clave
    if (
      !seleccion ||
      seleccion.tipo === 'caso' ||
      seleccion.tipo === 'sos' ||
      seleccion.tipo === 'incidente' ||
      seleccion.tipo === 'publicacion'
    )
      return { marca, datos: null }
    if (seleccion.tipo === 'usuario') return { marca, datos: await f.usuarioFicha(seleccion.id) }
    if (seleccion.tipo === 'ruta') return { marca, datos: await f.rutaFicha(seleccion.id) }
    if (seleccion.tipo === 'evento') return { marca, datos: await f.eventoFicha(seleccion.id) }
    return { marca, datos: await f.clubFicha(seleccion.id) }
  }, [clave])
  const fresco = carga.datos?.marca === clave ? carga.datos.datos : null

  const titulo =
    seleccion?.tipo === 'caso'
      ? seleccion.reporte.resumen
      : seleccion?.tipo === 'sos'
        ? seleccion.alerta.nombre
        : seleccion?.tipo === 'incidente'
          ? nombreTipo(seleccion.tipoId ?? '')
          : seleccion?.tipo === 'publicacion'
            ? seleccion.post.autor
            : seleccion?.tipo === 'usuario'
              ? ((fresco as FichaUsuario | null)?.full_name ?? 'Persona')
              : seleccion?.tipo === 'ruta'
                ? ((fresco as FichaRuta | null)?.name ?? 'Ruta')
                : seleccion?.tipo === 'evento'
                  ? ((fresco as FichaEvento | null)?.title ?? 'Evento')
                  : ((fresco as FichaClub | null)?.name ?? 'Club')

  return (
    <PanelLateral
      abierto={seleccion != null}
      titulo={titulo}
      onCerrar={onCerrar}
      anclado={anclado}
      testId={testId}
    >
      <ErrorCarga mensaje={carga.error} />
      {seleccion?.tipo === 'usuario' && fresco && <CuerpoUsuario u={fresco as FichaUsuario} />}
      {seleccion?.tipo === 'ruta' && fresco && (
        <CuerpoRuta r={fresco as FichaRuta} onPersona={onPersona} />
      )}
      {seleccion?.tipo === 'evento' && fresco && (
        <CuerpoEvento e={fresco as FichaEvento} onPersona={onPersona} />
      )}
      {seleccion?.tipo === 'club' && fresco && (
        <CuerpoClub c={fresco as FichaClub} onPersona={onPersona} />
      )}
      {seleccion &&
        (seleccion.tipo === 'usuario' ||
          seleccion.tipo === 'ruta' ||
          seleccion.tipo === 'evento' ||
          seleccion.tipo === 'club') &&
        carga.datos?.marca === clave &&
        !carga.error &&
        fresco === null && <Vacio titulo="Sin ficha en la fuente" />}
      {seleccion?.tipo === 'caso' && <CuerpoCaso r={seleccion.reporte} />}
      {seleccion?.tipo === 'sos' && <CuerpoSos a={seleccion.alerta} />}
      {seleccion?.tipo === 'publicacion' && (
        <>
          <p style={{ fontSize: 15 }}>{seleccion.post.titulo}</p>
          <p className="adm-t2" style={{ fontSize: 13 }}>
            {decimal1(seleccion.post.km)} km · {ritmo(seleccion.post.ritmo_seg)} /km ·{' '}
            {entero(seleccion.post.likes)} me gusta
          </p>
          {seleccion.post.imagen ? (
            <img src={seleccion.post.imagen} alt="" style={{ width: '100%', borderRadius: 10 }} />
          ) : (
            <Vacio titulo="Sin foto" texto="Esta publicación no tiene imagen." />
          )}
          <button
            type="button"
            className="adm-btn adm-b-sec"
            onClick={() => onPersona?.(seleccion.post.usuario_id)}
          >
            Ver a {seleccion.post.autor}
          </button>
        </>
      )}
      {seleccion?.tipo === 'incidente' && (
        <>
          <Chip tono="warn">{seleccion.estado === 'verificado' ? 'Verificado' : 'Pendiente'}</Chip>
          <p style={{ fontSize: 14 }}>
            {seleccion.ocurridoMs ? haceCuanto(seleccion.ocurridoMs) : 'Sin hora'}
          </p>
          <Foto src={seleccion.foto ?? ''} alt="Foto del incidente" />
        </>
      )}
      {extra}
    </PanelLateral>
  )
}
