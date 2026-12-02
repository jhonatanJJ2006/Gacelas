import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { consultarSeguridadDeRuta, type Nivel } from '../../seguridad'
import { MiniMapa } from '../../../shared/ui/Visual'
import { MapaTrazo } from './MapaAdmin'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Boton,
  Cabecera,
  Chip,
  Confirmar,
  Dialogo,
  ErrorCarga,
  Flecha,
  PanelLateral,
  Vacio,
  decimal1,
  entero,
  useCarga,
  type Tono,
} from './kit'
import { FichaPanel, type Seleccion } from './Fichas'
import type { ClubAdmin, EventoAdmin, FuenteAdmin, RutaAdmin } from './fuente'

type Pestana = 'rutas' | 'eventos' | 'clubes'
type FiltroEvento = 'todos' | 'proximos' | 'borradores' | 'finalizados'
type Carga<T> = { datos: T | null; error: string | null; recargar: () => void }

const PESTANAS: [Pestana, string][] = [
  ['rutas', 'Rutas'],
  ['eventos', 'Eventos'],
  ['clubes', 'Clubes'],
]
const FILTROS_EVENTO: [FiltroEvento, string][] = [
  ['todos', 'Todos'],
  ['proximos', 'Próximos'],
  ['borradores', 'Borradores'],
  ['finalizados', 'Finalizados'],
]

const hoyISO = () => new Date().toLocaleDateString('en-CA')
const enDias = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA')
}
const NIVEL_ORDEN: Nivel[] = ['bajo', 'medio', 'alto']
const NIVEL_TONO: Record<Nivel, Tono> = { bajo: 'ok', medio: 'warn', alto: 'bad' }

const ms = (e: EventoAdmin) => (e.starts_at ? new Date(e.starts_at).getTime() : Infinity)
const esProximo = (e: EventoAdmin, ahora = Date.now()) => ms(e) >= ahora
const cumpleFiltroEvento = (e: EventoAdmin, f: FiltroEvento, ahora = Date.now()) =>
  f === 'proximos'
    ? e.published && esProximo(e, ahora)
    : f === 'borradores'
      ? !e.published
      : f === 'finalizados'
        ? !esProximo(e, ahora)
        : true

/**
 * Contenido: rutas, eventos y clubes en pestanas (cada una con su ruta /admin/...). Arriba,
 * una franja de cifras que cambia de pestana o filtra; cada ruta, evento o club abre su ficha
 * a la derecha (en escritorio la primera ya viene abierta).
 */
export function RutasEventos({
  f,
  pestana,
}: {
  f: FuenteAdmin
  pestana: Pestana
  sufijo?: string
}) {
  const [params] = useSearchParams()
  const { href } = useEnlaces()
  const eventos = useCarga<EventoAdmin[]>(() => f.eventos(), [f])
  const rutas = useCarga<RutaAdmin[]>(() => f.rutas(), [f])
  const clubes = useCarga<ClubAdmin[]>(() => f.clubes(), [f])
  // Inscritos de los eventos del ultimo ano y del proximo (analitica).
  const inscritosRango = useCarga(() => f.estadisticas(enDias(-365), enDias(365)), [f])
  const [editando, setEditando] = useState<Partial<EventoAdmin> | null>(null)
  const inscritos = useMemo(
    () => new Map((inscritosRango.datos?.eventos_top ?? []).map((e) => [e.id, e.inscritos])),
    [inscritosRango.datos]
  )

  // /admin/rutas?tab=eventos (desde el Resumen) abre la pestana con su propia ruta.
  const tab = params.get('tab') as Pestana | null
  if (tab && tab !== pestana && PESTANAS.some(([k]) => k === tab)) {
    const resto = new URLSearchParams(params)
    resto.delete('tab')
    const q = resto.toString().replace(/(^|&)demo=(?=&|$)/, '$1demo')
    return <Navigate to={`/admin/${tab}${q ? `?${q}` : ''}`} replace />
  }

  const lista = eventos.datos ?? []
  const oficiales = (rutas.datos ?? []).filter((r) => r.is_official).length
  const proximos = lista.filter((e) => cumpleFiltroEvento(e, 'proximos'))
  const borradores = lista.filter((e) => !e.published).length
  const inscritosProx = proximos.reduce((a, e) => a + (inscritos.get(e.id) ?? 0), 0)
  const cuenta: Record<Pestana, number | null> = {
    rutas: rutas.datos?.length ?? null,
    eventos: eventos.datos?.length ?? null,
    clubes: clubes.datos?.length ?? null,
  }
  const filtroActual = (params.get('filtro') as FiltroEvento | null) ?? 'todos'

  return (
    <>
      <Cabecera
        kicker="Contenido"
        extra={
          <>
            {PESTANAS.map(([k, t]) => (
              <Link
                key={k}
                to={href(k)}
                className="adm-chip c-neu"
                role="tab"
                aria-selected={pestana === k}
              >
                {t}
                {cuenta[k] != null && <span style={{ opacity: 0.75 }}>{cuenta[k]}</span>}
              </Link>
            ))}
            <Boton tipo="pri" onClick={() => setEditando({ title: '' })}>
              Crear evento
            </Boton>
          </>
        }
      >
        Rutas y eventos
      </Cabecera>

      <div className="adm-cuatro" style={{ marginBottom: 16 }} data-testid="contenido-kpis">
        <KpiEnlace
          a={href('rutas')}
          activo={pestana === 'rutas'}
          titulo="Rutas"
          valor={rutas.datos ? entero(rutas.datos.length) : '-'}
          nota={
            rutas.datos
              ? `${entero(oficiales)} oficiales · ${entero(rutas.datos.length - oficiales)} comunitarias`
              : ''
          }
        />
        <KpiEnlace
          a={href('eventos', { filtro: 'proximos' })}
          activo={pestana === 'eventos' && filtroActual === 'proximos'}
          titulo="Eventos próximos"
          valor={eventos.datos ? entero(proximos.length) : '-'}
          nota={inscritosRango.datos ? `${entero(inscritosProx)} inscritos` : ''}
          tono="pri"
        />
        <KpiEnlace
          a={href('eventos', { filtro: 'borradores' })}
          activo={pestana === 'eventos' && filtroActual === 'borradores'}
          titulo="Borradores"
          valor={eventos.datos ? entero(borradores) : '-'}
          nota="Eventos sin publicar"
          tono={borradores > 0 ? 'warn' : undefined}
        />
        <KpiEnlace
          a={href('clubes')}
          activo={pestana === 'clubes'}
          titulo="Clubes"
          valor={clubes.datos ? entero(clubes.datos.length) : '-'}
          nota="Grupos de la comunidad"
        />
      </div>

      {pestana === 'rutas' && (
        <PanelRutas
          f={f}
          rutas={rutas}
          eventos={eventos.datos}
          inscritos={inscritos}
          buscarInicial={params.get('buscar') ?? ''}
        />
      )}
      {pestana === 'eventos' && (
        <PanelEventos
          f={f}
          carga={eventos}
          inscritos={inscritos}
          filtro={filtroActual}
          onEditar={setEditando}
        />
      )}
      {pestana === 'clubes' && <PanelClubes f={f} carga={clubes} eventos={eventos.datos ?? []} />}
      <EditorEvento
        f={f}
        editando={editando}
        setEditando={setEditando}
        alGuardar={() => {
          setEditando(null)
          eventos.recargar()
        }}
      />
    </>
  )
}

function KpiEnlace({
  a,
  activo,
  titulo,
  valor,
  nota,
  tono,
}: {
  a: string
  activo: boolean
  titulo: string
  valor: string
  nota?: string
  tono?: Tono
}) {
  return (
    <Link
      to={a}
      className="adm-kpi adm-clic"
      aria-current={activo ? 'page' : undefined}
      style={
        activo
          ? { borderColor: 'hsl(var(--primario) / 0.7)', background: 'hsl(var(--primario) / 0.12)' }
          : undefined
      }
    >
      <span className="adm-fila" style={{ justifyContent: 'space-between' }}>
        <span className="adm-t2" style={{ fontSize: 12 }}>
          {titulo}
        </span>
        <Flecha tam={14} />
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
    </Link>
  )
}

/** Nivel de riesgo del peor dia segun el indice de seguridad (ECU 911 y reportes de corredores). */
function SeguridadRuta({ id, f }: { id: string; f: FuenteAdmin }) {
  const [nivel, setNivel] = useState<Nivel | null | undefined>(undefined)
  useEffect(() => {
    let vivo = true
    // Los datos de ejemplo traen su propio nivel: el modo demo no consulta el servidor.
    const consulta: Promise<Nivel | null> = f.seguridadRuta
      ? f.seguridadRuta(id)
      : consultarSeguridadDeRuta(id).then((z) => {
          const niveles = (z?.dias ?? []).map((d) => NIVEL_ORDEN.indexOf(d.nivel))
          return niveles.length ? NIVEL_ORDEN[Math.max(...niveles)] : null
        })
    consulta.then(
      (n) => vivo && setNivel(n),
      () => vivo && setNivel(null)
    )
    return () => {
      vivo = false
    }
  }, [id, f])
  if (nivel === undefined)
    return (
      <span className="adm-t3" style={{ fontSize: 12 }}>
        Seguridad: cargando
      </span>
    )
  if (nivel === null)
    return (
      <span
        className="adm-t3"
        style={{ fontSize: 12 }}
        title="La ruta no tiene datos de seguridad del ECU 911 todavía."
      >
        Seguridad: sin datos
      </span>
    )
  return (
    <span className="adm-fila" style={{ gap: 8, fontSize: 12 }}>
      <span className="adm-t3">Seguridad</span>
      <Chip
        tono={NIVEL_TONO[nivel]}
        titulo="Nivel del peor día de la semana. Fuente: ECU 911 y reportes de corredores."
      >
        Peor día: {nivel}
      </Chip>
    </span>
  )
}

function PanelRutas({
  f,
  rutas,
  eventos,
  inscritos,
  buscarInicial,
}: {
  f: FuenteAdmin
  rutas: Carga<RutaAdmin[]>
  eventos: EventoAdmin[] | null
  inscritos: Map<string, number>
  buscarInicial: string
}) {
  const { href } = useEnlaces()
  const uso = useCarga(() => f.estadisticas(enDias(-89), hoyISO()), [f])
  const [todas, setTodas] = useState(false)
  const [buscar, setBuscar] = useState(buscarInicial)
  const [borrar, setBorrar] = useState<RutaAdmin | null>(null)
  const [elegida, setElegida] = useParamUrl('ruta')
  const [oculto, setOculto] = useState(false)

  const usos = useMemo(
    () => new Map((uso.datos?.rutas_top ?? []).map((r) => [r.id, r] as const)),
    [uso.datos]
  )
  const ordenadas = useMemo(
    () =>
      [...(rutas.datos ?? [])]
        .filter((r) => r.name.toLowerCase().includes(buscar.trim().toLowerCase()))
        .sort(
          (a, b) =>
            (usos.get(b.id)?.corridas ?? 0) - (usos.get(a.id)?.corridas ?? 0) ||
            a.name.localeCompare(b.name)
        ),
    [rutas.datos, usos, buscar]
  )
  const LIMITE = 6
  const elegidaIdx = ordenadas.findIndex((r) => r.id === elegida)
  const visibles = todas || elegidaIdx >= LIMITE ? ordenadas : ordenadas.slice(0, LIMITE)
  const actual = ordenadas.find((r) => r.id === elegida) ?? ordenadas[0] ?? null
  // Como antes: los proximos incluyen borradores para que se vean antes de publicarlos.
  const prox = (eventos ?? [])
    .filter((e) => e.starts_at && esProximo(e))
    .sort((a, b) => ms(a) - ms(b))
    .slice(0, 3)

  return (
    <div className="adm-g2 adm-g-rut">
      <section style={{ minWidth: 0 }}>
        <div
          className="adm-fila adm-envuelve"
          style={{ justifyContent: 'space-between', marginBottom: 12 }}
        >
          <h2 className="adm-h2">Rutas más usadas</h2>
          <span className="adm-fila" style={{ gap: 8 }}>
            <input
              aria-label="Buscar rutas"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Buscar ruta"
              className="adm-input"
              style={{ height: 34, width: 180 }}
            />
            {ordenadas.length > LIMITE && (
              <button
                type="button"
                className="adm-link adm-plano"
                onClick={() => setTodas((x) => !x)}
              >
                {todas ? 'Ver menos' : `Ver las ${ordenadas.length}`}
              </button>
            )}
          </span>
        </div>
        <ErrorCarga mensaje={rutas.error} />
        {ordenadas.length === 0 && rutas.datos ? (
          <Vacio
            titulo={buscar ? 'Ninguna ruta coincide' : 'Aún no hay rutas'}
            texto={
              buscar
                ? 'Prueba con otro nombre.'
                : 'Las rutas oficiales y las propuestas por corredores aparecerán aquí.'
            }
          />
        ) : (
          <div
            className="adm-tres"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))' }}
            data-testid="rutas-lista"
          >
            {visibles.map((r) => (
              <button
                key={r.id}
                type="button"
                className="adm-card adm-clic"
                style={{ overflow: 'hidden', padding: 0 }}
                aria-pressed={actual?.id === r.id}
                onClick={() => {
                  setOculto(false)
                  setElegida(r.id)
                }}
                data-testid={`ruta-${r.id}`}
              >
                <MiniaturaRuta r={r} />
                <span style={{ display: 'grid', gap: 6, padding: 12 }}>
                  <span className="adm-fila" style={{ justifyContent: 'space-between' }}>
                    <span className="adm-ell" style={{ fontWeight: 700, minWidth: 0 }}>
                      {r.name}
                    </span>
                    <span style={{ flex: 'none' }}>
                      <Chip tono={r.is_official ? 'ok' : 'neu'}>
                        {r.is_official ? 'Oficial' : 'Comunitaria'}
                      </Chip>
                    </span>
                  </span>
                  <span className="adm-t2" style={{ fontSize: 12.5 }}>
                    {decimal1(r.distance_km)} km · +{entero(r.elevation_m)} m ·{' '}
                    {usos.has(r.id)
                      ? `${entero(usos.get(r.id)!.corridas)} recorridos`
                      : 'sin recorridos'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start', minWidth: 0 }}>
        {actual && (
          <PanelLateral
            abierto={!oculto}
            titulo={actual.name}
            onCerrar={() => setOculto(true)}
            testId="ficha-ruta"
          >
            <div style={{ borderRadius: 10, overflow: 'hidden', marginBottom: 12 }}>
              <MapaTrazo puntos={actual.path} etiqueta={`Trazado de ${actual.name}`} />
            </div>
            <FotosRuta f={f} id={actual.id} />
            <div className="adm-fila adm-envuelve" style={{ gap: 6, marginBottom: 6 }}>
              <Chip tono={actual.is_official ? 'ok' : 'neu'}>
                {actual.is_official ? 'Oficial' : 'Comunitaria'}
              </Chip>
              {actual.difficulty && <Chip>Dificultad {actual.difficulty}</Chip>}
            </div>
            <h2 className="adm-disp" style={{ fontSize: 24 }}>
              {actual.name}
            </h2>
            <div className="adm-ficha-datos" style={{ margin: '12px 0' }}>
              <div>
                <p className="adm-lbl">Distancia</p>
                <p>{decimal1(actual.distance_km)} km</p>
              </div>
              <div>
                <p className="adm-lbl">Desnivel</p>
                <p>+{entero(actual.elevation_m)} m</p>
              </div>
              <div>
                <p className="adm-lbl">Recorridos 90 d</p>
                <p>{entero(usos.get(actual.id)?.corridas ?? 0)}</p>
              </div>
              <div>
                <p className="adm-lbl">Corredores 90 d</p>
                <p>{entero(usos.get(actual.id)?.corredores ?? 0)}</p>
              </div>
            </div>
            <SeguridadRuta id={actual.id} f={f} />
            <div className="adm-fila adm-envuelve" style={{ marginTop: 14, gap: 8 }}>
              <Link
                to={href('estadisticas', { rango: 90 })}
                className="adm-btn adm-b-sec sm"
                style={{ textDecoration: 'none' }}
              >
                Ver en Reportes
              </Link>
              <Boton
                chico
                tipo="bad"
                aria={`Eliminar ${actual.id}`}
                onClick={() => setBorrar(actual)}
              >
                Eliminar
              </Boton>
            </div>
          </PanelLateral>
        )}
        <section className="adm-card adm-pad" aria-label="Próximos eventos">
          <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <h2 className="adm-h2">Próximos eventos</h2>
            <Link to={href('eventos')} className="adm-link">
              Ver todos
              <Flecha tam={14} />
            </Link>
          </div>
          {prox.length === 0 ? (
            <Vacio titulo="Sin eventos próximos" texto="Crea uno con el botón Crear evento." />
          ) : (
            <ul className="adm-lista">
              {prox.map((e) => (
                <li key={e.id} className="adm-li-clic adm-estira" data-testid="tarjeta-evento">
                  <FechaCaja iso={e.starts_at} chica />
                  <Link to={href('eventos', { evento: e.id })} className="adm-grow adm-estira-a">
                    <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                      {e.title}
                    </b>
                    <span className="adm-t2" style={{ fontSize: 12 }}>
                      {e.location || 'Sin lugar'} · {decimal1(e.distance_km)} km
                      {e.published ? '' : ' · Borrador'}
                    </span>
                  </Link>
                  {inscritos.has(e.id) && (
                    <Chip tono="pri">{entero(inscritos.get(e.id)!)} inscritos</Chip>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <Confirmar
        abierto={borrar != null}
        titulo="¿Eliminar la ruta?"
        texto={`Se elimina ${borrar?.name ?? ''} para todos los usuarios. No se puede deshacer.`}
        confirmar="Eliminar"
        onCerrar={() => setBorrar(null)}
        onConfirmar={() => {
          if (borrar) void f.borrarRuta(borrar.id).then(rutas.recargar)
          setBorrar(null)
        }}
      />
    </div>
  )
}

function FotosRuta({ f, id }: { f: FuenteAdmin; id: string }) {
  const carga = useCarga(() => f.rutaFicha(id), [f, id])
  const fotos = (carga.datos?.fotos ?? []).map((x) => x.path).filter((p) => p.startsWith('http'))
  if (fotos.length === 0)
    return <Vacio titulo="Sin fotos" texto="Esta ruta no tiene fotos de corredores." />
  return (
    <div
      style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}
    >
      {fotos.map((src) => (
        <img
          key={src}
          src={src}
          alt=""
          style={{ width: '100%', borderRadius: 8, aspectRatio: '1', objectFit: 'cover' }}
        />
      ))}
    </div>
  )
}

function MiniaturaRuta({ r }: { r: RutaAdmin }) {
  return r.path.length > 1 ? (
    <MiniMapa puntos={r.path} alto={110} etiqueta={`Trazado de ${r.name}`} />
  ) : (
    <span
      style={{
        aspectRatio: '320 / 120',
        background: 'hsl(var(--mapa-fondo))',
        display: 'grid',
        placeItems: 'center',
        fontSize: 12,
      }}
      className="adm-t3"
    >
      Sin trazado guardado
    </span>
  )
}

/** Caja con el dia y el mes del evento. */
function FechaCaja({ iso, chica }: { iso: string | null; chica?: boolean }) {
  if (!iso) return null
  const fecha = new Date(iso)
  return (
    <span
      className="adm-card-el"
      style={{
        textAlign: 'center',
        padding: chica ? '3px 8px' : '4px 10px',
        background: 'hsl(var(--primario) / 0.18)',
        flex: 'none',
        minWidth: chica ? 42 : 48,
      }}
    >
      <b style={{ display: 'block', fontSize: chica ? 16 : 20, lineHeight: 1.1 }}>
        {fecha.getDate()}
      </b>
      <small
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          textTransform: 'uppercase',
          color: 'hsl(var(--primario-texto))',
        }}
      >
        {fecha.toLocaleDateString('es-EC', { month: 'short' }).replace('.', '')}
      </small>
    </span>
  )
}

const fechaEvento = (iso: string | null, larga = false) =>
  iso
    ? new Date(iso).toLocaleString('es-EC', {
        weekday: larga ? 'long' : 'short',
        day: 'numeric',
        month: larga ? 'long' : 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Sin fecha'

const primeraMayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

function TarjetaEvento({
  e,
  inscritos,
  elegido,
  onClick,
}: {
  e: EventoAdmin
  inscritos?: number
  elegido: boolean
  onClick: () => void
}) {
  const pasado = !esProximo(e)
  return (
    <button
      type="button"
      className="adm-card adm-pad adm-clic"
      style={{ padding: 14 }}
      aria-pressed={elegido}
      onClick={onClick}
      data-testid="tarjeta-evento"
    >
      <span className="adm-fila" style={{ alignItems: 'flex-start' }}>
        <span className="adm-grow">
          <span style={{ fontWeight: 700, display: 'block' }}>{e.title}</span>
          <span className="adm-t2" style={{ fontSize: 13, display: 'block' }}>
            {fechaEvento(e.starts_at)}
          </span>
        </span>
        <FechaCaja iso={e.starts_at} />
      </span>
      <span className="adm-fila adm-envuelve" style={{ marginTop: 8, gap: 6 }}>
        {e.location && <Chip>{e.location}</Chip>}
        <Chip>{decimal1(e.distance_km)} km</Chip>
        <Chip tono={e.published ? 'ok' : 'neu'}>{e.published ? 'Publicado' : 'Borrador'}</Chip>
        {pasado && e.starts_at && <Chip>Finalizado</Chip>}
        {inscritos != null && <Chip tono="pri">{entero(inscritos)} inscritos</Chip>}
      </span>
    </button>
  )
}

/** Primero los proximos (el mas cercano arriba), despues los pasados (el mas reciente arriba). */
export function ordenarEventos(lista: EventoAdmin[], ahora = Date.now()): EventoAdmin[] {
  const ms = (e: EventoAdmin) => (e.starts_at ? new Date(e.starts_at).getTime() : Infinity)
  const futuros = lista.filter((e) => ms(e) >= ahora).sort((a, b) => ms(a) - ms(b))
  const pasados = lista.filter((e) => ms(e) < ahora).sort((a, b) => ms(b) - ms(a))
  return [...futuros, ...pasados]
}

function PanelEventos({
  f,
  carga,
  inscritos,
  filtro,
  onEditar,
}: {
  f: FuenteAdmin
  carga: Carga<EventoAdmin[]>
  inscritos: Map<string, number>
  filtro: FiltroEvento
  onEditar: (e: EventoAdmin) => void
}) {
  const [, setFiltro] = useParamUrl('filtro')
  const [elegido, setElegido] = useParamUrl('evento')
  const [oculto, setOculto] = useState(false)
  const todos = ordenarEventos(carga.datos ?? [])
  const lista = todos.filter((e) => cumpleFiltroEvento(e, filtro))
  const actual = lista.find((e) => e.id === elegido) ?? lista[0] ?? null
  return (
    <>
      <ErrorCarga mensaje={carga.error} />
      <div
        className="adm-fila adm-envuelve"
        role="group"
        aria-label="Filtrar eventos"
        style={{ gap: 6, marginBottom: 12 }}
      >
        {FILTROS_EVENTO.map(([k, t]) => (
          <button
            key={k}
            type="button"
            className="adm-chip c-neu"
            aria-pressed={filtro === k}
            onClick={() => setFiltro(k === 'todos' ? null : k)}
          >
            {t} {todos.filter((e) => cumpleFiltroEvento(e, k)).length}
          </button>
        ))}
      </div>
      {carga.datos?.length === 0 ? (
        <Vacio titulo="Aún no hay eventos" texto="Crea el primero con el botón Crear evento." />
      ) : (
        <div className="adm-g2 adm-g-rut">
          <div
            className="adm-tres"
            style={{
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))',
              alignContent: 'start',
              minWidth: 0,
            }}
            data-testid="eventos-lista"
          >
            {lista.length === 0 && (
              <Vacio titulo="Ningún evento en este filtro" texto="Elige otro filtro arriba." />
            )}
            {lista.map((e) => (
              <TarjetaEvento
                key={e.id}
                e={e}
                inscritos={inscritos.get(e.id)}
                elegido={actual?.id === e.id}
                onClick={() => {
                  setOculto(false)
                  setElegido(e.id)
                }}
              />
            ))}
          </div>
          {actual && (
            <PanelLateral
              abierto={!oculto}
              titulo={actual.title}
              onCerrar={() => setOculto(true)}
              testId="ficha-evento"
            >
              <div className="adm-fila" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
                <div className="adm-grow">
                  <div className="adm-fila adm-envuelve" style={{ gap: 6, marginBottom: 6 }}>
                    <Chip tono={actual.published ? 'ok' : 'neu'}>
                      {actual.published ? 'Publicado' : 'Borrador'}
                    </Chip>
                    {!esProximo(actual) && actual.starts_at && <Chip>Finalizado</Chip>}
                  </div>
                  <h2 className="adm-disp" style={{ fontSize: 24 }}>
                    {actual.title}
                  </h2>
                </div>
                <FechaCaja iso={actual.starts_at} />
              </div>
              <p className="adm-t2" style={{ fontSize: 13 }}>
                {primeraMayuscula(fechaEvento(actual.starts_at, true))}
              </p>
              <div className="adm-ficha-datos" style={{ margin: '12px 0' }}>
                <div>
                  <p className="adm-lbl">Lugar</p>
                  <p className="adm-ell">{actual.location || 'Sin lugar'}</p>
                </div>
                <div>
                  <p className="adm-lbl">Distancia</p>
                  <p>{decimal1(actual.distance_km)} km</p>
                </div>
                <div>
                  <p className="adm-lbl">Inscritos</p>
                  <p>
                    {inscritos.has(actual.id) ? entero(inscritos.get(actual.id)!) : 'Sin registro'}
                  </p>
                </div>
                <div>
                  <p className="adm-lbl">Visible en la app</p>
                  <p>{actual.published ? 'Sí' : 'No'}</p>
                </div>
              </div>
              <p className="adm-lbl" style={{ marginBottom: 4 }}>
                Descripción
              </p>
              <p className="adm-t2" style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                {actual.description || 'Sin descripción.'}
              </p>
              <div className="adm-fila adm-envuelve" style={{ marginTop: 14, gap: 8 }}>
                <Boton chico onClick={() => onEditar(actual)}>
                  Editar
                </Boton>
                <Boton
                  chico
                  tipo={actual.published ? 'sec' : 'pri'}
                  onClick={() =>
                    void f
                      .guardarEvento({ ...actual, published: !actual.published })
                      .then(carga.recargar)
                  }
                >
                  {actual.published ? 'Despublicar' : 'Publicar'}
                </Boton>
              </div>
            </PanelLateral>
          )}
        </div>
      )}
    </>
  )
}

function PanelClubes({
  f,
  carga,
  eventos,
}: {
  f: FuenteAdmin
  carga: Carga<ClubAdmin[]>
  eventos: EventoAdmin[]
}) {
  const [borrar, setBorrar] = useState<ClubAdmin | null>(null)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<Seleccion>(null)
  const [oculto, setOculto] = useState(true)
  const [elegido, setElegido] = useParamUrl('club')
  const lista = carga.datos ?? []
  const actual = lista.find((c) => c.id === elegido) ?? lista[0] ?? null
  const visibles = lista.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))
  const delClub = actual ? eventos.filter((e) => e.club_id === actual.id) : []
  return (
    <>
      <ErrorCarga mensaje={carga.error} />
      {carga.datos?.length === 0 ? (
        <Vacio titulo="Aún no hay clubes" />
      ) : (
        <div className="adm-g2 adm-g-rut">
          <section
            className="adm-card adm-pad"
            aria-label="Eventos del club"
            data-testid="ficha-club"
          >
            <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
              <h2 className="adm-h2">{actual ? `Eventos de ${actual.name}` : 'Eventos'}</h2>
              {actual && (
                <button
                  type="button"
                  className="adm-btn adm-b-sec sm"
                  onClick={() => setOculto(false)}
                >
                  Ficha
                </button>
              )}
            </div>
            {delClub.length === 0 ? (
              <Vacio titulo="Sin eventos" texto="Este club todavía no tiene eventos." />
            ) : (
              <ul className="adm-lista">
                {delClub.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      className="adm-fila-btn adm-grow"
                      onClick={() => setSel({ tipo: 'evento', id: e.id })}
                    >
                      <b>{e.title}</b>
                      <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                        {e.location || 'Sin lugar'} · {e.published ? 'Publicado' : 'Borrador'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <aside className="adm-card adm-pad" aria-label="Clubes">
            <label className="adm-label">
              Buscar
              <input
                aria-label="Buscar clubes"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nombre del club"
                className="adm-input"
              />
            </label>
            {visibles.length === 0 ? (
              <Vacio titulo="Sin clubes" texto="Ningún club coincide con la búsqueda." />
            ) : (
              <ul className="adm-lista" data-testid="clubes-lista">
                {visibles.map((x) => (
                  <li key={x.id}>
                    <button
                      type="button"
                      className="adm-fila-btn adm-grow"
                      aria-pressed={actual?.id === x.id}
                      onClick={() => setElegido(x.id)}
                    >
                      <b>{x.name}</b>
                      <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                        {x.description || 'Sin descripción.'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
      {actual && (
        <PanelLateral
          abierto={!oculto}
          titulo={actual.name}
          onCerrar={() => setOculto(true)}
          testId="panel-club"
        >
          <p className="adm-t2" style={{ fontSize: 13.5 }}>
            {actual.description || 'Sin descripción.'}
          </p>
          <div style={{ marginTop: 14 }}>
            <Boton
              chico
              tipo="bad"
              aria={`Eliminar ${actual.id}`}
              onClick={() => setBorrar(actual)}
            >
              Eliminar club
            </Boton>
          </div>
        </PanelLateral>
      )}
      <FichaPanel f={f} seleccion={sel} onCerrar={() => setSel(null)} />
      <Confirmar
        abierto={borrar != null}
        titulo="¿Eliminar el club?"
        texto={`Se elimina ${borrar?.name ?? ''} para todos los usuarios. No se puede deshacer.`}
        confirmar="Eliminar"
        onCerrar={() => setBorrar(null)}
        onConfirmar={() => {
          if (borrar) void f.borrarClub(borrar.id).then(carga.recargar)
          setBorrar(null)
        }}
      />
    </>
  )
}

function EditorEvento({
  f,
  editando,
  setEditando,
  alGuardar,
}: {
  f: FuenteAdmin
  editando: Partial<EventoAdmin> | null
  setEditando: (e: Partial<EventoAdmin> | null) => void
  alGuardar: () => void
}) {
  const campo = (k: keyof EventoAdmin, etiqueta: string, tipo = 'text') => (
    <label className="adm-label">
      {etiqueta}
      <input
        aria-label={etiqueta}
        type={tipo}
        value={String(editando?.[k] ?? '')}
        onChange={(e) =>
          setEditando({
            ...editando,
            [k]: tipo === 'number' ? Number(e.target.value) : e.target.value,
          })
        }
        className="adm-input"
      />
    </label>
  )
  return (
    <Dialogo
      abierto={editando != null}
      titulo={editando?.id ? 'Editar evento' : 'Nuevo evento'}
      onCerrar={() => setEditando(null)}
      acciones={
        <>
          <Boton onClick={() => setEditando(null)}>Cancelar</Boton>
          <Boton
            tipo="pri"
            onClick={() => {
              if (!editando?.title?.trim()) return
              void f.guardarEvento({ ...editando, title: editando.title.trim() }).then(alGuardar)
            }}
          >
            Guardar
          </Boton>
        </>
      }
    >
      <p className="adm-t2" style={{ fontSize: 14 }}>
        Los eventos publicados aparecen en la app para todos los corredores.
      </p>
      {campo('title', 'Título')}
      {campo('description', 'Descripción')}
      {campo('location', 'Lugar')}
      {campo('starts_at', 'Fecha y hora', 'datetime-local')}
      {campo('distance_km', 'Distancia en km', 'number')}
    </Dialogo>
  )
}
