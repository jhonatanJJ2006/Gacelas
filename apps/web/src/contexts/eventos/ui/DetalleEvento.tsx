import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { compartir, useAviso } from '../../../hooks'
import { eventoPorId } from '../../../mocks/data'
import { Portada } from '../../../shared/ui/Portada'
import { MiniMapa, PerfilElevacion } from '../../../shared/ui/Visual'
import { Aviso } from '../../../shared/ui/ui'
import { useActividad } from '../../actividad/api'
import { ModalReporte } from '../../comunidad'
import { yaReportado } from '../../moderacion/api'
import { useRutas } from '../../rutas/api'
import { estadoEvento, ritmoMedio, textoCupo, textoEmpieza, type EstadoEvento } from '../api'
import { useEventos } from '../application/estado'
import { EQUIPO_GACELAS, enlaceFuente } from '../domain/oficiales'
import { textoPrecio } from '../domain/pagos'
import { HojaInscripcion } from './Inscripcion'
import { BotonPago, ModalComprobante, usePagos } from './PagoEvento'
import {
  BarraCupo,
  ChipPrecio,
  ChipTipo,
  InsigniaVerificado,
  LogoGacelas,
  PillOficial,
  tipoDe,
} from './piezasEvento'

export function DetalleEvento() {
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const creados = useEventos((s) => s.eventosCreados)
  const inscritos = useEventos((s) => s.inscritos)
  const alternar = useEventos((s) => s.alternarInscripcion)
  const [aviso, mostrarAviso] = useAviso()
  const [estado, setEstado] = useState<EstadoEvento | null>(null)
  const [reportando, setReportando] = useState(false)
  const [pagando, setPagando] = useState(false)
  const [uniendo, setUniendo] = useState(false)
  const { pagos, recargar: recargarPagos } = usePagos()
  const rutas = useRutas((s) => s.rutas)
  const carreras = useActividad((s) => s.carreras)
  useEffect(() => {
    void estadoEvento(id).then(setEstado)
  }, [id, inscritos])
  const evento = creados.find((e) => e.id === id) ?? eventoPorId(id)

  if (!evento) return <Navigate to="/comunidad/eventos" replace />

  const inscrito = inscritos.includes(evento.id)
  // Mismo total que la tarjeta de la lista (personas ya sumadas + yo) y que la linea de cupos.
  const participantes = evento.participantes + (inscrito ? 1 : 0)
  const enEspera = estado?.miEstado === 'waitlist'

  const compartirEvento = async () => {
    const r = await compartir(
      evento.titulo,
      `${evento.titulo}: ${evento.fecha}, ${evento.hora} en ${evento.ubicacion}. Únete con Runcity.`
    )
    if (r === 'copiado') mostrarAviso('Enlace copiado')
    else if (r === 'error') mostrarAviso('No se pudo compartir')
  }

  const ruta = evento.rutaId ? rutas.find((r) => r.id === evento.rutaId) : undefined
  const tipo = tipoDe(evento)
  const lleno = estado?.cupo != null && participantes >= estado.cupo
  const cupo = estado?.cupo ?? evento.cupo ?? null
  const libres = cupo != null ? Math.max(cupo - participantes, 0) : null
  const ritmo = ritmoMedio(carreras)
  const minutos = ritmo != null ? Math.round((evento.distanciaKm * ritmo) / 60) : null
  const comoLlegar = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${evento.ubicacion}, Loja, Ecuador`)}`
  const estadoTexto = evento.pasado
    ? 'Finalizado'
    : lleno
      ? 'Lista de espera'
      : 'Inscripción abierta'
  const precio = textoPrecio(evento.esPagado, evento.precio, evento.moneda)
  const fuente = enlaceFuente(evento)

  return (
    <main className="w-full min-h-screen bg-surface flex flex-col lg:max-w-5xl lg:mx-auto lg:px-8 lg:py-8">
      <Portada
        src={evento.portada}
        alt={`Flyer de ${evento.titulo}`}
        className="h-72 lg:h-96 lg:rounded-2xl shrink-0"
        testId="portada-evento"
        ajuste="flyer"
      >
        <button
          onClick={() => navigate('/comunidad/eventos')}
          aria-label="Volver"
          className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white shadow-lg z-10"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <div className="absolute top-4 right-4 flex gap-2 z-10">
          <button
            onClick={() => void compartirEvento()}
            aria-label="Compartir evento"
            className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white shadow-lg"
          >
            <span className="material-symbols-outlined">ios_share</span>
          </button>
          <button
            type="button"
            data-testid="reportar-evento"
            aria-label="Reportar evento"
            onClick={() =>
              yaReportado('evento', evento.id)
                ? mostrarAviso('Ya reportaste este evento')
                : setReportando(true)
            }
            className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white shadow-lg"
          >
            <span className="material-symbols-outlined">flag</span>
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />
        {evento.oficial && (
          <div className="absolute left-4 bottom-4 z-10">
            <PillOficial testId="cinta-oficial" />
          </div>
        )}
      </Portada>

      <div className="flex-1 px-4 pt-5 pb-44 lg:px-0 lg:pb-8 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-8 lg:content-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            <ChipTipo tipo={tipo} />
            <span data-testid="precio-detalle">
              <ChipPrecio evento={evento} />
            </span>
            <span
              className={`inline-flex items-center h-6 px-2 rounded-full text-[11px] font-semibold ${evento.pasado ? 'bg-c2-s2 text-c2-muted' : lleno ? 'bg-alerta/15 text-alerta' : 'bg-c2-menta/15 text-c2-menta'}`}
            >
              {estadoTexto}
            </span>
          </div>
          <h1 className="titular-c2 text-[30px] lg:text-[40px] leading-[1.02] uppercase text-text-primary">
            {evento.titulo}
          </h1>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold">
            {evento.creadoPorUsuario && <span className="text-c2-violeta">Organizas tú</span>}
            {evento.clubId && (
              <Link to={`/comunidad/clubes/${evento.clubId}`} className="text-c2-violeta">
                Evento de club
              </Link>
            )}
            {evento.rutaId && (
              <Link to={`/rutas/${evento.rutaId}`} className="text-c2-violeta">
                Ver ruta planificada
              </Link>
            )}
            <Link
              to={`/comunidad/eventos/${evento.id}/en-vivo`}
              data-testid="evento-en-vivo"
              className="inline-flex items-center gap-1 text-peligro-texto"
            >
              <span className="material-symbols-outlined text-[16px]">sensors</span>
              {evento.pasado ? 'Repetición' : 'En vivo'}
            </Link>
          </div>

          {evento.oficial && (
            <section
              aria-label="Organiza"
              data-testid="organiza-gacelas"
              className="mt-4 flex items-center gap-3 p-3 rounded-2xl border border-c2-menta/30 bg-c2-card"
            >
              <LogoGacelas tam={44} className="ring-2 ring-c2-menta/60" />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-c2-muted">Organiza</p>
                <p className="text-[14px] font-bold text-text-primary inline-flex items-center gap-1.5">
                  {EQUIPO_GACELAS.nombre}
                  <InsigniaVerificado />
                </p>
                <p className="text-[12px] text-c2-menta font-semibold">
                  {fuente ? 'Evento oficial · publicado en Instagram' : 'Evento oficial'}
                </p>
              </div>
              <a
                href={fuente ?? EQUIPO_GACELAS.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label={fuente ? 'Ver la publicación en Instagram' : 'Ver Gacelas en Instagram'}
                data-testid="enlace-instagram"
                className="w-10 h-10 rounded-full border border-c2-linea flex items-center justify-center text-text-primary hover:border-c2-menta shrink-0"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
                  open_in_new
                </span>
              </a>
            </section>
          )}

          <section
            aria-label="Cuándo y dónde"
            className="mt-4 flex gap-3 p-3.5 rounded-2xl bg-c2-card border border-c2-linea"
          >
            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[22px] text-c2-violeta">
                  calendar_today
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] font-bold text-text-primary capitalize">
                    {evento.fecha}
                  </div>
                  <div className="text-[12.5px] text-c2-muted">{evento.hora}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[22px] text-c2-violeta">
                  location_on
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] font-bold text-text-primary">{evento.ubicacion}</div>
                  <div className="text-[12.5px] text-c2-muted">
                    Loja, Ecuador ·{' '}
                    <a
                      href={comoLlegar}
                      target="_blank"
                      rel="noreferrer"
                      className="text-c2-cielo font-semibold"
                    >
                      Cómo llegar
                    </a>
                  </div>
                </div>
              </div>
            </div>
            {ruta?.puntos && ruta.puntos.length > 1 && (
              <Link
                to={`/rutas/${ruta.id}`}
                aria-label="Ver la ruta del evento"
                className="w-28 h-24 rounded-xl overflow-hidden border border-c2-linea shrink-0"
              >
                <MiniMapa
                  puntos={ruta.puntos}
                  ancho={112}
                  alto={96}
                  grosor={3}
                  className="w-full h-full"
                  testId="mapa-evento"
                />
              </Link>
            )}
          </section>

          <div className="mt-3 grid grid-cols-3 gap-2" data-testid="cifras-evento">
            {(
              [
                [String(evento.distanciaKm), 'km'],
                [
                  ruta ? `+${Math.round(ruta.elevacionM)}` : 'Sin ruta',
                  ruta ? 'm desnivel' : 'desnivel',
                ],
                minutos != null
                  ? [String(minutos), 'min a tu ritmo']
                  : [String(participantes), 'inscritos'],
              ] as const
            ).map(([v, t]) => (
              <div
                key={t}
                className="rounded-2xl bg-c2-card border border-c2-linea py-3 text-center"
              >
                <div className="cifra-c2 text-[24px] leading-none text-c2-violeta">{v}</div>
                <div className="mt-1 text-[11px] text-c2-muted">{t}</div>
              </div>
            ))}
          </div>
          {(ruta?.perfilElevacion?.length ?? 0) > 1 && (
            <PerfilElevacion alturas={ruta!.perfilElevacion} alto={40} className="mt-3" />
          )}

          <div className="mt-6">
            <h2 className="rotulo-c2 mb-2">Descripción</h2>
            <p className="text-[14px] text-c2-muted leading-relaxed">{evento.descripcion}</p>
          </div>
        </div>

        <div className="min-w-0 mt-6 lg:mt-0">
          <section
            aria-label="Quiénes van"
            className="rounded-2xl bg-c2-card border border-c2-linea p-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="rotulo-c2">Quiénes van</h2>
              {libres != null && !evento.pasado && (
                <span className="text-[12px] font-semibold text-c2-menta">
                  {libres === 1 ? '1 cupo libre' : `${libres} cupos libres`}
                </span>
              )}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {Array.from({ length: Math.min(participantes, 5) }, (_, i) => (
                  <div
                    key={i}
                    className={`w-9 h-9 rounded-full ring-2 ring-c2-card ${inscrito && i === 0 ? 'bg-c2-morado' : ['bg-c2-violeta', 'bg-emerald-500', 'bg-sky-400', 'bg-amber-400', 'bg-pink-500'][i % 5]}`}
                  />
                ))}
              </div>
              <div className="min-w-0">
                <div
                  className="text-[14px] font-bold text-text-primary"
                  data-testid="participantes"
                >
                  {cupo != null
                    ? `${participantes} inscritos de ${cupo}`
                    : `${participantes} inscritos`}
                </div>
                {estado && (
                  <p className="text-[12px] text-c2-muted" data-testid="cupo-evento">
                    {textoCupo({ ...estado, inscritos: participantes })}
                    {enEspera && ` · estás en la lista de espera (puesto ${estado.miPosicion})`}
                  </p>
                )}
              </div>
            </div>
            <BarraCupo
              inscritos={participantes}
              cupo={cupo}
              tipo={tipo}
              className="mt-3 !bg-c2-s2"
            />
          </section>

          <div className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 px-4 pt-3 pb-3 bg-c2-bg/95 backdrop-blur-xl border-t border-c2-linea lg:static lg:mt-4 lg:p-4 lg:rounded-2xl lg:border lg:bg-c2-card">
            <div className="flex items-center justify-between gap-2 mb-2 text-[12.5px]">
              <span className="font-bold text-text-primary">
                {evento.esPagado ? `${precio} por transferencia` : precio}
              </span>
              {evento.inicioMs != null && !evento.pasado && (
                <span className="font-semibold text-c2-menta">{textoEmpieza(evento.inicioMs)}</span>
              )}
            </div>
            {evento.pasado ? (
              <p className="text-center text-c2-muted text-[13px] py-2">Este evento ya terminó.</p>
            ) : evento.esPagado && !inscrito ? (
              <div className="flex flex-col gap-2 [&>*]:w-full">
                <BotonPago
                  evento={evento}
                  pago={pagos[evento.id]}
                  grande
                  etiqueta={`Inscribirme · ${precio}`}
                  onPagar={() => setPagando(true)}
                />
                {pagos[evento.id]?.estado === 'pendiente' && (
                  <p className="text-[12px] text-c2-muted text-center">
                    Recibimos tu comprobante. Te avisaremos cuando el organizador lo apruebe.
                  </p>
                )}
              </div>
            ) : (
              <button
                onClick={() => {
                  if (!inscrito) return setUniendo(true)
                  void alternar(evento.id).then(async () => {
                    setEstado(await estadoEvento(evento.id))
                    mostrarAviso('Inscripción cancelada')
                  })
                }}
                aria-pressed={inscrito}
                className={`w-full min-h-[52px] active:scale-[0.98] font-bold text-[15px] rounded-[18px] flex items-center justify-center gap-2 transition ${
                  inscrito
                    ? 'bg-c2-s2 text-text-primary border border-c2-linea'
                    : 'text-white bg-[linear-gradient(90deg,#7B1FA2,#A855F7,#D946EF)] shadow-[0_10px_24px_-8px_rgb(168_85_247/0.7)]'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {inscrito ? 'event_busy' : 'check_circle'}
                </span>
                <span>
                  {inscrito
                    ? enEspera
                      ? 'Salir de la lista de espera'
                      : 'Cancelar inscripción'
                    : estado?.cupo != null && estado.inscritos >= estado.cupo
                      ? 'Unirme a la lista de espera'
                      : 'Inscribirme al evento'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
      <ModalReporte
        tipo="evento"
        postId={reportando ? evento.id : null}
        onCerrar={() => setReportando(false)}
        onEnviado={(ok) => {
          setReportando(false)
          mostrarAviso(ok ? 'Reporte enviado' : 'No se pudo enviar el reporte. Revisa tu conexión')
        }}
      />
      <ModalComprobante
        evento={pagando ? evento : null}
        pago={pagos[evento.id]}
        onCerrar={() => setPagando(false)}
        onEnviado={recargarPagos}
      />
      <HojaInscripcion
        evento={uniendo ? evento : null}
        cupo={cupo}
        minutos={minutos}
        onCerrar={() => setUniendo(false)}
        onConfirmar={async () => {
          await alternar(evento.id)
          const e = await estadoEvento(evento.id)
          setEstado(e)
          return e?.miEstado === 'waitlist' ? { espera: e.miPosicion ?? undefined } : {}
        }}
      />
      <Aviso mensaje={aviso} />
    </main>
  )
}
