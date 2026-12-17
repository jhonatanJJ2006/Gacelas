import { BotonPago, ModalComprobante, usePagos } from './PagoEvento'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAviso } from '../../../hooks'
import { eventosMock, type Evento } from '../../../mocks/data'
import { ModalC2, ResumenModal } from '../../../shared/ui/modales'
import { Panel } from '../../../shared/ui/Visual'
import { useEsEscritorio } from '../../../shared/lib/useEsEscritorio'
import { Aviso, BotonTexto, Dialogo, MensajeError } from '../../../shared/ui/ui'
import { crearId } from '../../actividad/api'
import { useComunidad } from '../../comunidad/api'
import { useRutas } from '../../rutas/api'
import type { Ruta } from '../../../mocks/data'
import {
  agruparPorSemana,
  DIA_MS,
  partesFalta,
  TIPOS_EVENTO,
  unirEventos,
  type TipoEvento,
} from '../api'
import { useEventos } from '../application/estado'
import { filtrarEventos, PESTANAS_EVENTOS, type PestanaEventos } from '../domain/filtros'
import { EQUIPO_GACELAS, esOficial, separarOficiales } from '../domain/oficiales'
import { validarEvento } from '../domain/validacion'
import { CalendarioEventos } from './CalendarioEventos'
import {
  AvataresVan,
  BarraCupo,
  ChipPrecio,
  ChipTipo,
  FilaEvento,
  FondoEvento,
  InsigniaVerificado,
  LogoGacelas,
  PuntoTipo,
  TarjetaOficial,
  TarjetaPortada,
  tipoDe,
} from './piezasEvento'

const campo =
  'w-full h-11 px-3 bg-surface-container border border-border-subtle rounded-lg text-text-primary placeholder-text-secondary'

export function Eventos() {
  const creados = useEventos((s) => s.eventosCreados)
  const inscritos = useEventos((s) => s.inscritos)
  const crearEvento = useEventos((s) => s.crearEvento)
  const alternar = useEventos((s) => s.alternarInscripcion)
  const [pestana, setPestana] = useState<PestanaEventos>('Próximos')
  const [params, setParams] = useSearchParams()
  const clubId = params.get('club')
  const [creando, setCreando] = useState(() => !!clubId)
  const [vista, setVista] = useState<'lista' | 'calendario'>('lista')
  const rutas = useRutas((s) => s.rutas)
  const [extra, setExtra] = useState({ tipo: 'grupal' as TipoEvento, cupo: '', rutaId: '' })
  const [form, setForm] = useState({
    titulo: '',
    descripcion: '',
    fecha: '',
    hora: '',
    ubicacion: '',
    distanciaKm: '5',
  })
  const [error, setError] = useState<string | null>(null)
  const [aviso, mostrarAviso] = useAviso()
  const [uniendo, setUniendo] = useState<Evento | null>(null)
  const [pagando, setPagando] = useState<Evento | null>(null)
  const { pagos, recargar: recargarPagos } = usePagos()
  const feedSocial = useComunidad((s) => s.feedSocial)
  const todos = feedSocial ? creados : unirEventos(creados, eventosMock)
  const [tipo, setTipo] = useState<TipoEvento | null>(null)
  const [soloGacelas, setSoloGacelas] = useState(false)
  const eventos = filtrarEventos(todos, pestana, inscritos).filter(
    (e) => (!tipo || e.tipo === tipo) && (!soloGacelas || esOficial(e))
  )
  // En Proximos, los eventos oficiales de Gacelas van primero en su propio carrusel.
  const { oficiales: carrusel, comunidad } =
    pestana === 'Próximos' && !soloGacelas
      ? separarOficiales(eventos)
      : { oficiales: [] as Evento[], comunidad: eventos }

  const guardar = async () => {
    const err = validarEvento(form)
    if (err) return setError(err)
    const fecha = new Date(`${form.fecha}T${form.hora}`)
    const evento: Evento = {
      id: `u-${crearId()}`,
      titulo: form.titulo.trim(),
      descripcion: form.descripcion.trim() || 'Evento creado por la comunidad.',
      fecha: fecha.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' }),
      hora: form.hora,
      ubicacion: form.ubicacion.trim(),
      participantes: 0,
      distanciaKm: Math.round(Number(form.distanciaKm)),
      pasado: false,
      creadoPorUsuario: true,
      inicioMs: fecha.getTime(),
      tipo: extra.tipo,
      cupo: extra.cupo ? Math.max(1, Math.round(Number(extra.cupo))) : null,
      rutaId: extra.rutaId || null,
      clubId,
    }
    try {
      await crearEvento(evento)
    } catch (e) {
      return setError(e instanceof Error ? e.message : 'No se pudo crear el evento')
    }
    if (clubId) setParams({}, { replace: true })
    setExtra({ tipo: 'grupal', cupo: '', rutaId: '' })
    setCreando(false)
    setForm({ titulo: '', descripcion: '', fecha: '', hora: '', ubicacion: '', distanciaKm: '5' })
    setPestana('Mis eventos')
    mostrarAviso('Evento creado')
  }

  const proximos = todos
    .filter((e) => !e.pasado)
    .sort((x, y) => (x.inicioMs ?? Infinity) - (y.inicioMs ?? Infinity))
  const principal =
    pestana === 'Próximos' && !tipo && !soloGacelas && carrusel.length === 0
      ? eventos[0]
      : undefined
  const resto = (principal ? comunidad.filter((e) => e !== principal) : comunidad).sort((x, y) =>
    pestana === 'Pasados'
      ? (y.inicioMs ?? 0) - (x.inicioMs ?? 0)
      : (x.inicioMs ?? Infinity) - (y.inicioMs ?? Infinity)
  )
  const conteos: Record<PestanaEventos, number> = {
    Próximos: filtrarEventos(todos, 'Próximos', inscritos).length,
    'Mis eventos': filtrarEventos(todos, 'Mis eventos', inscritos).length,
    Pasados: filtrarEventos(todos, 'Pasados', inscritos).length,
  }
  const enTresSemanas = proximos.filter(
    (e) => e.inicioMs != null && e.inicioMs < Date.now() + 21 * DIA_MS
  )
  const tresSemanas = enTresSemanas.length
  const deGacelas = enTresSemanas.filter(esOficial).length
  const proximosGacelas = proximos.filter(esOficial)
  const miProximo = proximos.find((e) => inscritos.includes(e.id))
  const rutaDe = (e: Evento) => (e.rutaId ? rutas.find((r) => r.id === e.rutaId) : undefined)
  const van = (e: Evento) => e.participantes + (inscritos.includes(e.id) ? 1 : 0)
  const accion = (evento: Evento, tam: 'fila' | 'hero' = 'fila') => {
    const inscrito = inscritos.includes(evento.id)
    if (evento.esPagado && !inscrito && !evento.pasado)
      return (
        <BotonPago
          evento={evento}
          pago={pagos[evento.id]}
          grande={tam === 'hero'}
          corto={tam === 'fila'}
          onPagar={() => setPagando(evento)}
        />
      )
    if (evento.pasado)
      return (
        <Link
          to={`/comunidad/eventos/${evento.id}`}
          className="h-8 px-3 rounded-full border border-c2-linea text-text-primary text-[12.5px] font-semibold inline-flex items-center justify-center hover:border-c2-morado"
        >
          Ver detalles
        </Link>
      )
    const hero = tam === 'hero'
    return (
      <button
        onClick={() => {
          if (!inscrito) return setUniendo(evento)
          void alternar(evento.id)
          mostrarAviso('Inscripción cancelada')
        }}
        aria-pressed={inscrito}
        className={`${hero ? 'h-12 px-7 rounded-full text-[15px]' : 'h-8 px-3.5 rounded-full text-[12.5px]'} font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
          inscrito
            ? 'bg-c2-menta/15 text-c2-menta border border-c2-menta/40'
            : hero
              ? 'bg-white text-[#3b0764] hover:bg-violet-50 lg:bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] lg:text-on-primary lg:hover:brightness-110'
              : 'bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-on-primary hover:brightness-110'
        }`}
      >
        {inscrito ? 'Inscrito' : hero ? 'Inscribirme' : 'Inscribirse'}
      </button>
    )
  }
  const escritorio = useEsEscritorio()
  const verCalendario = vista === 'calendario' && !escritorio
  const calendario = (
    <CalendarioEventos
      eventos={todos}
      inscritos={inscritos}
      renderEvento={
        escritorio
          ? undefined
          : (e) => (
              <FilaEvento
                key={e.id}
                evento={e}
                ruta={rutaDe(e)}
                participantes={van(e)}
                accion={accion(e)}
              />
            )
      }
    />
  )
  const grupos = agruparPorSemana(resto)

  return (
    <div className="flex flex-col w-full px-4 lg:px-8 lg:max-w-[1440px] lg:mx-auto pt-space-md lg:pt-0 pb-space-3xl lg:pb-10">
      <div className="flex items-start gap-2 mb-4">
        <div className="flex-1 min-w-0">
          <h1 className="titular-c2 text-[32px] lg:text-[36px] text-text-primary leading-none uppercase">
            Eventos
          </h1>
          <p className="text-[12.5px] text-c2-muted mt-1.5">
            Loja · {tresSemanas === 1 ? '1 evento' : `${tresSemanas} eventos`} en las próximas 3
            semanas
            {deGacelas > 0 && (
              <span className="text-c2-menta font-semibold">
                {' · '}
                {deGacelas === tresSemanas && tresSemanas > 1
                  ? 'todos de Gacelas'
                  : `${deGacelas} de Gacelas`}
              </span>
            )}
          </p>
        </div>
        <Link
          to="/comunidad/clubes"
          aria-label="Clubes"
          data-testid="ir-clubes"
          className="h-11 w-11 sm:w-auto sm:px-3 rounded-full border border-c2-linea text-text-primary text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:border-c2-morado"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
            groups
          </span>
          <span className="hidden sm:inline">Clubes</span>
        </Link>
        <button
          onClick={() => setVista(vista === 'lista' ? 'calendario' : 'lista')}
          aria-pressed={vista === 'calendario'}
          data-testid="ver-calendario"
          aria-label={vista === 'lista' ? 'Ver calendario' : 'Ver lista'}
          className={`lg:hidden h-11 w-11 rounded-full border inline-flex items-center justify-center ${vista === 'calendario' ? 'border-c2-morado bg-c2-morado/20 text-text-primary' : 'border-c2-linea text-text-primary'}`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
            {vista === 'lista' ? 'calendar_month' : 'view_agenda'}
          </span>
        </button>
        <button
          onClick={() => {
            setError(null)
            setCreando(true)
          }}
          aria-label="Crear evento"
          className="h-11 w-11 sm:w-auto sm:px-4 rounded-full bg-[linear-gradient(135deg,#A855F7,#7B1FA2)] text-on-primary text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_10px_24px_-10px_rgb(168_85_247/0.9)]"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[22px]">
            add
          </span>
          <span className="hidden sm:inline">Crear evento</span>
        </button>
      </div>

      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-full bg-c2-card border border-c2-linea mb-3 lg:max-w-[480px]"
        role="tablist"
      >
        {PESTANAS_EVENTOS.map((p) => (
          <button
            key={p}
            role="tab"
            aria-selected={pestana === p}
            onClick={() => setPestana(p)}
            className={`h-9 px-2 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${pestana === p ? 'bg-c2-morado/25 text-text-primary ring-1 ring-c2-morado/60' : 'text-c2-muted hover:text-text-primary'}`}
          >
            {p}
            <span
              aria-hidden="true"
              className={pestana === p ? 'text-c2-violeta' : 'text-c2-muted'}
            >
              {` ${conteos[p]}`}
            </span>
          </button>
        ))}
      </div>

      {!verCalendario && (
        <div
          className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0 mb-4"
          aria-label="Filtrar por tipo"
        >
          <button
            aria-pressed={soloGacelas}
            data-testid="filtro-gacelas"
            onClick={() => setSoloGacelas(!soloGacelas)}
            className={`h-8 pl-1 pr-3 rounded-full text-[12.5px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 border ${soloGacelas ? 'border-c2-menta bg-c2-menta/15 text-text-primary' : 'border-c2-menta/40 text-text-primary hover:border-c2-menta'}`}
          >
            <LogoGacelas tam={24} />
            Gacelas
          </button>
          <button
            aria-pressed={tipo === null && !soloGacelas}
            onClick={() => {
              setTipo(null)
              setSoloGacelas(false)
            }}
            className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap ${tipo === null && !soloGacelas ? 'bg-c2-morado text-white' : 'border border-c2-linea text-c2-muted hover:text-text-primary'}`}
          >
            Todos
          </button>
          {(Object.keys(TIPOS_EVENTO) as TipoEvento[]).map((t) => (
            <button
              key={t}
              aria-pressed={tipo === t}
              onClick={() => setTipo(tipo === t ? null : t)}
              className={`h-8 px-3 rounded-full border text-[12.5px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 ${tipo === t ? 'border-c2-morado bg-c2-morado/20 text-text-primary' : 'border-c2-linea text-c2-muted hover:text-text-primary'}`}
            >
              <PuntoTipo tipo={t} />
              {TIPOS_EVENTO[t]}
            </button>
          ))}
        </div>
      )}

      {verCalendario && calendario}

      {!verCalendario && soloGacelas && <TarjetaEquipo proximos={proximosGacelas.length} />}

      {!verCalendario && carrusel.length > 0 && (
        <section aria-label={`De ${EQUIPO_GACELAS.nombre}`} data-testid="seccion-gacelas">
          <div className="flex items-center gap-2.5 mb-3">
            <LogoGacelas tam={38} className="ring-2 ring-c2-menta/60" />
            <div className="flex-1 min-w-0">
              <h2 className="text-[16px] font-bold text-text-primary leading-tight inline-flex items-center gap-1.5">
                De {EQUIPO_GACELAS.nombre}
                <InsigniaVerificado />
              </h2>
              <p className="text-[12px] text-c2-muted">Eventos oficiales · también en Instagram</p>
            </div>
            <button
              type="button"
              onClick={() => setSoloGacelas(true)}
              className="h-8 px-3 rounded-full border border-c2-linea text-[12.5px] font-semibold text-text-primary hover:border-c2-menta shrink-0"
            >
              Ver {carrusel.length}
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 pb-1">
            {carrusel.map((evento, indice) => (
              <TarjetaOficial
                key={evento.id}
                indice={indice}
                evento={evento}
                ruta={rutaDe(evento)}
                inscrito={inscritos.includes(evento.id)}
                pendiente={pagos[evento.id]?.estado === 'pendiente'}
                participantes={van(evento)}
                accion={accion(evento)}
              />
            ))}
          </div>
        </section>
      )}

      {!verCalendario && principal && (
        <HeroEvento
          evento={principal}
          participantes={van(principal)}
          ruta={rutaDe(principal)}
          escritorio={escritorio}
          accion={accion(principal, 'hero')}
        />
      )}

      {!verCalendario && !escritorio && pestana === 'Próximos' && miProximo && (
        <ProximoMovil evento={miProximo} ruta={rutaDe(miProximo)} />
      )}

      <div
        className={`mt-5 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start ${verCalendario ? 'hidden' : ''}`}
      >
        <div className="min-w-0 w-full">
          {carrusel.length > 0 && resto.length > 0 && (
            <h2 className="text-[17px] font-bold text-text-primary mb-1">De la comunidad</h2>
          )}
          {eventos.length === 0 && (
            <p className="panel-c2 bg-c2-card border border-c2-linea p-6 text-center text-[13px] text-c2-muted">
              {soloGacelas
                ? 'Gacelas no tiene eventos aquí por ahora. Mira su Instagram para lo próximo.'
                : pestana === 'Mis eventos'
                  ? 'No estás inscrito en eventos. Inscríbete o crea uno con el botón Crear evento.'
                  : pestana === 'Pasados'
                    ? 'Todavía no hay eventos pasados.'
                    : 'No hay eventos próximos con este filtro.'}
            </p>
          )}
          {grupos.map((g, i) => {
            // La primera semana de Proximos va en portadas; el resto, en filas compactas.
            const enPortadas = pestana === 'Próximos' && i === 0 && !soloGacelas
            return (
              <section key={g.nombre} className="mb-6" aria-label={g.nombre}>
                <div className="flex items-baseline justify-between gap-3 mb-2.5">
                  <h2 className="text-[17px] font-bold text-text-primary">{g.nombre}</h2>
                  {g.rango && <span className="text-[12px] text-c2-muted">{g.rango}</span>}
                </div>
                {enPortadas ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                    {g.eventos.map((evento, indice) => (
                      <TarjetaPortada
                        key={evento.id}
                        indice={indice}
                        evento={evento}
                        ruta={rutaDe(evento)}
                        inscrito={inscritos.includes(evento.id)}
                        pendiente={pagos[evento.id]?.estado === 'pendiente'}
                        participantes={van(evento)}
                        accion={accion(evento)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5 xl:grid xl:grid-cols-2">
                    {g.eventos.map((evento, indice) => (
                      <FilaEvento
                        key={evento.id}
                        indice={indice}
                        evento={evento}
                        ruta={rutaDe(evento)}
                        participantes={van(evento)}
                        accion={accion(evento)}
                      />
                    ))}
                  </div>
                )}
              </section>
            )
          })}
        </div>

        <aside className="w-full space-y-5 lg:sticky lg:top-[88px]">
          {escritorio && calendario}
          {escritorio && (
            <Panel titulo="Tu próximo evento" testId="mi-proximo-evento">
              {miProximo ? (
                <Link to={`/comunidad/eventos/${miProximo.id}`} className="block group">
                  <p className="text-[14px] font-semibold text-text-primary group-hover:text-c2-violeta">
                    {miProximo.titulo}
                  </p>
                  <p className="text-[12px] text-c2-muted">
                    {mayuscula(miProximo.fecha)} · {miProximo.hora}
                  </p>
                  <p className="text-[12px] text-c2-muted">{miProximo.ubicacion}</p>
                  {miProximo.inicioMs != null && (
                    <p className="mt-2 text-[12px] text-c2-menta font-semibold">
                      {textoFalta(miProximo.inicioMs)}
                    </p>
                  )}
                </Link>
              ) : (
                <p className="text-[13px] text-c2-muted">
                  Aún no te inscribes a ningún evento próximo.
                </p>
              )}
            </Panel>
          )}
        </aside>
      </div>

      <Dialogo
        titulo="Crear evento"
        abierto={creando}
        onCerrar={() => setCreando(false)}
        acciones={
          <>
            <BotonTexto onClick={() => setCreando(false)}>Cancelar</BotonTexto>
            <BotonTexto onClick={() => void guardar()}>Crear</BotonTexto>
          </>
        }
      >
        <input
          aria-label="Título del evento"
          placeholder="Título"
          className={campo}
          value={form.titulo}
          onChange={(e) => setForm({ ...form, titulo: e.target.value })}
        />
        <textarea
          aria-label="Descripción del evento"
          placeholder="Descripción (opcional)"
          rows={2}
          className={`${campo} h-auto py-2`}
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            aria-label="Fecha"
            type="date"
            className={campo}
            value={form.fecha}
            onChange={(e) => setForm({ ...form, fecha: e.target.value })}
          />
          <input
            aria-label="Hora"
            type="time"
            className={campo}
            value={form.hora}
            onChange={(e) => setForm({ ...form, hora: e.target.value })}
          />
        </div>
        <input
          aria-label="Punto de encuentro"
          placeholder="Punto de encuentro"
          className={campo}
          value={form.ubicacion}
          onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
        />
        <input
          aria-label="Distancia en km"
          type="number"
          min={1}
          max={100}
          className={campo}
          value={form.distanciaKm}
          onChange={(e) => setForm({ ...form, distanciaKm: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Tipo de evento"
            className={campo}
            value={extra.tipo}
            onChange={(e) => setExtra({ ...extra, tipo: e.target.value as TipoEvento })}
          >
            {Object.entries(TIPOS_EVENTO).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input
            aria-label="Cupo máximo (opcional)"
            type="number"
            min={1}
            max={5000}
            placeholder="Cupo (opcional)"
            className={campo}
            value={extra.cupo}
            onChange={(e) => setExtra({ ...extra, cupo: e.target.value })}
          />
        </div>
        <select
          aria-label="Ruta planificada (opcional)"
          className={campo}
          value={extra.rutaId}
          onChange={(e) => setExtra({ ...extra, rutaId: e.target.value })}
        >
          <option value="">Sin ruta planificada</option>
          {rutas.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
        </select>
        {clubId && <p className="text-primary-400">Se publicará como evento del club.</p>}
        <MensajeError mensaje={error} />
      </Dialogo>
      <ModalC2
        abierto={uniendo != null}
        icono="event"
        titulo="Unirse al evento"
        texto={
          uniendo
            ? `${uniendo.titulo} · ${uniendo.fecha} ${uniendo.hora} · ${uniendo.ubicacion}`
            : ''
        }
        primario="Inscribirme"
        onPrimario={() => {
          if (!uniendo) return
          void alternar(uniendo.id)
          mostrarAviso(`Te inscribiste a ${uniendo.titulo}`)
          setUniendo(null)
        }}
        onCerrar={() => setUniendo(null)}
        secundario="Ahora no"
      >
        {uniendo && (
          <ResumenModal
            datos={[
              [`${uniendo.distanciaKm} km`, 'Distancia'],
              [String(uniendo.participantes), 'Inscritos'],
              [uniendo.cupo != null ? String(uniendo.cupo) : 'Libre', 'Cupo'],
            ]}
          />
        )}
      </ModalC2>
      <ModalComprobante
        evento={pagando}
        pago={pagando ? pagos[pagando.id] : undefined}
        onCerrar={() => setPagando(null)}
        onEnviado={() => {
          setPagando(null)
          recargarPagos()
          mostrarAviso('Comprobante enviado. Te avisaremos cuando se apruebe')
        }}
      />
      <Aviso mensaje={aviso} />
    </div>
  )
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

function textoFalta(ms: number, ahora = Date.now()) {
  const d = ms - ahora
  if (d <= 0) return 'Ya empezó'
  const { dias, horas } = partesFalta(ms, ahora)
  if (dias === 0) return horas === 0 ? 'Empieza en menos de una hora' : `Faltan ${horas} h`
  return `Faltan ${dias} ${dias === 1 ? 'día' : 'días'} y ${horas} h`
}

function useAhora(cadaMs = 60_000) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cadaMs)
    return () => clearInterval(t)
  }, [cadaMs])
  return ahora
}

/** "SÁB 19 DIC · 18:30" para el rotulo del destacado. */
function fechaRotulo(e: Evento) {
  if (e.inicioMs == null) return e.hora
  const f = new Date(e.inicioMs)
  const dia = f
    .toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\./g, '')
    .replace(',', '')
    .toUpperCase()
  return `${dia} · ${e.hora}`
}

/** Franja menta del movil: el proximo evento al que vas y cuanto falta. */
function ProximoMovil({ evento, ruta }: { evento: Evento; ruta?: Ruta }) {
  const ahora = useAhora()
  const dias = evento.inicioMs != null ? partesFalta(evento.inicioMs, ahora).dias : null
  const falta =
    evento.inicioMs == null
      ? ''
      : evento.inicioMs <= ahora
        ? ' · YA EMPEZÓ'
        : dias === 0
          ? ' · ES HOY'
          : ` · FALTAN ${dias} ${dias === 1 ? 'DÍA' : 'DÍAS'}`
  return (
    <Link
      to={`/comunidad/eventos/${evento.id}`}
      data-testid="mi-proximo-evento"
      className="mt-3 flex items-center gap-3 p-2.5 rounded-2xl border border-c2-menta/45 bg-c2-menta/10"
    >
      <span className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-c2-s2">
        <FondoEvento
          evento={evento}
          ruta={ruta}
          grosor={8}
          className="absolute inset-0 w-full h-full"
        />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[10.5px] font-bold tracking-wide text-c2-menta">
          TU PRÓXIMO EVENTO{falta}
        </span>
        <span className="block text-[14px] font-bold text-text-primary truncate">
          {evento.titulo} · {evento.hora}
        </span>
      </span>
      <span aria-hidden="true" className="material-symbols-outlined text-c2-menta">
        arrow_forward
      </span>
    </Link>
  )
}

/** Tarjeta del equipo cuando se filtra por Gacelas: logo, nombre, cuantos organiza e Instagram. */
function TarjetaEquipo({ proximos }: { proximos: number }) {
  return (
    <section
      data-testid="tarjeta-equipo"
      aria-label={EQUIPO_GACELAS.nombre}
      className="mov-escalon rounded-[22px] border border-c2-menta/30 bg-[radial-gradient(80%_120%_at_0%_0%,rgb(104_219_169/0.14),transparent_60%)] bg-c2-card p-4 flex items-center gap-3.5"
    >
      <LogoGacelas tam={60} className="ring-2 ring-c2-menta/60" />
      <div className="flex-1 min-w-0">
        <p className="text-[16px] font-bold text-text-primary inline-flex items-center gap-1.5">
          {EQUIPO_GACELAS.nombre}
          <InsigniaVerificado />
        </p>
        <p className="text-[12px] text-c2-muted">@{EQUIPO_GACELAS.usuario} · Loja</p>
        <p className="mt-0.5 text-[12.5px] font-semibold text-c2-menta">
          {proximos === 0
            ? 'Sin eventos próximos por ahora'
            : proximos === 1
              ? 'Organiza 1 evento próximo'
              : `Organiza ${proximos} eventos próximos`}
        </p>
      </div>
      <a
        href={EQUIPO_GACELAS.instagram}
        target="_blank"
        rel="noreferrer"
        className="h-9 px-3.5 rounded-full border border-c2-linea text-[12.5px] font-semibold text-text-primary inline-flex items-center gap-1.5 hover:border-c2-menta shrink-0"
      >
        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
          photo_camera
        </span>
        <span className="hidden sm:inline">Ver en Instagram</span>
        <span className="sm:hidden">Instagram</span>
      </a>
    </section>
  )
}

/**
 * Evento destacado. En el movil es una portada grande con todo encima (como en Rutas); en
 * escritorio, texto a la izquierda y portada o mapa de la ruta a la derecha.
 */
function HeroEvento({
  evento,
  participantes,
  ruta,
  escritorio,
  accion,
}: {
  evento: Evento
  participantes: number
  ruta?: Ruta
  escritorio: boolean
  accion: ReactNode
}) {
  const ahora = useAhora()
  const falta = partesFalta(evento.inicioMs ?? ahora, ahora)
  const lleno = evento.cupo != null && participantes >= evento.cupo
  const tipo = tipoDe(evento)
  const desnivel = ruta ? `+${Math.round(ruta.elevacionM)} m` : null
  return (
    <article
      data-testid="evento"
      className="mov-escalon relative overflow-hidden rounded-[22px] border border-c2-linea bg-c2-card lg:grid lg:grid-cols-[minmax(0,1fr)_38%]"
    >
      <Link
        to={`/comunidad/eventos/${evento.id}`}
        aria-label={`Ver ${evento.titulo}`}
        tabIndex={-1}
        className="absolute inset-0 lg:relative lg:inset-auto lg:col-start-2 lg:row-start-1 block lg:border-l lg:border-c2-linea lg:min-h-[320px]"
      >
        <FondoEvento
          evento={evento}
          ruta={ruta}
          ajuste={escritorio ? 'flyer' : 'cubrir'}
          className="absolute inset-0 w-full h-full"
          testId="portada-hero"
        />
      </Link>
      <span
        aria-hidden="true"
        className="lg:hidden absolute inset-0 pointer-events-none bg-[linear-gradient(180deg,rgb(6_4_12/0.45)_0%,rgb(6_4_12/0.05)_28%,rgb(6_4_12/0.7)_55%,rgb(6_4_12/0.96)_100%)]"
      />
      <div className="relative z-10 p-4 lg:p-7 min-w-0 text-white lg:text-text-primary lg:col-start-1 lg:row-start-1 pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <div className="flex flex-wrap items-center gap-1.5">
          <ChipTipo tipo={tipo} sobreFoto={!escritorio} />
          <ChipPrecio evento={evento} sobreFoto={!escritorio} testId="precio-evento" />
          {lleno && (
            <span className="inline-flex items-center h-6 px-2 rounded-full text-[11px] font-bold bg-amber-300/20 text-amber-200 lg:text-alerta">
              Lista de espera
            </span>
          )}
          {evento.creadoPorUsuario && (
            <span className="text-[12px] text-violet-200 lg:text-c2-violeta font-semibold">
              Organizas tú
            </span>
          )}
        </div>
        <div aria-hidden="true" className="h-36 sm:h-48 lg:hidden" />
        <p className="mt-3 text-[10.5px] font-bold tracking-[0.14em] text-white/80 lg:text-c2-muted">
          EVENTO DESTACADO · {fechaRotulo(evento)}
        </p>
        <Link to={`/comunidad/eventos/${evento.id}`} className="block mt-1">
          <h2 className="titular-c2 text-[32px] lg:text-[42px] leading-[0.98] uppercase [text-shadow:0_2px_10px_rgb(0_0_0/0.45)] lg:[text-shadow:none] hover:text-c2-violeta">
            {evento.titulo}
          </h2>
        </Link>
        <p className="mt-1.5 text-[13px] text-white/85 lg:text-c2-muted">
          {evento.ubicacion} · {evento.distanciaKm} km{desnivel ? ` · ${desnivel}` : ''}
          <span className="hidden lg:inline"> · {mayuscula(evento.fecha)}</span>
        </p>
        <div
          className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4"
          data-testid="evento-metricas"
        >
          {evento.inicioMs != null && (
            <div className="flex items-end gap-2" aria-label={textoFalta(evento.inicioMs, ahora)}>
              {(
                [
                  [falta.dias, 'días'],
                  [falta.horas, 'horas'],
                  [falta.minutos, 'min'],
                ] as const
              ).map(([v, t]) => (
                <div
                  key={t}
                  className="w-14 rounded-xl bg-black/40 border border-white/15 backdrop-blur-md lg:bg-c2-bg/70 lg:border-c2-linea py-1.5 text-center"
                >
                  <div className="cifra-c2 text-[24px] leading-none">
                    {String(v).padStart(2, '0')}
                  </div>
                  <div className="text-[10px] text-white/70 lg:text-c2-muted">{t}</div>
                </div>
              ))}
              <span className="text-[11px] leading-tight text-white/70 lg:text-c2-muted pb-1">
                para la
                <br />
                salida
              </span>
            </div>
          )}
          {(
            [
              [`${evento.distanciaKm} km`, 'distancia'],
              [desnivel ?? 'Sin ruta', 'desnivel'],
            ] as const
          ).map(([v, t]) => (
            <div key={t} className="hidden lg:block">
              <div className="cifra-c2 text-[22px] leading-none">{v}</div>
              <div className="text-[11px] text-c2-muted">{t}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvataresVan cuantos={participantes} />
            <div className="min-w-0">
              <div className="text-[13px] font-bold tabular-nums" data-testid="inscritos-hero">
                {evento.cupo != null ? `${participantes} / ${evento.cupo}` : `${participantes} van`}
              </div>
              <BarraCupo
                inscritos={participantes}
                cupo={evento.cupo}
                tipo={tipo}
                className="w-20 mt-1"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={ruta ? `/rutas/${ruta.id}` : `/comunidad/eventos/${evento.id}`}
              className="hidden lg:inline-flex h-12 px-5 rounded-full border border-c2-linea text-text-primary text-[14px] font-semibold items-center hover:border-c2-morado"
            >
              {ruta ? 'Ver recorrido' : 'Ver detalles'}
            </Link>
            {accion}
          </div>
        </div>
      </div>
    </article>
  )
}
