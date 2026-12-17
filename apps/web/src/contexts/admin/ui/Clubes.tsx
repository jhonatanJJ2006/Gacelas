import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Portada } from '../../../shared/ui/Portada'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Confirmar,
  ErrorCarga,
  FotoAvatar,
  Icono,
  entero,
  haceCuanto,
  iniciales,
  useAncho,
  useCarga,
} from './kit'
import { esProximo, fechaEvento, urlImagen } from './contenido'
import { FichaPanel, type Seleccion } from './Fichas'
import { EditorClub } from './editores'
import { CargandoLista, Paginador, useDeshacer, usePagina } from './crud'
import { BOTON_BLANCO, BOTON_BORDE, BOTON_VIOLETA, type ColorPunto } from './estiloApp'
import { ChipApp } from './ChipApp'
import type { ClubAdmin, EventoAdmin, FichaClub, FuenteAdmin } from './fuente'

/*
 * Clubes con el estilo de la app de usuario: cada club como una tarjeta con su portada y su
 * logo, sus miembros, los km de 4 semanas y su proximo evento; los filtros en pastillas con su
 * cuenta y el club elegido al lado (en pantallas anchas) o a pantalla completa con Editar,
 * Archivar y Eliminar abajo (en el telefono). Todo en Tailwind con los tokens c2.
 */

type Filtro = 'todos' | 'activos' | 'archivados'

const FILTROS: [Filtro, string, string | null][] = [
  ['todos', 'Todos', null],
  ['activos', 'Activos', 'bg-c2-menta'],
  ['archivados', 'Archivados', 'bg-amber-300'],
]

const DIAS = ['', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const NOMBRE_DIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

const NIVEL: Record<string, [ColorPunto, string]> = {
  todos: ['menta', 'Todos los niveles'],
  principiante: ['menta', 'Principiante'],
  intermedio: ['ambar', 'Intermedio'],
  avanzado: ['peligro', 'Avanzado'],
}
const TIPO: Record<string, string> = { grupo: 'Grupo de running', comunidad: 'Comunidad' }
const ROL: Record<string, [ColorPunto, string]> = {
  owner: ['ambar', 'Fundador'],
  admin: ['violeta', 'Administra'],
}

const BOTON_ELIMINAR =
  'shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full border border-rose-500/70 bg-rose-500/10 text-rose-400 transition-colors hover:bg-rose-500/20 active:scale-[0.98]'

const hora = (c: FichaClub) => (c.training_time ? String(c.training_time).slice(0, 5) : '')
const entrenan = (c: FichaClub) =>
  (c.training_days ?? []).length
    ? (c.training_days ?? []).map((d) => DIAS[d] ?? d).join(', ') + (hora(c) ? ' · ' + hora(c) : '')
    : 'Sin horario'

const pasa = (c: ClubAdmin, k: Filtro) =>
  k === 'archivados' ? Boolean(c.hidden_at) : k === 'activos' ? !c.hidden_at : true

/** Clubes: resumen, filtros, tarjetas con portada y la ficha del club elegido. */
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
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [elegido, setElegido] = useParamUrl('club')
  const [abierto, setAbierto] = useState(Boolean(elegido))
  const [borrar, setBorrar] = useState<ClubAdmin | null>(null)
  const [sel, setSel] = useState<Seleccion>(null)
  const [editando, setEditando] = useState<Partial<ClubAdmin> | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const borrado = useDeshacer(clubes.recargar)
  const cerrar = useCallback(() => setAbierto(false), [])
  const archivar = (c: ClubAdmin) => {
    setErrorAccion(null)
    void f
      .archivarClub(c.id, !c.hidden_at)
      .then(clubes.recargar, (x: Error) => setErrorAccion('No se pudo archivar: ' + x.message))
  }
  // Sin memo: el modo demo cambia la lista en el mismo arreglo al crear un club.
  const todos = (clubes.datos ?? []).filter((c) => c.id !== borrado.oculto)
  const lista = todos
    .filter((c) => pasa(c, filtro))
    .filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))
  const pag = usePagina(lista, 12, [q, filtro])
  // En escritorio la ficha nunca nace vacia: sin eleccion se muestra el primer club.
  const actual = todos.find((c) => c.id === elegido) ?? (ancho ? (lista[0] ?? null) : null) ?? null
  const verFicha = actual != null && (ancho || abierto)
  const pantalla = !ancho
  const mapa = fichas.datos
  const miembros = mapa
    ? [...mapa.values()].reduce((a, c) => a + Number(c.members_count || 0), 0)
    : null
  const km = mapa ? [...mapa.values()].reduce((a, c) => a + Number(c.km_4sem || 0), 0) : null
  const proximos = useMemo(
    () =>
      (eventos.datos ?? [])
        .filter((e) => e.club_id && esProximo(e))
        .sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at))),
    [eventos.datos]
  )

  return (
    <div className="flex flex-col gap-5" data-testid="pantalla-clubes">
      <p className="text-[14px] text-text-secondary">
        {clubes.datos ? (
          <>
            {entero(todos.length)} {todos.length === 1 ? 'club' : 'clubes'}
            {miembros != null && <> · {entero(miembros)} miembros</>}
            {km != null && <> · {entero(Math.round(km))} km en 4 semanas</>}
            {eventos.datos && (
              <>
                {' '}
                · {entero(proximos.length)}{' '}
                {proximos.length === 1 ? 'evento próximo' : 'eventos próximos'}
              </>
            )}
          </>
        ) : (
          'Cargando clubes…'
        )}
      </p>

      <ErrorCarga mensaje={clubes.error} />
      {errorAccion && (
        <p
          role="alert"
          className="px-4 py-3 rounded-2xl border border-rose-500/50 bg-rose-500/10 text-[14px] text-rose-300"
        >
          {errorAccion}
        </p>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <label className="flex items-center gap-2.5 h-11 px-4 rounded-full bg-c2-card border border-c2-linea/70 text-c2-muted lg:w-[260px] focus-within:border-c2-morado/70">
          <Icono nombre="search" tam={18} />
          <input
            aria-label="Buscar clubes"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar club"
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] text-text-primary placeholder:text-c2-muted"
          />
        </label>
        <div
          role="group"
          aria-label="Filtrar clubes"
          className="flex gap-2 overflow-x-auto pb-1 -mb-1 [scrollbar-width:none] lg:flex-1"
        >
          {FILTROS.map(([k, t, punto]) => {
            const n = clubes.datos ? todos.filter((c) => pasa(c, k)).length : null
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
                {punto && <span aria-hidden className={`w-2 h-2 rounded-full ${punto}`} />}
                {t}
                {n != null && (
                  <span
                    aria-hidden
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] leading-5 text-center ${
                      activo ? 'bg-c2-morado text-white' : 'bg-c2-s2 text-text-secondary'
                    }`}
                  >
                    {entero(n)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className={`${BOTON_VIOLETA} shrink-0`}
          onClick={() => setEditando({ name: '', city: 'Loja' })}
        >
          <Icono nombre="add" tam={20} />
          Crear club
        </button>
      </div>

      {!clubes.datos && !clubes.error ? (
        <CargandoLista etiqueta="Cargando clubes" />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px] items-start">
          <section aria-label="Clubes" className="min-w-0 flex flex-col gap-3">
            <h2 className="text-[17px] font-bold text-text-primary">
              {filtro === 'todos'
                ? 'Clubes de Loja'
                : filtro === 'activos'
                  ? 'Clubes activos'
                  : 'Clubes archivados'}{' '}
              · {entero(lista.length)}
            </h2>
            {lista.length === 0 ? (
              <div className="p-8 rounded-[20px] bg-c2-card border border-c2-linea/60 text-center">
                <p className="font-bold text-text-primary">
                  {todos.length === 0
                    ? 'Aún no hay clubes'
                    : q
                      ? 'Ningún club coincide'
                      : 'No hay clubes aquí'}
                </p>
                <p className="mt-1 text-[13px] text-c2-muted">
                  {todos.length === 0
                    ? 'Crea uno con Crear club o espera a que los corredores creen los suyos.'
                    : q
                      ? 'Prueba con otro nombre.'
                      : 'Cambia el filtro para ver los demás.'}
                </p>
              </div>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2" data-testid="clubes-lista">
                {pag.visibles.map((c) => (
                  <TarjetaClub
                    key={c.id}
                    c={c}
                    ficha={mapa?.get(c.id)}
                    evento={proximos.find((e) => e.club_id === c.id)}
                    elegido={!pantalla && actual?.id === c.id}
                    onClick={() => {
                      setElegido(c.id)
                      setAbierto(true)
                    }}
                  />
                ))}
              </div>
            )}
            <Paginador {...pag} nombre="clubes" />
          </section>

          {actual && verFicha && (
            <FichaClubVista
              c={actual}
              ficha={mapa?.get(actual.id)}
              eventos={proximos.filter((e) => e.club_id === actual.id)}
              pantalla={pantalla}
              onCerrar={cerrar}
              onPersona={(id) => setSel({ tipo: 'usuario', id })}
              onEvento={(id) => setSel({ tipo: 'evento', id })}
              onBorrar={() => setBorrar(actual)}
              onEditar={() => setEditando(actual)}
              onArchivar={() => archivar(actual)}
            />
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

/** Logo del club en un cuadro redondeado; sin logo, sus iniciales sobre el degradado de la app. */
function Logo({ c, ficha, tam }: { c: ClubAdmin; ficha?: FichaClub; tam: number }) {
  const logo = urlImagen(ficha?.logo_path)
  const caja = 'shrink-0 rounded-xl border border-white/25 shadow-[0_6px_18px_rgb(0_0_0/0.35)]'
  return logo ? (
    <img
      src={logo}
      alt=""
      loading="lazy"
      className={`${caja} object-cover`}
      style={{ width: tam, height: tam }}
    />
  ) : (
    <span
      aria-hidden
      className={`${caja} flex items-center justify-center bg-gradient-to-br from-c2-morado to-pink-500 font-display text-white`}
      style={{ width: tam, height: tam, fontSize: tam * 0.42 }}
    >
      {iniciales(c.name)}
    </span>
  )
}

/** Archivado (ambar) o activo (punto menta), legible sobre la portada. */
function Estado({ c }: { c: ClubAdmin }) {
  return c.hidden_at ? (
    <span className="inline-flex items-center h-[22px] px-2.5 rounded-full bg-amber-300 text-[#2a1a00] text-[10.5px] font-bold uppercase tracking-wide">
      Archivado
    </span>
  ) : (
    <ChipApp color="menta" sobreFoto>
      Activo
    </ChipApp>
  )
}

/** Un club como tarjeta: portada, logo, miembros y dias, frase, km de 4 semanas y su proximo evento. */
function TarjetaClub({
  c,
  ficha,
  evento,
  elegido,
  onClick,
}: {
  c: ClubAdmin
  ficha?: FichaClub
  evento?: EventoAdmin
  elegido: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={elegido}
      onClick={onClick}
      data-testid={'club-' + c.id}
      className={`group w-full text-left rounded-[20px] overflow-hidden border transition-colors ${
        elegido
          ? 'bg-c2-s2 border-c2-morado shadow-[0_0_0_1px_rgb(168_85_247/0.6),0_12px_32px_rgb(168_85_247/0.18)]'
          : 'bg-c2-card border-c2-linea/60 hover:bg-c2-s2/70'
      }`}
    >
      <Portada
        src={urlImagen(ficha?.cover_path) || null}
        icono="groups"
        testId="portada-club"
        className="relative block h-[176px]"
      >
        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/25"
        />
        <span className="absolute top-3 left-3">
          <Logo c={c} ficha={ficha} tam={40} />
        </span>
        {c.hidden_at && (
          <span className="absolute top-3 right-3">
            <Estado c={c} />
          </span>
        )}
        <span className="absolute left-3.5 right-3.5 bottom-3">
          <span className="block font-display italic uppercase text-[21px] leading-[1.05] text-white truncate">
            {c.name}
          </span>
          <span className="block mt-0.5 text-[12px] text-white/85 truncate">
            {ficha
              ? entero(Number(ficha.members_count)) + ' miembros · ' + entrenan(ficha)
              : 'Cargando…'}
          </span>
        </span>
      </Portada>
      <span className="flex flex-col gap-2.5 px-3.5 py-3">
        <span className="text-[13px] text-text-secondary line-clamp-2">
          {c.frase || c.description || 'Sin descripción'}
        </span>
        {ficha && (
          <span className="flex items-center justify-between gap-2">
            <span className="min-w-0">
              <span className="font-display text-[20px] leading-none text-text-primary">
                {entero(Math.round(Number(ficha.km_4sem || 0)))}
              </span>
              <span className="ml-1.5 text-[12px] text-c2-muted">km · 4 semanas</span>
            </span>
            <Avatares nombres={ficha.miembros.map((m) => m.nombre)} />
          </span>
        )}
        {evento ? (
          <span className="flex items-center gap-2 h-9 px-3 rounded-xl bg-c2-s2/80 border border-c2-linea/50 text-[12px] font-semibold text-text-primary min-w-0">
            <span aria-hidden className="shrink-0 w-2 h-2 rounded-full bg-c2-menta" />
            <span className="truncate">
              {evento.title} · {fechaEvento(evento.starts_at)}
            </span>
          </span>
        ) : (
          <span className="text-[12px] text-c2-muted">Sin eventos próximos</span>
        )}
      </span>
    </button>
  )
}

function Avatares({ nombres }: { nombres: string[] }) {
  if (nombres.length === 0) return null
  return (
    <span aria-hidden className="shrink-0 flex -space-x-2">
      {nombres.slice(0, 3).map((n, i) => (
        <span key={i} className="rounded-full ring-2 ring-c2-card">
          <FotoAvatar nombre={n} tam={26} />
        </span>
      ))}
    </span>
  )
}

/** El club elegido: al lado de la lista o, en el telefono, a pantalla completa. */
function FichaClubVista({
  c,
  ficha,
  eventos,
  pantalla,
  onCerrar,
  onPersona,
  onEvento,
  onBorrar,
  onEditar,
  onArchivar,
}: {
  c: ClubAdmin
  ficha?: FichaClub
  eventos: EventoAdmin[]
  pantalla: boolean
  onCerrar: () => void
  onPersona: (id: string) => void
  onEvento: (id: string) => void
  onBorrar: () => void
  onEditar: () => void
  onArchivar: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!pantalla) return
    ref.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [pantalla, onCerrar])

  const portada = (
    <Portada
      src={urlImagen(ficha?.cover_path) || null}
      icono="groups"
      testId="portada-club"
      className={`relative block ${pantalla ? 'h-[300px]' : 'h-[210px]'}`}
    >
      <span
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40"
      />
      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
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
          <Logo c={c} ficha={ficha} tam={52} />
        )}
        <Estado c={c} />
      </div>
      <div className="absolute left-4 right-4 bottom-3 flex items-end gap-3">
        {pantalla && <Logo c={c} ficha={ficha} tam={56} />}
        <div className="min-w-0">
          <h2 className="font-display italic uppercase text-[28px] leading-[1.02] text-white">
            {c.name}
          </h2>
          {(c.frase || pantalla) && (
            <p className="mt-1 text-[12.5px] text-white/85 line-clamp-2">
              {c.frase ? '“' + c.frase + '”' : c.description}
            </p>
          )}
        </div>
      </div>
    </Portada>
  )
  const cuerpo = (
    <CuerpoClub c={c} ficha={ficha} eventos={eventos} onPersona={onPersona} onEvento={onEvento} />
  )
  const acciones = (
    <div className="flex gap-2.5">
      <button
        type="button"
        onClick={onEditar}
        data-testid="editar-club"
        className={`${BOTON_BLANCO} flex-1`}
      >
        Editar
      </button>
      <button
        type="button"
        onClick={onArchivar}
        data-testid="archivar-club"
        className={`${BOTON_BORDE} flex-1`}
      >
        {c.hidden_at ? 'Reactivar' : 'Archivar'}
      </button>
      <button
        type="button"
        onClick={onBorrar}
        aria-label={'Eliminar ' + c.name}
        title="Eliminar club"
        className={BOTON_ELIMINAR}
      >
        <Icono nombre="delete" tam={20} />
      </button>
    </div>
  )

  if (pantalla)
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-label={c.name}
        data-testid="ficha-club"
        className="fixed inset-0 z-50 flex flex-col bg-c2-bg outline-none"
      >
        <div className="flex-1 overflow-y-auto">
          {portada}
          <div className="px-4 pt-4 pb-6">{cuerpo}</div>
        </div>
        <div className="shrink-0 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-c2-card/95 backdrop-blur-md border-t border-c2-linea/60 rounded-t-[24px]">
          {acciones}
        </div>
      </div>
    )

  return (
    <aside
      aria-label={c.name}
      data-testid="ficha-club"
      className="relative min-w-0 overflow-hidden rounded-[24px] bg-c2-card border border-c2-linea/60 shadow-[0_20px_50px_rgb(0_0_0/0.25)] xl:sticky xl:top-4"
    >
      {portada}
      <div className="px-4 pt-4 pb-4 flex flex-col gap-5">
        {cuerpo}
        {acciones}
      </div>
    </aside>
  )
}

function CuerpoClub({
  c,
  ficha,
  eventos,
  onPersona,
  onEvento,
}: {
  c: ClubAdmin
  ficha?: FichaClub
  eventos: EventoAdmin[]
  onPersona: (id: string) => void
  onEvento: (id: string) => void
}) {
  const { href } = useEnlaces()
  const nivel = ficha ? NIVEL[ficha.level] : undefined
  const enlace = c.link_url && /^https?:\/\//i.test(c.link_url) ? c.link_url : null
  return (
    <div className="flex flex-col gap-5">
      {c.hidden_at && (
        <p
          data-testid="club-archivado"
          className="px-3.5 py-2.5 rounded-2xl border border-amber-300/50 bg-amber-300/10 text-[13px] font-semibold text-amber-200"
        >
          Archivado: no se ve en la app
        </p>
      )}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {ficha && TIPO[ficha.kind] && <ChipApp color="violeta">{TIPO[ficha.kind]}</ChipApp>}
          {nivel && <ChipApp color={nivel[0]}>{nivel[1]}</ChipApp>}
          {(ficha?.city || c.city) && <ChipApp color="gris">{ficha?.city || c.city}</ChipApp>}
        </div>
        {c.frase && c.description && (
          <p className="text-[13.5px] leading-relaxed text-text-secondary">{c.description}</p>
        )}
        {enlace && (
          <a
            href={enlace}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start text-[13px] font-bold text-c2-violeta hover:underline break-all"
          >
            {enlace.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}
          </a>
        )}
      </div>

      {ficha ? (
        <div className="grid grid-cols-3 gap-2">
          <Cajita etiqueta="Miembros">{entero(Number(ficha.members_count))}</Cajita>
          <Cajita etiqueta="Km 4 sem.">{entero(Math.round(Number(ficha.km_4sem || 0)))}</Cajita>
          <Cajita etiqueta="Eventos">{entero(eventos.length)}</Cajita>
        </div>
      ) : (
        <p className="text-[13px] text-c2-muted">Cargando…</p>
      )}

      {ficha && (
        <Bloque
          titulo="Entrenan"
          extra={[hora(ficha), ficha.meeting_place || ficha.city].filter(Boolean).join(' · ')}
        >
          {(ficha.training_days ?? []).length ? (
            <ul aria-label={'Días de entrenamiento: ' + entrenan(ficha)} className="flex gap-1.5">
              {LETRAS.map((l, i) => {
                const si = (ficha.training_days ?? []).includes(i + 1)
                return (
                  <li
                    key={l}
                    title={NOMBRE_DIA[i]}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      si
                        ? 'bg-c2-morado text-white'
                        : 'bg-c2-s2 text-c2-muted border border-c2-linea/50'
                    }`}
                  >
                    {l}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-[13px] text-c2-muted">Sin horario publicado.</p>
          )}
        </Bloque>
      )}

      {ficha && ficha.miembros.length > 0 && (
        <Bloque titulo="Miembros" extra={`${entero(Number(ficha.members_count))} en total`}>
          <ul className="flex flex-col gap-2">
            {ficha.miembros.slice(0, 4).map((m) => {
              const rol = ROL[m.role]
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    aria-label={'Ver a ' + m.nombre}
                    onClick={() => onPersona(m.id)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-[16px] bg-c2-s2/70 border border-c2-linea/50 text-left transition-colors hover:bg-c2-s2"
                  >
                    <FotoAvatar nombre={m.nombre} tam={32} />
                    <span className="flex-1 min-w-0 font-bold text-[13.5px] text-text-primary truncate">
                      {m.nombre}
                    </span>
                    {rol ? (
                      <ChipApp color={rol[0]}>{rol[1]}</ChipApp>
                    ) : (
                      <span className="shrink-0 text-[12px] text-c2-muted">Miembro</span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </Bloque>
      )}

      <Bloque
        titulo="Próximos eventos"
        extra={
          <Link
            to={href('eventos')}
            className="text-[12px] font-bold text-c2-violeta hover:underline"
          >
            Ver eventos
          </Link>
        }
      >
        {eventos.length === 0 ? (
          <p className="text-[13px] text-c2-muted">Sin eventos próximos.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {eventos.slice(0, 3).map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  aria-label={'Ver ' + e.title}
                  onClick={() => onEvento(e.id)}
                  className="w-full flex items-center gap-3 p-2 rounded-[16px] bg-c2-s2/70 border border-c2-linea/50 text-left transition-colors hover:bg-c2-s2"
                >
                  <DiaEvento iso={e.starts_at} />
                  <span className="min-w-0">
                    <span className="block font-bold text-[13.5px] text-text-primary truncate">
                      {e.title}
                    </span>
                    <span className="block text-[12px] text-c2-muted">
                      {fechaEvento(e.starts_at)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Bloque>

      {ficha && ficha.posts.length > 0 && (
        <Bloque titulo="Lo último del club">
          <div className="flex flex-col gap-2">
            {ficha.posts.slice(0, 2).map((p, i) => (
              <blockquote
                key={i}
                className="p-3.5 rounded-[16px] bg-c2-s2/70 border border-c2-linea/50"
              >
                <p className="text-[13.5px] text-text-primary">{p.body}</p>
                <cite className="mt-1.5 block not-italic text-[12px] text-c2-muted">
                  {p.autor} · {haceCuanto(p.fecha)}
                </cite>
              </blockquote>
            ))}
          </div>
        </Bloque>
      )}
    </div>
  )
}

/** Dia y mes del evento en una caja violeta, como en la app. */
function DiaEvento({ iso }: { iso: string | null }) {
  if (!iso) return null
  const fecha = new Date(iso)
  return (
    <span className="shrink-0 w-11 h-11 rounded-xl bg-c2-morado/25 border border-c2-violeta/50 flex flex-col items-center justify-center">
      <span className="font-display text-[18px] leading-none text-white">{fecha.getDate()}</span>
      <span className="mt-0.5 text-[9px] font-bold uppercase text-c2-violeta">
        {fecha.toLocaleDateString('es-EC', { month: 'short' }).replace('.', '')}
      </span>
    </span>
  )
}

function Bloque({
  titulo,
  extra,
  children,
}: {
  titulo: string
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-c2-muted">{titulo}</h3>
        {typeof extra === 'string' ? (
          <span className="text-[12px] text-c2-muted truncate">{extra}</span>
        ) : (
          extra
        )}
      </div>
      {children}
    </div>
  )
}

function Cajita({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="p-3 rounded-2xl bg-c2-s2/70 border border-c2-linea/50 min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-c2-muted">{etiqueta}</p>
      <p className="mt-1 font-display text-[22px] leading-none text-text-primary truncate">
        {children}
      </p>
    </div>
  )
}
