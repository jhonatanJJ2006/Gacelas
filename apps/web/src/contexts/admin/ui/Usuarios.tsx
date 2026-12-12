import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Boton,
  Cabecera,
  Chip,
  Confirmar,
  ErrorCarga,
  Icono,
  Flecha,
  FotoAvatar,
  PanelLateral,
  useAncho,
  MiniBarras,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
} from './kit'
import { motivoDe, estaAbierto } from './casos'
import { CargandoLista, Paginador, usePagina } from './crud'
import { EditorPerfil } from './editores'
import type { AccesoUsuario, FuenteAdmin, PerfilEditable, UsuarioAdmin } from './fuente'

type Filtro = 'todos' | 'activos' | 'reportes' | 'suspendidos' | 'equipo'

const hace = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toLocaleDateString('en-CA')
}

/** Usuarios: cifras, tabla con busqueda y ficha del usuario elegido. */
export function Usuarios({ f, subnav }: { f: FuenteAdmin; subnav?: ReactNode }) {
  const us = useCarga(() => f.usuarios(), [f])
  // Ultimo acceso (migracion 050). Si falla, la tabla sale igual y la columna muestra "-".
  const acc = useCarga(() => f.accesos(), [f])
  const accesoDe = useMemo(
    () => new Map((acc.datos ?? []).map((a) => [a.id, a] as const)),
    [acc.datos]
  )
  const cola = useCarga(() => f.reportes(), [f])
  const met = useCarga(() => f.metricas(), [f])
  const serie = useCarga(() => f.estadisticas(hace(13), hace(0)), [f])
  const [params] = useSearchParams()
  const [usuarioUrl, setUsuarioUrl] = useParamUrl('usuario')
  const [q, setQ] = useState(params.get('buscar') ?? '')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [abierto, setAbiertoLocal] = useState<string | null>(usuarioUrl)
  const anchoInicial = useAncho()
  const [oculto, setOculto] = useState(!anchoInicial && !usuarioUrl)
  const setAbierto = (id: string | null) => {
    setOculto(false)
    setAbiertoLocal(id)
    setUsuarioUrl(id)
  }
  // Si llega otro ?usuario= (por ejemplo desde Moderacion o Ajustes), se abre su ficha.
  useEffect(() => {
    if (usuarioUrl) {
      setAbiertoLocal(usuarioUrl)
      setOculto(false)
    }
  }, [usuarioUrl])
  const [confirmar, setConfirmar] = useState(false)
  const [perfil, setPerfil] = useState<PerfilEditable | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  // Reportes abiertos contra cada usuario (casos de tipo usuario por id del perfil).
  const reportesDe = useMemo(() => {
    const m = new Map<string, Reportes>()
    for (const r of cola.datos ?? []) {
      if (r.target_type !== 'usuario' || !estaAbierto(r)) continue
      const e = m.get(r.target_id)
      m.set(r.target_id, {
        n: (e?.n ?? 0) + 1,
        ultimo: e?.ultimo ?? r.detail,
        motivo: e?.motivo ?? r.reason,
        caso: e?.caso ?? r.id,
      })
    }
    return m
  }, [cola.datos])

  const todos = us.datos ?? []
  const lista = todos
    .filter((u) => `${u.username} ${u.full_name ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    .filter((u) =>
      filtro === 'reportes'
        ? reportesDe.has(u.id)
        : filtro === 'suspendidos'
          ? !!u.suspended_at
          : filtro === 'activos'
            ? !u.suspended_at
            : filtro === 'equipo'
              ? !!u.role
              : true
    )
  const pag = usePagina(lista, 20, [q, filtro])
  // En escritorio la ficha nunca nace vacia: sin eleccion se muestra la primera fila.
  const actual = lista.find((u) => u.id === abierto) ?? lista[0] ?? null
  const equipo = todos.filter((u) => u.role)
  const admins = equipo.filter((u) => u.role === 'admin').length
  const dias = serie.datos?.serie ?? []
  const suspendidos = todos.filter((u) => u.suspended_at).length

  return (
    <>
      <Cabecera
        kicker="Comunidad Runcity"
        extra={
          <>
            <label className="adm-fila adm-input" style={{ gap: 8, minWidth: 240 }}>
              <Icono nombre="search" tam={18} />
              <input
                aria-label="Buscar usuarios"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nombre o usuario"
                style={{
                  background: 'none',
                  border: 0,
                  color: 'inherit',
                  font: 'inherit',
                  width: '100%',
                  outline: 'none',
                }}
              />
            </label>
            {(
              [
                ['todos', 'Todos'],
                ['reportes', 'Con reportes'],
                ['suspendidos', 'Suspendidos'],
              ] as [Filtro, string][]
            ).map(([k, t]) => (
              <button
                key={k}
                type="button"
                className="adm-chip c-neu"
                aria-pressed={filtro === k}
                onClick={() => setFiltro(k)}
              >
                {t}
              </button>
            ))}
          </>
        }
      >
        Usuarios
      </Cabecera>
      {subnav && <div style={{ margin: '4px 0 20px' }}>{subnav}</div>}
      <ErrorCarga mensaje={us.error} />
      {errorAccion && (
        <p role="alert" className="adm-campo-error adm-form-error">
          {errorAccion}
        </p>
      )}

      <div className="adm-cuatro" style={{ marginBottom: 16 }} data-testid="usuarios-kpis">
        <KpiFiltro
          activo={filtro === 'todos'}
          onClick={() => setFiltro('todos')}
          titulo="Usuarios totales"
          valor={met.datos ? entero(met.datos.usuarios) : us.datos ? entero(todos.length) : '-'}
          nota={met.datos ? `+${entero(met.datos.usuarios_7d)} en 7 días` : ''}
          extra={<MiniBarras valores={dias.map((d) => d.nuevos)} tono="ok" />}
        />
        <KpiFiltro
          activo={filtro === 'activos'}
          onClick={() => setFiltro('activos')}
          titulo="Activos"
          valor={us.datos ? entero(todos.length - suspendidos) : '-'}
          nota={met.datos ? `${entero(met.datos.carreras_7d)} carreras en 7 días` : ''}
          extra={<MiniBarras valores={dias.map((d) => d.carreras)} tono="warn" />}
        />
        <KpiFiltro
          activo={filtro === 'suspendidos'}
          onClick={() => setFiltro('suspendidos')}
          titulo="Suspendidos"
          valor={us.datos ? entero(suspendidos) : '-'}
          nota={`${entero(reportesDe.size)} con reportes abiertos`}
          tono={suspendidos > 0 ? 'bad' : undefined}
        />
        <KpiFiltro
          activo={filtro === 'equipo'}
          onClick={() => setFiltro('equipo')}
          titulo="Administradores y moderadores"
          valor={us.datos ? entero(equipo.length) : '-'}
          nota={`${entero(admins)} admin · ${entero(equipo.length - admins)} moderación`}
          tono="info"
        />
      </div>

      <div className="adm-g2 adm-g-usr">
        <section className="adm-card adm-pad" style={{ alignSelf: 'start', overflowX: 'auto' }}>
          {!us.datos && !us.error ? (
            <CargandoLista etiqueta="Cargando usuarios" filas={6} />
          ) : lista.length === 0 ? (
            <Vacio titulo="Sin usuarios en esta lista" texto="Prueba con otra búsqueda o filtro." />
          ) : (
            <table className="adm-tabla adm-tabla-usr" data-testid="tabla-usuarios">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th>Km</th>
                  <th>Estado</th>
                  <th>Último acceso</th>
                  <th>Rep.</th>
                </tr>
              </thead>
              <tbody>
                {pag.visibles.map((u) => {
                  const rep = reportesDe.get(u.id)?.n ?? 0
                  return (
                    <tr
                      key={u.id}
                      aria-selected={actual?.id === u.id}
                      onClick={() => setAbierto(u.id)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setAbierto(u.id)
                        }
                      }}
                      data-testid={`fila-usuario-${u.id}`}
                    >
                      <td>
                        <div className="adm-fila">
                          <FotoAvatar
                            nombre={u.full_name ?? u.username}
                            url={u.avatar_url}
                            tono={u.suspended_at ? 'bad' : 'pri'}
                          />
                          <div style={{ minWidth: 0 }}>
                            <p style={{ fontWeight: 700 }}>{u.full_name ?? u.username}</p>
                            <p className="adm-t3" style={{ fontSize: 12 }}>
                              @{u.username}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Rol">
                        {u.role ? (
                          <Chip tono="info">
                            {u.role === 'admin' ? 'Administrador' : 'Moderador'}
                          </Chip>
                        ) : (
                          <Chip>Corredor</Chip>
                        )}
                      </td>
                      <td className="adm-num" data-label="Km">
                        {entero(u.km)}
                      </td>
                      <td data-label="Estado">
                        {u.suspended_at ? (
                          <Chip tono="bad">Suspendida</Chip>
                        ) : rep > 0 ? (
                          <Chip tono="warn">Revisar</Chip>
                        ) : (
                          <Chip tono="ok">Activa</Chip>
                        )}
                      </td>
                      <td
                        className="adm-t2"
                        style={{ fontSize: 13 }}
                        data-label="Último acceso"
                        data-testid="ultimo-acceso"
                      >
                        {accesoDe.get(u.id)?.ultimo_acceso
                          ? haceCuanto(accesoDe.get(u.id)!.ultimo_acceso!)
                          : '-'}
                      </td>
                      <td
                        className="adm-num"
                        data-label="Reportes"
                        style={{ color: rep > 0 ? 'hsl(var(--peligro-texto))' : undefined }}
                      >
                        {rep}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          <Paginador {...pag} nombre="usuarios" />
          <p className="adm-t3" style={{ fontSize: 12, marginTop: 10 }}>
            Último acceso: el inicio de sesión o la última vez que la persona abrió la app (desde
            Android 1.0.2 y la web actual). Un guion indica que no hay registro.
          </p>
        </section>

        {actual && (
          <Ficha
            u={actual}
            acceso={accesoDe.get(actual.id) ?? null}
            rep={reportesDe.get(actual.id) ?? null}
            f={f}
            recargar={us.recargar}
            onError={setErrorAccion}
            onSuspender={() => setConfirmar(true)}
            onEditar={() =>
              void f.usuarioFicha(actual.id).then((d) =>
                setPerfil({
                  username: actual.username,
                  full_name: actual.full_name,
                  bio: d?.bio ?? null,
                  location: d?.location ?? null,
                  frase: d?.frase ?? null,
                })
              )
            }
            abierto={!oculto}
            onCerrar={() => setOculto(true)}
          />
        )}
      </div>

      <Confirmar
        abierto={confirmar && actual != null}
        titulo={actual?.suspended_at ? 'Reactivar cuenta' : 'Suspender cuenta'}
        texto={
          actual?.suspended_at
            ? `${actual.full_name ?? actual.username} volverá a usar la app.`
            : `${actual?.full_name ?? actual?.username} no podrá usar la app mientras esté suspendida.`
        }
        confirmar={actual?.suspended_at ? 'Reactivar' : 'Suspender'}
        peligro={!actual?.suspended_at}
        onCerrar={() => setConfirmar(false)}
        onConfirmar={() => {
          setErrorAccion(null)
          if (actual)
            void f
              .suspender(actual.id, !actual.suspended_at)
              .then(us.recargar, (x: Error) =>
                setErrorAccion('No se pudo cambiar la cuenta: ' + x.message)
              )
          setConfirmar(false)
        }}
      />
      <EditorPerfil
        f={f}
        id={actual?.id ?? null}
        editando={perfil}
        setEditando={setPerfil}
        alGuardar={() => {
          setPerfil(null)
          us.recargar()
        }}
      />
    </>
  )
}

function Ficha({
  u,
  acceso,
  rep,
  f,
  recargar,
  onError,
  onSuspender,
  onEditar,
  abierto,
  onCerrar,
}: {
  u: UsuarioAdmin
  acceso: AccesoUsuario | null
  rep: Reportes | null
  f: FuenteAdmin
  recargar: () => void
  onError: (m: string | null) => void
  onSuspender: () => void
  onEditar: () => void
  abierto: boolean
  onCerrar: () => void
}) {
  const nombre = u.full_name ?? u.username
  const { href } = useEnlaces()
  const ficha = useCarga(() => f.usuarioFicha(u.id), [f, u.id])
  const ancho = useAncho()
  return (
    <PanelLateral
      abierto={abierto}
      anclado={ancho}
      titulo={nombre}
      onCerrar={onCerrar}
      testId="ficha-usuario"
    >
      <div style={{ padding: '22px 18px 6px', textAlign: 'center' }}>
        <FotoAvatar nombre={nombre} url={u.avatar_url} tam={72} tono="pri" />
        <h2 className="adm-disp" style={{ fontSize: 26, marginTop: 10 }}>
          {nombre}
        </h2>
        <p className="adm-t2" style={{ fontSize: 13 }}>
          @{u.username}
        </p>
        <div className="adm-fila" style={{ justifyContent: 'center', marginTop: 8, gap: 6 }}>
          <Chip>
            {u.role === 'admin'
              ? 'Administrador'
              : u.role === 'moderador'
                ? 'Moderador'
                : 'Corredor'}
          </Chip>
          {u.suspended_at ? (
            <Chip tono="bad">Suspendida</Chip>
          ) : rep ? (
            <Chip tono="warn">Revisar</Chip>
          ) : null}
        </div>
      </div>
      <div style={{ padding: 16, display: 'grid', gap: 12 }}>
        <div className="adm-tres" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <Dato icono="flag" valor={entero(u.carreras)} etiqueta="Carreras" />
          <Dato icono="map" valor={entero(u.km)} etiqueta="Km" />
          <Dato
            icono="warning"
            valor={String(rep?.n ?? 0)}
            etiqueta="Reportes"
            tono={rep ? 'bad' : undefined}
          />
        </div>
        {rep && (
          <div className="adm-card-el" style={{ padding: 12 }}>
            <p className="adm-lbl" style={{ color: 'hsl(var(--advertencia-texto))' }}>
              Señal de riesgo
            </p>
            <p style={{ fontSize: 14, marginTop: 2 }}>
              {motivoDe({ target_type: 'usuario', reason: rep.motivo })}
              {rep.ultimo ? `: ${rep.ultimo}` : ''}
            </p>
          </div>
        )}
        <div className="adm-ficha-datos">
          <div>
            <p className="adm-lbl">Alta</p>
            <p>{new Date(u.created_at).toLocaleDateString('es-EC')}</p>
          </div>
          <div>
            <p className="adm-lbl">Km por carrera</p>
            <p>{u.carreras > 0 ? decimal1(u.km / u.carreras) : '-'}</p>
          </div>
          <div>
            <p className="adm-lbl">Plataforma</p>
            <p>
              {acceso?.plataforma
                ? `${PLATAFORMAS[acceso.plataforma] ?? acceso.plataforma} ${acceso.version_name ?? ''}`.trim()
                : 'Sin registro'}
            </p>
          </div>
          <div>
            <p className="adm-lbl">Estado</p>
            <p>{u.suspended_at ? 'Suspendida' : 'Activa'}</p>
          </div>
        </div>
        <p className="adm-t3" style={{ fontSize: 12 }} data-testid="ficha-ultimo-acceso">
          {textoAcceso(acceso)}
        </p>
        <Historial ficha={ficha.datos} />
        {rep && (
          <Link
            to={href('moderacion', { caso: rep.caso })}
            className="adm-link"
            data-testid="ficha-ver-caso"
          >
            Ver {rep.n === 1 ? 'el reporte abierto' : `los ${rep.n} reportes abiertos`} en
            Moderación
            <Flecha tam={14} />
          </Link>
        )}
        <Boton completo onClick={onEditar} testId="editar-perfil">
          Editar perfil
        </Boton>
        <Boton tipo={u.suspended_at ? 'pri' : 'bad'} completo onClick={onSuspender}>
          {u.suspended_at ? 'Reactivar cuenta' : 'Suspender cuenta'}
        </Boton>
        <label className="adm-label" style={{ marginTop: 0 }}>
          Rol
          <select
            aria-label="Rol del usuario"
            value={u.role ?? ''}
            onChange={(e) => {
              onError(null)
              void f
                .cambiarRol(u.id, (e.target.value || null) as UsuarioAdmin['role'])
                .then(recargar, (x: Error) => onError('No se pudo cambiar el rol: ' + x.message))
            }}
            className="adm-input"
          >
            <option value="">Corredor</option>
            <option value="moderador">Moderador</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
      </div>
    </PanelLateral>
  )
}

function Historial({
  ficha,
}: {
  ficha: Awaited<ReturnType<FuenteAdmin['usuarioFicha']>> | undefined
}) {
  if (!ficha) return null
  const bloques = [
    {
      titulo: 'Carreras',
      vacio: 'Sin carreras guardadas',
      filas: ficha.carreras_recientes.map((c) => ({
        id: c.id,
        titulo: c.titulo,
        nota: `${decimal1(c.km)} km${c.duracion_seg ? ` · ${Math.round(c.duracion_seg / 60)} min` : ''}`,
      })),
    },
    {
      titulo: 'Rutas',
      vacio: 'Sin rutas recorridas',
      filas: (ficha.rutas ?? []).map((r) => ({
        id: r.id,
        titulo: r.nombre,
        nota: `${entero(r.veces)} veces`,
      })),
    },
    {
      titulo: 'Eventos',
      vacio: 'Sin eventos',
      filas: (ficha.eventos ?? []).map((e) => ({
        id: e.id,
        titulo: e.titulo,
        nota: e.lugar || 'Sin lugar',
      })),
    },
  ]
  return (
    <>
      {ficha.racha && (
        <p className="adm-t2" style={{ fontSize: 13 }}>
          Racha {entero(ficha.racha.actual)} días · mejor {entero(ficha.racha.mejor)}
        </p>
      )}
      {bloques.map((b) => (
        <div key={b.titulo}>
          <h3 className="adm-h2" style={{ fontSize: 15 }}>
            {b.titulo}
          </h3>
          {b.filas.length === 0 ? (
            <Vacio titulo={b.vacio} />
          ) : (
            <ul className="adm-lista">
              {b.filas.map((x) => (
                <li key={x.id}>
                  <span>
                    <b style={{ fontSize: 13.5 }}>{x.titulo}</b>
                    <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                      {x.nota}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </>
  )
}

interface Reportes {
  n: number
  ultimo: string
  motivo: string
  caso: string
}

/** Cifra de la franja superior que filtra la tabla al pulsarla. */
function KpiFiltro({
  titulo,
  valor,
  nota,
  extra,
  activo,
  onClick,
  tono,
}: {
  titulo: string
  valor: string
  nota?: string
  extra?: ReactNode
  activo: boolean
  onClick: () => void
  tono?: 'bad' | 'info'
}) {
  return (
    <button
      type="button"
      className="adm-kpi adm-clic adm-fila"
      style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}
      aria-pressed={activo}
      title={`Mostrar: ${titulo.toLowerCase()}`}
      onClick={onClick}
    >
      <span style={{ minWidth: 0 }}>
        <span className="adm-t2" style={{ fontSize: 12, display: 'block' }}>
          {titulo}
        </span>
        <span
          className={`adm-num${tono ? ` c-${tono}` : ''}`}
          style={{ fontSize: 28, display: 'block', color: tono ? 'hsl(var(--tt))' : undefined }}
        >
          {valor}
        </span>
        {nota && (
          <span className="adm-t3" style={{ fontSize: 12, display: 'block' }}>
            {nota}
          </span>
        )}
      </span>
      {extra}
    </button>
  )
}

function Dato({
  icono,
  valor,
  etiqueta,
  tono,
}: {
  icono: string
  valor: string
  etiqueta: string
  tono?: 'bad'
}) {
  return (
    <div className="adm-card-el" style={{ padding: '10px 6px', textAlign: 'center' }}>
      <span
        className={tono ? 'c-bad' : 'adm-t2'}
        style={{ color: tono ? 'hsl(var(--tt))' : undefined }}
      >
        <Icono nombre={icono} tam={18} />
      </span>
      <p className="adm-num" style={{ fontSize: 20 }}>
        {valor}
      </p>
      <p className="adm-t3" style={{ fontSize: 11 }}>
        {etiqueta}
      </p>
    </div>
  )
}

const PLATAFORMAS: Record<string, string> = { android: 'Android', ios: 'iOS', web: 'Web' }

/** "Último acceso hace 2 h · Android 1.0.2" o "Sin registro de acceso". */
export function textoAcceso(a: AccesoUsuario | null, ahora = Date.now()): string {
  if (!a?.ultimo_acceso) return 'Sin registro de acceso'
  const app = [
    a.plataforma ? (PLATAFORMAS[a.plataforma] ?? a.plataforma) : '',
    a.version_name ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  return `Último acceso ${haceCuanto(a.ultimo_acceso, ahora)}${app ? ` · ${app}` : ''}`
}
