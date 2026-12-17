import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { MapaTrazo } from './MapaAdmin'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Confirmar,
  ErrorCarga,
  FotoAvatar,
  Icono,
  decimal1,
  entero,
  iniciales,
  useAncho,
  useCarga,
  useCargaImagen,
} from './kit'
import { EditorEvento } from './editores'
import { CargandoLista, useDeshacer, usePagina } from './crud'
import { enDias, esProximo, fechaEvento, ordenarEventos, primeraMayuscula } from './contenido'
import { BOTON_BLANCO, BOTON_BORDE, BOTON_VIOLETA, precioCorto } from './estiloApp'
import { ChipApp } from './ChipApp'
import { FichaPanel, type Seleccion } from './Fichas'
import { clicTeclado } from './teclado'
import type { ClubAdmin, EventoAdmin, FuenteAdmin, RutaAdmin } from './fuente'

/*
 * Eventos con el estilo de la app de usuario: pestanas con su cuenta, los clubes como chips, el
 * aviso de pagos por revisar, las portadas en cuadricula y la ficha del evento elegido al lado
 * (en pantallas anchas) o a pantalla completa con la barra de acciones abajo (en el telefono).
 * Todo en Tailwind con los tokens c2, asi funciona en modo claro y oscuro.
 */

type Filtro = 'proximos' | 'borradores' | 'finalizados' | 'todos'

const cumple = (e: EventoAdmin, f: Filtro, ahora = Date.now()) =>
  f === 'proximos'
    ? e.published && esProximo(e, ahora)
    : f === 'borradores'
      ? !e.published
      : f === 'finalizados'
        ? !esProximo(e, ahora)
        : true

const FILTROS: Filtro[] = ['proximos', 'borradores', 'finalizados', 'todos']
const NOMBRES: Record<Filtro, string> = {
  proximos: 'Próximos',
  borradores: 'Borradores',
  finalizados: 'Finalizados',
  todos: 'Todos',
}
const TITULOS: Record<Filtro, string> = {
  proximos: 'Próximos publicados',
  borradores: 'Borradores sin publicar',
  finalizados: 'Eventos finalizados',
  todos: 'Todos los eventos',
}

/** Fondo de neon para el evento sin portada (el mismo del Inicio). */
const NEON =
  'bg-[radial-gradient(90%_60%_at_70%_20%,rgb(168_85_247/0.45),transparent_65%),radial-gradient(70%_50%_at_20%_0%,rgb(236_72_153/0.35),transparent_60%),linear-gradient(180deg,#1d0b26,#0a050d)]'

const PASTILLA =
  'shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-bold border transition-colors'
const PASTILLA_ACTIVA = 'bg-text-primary text-c2-bg border-transparent'
const PASTILLA_QUIETA =
  'bg-c2-card text-text-secondary border-c2-linea/70 hover:text-text-primary hover:border-c2-linea'
const PASTILLA_CLUB = 'bg-c2-morado/20 text-c2-violeta border-c2-morado/50'

const norm = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const horaDe = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) : null

const precioDe = (e: EventoAdmin) =>
  e.es_pagado ? (precioCorto(e.precio ?? null, e.moneda) ?? 'Pagado') : 'Gratis'

function estadoDe(e: EventoAdmin) {
  if (!e.published) return { color: 'ambar' as const, texto: 'Borrador' }
  if (e.starts_at && !esProximo(e)) return { color: 'gris' as const, texto: 'Finalizado' }
  return { color: 'menta' as const, texto: 'Publicado' }
}

const cuantosPagos = (n: number) => (n === 1 ? '1 pago por revisar' : `${n} pagos por revisar`)

export function Eventos({ f }: { f: FuenteAdmin }) {
  const ancho = useAncho()
  const eventos = useCarga<EventoAdmin[]>(() => f.eventos(), [f])
  const clubes = useCarga<ClubAdmin[]>(() => f.clubes(), [f])
  const inscritosRango = useCarga(() => f.estadisticas(enDias(-365), enDias(365)), [f])
  const [filtroUrl, setFiltroUrl] = useParamUrl('filtro')
  const filtro: Filtro =
    filtroUrl === 'borradores' || filtroUrl === 'finalizados' || filtroUrl === 'proximos'
      ? filtroUrl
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
  const pendientes = pagos.datos?.length ?? 0
  const pagosDe = (id: string) => (pagos.datos ?? []).filter((p) => p.event_id === id).length
  const poner = (k: Filtro) => setFiltroUrl(k === 'todos' ? null : k)
  const crear = () => setEditando({ title: '', published: false, distance_km: 0 })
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
    <div className="flex flex-col gap-5 pb-24 xl:pb-8" data-testid="pantalla-eventos">
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto text-sm text-text-secondary">
          {eventos.datos ? (
            <>
              <b className="text-text-primary">{entero(proximos.length)} próximos</b>
              {inscritosRango.datos ? ' con ' + entero(inscritosProx) + ' inscritos' : ''}
              {' · ' + entero(todos.length) + ' en total'}
            </>
          ) : (
            'Comunidad · Loja'
          )}
        </p>
        <label className="relative flex-1 min-w-[200px] sm:max-w-xs">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 flex text-c2-muted">
            <Icono nombre="search" tam={20} />
          </span>
          <input
            aria-label="Buscar eventos"
            value={q}
            onChange={(e) => setBuscarUrl(e.target.value || null)}
            placeholder="Buscar evento o lugar"
            className="w-full h-11 pl-11 pr-4 rounded-full bg-c2-card border border-c2-linea/70 text-sm text-text-primary placeholder:text-c2-muted outline-none focus:border-c2-violeta"
          />
        </label>
        {pendientes === 0 && (
          <button
            type="button"
            onClick={() => setVista('pagos')}
            data-testid="ir-pagos"
            className={`${PASTILLA} h-11 ${PASTILLA_QUIETA}`}
          >
            <Icono nombre="receipt_long" tam={18} />
            Pagos
          </button>
        )}
        <button type="button" onClick={crear} className={BOTON_VIOLETA}>
          <Icono nombre="add" tam={20} />
          Crear evento
        </button>
      </div>

      {pendientes > 0 && (
        <section
          aria-label="Pagos por revisar"
          className="flex items-center gap-3 p-3 pl-4 rounded-[20px] bg-amber-300/10 border border-amber-300/35"
        >
          <span className="w-10 h-10 rounded-xl bg-amber-300 text-[#2a1a00] flex items-center justify-center shrink-0">
            <Icono nombre="receipt_long" tam={22} />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-sm font-bold text-text-primary">{cuantosPagos(pendientes)}</b>
            <span className="block text-xs text-text-secondary truncate">
              Comprobantes de inscripción de los eventos pagados.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setVista('pagos')}
            data-testid="ir-pagos"
            className="shrink-0 h-10 px-4 rounded-full bg-amber-300 text-[#2a1a00] text-sm font-bold transition-transform active:scale-[0.98]"
          >
            Revisar pagos
          </button>
        </section>
      )}

      <div
        role="group"
        aria-label="Filtrar eventos"
        data-testid="filtros-eventos"
        className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1"
      >
        {FILTROS.map((k) => {
          const activo = filtro === k
          return (
            <button
              key={k}
              type="button"
              aria-pressed={activo}
              onClick={() => poner(k)}
              className={`${PASTILLA} ${activo ? PASTILLA_ACTIVA : PASTILLA_QUIETA}`}
            >
              {NOMBRES[k]}
              <span
                className={`min-w-6 h-6 px-1.5 rounded-full text-xs font-bold flex items-center justify-center ${
                  activo ? 'bg-c2-morado text-white' : 'bg-c2-s2 text-text-primary'
                }`}
              >
                {eventos.datos ? entero(cuenta(k)) : '-'}
              </span>
            </button>
          )
        })}
      </div>

      {historias.length > 1 && (
        <div
          role="group"
          aria-label="Eventos por club"
          data-testid="historias-clubes"
          className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1 -mt-2"
        >
          <button
            type="button"
            aria-pressed={clubSel == null}
            onClick={() => setClubSel(null)}
            className={`${PASTILLA} h-9 text-[13px] ${
              clubSel == null ? PASTILLA_CLUB : PASTILLA_QUIETA
            }`}
          >
            Todos los clubes
          </button>
          {historias.map((h) => {
            const activo = clubSel === h.id
            return (
              <button
                key={h.id}
                type="button"
                aria-pressed={activo}
                onClick={() => setClubSel(activo ? null : h.id)}
                className={`${PASTILLA} h-9 pl-1.5 text-[13px] ${
                  activo ? PASTILLA_CLUB : PASTILLA_QUIETA
                }`}
              >
                <span
                  aria-hidden
                  className="w-6 h-6 rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white text-[10px] font-bold flex items-center justify-center"
                >
                  {iniciales(h.nombre)}
                </span>
                {h.nombre}
                <span className="text-c2-muted font-semibold">{entero(h.n)}</span>
              </button>
            )
          })}
        </div>
      )}

      <ErrorCarga mensaje={eventos.error} />
      {errorAccion && (
        <p
          role="alert"
          className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-sm text-text-primary"
        >
          {errorAccion}
        </p>
      )}

      {!eventos.datos && !eventos.error ? (
        <CargandoLista etiqueta="Cargando eventos" />
      ) : eventos.datos?.length === 0 ? (
        <Vacio titulo="Aún no hay eventos" texto="Crea el primero con el botón Crear evento." />
      ) : (
        <div className="grid gap-5 items-start xl:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-label={TITULOS[filtro]} className="min-w-0">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <h2 className="text-lg font-bold text-text-primary">{TITULOS[filtro]}</h2>
              <span className="text-[13px] text-c2-muted">{entero(lista.length)} eventos</span>
            </div>
            {lista.length === 0 ? (
              <Vacio
                titulo={q ? 'Ningún evento coincide' : 'Ningún evento en este filtro'}
                texto={q ? 'Prueba con otro nombre o lugar.' : 'Elige otra pestaña arriba.'}
              />
            ) : (
              <ul
                className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3"
                data-testid="eventos-lista"
              >
                {pag.visibles.map((e) => (
                  <li key={e.id}>
                    <TarjetaEvento
                      e={e}
                      inscritos={inscritos.get(e.id)}
                      pagos={pagosDe(e.id)}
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
            <Paginas {...pag} />
          </section>
          {verFicha && actual && (
            <FichaEventoApp
              f={f}
              e={actual}
              pantalla={!ancho}
              club={nombreClub(actual.club_id)}
              inscritos={inscritos.get(actual.id)}
              pagos={pagosDe(actual.id)}
              onCerrar={() => setAbierto(false)}
              onPagos={() => setVista('pagos')}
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

function Vacio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="p-5 rounded-[20px] border border-dashed border-c2-linea bg-c2-card/50">
      <p className="font-bold text-text-primary">{titulo}</p>
      <p className="mt-1 text-[13px] text-text-secondary">{texto}</p>
    </div>
  )
}

function Paginas({
  pagina,
  paginas,
  setPagina,
  total,
  tam,
}: {
  pagina: number
  paginas: number
  setPagina: (n: number) => void
  total: number
  tam: number
}) {
  if (paginas <= 1) return null
  const desde = pagina * tam + 1
  const hasta = Math.min(total, desde + tam - 1)
  const flecha =
    'h-10 px-4 rounded-full border border-c2-linea/70 bg-c2-card text-sm font-bold text-text-primary disabled:opacity-40'
  return (
    <nav
      aria-label="Páginas de eventos"
      data-testid="paginador"
      className="mt-4 flex items-center justify-between gap-3"
    >
      <button
        type="button"
        className={flecha}
        disabled={pagina === 0}
        onClick={() => setPagina(pagina - 1)}
      >
        Anterior
      </button>
      <span className="text-[13px] text-text-secondary" aria-live="polite">
        {desde}-{hasta} de {total} eventos
      </span>
      <button
        type="button"
        className={flecha}
        disabled={pagina >= paginas - 1}
        onClick={() => setPagina(pagina + 1)}
      >
        Siguientes
      </button>
    </nav>
  )
}

/** Caja de fecha sobre la portada: dia de la semana, numero y mes. */
function FechaSobreFoto({ iso }: { iso: string | null }) {
  if (!iso) return null
  const fecha = new Date(iso)
  const dia = fecha.toLocaleDateString('es-EC', { weekday: 'short' }).replace('.', '').toUpperCase()
  const mes = fecha.toLocaleDateString('es-EC', { month: 'short' }).replace('.', '')
  return (
    <span className="inline-flex flex-col items-center justify-center w-11 h-[52px] rounded-lg bg-black/55 backdrop-blur-md border border-white/15 leading-none text-white">
      <span className="text-[9.5px] font-bold tracking-wider text-violet-200">{dia}</span>
      <span className="font-display text-[21px] mt-0.5">{fecha.getDate()}</span>
      <span className="text-[9.5px] text-white/70">{mes}</span>
    </span>
  )
}

/** Barra de cupo: inscritos sobre el maximo; ambar cuando queda poco. */
function BarraCupo({
  inscritos,
  cupo,
  fondo = 'bg-white/15',
}: {
  inscritos: number
  cupo: number
  fondo?: string
}) {
  const pct = Math.min(100, Math.round((inscritos / cupo) * 100))
  return (
    <span aria-hidden className={`block w-full h-1.5 rounded-full overflow-hidden ${fondo}`}>
      <span
        className={`block h-full rounded-full ${
          pct >= 90 ? 'bg-amber-300' : 'bg-gradient-to-r from-c2-morado to-fuchsia-500'
        }`}
        style={{ width: pct + '%' }}
      />
    </span>
  )
}

function TarjetaEvento({
  e,
  inscritos,
  pagos,
  elegido,
  onClick,
}: {
  e: EventoAdmin
  inscritos?: number
  pagos: number
  elegido: boolean
  onClick: () => void
}) {
  const portada = useCargaImagen(e.cover_url)
  const sinFoto = portada.estado === 'sin' || portada.estado === 'error'
  const estado = estadoDe(e)
  const hora = horaDe(e.starts_at)
  const cupo = e.max_participants ?? null
  return (
    <button
      type="button"
      data-testid="tarjeta-evento"
      data-portada={portada.estado}
      aria-pressed={elegido}
      onClick={onClick}
      className={`group relative block w-full text-left aspect-[16/11] sm:aspect-[4/5] rounded-[20px] overflow-hidden border text-white transition ${
        elegido
          ? 'border-transparent ring-2 ring-c2-violeta ring-offset-2 ring-offset-c2-bg'
          : 'border-white/10 hover:border-white/30'
      } ${sinFoto ? 'sin-foto' : 'con-foto'}`}
    >
      <span aria-hidden className={`absolute inset-0 ${NEON}`} />
      {e.cover_url && portada.estado !== 'error' && (
        <>
          {portada.estado === 'cargando' && (
            <span
              aria-hidden
              data-testid="flyer-skeleton"
              className="absolute inset-0 animate-pulse bg-white/5"
            />
          )}
          <img
            ref={portada.ref}
            src={e.cover_url}
            alt=""
            loading="lazy"
            data-listo={portada.estado === 'listo'}
            onLoad={portada.onLoad}
            onError={portada.onError}
            className={`adm-flyer-img absolute inset-0 w-full h-full object-cover transition duration-500 group-hover:scale-105 ${
              portada.estado === 'listo' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      )}
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-black/95 via-black/60 to-transparent"
      />
      <span className="absolute top-3 left-3">
        <FechaSobreFoto iso={e.starts_at} />
      </span>
      <span className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
        {e.is_official && (
          <ChipApp color="violeta" sobreFoto>
            Gacelas oficial
          </ChipApp>
        )}
        <ChipApp color={estado.color} sobreFoto>
          {estado.texto}
        </ChipApp>
        {pagos > 0 && (
          <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-amber-300 text-[#2a1a00] text-[11px] font-bold">
            {pagos === 1 ? '1 pago' : `${pagos} pagos`}
          </span>
        )}
      </span>
      <span className="absolute inset-x-0 bottom-0 p-4 flex flex-col gap-1.5">
        <span className="font-display uppercase text-[26px] leading-[0.95] tracking-wide line-clamp-2">
          {e.title}
        </span>
        <span className="text-[12.5px] text-white/80 truncate">
          {[hora, e.location || 'Lugar por confirmar'].filter(Boolean).join(' · ')}
        </span>
        <span className="mt-1 flex items-center gap-2.5">
          <span className="shrink-0 inline-flex items-center h-6 px-2.5 rounded-full bg-white/15 border border-white/15 text-[11px] font-bold">
            {precioDe(e)}
          </span>
          {cupo && inscritos != null ? (
            <span className="flex-1 min-w-0 flex items-center gap-2">
              <BarraCupo inscritos={inscritos} cupo={cupo} />
              <span className="shrink-0 text-[11px] text-white/75 tabular-nums">
                {entero(inscritos)}/{entero(cupo)}
              </span>
            </span>
          ) : (
            <span className="text-[11.5px] text-white/75">
              {inscritos != null
                ? entero(inscritos) + ' inscritos'
                : decimal1(e.distance_km) + ' km'}
            </span>
          )}
        </span>
      </span>
    </button>
  )
}

function Cajita({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="p-3 rounded-2xl bg-c2-s2/70 border border-c2-linea/50 min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-c2-muted">{etiqueta}</p>
      <p className="mt-1 font-display text-[22px] leading-none text-text-primary truncate">
        {children}
      </p>
    </div>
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
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <h3 className="text-[13px] font-bold uppercase tracking-wider text-c2-muted">{titulo}</h3>
        {extra}
      </div>
      {children}
    </div>
  )
}

function FichaEventoApp({
  f,
  e,
  pantalla,
  club,
  inscritos,
  pagos,
  onCerrar,
  onPagos,
  onEditar,
  onBorrar,
  onPublicar,
  onPersona,
}: {
  f: FuenteAdmin
  e: EventoAdmin
  /** En el telefono la ficha ocupa la pantalla entera, con la barra de acciones abajo. */
  pantalla: boolean
  club?: string
  inscritos?: number
  pagos: number
  onCerrar: () => void
  onPagos: () => void
  onEditar: () => void
  onBorrar: () => void
  onPublicar: () => void
  onPersona: (id: string) => void
}) {
  const { href } = useEnlaces()
  const idTitulo = useId()
  const ref = useRef<HTMLDivElement>(null)
  const ficha = useCarga(() => f.eventoFicha(e.id), [f, e.id])
  const rutas = useCarga<RutaAdmin[]>(() => f.rutas(), [f])
  const usuarios = useCarga(() => f.usuarios(), [f])
  const portada = useCargaImagen(e.cover_url)
  const d = ficha.datos?.id === e.id ? ficha.datos : null
  const ruta = d?.route_id ? (rutas.datos ?? []).find((r) => r.id === d.route_id) : undefined
  const foto = (id: string) => (usuarios.datos ?? []).find((u) => u.id === id)?.avatar_url ?? null
  const estado = estadoDe(e)
  const cupo = e.max_participants ?? d?.cupo ?? null
  const n = inscritos ?? d?.inscritos.length ?? null
  const libres = cupo && n != null ? Math.max(0, cupo - n) : 0

  useEffect(() => {
    if (!pantalla) return
    ref.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [pantalla, onCerrar])

  const acciones = (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onEditar} className={`${BOTON_BLANCO} flex-1`}>
        <Icono nombre="edit" tam={18} />
        Editar
      </button>
      <button
        type="button"
        onClick={onPublicar}
        className={`${e.published ? BOTON_BORDE : BOTON_VIOLETA} flex-1`}
      >
        {e.published ? 'Despublicar' : 'Publicar'}
      </button>
      <button
        type="button"
        onClick={onBorrar}
        aria-label={'Eliminar ' + e.title}
        data-testid="eliminar-evento"
        className="shrink-0 w-11 h-11 rounded-full border border-rose-500/45 text-rose-400 flex items-center justify-center transition-colors hover:bg-rose-500/10"
      >
        <Icono nombre="delete" tam={20} />
      </button>
    </div>
  )

  const cuerpo = (
    <>
      <div
        className={`relative ${pantalla ? 'h-[280px]' : 'h-[210px]'} overflow-hidden text-white`}
      >
        <span aria-hidden className={`absolute inset-0 ${NEON}`} />
        {e.cover_url && portada.estado !== 'error' && (
          <img
            ref={portada.ref}
            src={e.cover_url}
            alt=""
            onLoad={portada.onLoad}
            onError={portada.onError}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              portada.estado === 'listo' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[75%] bg-gradient-to-t from-black/95 via-black/55 to-transparent"
        />
        {pantalla && (
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Volver a la lista"
            className="absolute top-3 left-3 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center"
          >
            <Icono nombre="arrow_back" tam={22} />
          </button>
        )}
        <span className="absolute top-3 right-3 flex gap-1.5">
          <ChipApp color={estado.color} sobreFoto>
            {estado.texto}
          </ChipApp>
          <ChipApp color="violeta" sobreFoto>
            {precioDe(e)}
          </ChipApp>
        </span>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <h2
            id={idTitulo}
            className="font-display uppercase text-[30px] leading-[0.95] tracking-wide line-clamp-2"
          >
            {e.title}
          </h2>
          <p className="mt-1.5 text-[13px] text-white/80">
            {primeraMayuscula(fechaEvento(e.starts_at, true))}
          </p>
        </div>
      </div>

      <div className="p-5 flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-2">
          <Cajita etiqueta="Distancia">{decimal1(e.distance_km)} km</Cajita>
          <Cajita etiqueta="Inscritos">{n != null ? entero(n) : '-'}</Cajita>
          <Cajita etiqueta="Precio">{precioDe(e)}</Cajita>
        </div>

        {cupo && n != null ? (
          <div className="flex flex-col gap-1.5">
            <BarraCupo inscritos={n} cupo={cupo} fondo="bg-c2-s2" />
            <p className="text-[12.5px] text-text-secondary">
              {Math.min(100, Math.round((n / cupo) * 100))} % del cupo ·{' '}
              {libres === 0
                ? 'Cupo lleno'
                : entero(libres) + (libres === 1 ? ' lugar libre' : ' lugares libres')}
            </p>
          </div>
        ) : (
          <p className="text-[12.5px] text-text-secondary">Sin límite de cupo.</p>
        )}

        {pagos > 0 && (
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-amber-300/10 border border-amber-300/35">
            <span className="w-9 h-9 rounded-xl bg-amber-300 text-[#2a1a00] flex items-center justify-center shrink-0">
              <Icono nombre="receipt_long" tam={20} />
            </span>
            <span className="flex-1 min-w-0 text-sm font-bold text-text-primary">
              {cuantosPagos(pagos)}
            </span>
            <button
              type="button"
              onClick={onPagos}
              className="shrink-0 h-9 px-4 rounded-full bg-amber-300 text-[#2a1a00] text-[13px] font-bold"
            >
              Revisar
            </button>
          </div>
        )}

        {ruta && ruta.path.length > 1 ? (
          <Bloque titulo="Recorrido">
            <div className="rounded-2xl overflow-hidden border border-c2-linea/60">
              <MapaTrazo
                puntos={ruta.path}
                etiqueta={'Salida y recorrido de ' + e.title}
                alto={pantalla ? 220 : 190}
              />
            </div>
            <p className="mt-1.5 text-[12px] text-c2-muted">
              Salida en el punto verde. Recorrido: {ruta.name}.
            </p>
          </Bloque>
        ) : (
          d && (
            <p className="p-3 rounded-2xl bg-c2-s2/60 text-[12.5px] text-text-secondary">
              Este evento no tiene una ruta asociada: el punto de salida es{' '}
              {e.location || 'por confirmar'}.
            </p>
          )
        )}

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13.5px]">
          <dt className="text-c2-muted">Lugar</dt>
          <dd className="text-text-primary text-right truncate">{e.location || 'Sin lugar'}</dd>
          <dt className="text-c2-muted">Organiza</dt>
          <dd className="text-right">
            {club ? (
              <Link to={href('clubes', { club: e.club_id })} className="font-bold text-c2-violeta">
                {club}
              </Link>
            ) : (
              <span className="text-text-primary">Runcity</span>
            )}
          </dd>
          <dt className="text-c2-muted">Visible en la app</dt>
          <dd className="text-text-primary text-right">{e.published ? 'Sí' : 'No'}</dd>
        </dl>

        <Bloque titulo="Descripción">
          <p className="text-[13.5px] leading-relaxed text-text-secondary">
            {e.description || 'Sin descripción.'}
          </p>
        </Bloque>

        {d && d.inscritos.length > 0 && (
          <Bloque
            titulo="Inscritos"
            extra={<span className="text-[12px] text-c2-muted">{entero(d.inscritos.length)}</span>}
          >
            <ul className="flex flex-col">
              {d.inscritos.slice(0, 5).map((p) => (
                <li
                  key={p.id}
                  aria-label={'Ver a ' + p.nombre}
                  className="flex items-center gap-3 py-2 px-2 -mx-2 rounded-xl cursor-pointer text-c2-muted hover:bg-c2-s2/70"
                  {...clicTeclado(() => onPersona(p.id))}
                >
                  <FotoAvatar nombre={p.nombre} url={foto(p.id)} tam={34} />
                  <span className="flex-1 min-w-0">
                    <b className="block text-[13.5px] text-text-primary truncate">{p.nombre}</b>
                    <span className="text-[12px]">
                      {p.estado === 'waitlist' ? 'Lista de espera' : 'Confirmado'}
                    </span>
                  </span>
                  <Icono nombre="chevron_right" tam={18} />
                </li>
              ))}
            </ul>
            {d.inscritos.length > 5 && (
              <p className="mt-1 text-[12px] text-c2-muted">
                Y {entero(d.inscritos.length - 5)} más.
              </p>
            )}
          </Bloque>
        )}

        {d && d.resultados.length > 0 && (
          <Bloque titulo="Resultados">
            <ol className="flex flex-col gap-1.5">
              {d.resultados.slice(0, 5).map((r, i) => (
                <li key={i} className="flex items-center gap-3 text-[13.5px]">
                  <b className="w-7 h-7 rounded-full bg-c2-s2 text-text-primary text-xs flex items-center justify-center">
                    {r.puesto ?? '-'}
                  </b>
                  <span className="flex-1 min-w-0 truncate text-text-primary">{r.nombre}</span>
                  {r.km != null && <span className="text-c2-muted">{decimal1(r.km)} km</span>}
                </li>
              ))}
            </ol>
          </Bloque>
        )}

        {!pantalla && acciones}
      </div>
    </>
  )

  if (pantalla)
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-labelledby={idTitulo}
        data-testid="ficha-evento"
        className="fixed inset-0 z-50 flex flex-col bg-c2-bg outline-none"
      >
        <div className="flex-1 overflow-y-auto">{cuerpo}</div>
        <div className="shrink-0 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-c2-bg/95 backdrop-blur-md border-t border-c2-linea/60">
          {acciones}
        </div>
      </div>
    )
  return (
    <aside
      aria-labelledby={idTitulo}
      data-testid="ficha-evento"
      className="xl:sticky xl:top-24 rounded-[24px] bg-c2-card border border-c2-linea/70 overflow-hidden"
    >
      {cuerpo}
    </aside>
  )
}
