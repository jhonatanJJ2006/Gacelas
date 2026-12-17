import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Confirmar,
  ErrorCarga,
  Icono,
  decimal1,
  entero,
  haceCuanto,
  iniciales,
  useAncho,
  useCarga,
} from './kit'
import { motivoDe, estaAbierto } from './casos'
import { CargandoLista, Paginador, usePagina } from './crud'
import { EditorPerfil } from './editores'
import { BOTON_BLANCO, BOTON_VIOLETA, type ColorPunto } from './estiloApp'
import { ChipApp } from './ChipApp'
import type { AccesoUsuario, FuenteAdmin, PerfilEditable, UsuarioAdmin } from './fuente'

/*
 * Usuarios con el estilo de la app de usuario: cada cuenta como una tarjeta de perfil (foto, rol,
 * km, ultimo acceso y estado), los filtros en pastillas con su cuenta y el perfil elegido al lado
 * (en pantallas anchas) o a pantalla completa con Editar y Suspender abajo (en el telefono). Todo
 * en Tailwind con los tokens c2, asi funciona en modo claro y oscuro.
 */

type Filtro = 'todos' | 'activos' | 'reportes' | 'suspendidos' | 'equipo'
type Ficha = Awaited<ReturnType<FuenteAdmin['usuarioFicha']>>

const FILTROS: [Filtro, string][] = [
  ['todos', 'Todos'],
  ['activos', 'Activos'],
  ['reportes', 'Con reportes'],
  ['suspendidos', 'Suspendidos'],
  ['equipo', 'Equipo'],
]

const BOTON_PELIGRO =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-rose-600 text-white text-sm font-bold transition-transform active:scale-[0.98] hover:bg-rose-500'
const BOTON_PELIGRO_BORDE =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border border-rose-500/70 bg-transparent text-rose-400 text-sm font-bold transition-colors hover:bg-rose-500/10 active:scale-[0.98]'

/** Degradados del aro de cada avatar; cada cuenta toma siempre el mismo. */
const ARO = [
  'from-sky-400 to-violet-500',
  'from-fuchsia-500 to-violet-500',
  'from-orange-400 to-rose-500',
  'from-emerald-400 to-sky-500',
  'from-pink-500 to-orange-400',
]
const aroDe = (id: string) => ARO[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % ARO.length]

const nombreRol = (r: UsuarioAdmin['role']) =>
  r === 'admin' ? 'Administrador' : r === 'moderador' ? 'Moderador' : 'Corredor'

/** Usuarios: resumen, filtros, lista de cuentas y el perfil de la elegida. */
export function Usuarios({ f, subnav }: { f: FuenteAdmin; subnav?: ReactNode }) {
  const us = useCarga(() => f.usuarios(), [f])
  // Ultimo acceso (migracion 050). Si falla, la lista sale igual y el acceso muestra "Sin registro".
  const acc = useCarga(() => f.accesos(), [f])
  const accesoDe = useMemo(
    () => new Map((acc.datos ?? []).map((a) => [a.id, a] as const)),
    [acc.datos]
  )
  const cola = useCarga(() => f.reportes(), [f])
  const met = useCarga(() => f.metricas(), [f])
  const [params] = useSearchParams()
  const [usuarioUrl, setUsuarioUrl] = useParamUrl('usuario')
  const [q, setQ] = useState(params.get('buscar') ?? '')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [abierto, setAbiertoLocal] = useState<string | null>(usuarioUrl)
  const ancho = useAncho()
  const [oculto, setOculto] = useState(!ancho && !usuarioUrl)
  const setAbierto = (id: string | null) => {
    setOculto(false)
    setAbiertoLocal(id)
    setUsuarioUrl(id)
  }
  // Si llega otro ?usuario= (por ejemplo desde Moderacion o Ajustes), se abre su perfil.
  useEffect(() => {
    if (usuarioUrl) {
      setAbiertoLocal(usuarioUrl)
      setOculto(false)
    }
  }, [usuarioUrl])
  const cerrar = useCallback(() => setOculto(true), [])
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

  const todos = useMemo(() => us.datos ?? [], [us.datos])
  // Mas activos primero: el acceso mas reciente arriba; sin registro, por kilometros.
  const ordenados = useMemo(() => {
    const t = (u: UsuarioAdmin) => {
      const a = accesoDe.get(u.id)?.ultimo_acceso
      return a ? new Date(a).getTime() : 0
    }
    return [...todos].sort((a, b) => t(b) - t(a) || b.km - a.km)
  }, [todos, accesoDe])
  const pasa = (u: UsuarioAdmin, k: Filtro) =>
    k === 'reportes'
      ? reportesDe.has(u.id)
      : k === 'suspendidos'
        ? !!u.suspended_at
        : k === 'activos'
          ? !u.suspended_at
          : k === 'equipo'
            ? !!u.role
            : true
  const cuenta = (k: Filtro) => todos.filter((u) => pasa(u, k)).length
  const lista = ordenados
    .filter((u) => `${u.username} ${u.full_name ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    .filter((u) => pasa(u, filtro))
  const pag = usePagina(lista, 20, [q, filtro])
  // En escritorio el perfil nunca nace vacio: sin eleccion se muestra la primera cuenta.
  const actual = lista.find((u) => u.id === abierto) ?? lista[0] ?? null
  const paraRevisar = todos.filter((u) => !u.suspended_at && reportesDe.has(u.id)).length
  const pantalla = !ancho

  const editar = (u: UsuarioAdmin) =>
    void f.usuarioFicha(u.id).then((d) =>
      setPerfil({
        username: u.username,
        full_name: u.full_name,
        bio: d?.bio ?? null,
        location: d?.location ?? null,
        frase: d?.frase ?? null,
      })
    )

  return (
    <div className="flex flex-col gap-5" data-testid="pantalla-usuarios">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-text-secondary">
          {us.datos ? (
            <>
              {entero(todos.length)} {todos.length === 1 ? 'corredor' : 'corredores'}
              {met.datos && <> · {entero(met.datos.usuarios_7d)} nuevos en 7 días</>}
              {paraRevisar > 0 && (
                <>
                  {' · '}
                  <span className="text-amber-300 font-semibold">
                    {paraRevisar === 1 ? '1 cuenta para revisar' : `${paraRevisar} para revisar`}
                  </span>
                </>
              )}
            </>
          ) : (
            'Cargando cuentas…'
          )}
        </p>
        {subnav}
      </div>

      <ErrorCarga mensaje={us.error} />
      {errorAccion && (
        <p
          role="alert"
          className="px-4 py-3 rounded-2xl border border-rose-500/50 bg-rose-500/10 text-[14px] text-rose-300"
        >
          {errorAccion}
        </p>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <label className="flex items-center gap-2.5 h-11 px-4 rounded-full bg-c2-card border border-c2-linea/70 text-c2-muted lg:w-[300px] focus-within:border-c2-morado/70">
          <Icono nombre="search" tam={18} />
          <input
            aria-label="Buscar usuarios"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre o usuario"
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] text-text-primary placeholder:text-c2-muted"
          />
        </label>
        <div
          role="group"
          aria-label="Filtrar cuentas"
          className="flex gap-2 overflow-x-auto pb-1 -mb-1 [scrollbar-width:none]"
        >
          {FILTROS.map(([k, t]) => {
            const n = us.datos ? cuenta(k) : null
            const activo = filtro === k
            return (
              <button
                key={k}
                type="button"
                aria-pressed={activo}
                title={`Mostrar: ${t.toLowerCase()}`}
                onClick={() => setFiltro(k)}
                className={`shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full text-[13px] font-bold border transition-colors ${
                  activo
                    ? 'bg-white text-[#28164f] border-white'
                    : 'bg-c2-card text-text-primary border-c2-linea/70 hover:bg-c2-s2'
                }`}
              >
                {t}
                {n != null && (
                  <span
                    aria-hidden
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] leading-5 text-center ${
                      k === 'reportes' && n > 0
                        ? 'bg-rose-600 text-white'
                        : activo
                          ? 'bg-c2-morado text-white'
                          : 'bg-c2-s2 text-text-secondary'
                    }`}
                  >
                    {entero(n)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px] items-start">
        <section aria-label="Cuentas" className="min-w-0 flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-bold text-text-primary">
              Cuentas · {entero(lista.length)}
            </h2>
            <span className="text-[12px] text-c2-muted">Más activos primero</span>
          </div>
          {!us.datos && !us.error ? (
            <CargandoLista etiqueta="Cargando usuarios" filas={6} />
          ) : lista.length === 0 ? (
            <div className="p-8 rounded-[20px] bg-c2-card border border-c2-linea/60 text-center">
              <p className="font-bold text-text-primary">Sin usuarios en esta lista</p>
              <p className="mt-1 text-[13px] text-c2-muted">Prueba con otra búsqueda o filtro.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5" data-testid="tabla-usuarios">
              {pag.visibles.map((u) => (
                <li key={u.id}>
                  <TarjetaUsuario
                    u={u}
                    acceso={accesoDe.get(u.id) ?? null}
                    rep={reportesDe.get(u.id)?.n ?? 0}
                    elegida={!pantalla && actual?.id === u.id}
                    onAbrir={() => setAbierto(u.id)}
                  />
                </li>
              ))}
            </ul>
          )}
          <Paginador {...pag} nombre="usuarios" />
          <p className="text-center text-[12px] text-c2-muted">
            Último acceso: al iniciar sesión o abrir la app (desde Android 1.0.2 y la web actual).
          </p>
        </section>

        {actual && !(pantalla && oculto) && (
          <Perfil
            u={actual}
            acceso={accesoDe.get(actual.id) ?? null}
            rep={reportesDe.get(actual.id) ?? null}
            f={f}
            pantalla={pantalla}
            onCerrar={cerrar}
            recargar={us.recargar}
            onError={setErrorAccion}
            onSuspender={() => setConfirmar(true)}
            onEditar={() => editar(actual)}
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
    </div>
  )
}

/** Foto del perfil con el aro de color de la app; sin foto, las iniciales. */
function FotoPerfil({
  u,
  tam,
  texto = 'text-[15px]',
}: {
  u: UsuarioAdmin
  tam: string
  texto?: string
}) {
  const [fallo, setFallo] = useState(false)
  const nombre = u.full_name ?? u.username
  const aro = u.suspended_at ? 'from-zinc-500 to-zinc-600' : aroDe(u.id)
  return (
    <span className={`shrink-0 rounded-full p-[3px] bg-gradient-to-br ${aro} ${tam}`}>
      {u.avatar_url && !fallo ? (
        <img
          src={u.avatar_url}
          alt=""
          loading="lazy"
          onError={() => setFallo(true)}
          className="w-full h-full rounded-full object-cover border-2 border-c2-bg"
        />
      ) : (
        <span
          className={`w-full h-full rounded-full flex items-center justify-center bg-gradient-to-br ${aro} border-2 border-c2-bg text-white font-bold ${texto}`}
        >
          {iniciales(nombre)}
        </span>
      )}
    </span>
  )
}

function ChipEstado({ u, rep, sobreFoto }: { u: UsuarioAdmin; rep: number; sobreFoto?: boolean }) {
  const [color, texto]: [ColorPunto, string] = u.suspended_at
    ? ['peligro', 'Suspendida']
    : rep > 0
      ? ['ambar', 'Revisar']
      : ['menta', 'Activa']
  return (
    <ChipApp color={color} sobreFoto={sobreFoto}>
      {texto}
    </ChipApp>
  )
}

function ChipRol({ u, sobreFoto }: { u: UsuarioAdmin; sobreFoto?: boolean }) {
  return (
    <ChipApp color={u.role ? 'violeta' : 'gris'} sobreFoto={sobreFoto}>
      {nombreRol(u.role)}
    </ChipApp>
  )
}

/** Una cuenta como tarjeta de perfil. En el telefono el rol se omite y km y acceso van juntos. */
function TarjetaUsuario({
  u,
  acceso,
  rep,
  elegida,
  onAbrir,
}: {
  u: UsuarioAdmin
  acceso: AccesoUsuario | null
  rep: number
  elegida: boolean
  onAbrir: () => void
}) {
  const nombre = u.full_name ?? u.username
  const visto = acceso?.ultimo_acceso ? haceCuanto(acceso.ultimo_acceso) : null
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-current={elegida ? 'true' : undefined}
      data-testid={`fila-usuario-${u.id}`}
      className={`w-full flex items-center gap-3 sm:gap-4 p-3 sm:px-4 rounded-[20px] text-left border transition-colors ${
        elegida
          ? 'bg-c2-s2 border-c2-morado shadow-[0_0_0_1px_rgb(168_85_247/0.6)]'
          : 'bg-c2-card border-c2-linea/60 hover:bg-c2-s2/70'
      }`}
    >
      <FotoPerfil u={u} tam="w-12 h-12" />
      <span className="flex-1 min-w-0">
        <span className="block font-bold text-[15px] text-text-primary truncate">{nombre}</span>
        <span className="block text-[13px] text-c2-muted truncate">@{u.username}</span>
      </span>
      <span className="hidden md:block shrink-0 w-[120px]">
        <ChipRol u={u} />
      </span>
      <span className="hidden md:block shrink-0 w-[110px]">
        <span className="font-display text-[22px] leading-none text-text-primary">
          {entero(u.km)}
        </span>
        <span className="ml-1 text-[11px] text-c2-muted">km</span>
        <span
          className="block mt-1 text-[12px] text-c2-muted first-letter:uppercase"
          data-testid="ultimo-acceso"
        >
          {visto ?? '-'}
        </span>
      </span>
      <span className="shrink-0 flex flex-col items-end gap-1.5 md:flex-row md:items-center md:gap-3">
        <ChipEstado u={u} rep={rep} />
        <span className="md:hidden text-[12px] text-c2-muted">
          {entero(u.km)} km{visto ? ` · ${visto}` : ''}
        </span>
        {rep > 0 && (
          <span
            title={rep === 1 ? '1 reporte abierto' : `${rep} reportes abiertos`}
            className="hidden md:inline-flex w-6 h-6 rounded-full bg-rose-600 text-white text-[12px] font-bold items-center justify-center"
          >
            {rep}
          </span>
        )}
      </span>
    </button>
  )
}

/** El perfil de la cuenta elegida: al lado de la lista o, en el telefono, a pantalla completa. */
function Perfil({
  u,
  acceso,
  rep,
  f,
  pantalla,
  onCerrar,
  recargar,
  onError,
  onSuspender,
  onEditar,
}: {
  u: UsuarioAdmin
  acceso: AccesoUsuario | null
  rep: Reportes | null
  f: FuenteAdmin
  pantalla: boolean
  onCerrar: () => void
  recargar: () => void
  onError: (m: string | null) => void
  onSuspender: () => void
  onEditar: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const idTitulo = useId()
  const ficha = useCarga(() => f.usuarioFicha(u.id), [f, u.id])
  useEffect(() => {
    if (!pantalla) return
    ref.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [pantalla, onCerrar])

  const cuerpo = (
    <Cuerpo
      u={u}
      acceso={acceso}
      rep={rep}
      ficha={ficha.datos}
      idTitulo={idTitulo}
      rol={
        <SelectorRol
          u={u}
          onCambiar={(r) => {
            onError(null)
            void f
              .cambiarRol(u.id, r)
              .then(recargar, (x: Error) => onError('No se pudo cambiar el rol: ' + x.message))
          }}
        />
      }
    />
  )
  const acciones = (
    <div className="flex gap-3">
      <button
        type="button"
        onClick={onEditar}
        data-testid="editar-perfil"
        className={`${BOTON_BLANCO} flex-1`}
      >
        Editar perfil
      </button>
      {u.suspended_at ? (
        <button type="button" onClick={onSuspender} className={`${BOTON_VIOLETA} flex-1`}>
          Reactivar cuenta
        </button>
      ) : (
        <button
          type="button"
          onClick={onSuspender}
          className={`${pantalla ? BOTON_PELIGRO_BORDE : BOTON_PELIGRO} flex-1`}
        >
          {pantalla ? 'Suspender' : 'Suspender cuenta'}
        </button>
      )}
    </div>
  )

  if (pantalla)
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-labelledby={idTitulo}
        data-testid="ficha-usuario"
        className="fixed inset-0 z-50 flex flex-col bg-c2-bg outline-none"
      >
        <div className="flex-1 overflow-y-auto">
          <Portada u={u} rep={rep?.n ?? 0} pantalla onCerrar={onCerrar} />
          <div className="px-4 pb-6">{cuerpo}</div>
        </div>
        <div className="shrink-0 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-c2-card/95 backdrop-blur-md border-t border-c2-linea/60 rounded-t-[24px]">
          {acciones}
        </div>
      </div>
    )

  return (
    <aside
      aria-labelledby={idTitulo}
      data-testid="ficha-usuario"
      className="relative min-w-0 overflow-hidden rounded-[24px] bg-c2-card border border-c2-linea/60 shadow-[0_20px_50px_rgb(0_0_0/0.25)] xl:sticky xl:top-4"
    >
      <Portada u={u} rep={rep?.n ?? 0} pantalla={false} onCerrar={onCerrar} />
      <div className="px-5 pb-5 flex flex-col gap-5">
        {cuerpo}
        {acciones}
      </div>
    </aside>
  )
}

/** Portada con el degradado de la app, los chips arriba y la foto grande encima del borde. */
function Portada({
  u,
  rep,
  pantalla,
  onCerrar,
}: {
  u: UsuarioAdmin
  rep: number
  pantalla: boolean
  onCerrar: () => void
}) {
  return (
    <div className="relative">
      <div className="h-[120px] bg-gradient-to-br from-c2-morado via-fuchsia-600 to-rose-500 flex items-start justify-between p-3.5">
        {pantalla ? (
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Volver a la lista"
            className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center text-white"
          >
            <Icono nombre="arrow_back" tam={22} />
          </button>
        ) : (
          <ChipRol u={u} sobreFoto />
        )}
        <ChipEstado u={u} rep={rep} sobreFoto />
      </div>
      <div className="flex justify-center -mt-12">
        <FotoPerfil u={u} tam="w-24 h-24" texto="text-[30px]" />
      </div>
    </div>
  )
}

function Cuerpo({
  u,
  acceso,
  rep,
  ficha,
  idTitulo,
  rol,
}: {
  u: UsuarioAdmin
  acceso: AccesoUsuario | null
  rep: Reportes | null
  ficha: Ficha | undefined
  idTitulo: string
  rol: ReactNode
}) {
  const { href } = useEnlaces()
  const nombre = u.full_name ?? u.username
  const desde = new Date(u.created_at).toLocaleDateString('es-EC', {
    month: 'long',
    year: 'numeric',
  })
  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <h2
          id={idTitulo}
          className="mt-3 font-display uppercase text-[30px] leading-none tracking-wide text-text-primary"
        >
          {nombre}
        </h2>
        <p className="mt-1.5 text-[13px] text-c2-muted">
          @{u.username} · en Runcity desde {desde}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Cajita etiqueta="Carreras">{entero(u.carreras)}</Cajita>
        <Cajita etiqueta="Km">{entero(u.km)}</Cajita>
        <Cajita etiqueta="Reportes" color={rep ? 'text-rose-400' : undefined}>
          {rep?.n ?? 0}
        </Cajita>
      </div>

      {rep && (
        <div className="flex gap-3 p-3.5 rounded-2xl bg-amber-300/10 border border-amber-300/50">
          <span
            aria-hidden
            className="shrink-0 w-8 h-8 rounded-full bg-amber-300 text-[#28164f] flex items-center justify-center font-black"
          >
            !
          </span>
          <div className="min-w-0">
            <p className="font-bold text-[14px] text-text-primary">
              {motivoDe({ target_type: 'usuario', reason: rep.motivo })}
            </p>
            {rep.ultimo && (
              <p className="mt-0.5 text-[13px] text-text-secondary line-clamp-2">{rep.ultimo}</p>
            )}
            <Link
              to={href('moderacion', { caso: rep.caso })}
              data-testid="ficha-ver-caso"
              className="mt-1 inline-block text-[13px] font-semibold text-amber-300 hover:underline"
            >
              {rep.n === 1 ? '1 reporte abierto' : `${rep.n} reportes abiertos`} · Ver en Moderación
            </Link>
          </div>
        </div>
      )}

      {ficha?.racha && (
        <div className="p-3.5 rounded-2xl bg-c2-morado/15 border border-c2-morado/50">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-fuchsia-300">
            Racha
          </p>
          <p className="mt-0.5 font-bold text-[14px] text-text-primary">
            {entero(ficha.racha.actual)} días seguidos · mejor {entero(ficha.racha.mejor)}
          </p>
        </div>
      )}

      <dl className="flex flex-col gap-2 text-[14px]">
        <Fila etiqueta="Km por carrera">{u.carreras > 0 ? decimal1(u.km / u.carreras) : '-'}</Fila>
        <Fila etiqueta="Plataforma">
          {acceso?.plataforma
            ? `${PLATAFORMAS[acceso.plataforma] ?? acceso.plataforma} ${acceso.version_name ?? ''}`.trim()
            : 'Sin registro'}
        </Fila>
        <div className="flex justify-between gap-3" data-testid="ficha-ultimo-acceso">
          <dt className="text-text-secondary">Último acceso</dt>{' '}
          <dd className="font-semibold text-text-primary first-letter:uppercase">
            {acceso?.ultimo_acceso ? haceCuanto(acceso.ultimo_acceso) : 'sin registro'}
          </dd>
        </div>
      </dl>

      <Historial ficha={ficha} />

      <div className="flex flex-col gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-c2-muted">Rol</p>
        {rol}
      </div>
    </div>
  )
}

function Fila({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-text-secondary">{etiqueta}</dt>
      <dd className="font-semibold text-text-primary text-right">{children}</dd>
    </div>
  )
}

function Cajita({
  etiqueta,
  children,
  color = 'text-text-primary',
}: {
  etiqueta: string
  children: ReactNode
  color?: string
}) {
  return (
    <div className="p-3 rounded-2xl bg-c2-s2/70 border border-c2-linea/50 min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-c2-muted">{etiqueta}</p>
      <p className={`mt-1 font-display text-[24px] leading-none truncate ${color}`}>{children}</p>
    </div>
  )
}

/** Rol de la cuenta en un control segmentado: el cambio se guarda al pulsar. */
function SelectorRol({
  u,
  onCambiar,
}: {
  u: UsuarioAdmin
  onCambiar: (r: UsuarioAdmin['role']) => void
}) {
  const opciones: [UsuarioAdmin['role'], string, ColorPunto][] = [
    [null, 'Corredor', 'gris'],
    ['moderador', 'Moderador', 'violeta'],
    ['admin', 'Admin', 'violeta'],
  ]
  return (
    <div
      role="radiogroup"
      aria-label="Rol del usuario"
      className="grid grid-cols-3 gap-1 p-1 rounded-full bg-c2-s2/70 border border-c2-linea/60"
    >
      {opciones.map(([r, t, c]) => {
        const activo = (u.role ?? null) === r
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => !activo && onCambiar(r)}
            className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-full text-[13px] font-semibold transition-colors ${
              activo
                ? 'bg-c2-card text-text-primary shadow-[0_2px_8px_rgb(0_0_0/0.25)]'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <span
              aria-hidden
              className={`w-2 h-2 rounded-full ${c === 'gris' ? 'bg-c2-muted' : 'bg-c2-morado'}`}
            />
            {t}
          </button>
        )
      })}
    </div>
  )
}

function Historial({ ficha }: { ficha: Ficha | undefined }) {
  if (!ficha) return null
  const bloques = [
    {
      titulo: 'Carreras recientes',
      vacio: 'Sin carreras guardadas',
      icono: 'flag',
      filas: ficha.carreras_recientes.map((c) => ({
        id: c.id,
        titulo: c.titulo,
        nota: `${decimal1(c.km)} km${c.duracion_seg ? ` · ${Math.round(c.duracion_seg / 60)} min` : ''}`,
      })),
    },
    {
      titulo: 'Rutas',
      vacio: 'Sin rutas recorridas',
      icono: 'route',
      filas: (ficha.rutas ?? []).map((r) => ({
        id: r.id,
        titulo: r.nombre,
        nota: `${entero(r.veces)} veces`,
      })),
    },
    {
      titulo: 'Eventos',
      vacio: 'Sin eventos',
      icono: 'event',
      filas: (ficha.eventos ?? []).map((e) => ({
        id: e.id,
        titulo: e.titulo,
        nota: e.lugar || 'Sin lugar',
      })),
    },
  ]
  return (
    <>
      {bloques.map((b) => (
        <div key={b.titulo}>
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-c2-muted">
            {b.titulo}
          </h3>
          {b.filas.length === 0 ? (
            <p className="text-[13px] text-c2-muted">{b.vacio}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {b.filas.map((x) => (
                <li
                  key={x.id}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-c2-s2/60 border border-c2-linea/50"
                >
                  <span aria-hidden className="text-fuchsia-300">
                    <Icono nombre={b.icono} tam={18} />
                  </span>
                  <span className="flex-1 min-w-0 font-semibold text-[14px] text-text-primary truncate">
                    {x.titulo}
                  </span>
                  <span className="shrink-0 text-[12px] text-c2-muted">{x.nota}</span>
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

const PLATAFORMAS: Record<string, string> = { android: 'Android', ios: 'iOS', web: 'Web' }
