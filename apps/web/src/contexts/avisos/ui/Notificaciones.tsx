import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { eventosMock, type Notificacion } from '../../../mocks/data'
import { estiloEscalon } from '../../../shared/lib/movimiento'
import { EtiquetaSeguir } from '../../../shared/ui/EtiquetaSeguir'
import { useComunidad } from '../../comunidad/api'
import { unirEventos, useEventos } from '../../eventos/api'
import { useIdentidad } from '../../identidad/api'
import { useAvisos } from '../application/estado'
import {
  accionAviso,
  agruparAvisos,
  esFrase,
  FILTROS_BANDEJA,
  filtrarBandeja,
  hojaCalendario,
  iniciales,
  inicioDelDia,
  mensajeAviso,
  proximoEvento,
  recordatorioEvento,
  textoNombres,
  textoVacio,
  type AvisoVista,
  type FiltroBandeja,
} from '../domain/bandeja'
import { destinoNotificacion } from '../domain/destino'
import { notificacionesVisibles } from '../domain/filtros'

/** Insignia del tipo de aviso sobre el avatar. */
const INSIGNIA: Record<Notificacion['tipo'], { icono: string; fondo: string }> = {
  like: { icono: 'favorite', fondo: 'bg-rose-500' },
  comment: { icono: 'chat_bubble', fondo: 'bg-sky-500' },
  follow: { icono: 'add', fondo: 'bg-emerald-500' },
  event: { icono: 'event', fondo: 'bg-amber-500' },
  club: { icono: 'groups', fondo: 'bg-amber-500' },
  pago: { icono: 'payments', fondo: 'bg-amber-500' },
  live: { icono: 'radio_button_checked', fondo: 'bg-rose-500' },
  streak: { icono: 'local_fire_department', fondo: 'bg-orange-500' },
  logro: { icono: 'emoji_events', fondo: 'bg-c2-menta' },
  reporte: { icono: 'flag', fondo: 'bg-c2-violeta' },
}

const ANILLOS = [
  'border-emerald-400',
  'border-amber-400',
  'border-sky-400',
  'border-rose-400',
  'border-violet-400',
]
const anilloDe = (nombre: string) =>
  ANILLOS[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % ANILLOS.length]

function Avatar({ aviso }: { aviso: AvisoVista }) {
  const n = aviso.principal
  const insignia = INSIGNIA[n.tipo]
  const dos = aviso.nombres.length > 1
  const circulo = (nombre: string, clase: string) => (
    <span
      className={`${clase} rounded-full bg-c2-s2 border-2 ${anilloDe(nombre)} font-bold text-text-primary flex items-center justify-center`}
    >
      {iniciales(nombre)}
    </span>
  )
  return (
    <div className="relative w-12 h-12 shrink-0" aria-hidden="true">
      {dos ? (
        <>
          {circulo(aviso.nombres[0], 'absolute left-0 top-0 w-9 h-9 text-[12px]')}
          {circulo(aviso.nombres[1], 'absolute right-0 bottom-0 w-9 h-9 text-[12px]')}
        </>
      ) : (
        circulo(n.usuario, 'w-12 h-12 text-[16px]')
      )}
      <span
        className={`absolute -right-1 -bottom-1 w-5 h-5 rounded-full ${insignia.fondo} border-2 border-c2-bg text-white flex items-center justify-center`}
      >
        <span className="material-symbols-outlined fill text-[11px]">{insignia.icono}</span>
      </span>
    </div>
  )
}

function BotonAjustesAvisos({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full p-4 rounded-3xl bg-c2-card border border-white/5 flex items-center gap-4 text-left"
    >
      <span className="material-symbols-outlined text-c2-violeta" aria-hidden="true">
        settings
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[16px] font-bold text-text-primary">
          Elegir qué avisos recibir
        </span>
        <span className="block text-[13px] text-c2-muted">En Ajustes, Notificaciones</span>
      </span>
      <span className="material-symbols-outlined text-c2-violeta" aria-hidden="true">
        chevron_right
      </span>
    </button>
  )
}

export function Notificaciones() {
  const navigate = useNavigate()
  const ajustes = useIdentidad((s) => s.ajustes)
  const lista = useAvisos((s) => s.notificaciones)
  const marcar = useAvisos((s) => s.marcarNotificacionesLeidas)
  const siguiendo = useComunidad((s) => s.siguiendo)
  const alternarSeguir = useComunidad((s) => s.alternarSeguir)
  const feedSocial = useComunidad((s) => s.feedSocial)
  const creados = useEventos((s) => s.eventosCreados)
  const inscritos = useEventos((s) => s.inscritos)
  const [filtro, setFiltro] = useState<FiltroBandeja>('Todas')

  const ahora = Date.now()
  const hoy = inicioDelDia(ahora)
  const visibles = notificacionesVisibles(ajustes, lista)
  const nuevas = visibles.filter((n) => !n.leida).length
  const secciones = agruparAvisos(filtrarBandeja(visibles, filtro), hoy)
  const proximo = useMemo(
    () =>
      proximoEvento(
        feedSocial ? creados : unirEventos(creados, eventosMock),
        inscritos,
        Date.now()
      ),
    [creados, inscritos, feedSocial]
  )
  const recordatorio = proximo?.inicioMs != null ? recordatorioEvento(proximo.inicioMs, hoy) : null

  const marcarTodas = () => void marcar(visibles.filter((n) => !n.leida).map((n) => n.id))
  const abrir = (a: AvisoVista) => {
    void marcar(a.ids)
    navigate(destinoNotificacion(a.principal))
  }
  const irAjustes = () => navigate('/ajustes/notificaciones')
  const vacio = textoVacio(filtro)
  let indice = 0

  return (
    <div className="w-full min-h-screen bg-c2-bg">
      <div className="lg:max-w-2xl lg:mx-auto px-4 pb-24">
        <header className="pt-[max(env(safe-area-inset-top),14px)] flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Volver"
            className="w-11 h-11 rounded-full bg-c2-card/80 border border-white/10 text-text-primary flex items-center justify-center"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <button
            type="button"
            onClick={irAjustes}
            aria-label="Elegir qué avisos recibir"
            className="w-11 h-11 rounded-full bg-c2-card/80 border border-white/10 text-text-primary flex items-center justify-center"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              settings
            </span>
          </button>
        </header>
        <div className="mt-4 flex items-end justify-between gap-3">
          <h1 className="font-display italic uppercase text-[44px] leading-none text-text-primary">
            Avisos
          </h1>
          {nuevas > 0 && (
            <button
              type="button"
              onClick={marcarTodas}
              aria-label="Marcar todas como leídas"
              className="pb-1 text-[15px] font-bold text-c2-violeta"
            >
              Marcar leídas
            </button>
          )}
        </div>

        <div className="mt-4 -mx-4 px-4 flex gap-2 overflow-x-auto" role="tablist">
          {FILTROS_BANDEJA.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-label={f}
              aria-selected={filtro === f}
              onClick={() => setFiltro(f)}
              className={`shrink-0 h-10 px-4 rounded-full text-[15px] font-semibold transition ${filtro === f ? 'bg-white text-c2-bg' : 'bg-c2-card text-text-primary'}`}
            >
              {f === 'Sin leer' && nuevas > 0 ? `Sin leer · ${nuevas}` : f}
            </button>
          ))}
        </div>

        {filtro === 'Eventos' && proximo?.inicioMs != null && (
          <section className="mt-6" data-testid="proximo-evento">
            <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-c2-muted mb-2">
              Próximos
            </h2>
            <button
              type="button"
              onClick={() => navigate(`/comunidad/eventos/${proximo.id}`)}
              className="w-full text-left rounded-3xl overflow-hidden border border-amber-400/50 bg-c2-card"
            >
              <div
                className="h-28 mapa-c2 bg-cover bg-center"
                style={proximo.portada ? { backgroundImage: `url(${proximo.portada})` } : undefined}
                aria-hidden="true"
              />
              <div className="p-4 flex items-center gap-4">
                <div className="w-14 h-16 rounded-2xl bg-white text-c2-bg flex flex-col items-center justify-center shrink-0">
                  <span className="text-[11px] font-bold text-c2-morado">
                    {hojaCalendario(proximo.inicioMs).dia}
                  </span>
                  <span className="font-display text-[28px] leading-none">
                    {hojaCalendario(proximo.inicioMs).numero}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[17px] font-bold text-text-primary truncate">
                    {proximo.titulo}
                  </p>
                  <p className="text-[14px] text-c2-muted truncate">
                    {proximo.hora} · {proximo.ubicacion} ·{' '}
                    {proximo.creadoPorUsuario ? 'lo organizas tú' : 'vas inscrito'}
                  </p>
                  {recordatorio && (
                    <span className="mt-1 inline-block px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[12px] font-bold">
                      {recordatorio}
                    </span>
                  )}
                </div>
              </div>
            </button>
          </section>
        )}

        {secciones.length === 0 ? (
          <div className="pt-12 text-center" data-testid="avisos-vacio">
            <div className="mx-auto w-36 h-36 rounded-full border-2 border-c2-violeta/50 bg-c2-card flex items-center justify-center shadow-[0_0_40px_rgba(168,85,247,0.25)]">
              <span
                className="material-symbols-outlined text-[64px] text-c2-menta"
                aria-hidden="true"
              >
                check_circle
              </span>
            </div>
            <h2 className="mt-8 font-display italic uppercase text-[34px] leading-none text-white">
              {vacio.titulo}
            </h2>
            <p className="mt-3 text-[15px] text-c2-muted max-w-[320px] mx-auto">{vacio.texto}</p>
            <div className="mt-10">
              <BotonAjustesAvisos onClick={irAjustes} />
            </div>
          </div>
        ) : (
          secciones.map((s) => (
            <section key={s.grupo} className="mt-6">
              <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-c2-muted mb-2">
                {s.grupo}
              </h2>
              <div className="space-y-2">
                {s.avisos.map((a) => {
                  const n = a.principal
                  const accion = accionAviso(n.tipo)
                  const actor = n.actorId
                  const sigueYa = actor != null && siguiendo.includes(actor)
                  const nombres = textoNombres(a.nombres)
                  const mensaje = mensajeAviso(n.mensaje, a.nombres.length)
                  return (
                    <div
                      key={a.ids.join('-')}
                      style={estiloEscalon(indice++)}
                      className={`mov-escalon relative rounded-3xl flex items-center gap-2 pr-3 ${a.leida ? '' : 'bg-c2-card'}`}
                    >
                      <button
                        type="button"
                        onClick={() => abrir(a)}
                        data-testid="notificacion"
                        className="flex-1 min-w-0 p-3 flex items-start gap-3 text-left"
                      >
                        <Avatar aviso={a} />
                        <span className="min-w-0 flex-1">
                          {esFrase(n.tipo) ? (
                            <span className="block text-[15px] text-text-primary/90 leading-snug">
                              <strong className="font-bold text-text-primary">{nombres}</strong>{' '}
                              {mensaje}
                            </span>
                          ) : (
                            <>
                              <span className="block text-[15px] font-bold text-text-primary truncate">
                                {nombres}
                              </span>
                              <span className="block text-[14px] text-text-primary/85">
                                {mensaje}
                              </span>
                            </>
                          )}
                          <span className="block mt-0.5 text-[13px] text-c2-muted">{n.tiempo}</span>
                        </span>
                      </button>
                      {accion === 'ver' && (
                        <button
                          type="button"
                          onClick={() => abrir(a)}
                          className={`shrink-0 h-9 px-4 rounded-full text-[14px] font-bold ${a.leida ? 'bg-c2-s2 text-text-primary' : 'bg-white text-c2-bg'}`}
                        >
                          Ver
                        </button>
                      )}
                      {accion === 'seguir' && actor != null && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!sigueYa) void alternarSeguir(actor)
                            void marcar(a.ids)
                          }}
                          disabled={sigueYa}
                          aria-label={
                            sigueYa ? `Ya sigues a ${n.usuario}` : `Seguir a ${n.usuario}`
                          }
                          className="shrink-0 h-9 px-4 min-w-[8.5rem] rounded-full bg-c2-s2 text-[14px] font-bold text-text-primary disabled:text-c2-muted"
                        >
                          <EtiquetaSeguir sigo={sigueYa} iconoClase="text-[17px]" />
                        </button>
                      )}
                      {!a.leida && (
                        <span
                          className="absolute right-2 top-2 w-2.5 h-2.5 rounded-full bg-c2-violeta"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  )
}
