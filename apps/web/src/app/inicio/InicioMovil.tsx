import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useActividad } from '../../contexts/actividad/api'
import { Llama, VistaRacha } from '../../contexts/actividad/ui/VistaRacha'
import { useRacha } from '../../contexts/actividad/ui/useRacha'
import { vistaRacha } from '../../contexts/actividad/domain/vistaRacha'
import {
  descripcionClima,
  horaLoja,
  useEstadoClima,
  type ClimaActual,
  type HoraClima,
} from '../../contexts/clima/api'
import { clubes } from '../../contexts/eventos/api'
import { useIdentidad } from '../../contexts/identidad/api'
import { useRutas } from '../../contexts/rutas/api'
import type { Evento } from '../../mocks/data'
import { inicioDia, ritmoPorSemana } from '../../shared/kernel/estadisticas'
import { formatearRitmo, Unidades } from '../../shared/lib/geo'
import { EsqueletoEscena3D } from '../../shared/ui/Esqueletos'
import { useEsEscritorio } from '../../shared/lib/useEsEscritorio'
import { Hoja } from '../../shared/ui/Hoja'
import { BotonNotificaciones, ChipClima, iconoClima } from '../BarraSuperior'
import { useEnVivo, useEventosVisibles, useSeguridadDeRutas, useSeguridadZona } from '../datosApp'
import { useBusqueda, useMetaSemanal } from '../ShellEscritorio'
import { kmPorDiaSemana, PanelClima } from './PanelesInicio'
import { useRutaSugerida } from './SeccionesInicio'

const Runner3D = lazy(() =>
  import('../../shared/ui/Runner3D').then((m) => ({ default: m.Runner3D }))
)

const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/**
 * Inicio en movil, igual al de la app Android (InicioTablero): escena con el corredor y la ruta
 * segura del dia, fila de resumen (semana y pasos), accesos y widgets. En escritorio no se muestra.
 */
export function InicioMovil({ className = '' }: { className?: string }) {
  const [climaAbierto, setClimaAbierto] = useState(false)
  const { proximos } = useEventosVisibles()
  const abrirClima = () => setClimaAbierto(true)
  const siguiente = proximos[0]
  return (
    <div className={`flex flex-col gap-3 ${className}`} data-testid="inicio-movil">
      <EscenaInicio onClima={abrirClima} eventos={proximos.length} />
      <FilaResumen />
      <AccesosInicio />
      <div className="grid grid-cols-2 gap-3">
        <WidgetRacha />
        <WidgetClima onAbrir={abrirClima} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <WidgetRitmo />
        {siguiente ? <WidgetEvento evento={siguiente} /> : <WidgetComunidad compacto />}
      </div>
      <WidgetSeguridad />
      <WidgetEventos proximos={proximos.length} />
      {siguiente ? <WidgetComunidad /> : null}
      <Hoja
        abierta={climaAbierto}
        onCerrar={() => setClimaAbierto(false)}
        titulo="Clima para correr"
        testId="hoja-clima"
      >
        <PanelClima />
      </Hoja>
    </div>
  )
}

/* ---------- Escena ---------- */

const VIDRIO =
  'bg-[rgba(11,8,19,0.55)] backdrop-blur-md border border-white/10 text-white shadow-[0_6px_18px_rgba(0,0,0,0.25)]'

function EscenaInicio({ onClima, eventos }: { onClima: () => void; eventos: number }) {
  const escritorio = useEsEscritorio()
  const sesion = useIdentidad((s) => s.sesion)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const abrirBusqueda = useBusqueda((s) => s.abrir)
  const meta = useMetaSemanal()
  const zona = useSeguridadZona()
  const corriendo = useEnVivo((s) => s.corredores.length)
  const nombre = sesion?.nombre.split(' ')[0] ?? 'Corredor'
  const reportes = !zona.cargando && zona.resumen ? zona.resumen.reportes7d : null
  return (
    <section
      data-testid="inicio-escena"
      aria-label="Tu día"
      className="relative -mx-4 h-[520px] overflow-hidden bg-[#0B0813]"
    >
      <img
        src="/images/mapa-bienvenida.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-70"
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-48 bg-[linear-gradient(180deg,#0B0813_0%,rgba(11,8,19,0.6)_55%,transparent_100%)]"
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-64 bg-[linear-gradient(0deg,#0B0813_0%,rgba(11,8,19,0.75)_45%,transparent_100%)]"
      />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-24 w-[78%] h-[360px]">
        {/* En escritorio el corredor lo pinta el Hero: aquí solo se monta en móvil. */}
        {!escritorio && (
          <Suspense fallback={<EsqueletoEscena3D texto="Cargando avatar" />}>
            <Runner3D
              animation="Idle"
              autoRotate
              giroArrastre
              cameraPosition={[0, 1.1, 4.6]}
              target={[0, 0.85, 0]}
            />
          </Suspense>
        )}
      </div>

      <div className="absolute inset-x-0 top-0 px-4 pt-[max(env(safe-area-inset-top),12px)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={abrirBusqueda}
            data-testid="inicio-buscar"
            className={`h-12 flex-1 min-w-0 rounded-2xl px-4 flex items-center gap-2 text-left ${VIDRIO}`}
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[20px] text-white/80"
            >
              search
            </span>
            <span className="truncate text-[14px] text-white/75">¿Por dónde corres hoy?</span>
          </button>
          <ChipClima compacto onAbrir={onClima} testId="chip-clima-escena" />
          <BotonNotificaciones />
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar" data-testid="inicio-chips">
          <ChipEscena to="/comunidad/eventos" testId="chip-eventos">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[16px] text-c2-violeta"
            >
              event
            </span>
            Eventos{eventos > 0 ? ` · ${eventos}` : ''}
          </ChipEscena>
          <ChipEscena to="/comunidad/mapa" testId="chip-zona">
            {reportes === null ? (
              'Zona'
            ) : reportes === 0 ? (
              <>
                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-c2-menta" />
                Zona tranquila
              </>
            ) : (
              <span className="text-[#FBBF24]">
                {reportes} {reportes === 1 ? 'reporte' : 'reportes'} · 7 días
              </span>
            )}
          </ChipEscena>
          <ChipEscena to="/comunidad/en-vivo" testId="chip-corriendo">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[16px] text-c2-menta"
            >
              directions_run
            </span>
            {corriendo} corriendo
          </ChipEscena>
        </div>
      </div>

      <div className="absolute left-4 top-[128px] max-w-[55%]">
        <h1 className="titular-c2 text-[30px] leading-none text-white" data-testid="inicio-saludo">
          Hola, {nombre}
        </h1>
        <p className="text-[13px] text-white/75 mt-1.5">
          {meta.carreras > 0
            ? `${meta.carreras} ${meta.carreras === 1 ? 'carrera' : 'carreras'} esta semana`
            : 'Hoy es un buen día para empezar la semana.'}
        </p>
      </div>

      <div className="absolute right-4 top-[132px] flex flex-col gap-2 items-end">
        <ChipRacha />
        <Link
          to="/inicio/semana"
          data-testid="chip-semana"
          aria-label="Ver esta semana"
          className={`h-11 px-3 rounded-2xl flex items-center gap-1.5 ${VIDRIO}`}
        >
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-c2-violeta"
          >
            map
          </span>
          <span className="cifra-c2 text-[18px] leading-none">{Unidades.texto(meta.km, m, 1)}</span>
          <span className="text-[11px] text-white/70">{Unidades.etiquetaDistancia(m)}</span>
        </Link>
      </div>

      <div className="absolute inset-x-4 bottom-4">
        <TarjetaRutaDelDia />
      </div>
    </section>
  )
}

function ChipEscena({ to, testId, children }: { to: string; testId: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      data-testid={testId}
      className={`h-8 shrink-0 px-3 rounded-full flex items-center gap-1.5 text-[12px] font-semibold ${VIDRIO}`}
    >
      {children}
    </Link>
  )
}

function useRachaVista() {
  const r = useRacha()
  const carreras = useActividad((s) => s.carreras)
  const fase = vistaRacha(
    r,
    carreras.map((c) => c.inicioMs)
  ).fase
  return { r, fase }
}

function ChipRacha() {
  const [abierta, setAbierta] = useState(false)
  const { r, fase } = useRachaVista()
  return (
    <>
      <button
        type="button"
        data-testid="chip-racha"
        onClick={() => setAbierta(true)}
        aria-label={`Racha de ${r.diaria} ${r.diaria === 1 ? 'día' : 'días'}. Ver racha`}
        className={`h-11 px-3 rounded-2xl flex items-center gap-1.5 ${VIDRIO}`}
      >
        <Llama fase={fase} tam={18} />
        <span className="cifra-c2 text-[18px] leading-none">{r.diaria}</span>{' '}
        <span className="text-[11px] text-white/70">{r.diaria === 1 ? 'día' : 'días'}</span>
      </button>
      <Hoja
        abierta={abierta}
        onCerrar={() => setAbierta(false)}
        titulo="Tu racha"
        ocultarTitulo
        variante="completa"
        testId="modal-racha"
      >
        <VistaRacha onCerrar={() => setAbierta(false)} />
      </Hoja>
    </>
  )
}

function TarjetaRutaDelDia() {
  const rutas = useRutas((s) => s.rutas)
  const carreras = useActividad((s) => s.carreras)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const elegirRutaActiva = useRutas((s) => s.elegirRutaActiva)
  const sugerida = useRutaSugerida(rutas, carreras)
  const seguridad = useSeguridadDeRutas()
  const ok = sugerida?.estado === 'ok' ? sugerida : null
  const seg = ok ? seguridad?.get(ok.ruta.id) : undefined
  const textoSeg = seg
    ? seg.puntaje != null
      ? `seguridad ${seg.puntaje}`
      : `riesgo ${seg.nivel}`
    : null
  return (
    <div
      data-testid="ruta-del-dia"
      className={`rounded-[20px] p-3 flex items-center gap-3 ${VIDRIO} !bg-[rgba(20,15,32,0.82)]`}
    >
      <span
        aria-hidden="true"
        className="w-[52px] h-[52px] shrink-0 rounded-2xl grid place-items-center bg-[linear-gradient(135deg,#A855F7,#7B1FA2)]"
      >
        <span className="material-symbols-outlined text-[26px] text-white">route</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="rotulo-c2 !text-[10px] !text-c2-violeta">Ruta segura del día</p>
        {ok ? (
          <>
            <Link
              to={`/rutas/${ok.ruta.id}`}
              className="block truncate text-[15px] font-bold text-white mt-0.5"
            >
              {ok.ruta.nombre}
            </Link>
            <p className="text-[12px] text-white/70 truncate">
              {Unidades.texto(ok.ruta.distanciaKm, m, 1)} {Unidades.etiquetaDistancia(m)} · +
              {ok.ruta.elevacionM} m{textoSeg ? ` · ${textoSeg}` : ''}
            </p>
          </>
        ) : (
          <p className="text-[13px] text-white/75 mt-0.5 line-clamp-2">
            {sugerida === null
              ? 'Buscando una ruta segura para hoy...'
              : (sugerida.estado === 'sin_ruta' && sugerida.motivo) ||
                'No encontramos la ruta de hoy.'}
          </p>
        )}
      </div>
      {ok ? (
        <Link
          to={`/rutas/buscar?ruta=${ok.ruta.id}`}
          onClick={() => elegirRutaActiva(ok.ruta.id)}
          data-testid="ruta-del-dia-ir"
          className="h-10 px-4 shrink-0 rounded-xl bg-white text-[#3B0764] text-[13px] font-black grid place-items-center"
        >
          IR
        </Link>
      ) : sugerida !== null ? (
        <Link
          to="/rutas"
          className="h-10 px-4 shrink-0 rounded-xl bg-white text-[#3B0764] text-[13px] font-black grid place-items-center"
        >
          VER
        </Link>
      ) : null}
    </div>
  )
}

/* ---------- Fila de resumen: semana y pasos ---------- */

function FilaResumen() {
  return (
    <div className="grid grid-cols-2 gap-3" data-testid="inicio-resumen">
      <TarjetaSemana />
      <TarjetaPasos />
    </div>
  )
}

function TarjetaSemana() {
  const carreras = useActividad((s) => s.carreras)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const meta = useMetaSemanal()
  const ahora = Date.now()
  const dias = useMemo(() => kmPorDiaSemana(carreras, ahora), [carreras]) // eslint-disable-line react-hooks/exhaustive-deps
  const hoy = (new Date(ahora).getDay() + 6) % 7
  const max = Math.max(...dias, 0.1)
  const pct = Math.floor(Math.min(100, meta.pct))
  return (
    <Link
      to="/inicio/semana"
      data-testid="widget-semana"
      aria-label="Ver esta semana"
      className="rounded-[20px] p-3.5 flex flex-col min-h-[176px] text-white bg-[linear-gradient(135deg,#14091F_0%,#2A0F45_55%,#7B1FA2_130%)] border border-white/10"
    >
      <span className="rotulo-c2 !text-[10px] !text-white/70">Esta semana</span>
      <span className="mt-1 flex items-baseline gap-1">
        <span className="cifra-c2 text-[30px] leading-none">{Unidades.texto(meta.km, m, 1)}</span>
        <span className="text-[12px] text-white/70">{Unidades.etiquetaDistancia(m)}</span>
      </span>
      <span className="mt-2 h-1.5 rounded-full bg-white/15 overflow-hidden">
        <span
          className="block h-full rounded-full bg-c2-violeta"
          style={{ width: `${Math.min(100, Math.max(0, meta.pct))}%` }}
        />
      </span>
      <span className="text-[11px] text-white/70 mt-1">
        {pct}% de {Unidades.texto(meta.metaKm, m, 0)} {Unidades.etiquetaDistancia(m)}
      </span>
      <MiniBarras valores={dias} max={max} hoy={hoy} color="bg-c2-violeta" />
    </Link>
  )
}

function TarjetaPasos() {
  return (
    <Link
      to="/inicio/pasos"
      data-testid="widget-pasos"
      aria-label="Ver pasos"
      className="rounded-[20px] p-3.5 flex flex-col min-h-[176px] text-white bg-[linear-gradient(135deg,#14091F_0%,#1C1A3A_55%,#0E6B55_130%)] border border-white/10"
    >
      <span className="rotulo-c2 !text-[10px] !text-white/70">Pasos de hoy</span>
      <span aria-hidden="true" className="material-symbols-outlined text-[30px] text-c2-menta mt-1">
        directions_walk
      </span>
      <span className="text-[12.5px] text-white/80 mt-1 leading-snug" data-testid="pasos-solo-app">
        Se cuentan con el sensor del teléfono en la app de Android.
      </span>
      <span className="mt-auto pt-2 text-[11px] font-black tracking-wide text-c2-menta">
        VER CÓMO
      </span>
    </Link>
  )
}

function MiniBarras({
  valores,
  max,
  hoy,
  color,
}: {
  valores: number[]
  max: number
  hoy: number
  color: string
}) {
  return (
    <span className="mt-auto pt-3 grid grid-cols-7 gap-1 items-end h-[44px]" aria-hidden="true">
      {valores.map((v, i) => (
        <span key={i} className="flex flex-col items-center gap-0.5 h-full justify-end">
          <span
            className={`w-full rounded-sm ${v > 0 ? color : 'bg-white/15'} ${i === hoy ? 'ring-1 ring-white/70' : ''}`}
            style={{ height: `${Math.max(8, (v / max) * 100) * 0.26}px` }}
          />
          <span className={`text-[9px] ${i === hoy ? 'text-white' : 'text-white/55'}`}>
            {DIAS_CORTOS[i]}
          </span>
        </span>
      ))}
    </span>
  )
}

/* ---------- Accesos ---------- */

function AccesosInicio() {
  const accesos = [
    { to: '/rutas', icono: 'map', texto: 'Rutas', id: 'acceso-rutas' },
    { to: '/comunidad/eventos', icono: 'event', texto: 'Eventos', id: 'acceso-eventos' },
    { to: '/comunidad/clubes', icono: 'groups', texto: 'Clubes', id: 'acceso-clubes' },
    { to: '/correr', icono: 'local_fire_department', texto: 'Correr', id: 'acceso-correr' },
  ]
  return (
    <nav aria-label="Accesos" className="flex justify-around py-1" data-testid="inicio-accesos">
      {accesos.map((a) => {
        const destacado = a.id === 'acceso-correr'
        return (
          <Link
            key={a.id}
            to={a.to}
            data-testid={a.id}
            className="flex flex-col items-center gap-1.5"
          >
            <span
              aria-hidden="true"
              className={`w-14 h-14 rounded-full grid place-items-center ${
                destacado
                  ? 'bg-[linear-gradient(135deg,#A855F7,#7B1FA2)] text-white'
                  : 'bg-[#1B1429] border border-[#C084FC55] text-c2-violeta'
              }`}
            >
              <span className="material-symbols-outlined text-[24px]">{a.icono}</span>
            </span>
            <span className="text-[12px] font-semibold text-text-primary">{a.texto}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/* ---------- Widgets ---------- */

function Widget({
  titulo,
  to,
  onClick,
  testId,
  accion,
  className = '',
  children,
}: {
  titulo: string
  to?: string
  onClick?: () => void
  testId: string
  accion?: string
  className?: string
  children: ReactNode
}) {
  const clase = `panel-c2 bg-c2-card border border-c2-linea p-3.5 flex flex-col text-left min-w-0 ${className}`
  const contenido = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="rotulo-c2 !text-[10px] truncate">{titulo}</span>
        {accion ? (
          <span className="text-[11.5px] font-bold text-c2-violeta shrink-0">{accion}</span>
        ) : null}
      </span>
      {children}
    </>
  )
  if (to)
    return (
      <Link to={to} data-testid={testId} className={clase}>
        {contenido}
      </Link>
    )
  return (
    <button type="button" onClick={onClick} data-testid={testId} className={clase}>
      {contenido}
    </button>
  )
}

function WidgetRacha() {
  const [abierta, setAbierta] = useState(false)
  const { r, fase } = useRachaVista()
  const corrioHoy = r.ultimoDiaMs != null && inicioDia(r.ultimoDiaMs) === inicioDia(Date.now())
  const texto =
    r.diaria === 0
      ? 'Corre hoy para empezar una racha'
      : corrioHoy
        ? `Hoy ya sumaste. Mejor: ${r.mejorDiaria}`
        : `Corre hoy para llegar a ${r.diaria + 1}`
  return (
    <>
      <Widget titulo="Racha" onClick={() => setAbierta(true)} testId="widget-racha">
        <span className="flex items-center gap-2 mt-2">
          <Llama fase={fase} tam={30} />
          <span className="cifra-c2 text-[30px] leading-none text-text-primary">{r.diaria}</span>
          <span className="text-[12px] text-c2-muted">{r.diaria === 1 ? 'día' : 'días'}</span>
        </span>
        <span className="text-[12px] text-c2-muted mt-2 leading-snug">{texto}</span>
      </Widget>
      <Hoja
        abierta={abierta}
        onCerrar={() => setAbierta(false)}
        titulo="Tu racha"
        ocultarTitulo
        variante="completa"
        testId="modal-racha-widget"
      >
        <VistaRacha onCerrar={() => setAbierta(false)} />
      </Hoja>
    </>
  )
}

/** Proximas 5 horas y la mejor: sin lluvia (codigo WMO menor a 51) y lo mas cerca de 13 grados. */
export function horasWidgetClima(clima: ClimaActual, ahoraMs: number) {
  const horas = (clima.horas ?? []).filter((h) => h.ms + 3_600_000 > ahoraMs).slice(0, 5)
  const secas = horas.filter((h) => h.codigoWmo < 51)
  const mejor = secas.length
    ? secas.reduce((b, h) => (Math.abs(h.temperatura - 13) < Math.abs(b.temperatura - 13) ? h : b))
    : null
  return { horas, mejor }
}

function WidgetClima({ onAbrir }: { onAbrir: () => void }) {
  const e = useEstadoClima()
  if (!e.clima)
    return (
      <Widget
        titulo="Clima"
        onClick={e.estado === 'sin-datos' ? e.reintentar : onAbrir}
        testId="widget-clima"
      >
        <span className="text-[12.5px] text-c2-muted mt-2">
          {e.estado === 'cargando'
            ? 'Cargando el clima...'
            : 'No pudimos leer el clima. Toca para reintentar.'}
        </span>
      </Widget>
    )
  const { horas, mejor } = horasWidgetClima(e.clima, Date.now())
  return (
    <Widget titulo={`Clima · ${e.clima.lugar}`} onClick={onAbrir} testId="widget-clima">
      <span className="flex items-center gap-1.5 mt-1.5">
        <span aria-hidden="true" className="material-symbols-outlined text-[24px] text-c2-cielo">
          {iconoClima(e.clima.descripcion)}
        </span>
        <span className="cifra-c2 text-[26px] leading-none text-text-primary">
          {Math.round(e.clima.temperatura)}°
        </span>
      </span>
      <span className="grid grid-cols-5 gap-0.5 mt-2">
        {horas.map((h) => (
          <HoraWidget key={h.ms} h={h} mejor={h === mejor} />
        ))}
      </span>
      <span
        className={`text-[11.5px] mt-2 ${mejor ? 'text-c2-menta' : 'text-[#FBBF24]'}`}
        data-testid="widget-clima-mejor"
      >
        {mejor
          ? `Mejor hora: ${horaLoja(mejor.ms)} a ${(horaLoja(mejor.ms) + 1) % 24} h`
          : 'Lluvia en las próximas horas'}
      </span>
    </Widget>
  )
}

function HoraWidget({ h, mejor }: { h: HoraClima; mejor: boolean }) {
  const hora = horaLoja(h.ms)
  return (
    <span className={`flex flex-col items-center rounded-md py-1 ${mejor ? 'bg-c2-menta/15' : ''}`}>
      <span className="text-[9.5px] text-c2-muted">{hora}h</span>
      <span aria-hidden="true" className="material-symbols-outlined text-[15px] text-c2-cielo">
        {iconoClima(descripcionClima(h.codigoWmo, hora >= 6 && hora < 18))}
      </span>
      <span className="text-[10.5px] font-semibold text-text-primary">
        {Math.round(h.temperatura)}°
      </span>
    </span>
  )
}

function WidgetRitmo() {
  const carreras = useActividad((s) => s.carreras)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const semanas = useMemo(() => ritmoPorSemana(carreras, Date.now()), [carreras])
  const conDatos = semanas.filter((v): v is number => v != null)
  if (conDatos.length < 2)
    return (
      <Widget titulo="Tu ritmo · 8 semanas" to="/perfil" testId="widget-ritmo">
        <span className="text-[12.5px] text-c2-muted mt-2 leading-snug">
          Corre dos semanas distintas para ver cómo cambia tu ritmo.
        </span>
      </Widget>
    )
  const ultimo = conDatos[conDatos.length - 1]!
  const previo = conDatos[conDatos.length - 2]!
  const cambio = ultimo - previo
  const mejora = cambio <= 0
  return (
    <Widget titulo="Tu ritmo · 8 semanas" to="/perfil" testId="widget-ritmo">
      <span className="flex items-baseline gap-1 mt-1.5">
        <span className="cifra-c2 text-[26px] leading-none text-text-primary">
          {formatearRitmo(Unidades.ritmo(ultimo, m))}
        </span>
        <span className="text-[11px] text-c2-muted">{Unidades.etiquetaRitmo(m)}</span>
      </span>
      <span className={`text-[11.5px] ${mejora ? 'text-c2-menta' : 'text-[#FBBF24]'}`}>
        {cambio === 0
          ? 'Igual que la semana anterior'
          : `${mejora ? '-' : '+'}${Math.abs(cambio)} s vs semana anterior`}
      </span>
      <LineaRitmo valores={semanas} />
    </Widget>
  )
}

/** Linea invertida: mas arriba es mas rapido. */
function LineaRitmo({ valores }: { valores: (number | null)[] }) {
  const datos = valores
    .map((v, i) => [i, v] as const)
    .filter((p): p is readonly [number, number] => p[1] != null)
  const min = Math.min(...datos.map((d) => d[1]))
  const max = Math.max(...datos.map((d) => d[1]))
  const rango = Math.max(1, max - min)
  const x = (i: number) => 4 + (i / Math.max(1, valores.length - 1)) * 112
  const y = (v: number) => 6 + ((v - min) / rango) * 28
  const ruta = datos
    .map(([i, v], k) => `${k === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(' ')
  const ultimo = datos[datos.length - 1]!
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10 mt-auto pt-1" aria-hidden="true">
      <path
        d={ruta}
        fill="none"
        stroke="#C084FC"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={x(ultimo[0])} cy={y(ultimo[1])} r="3" fill="#68DBA9" />
    </svg>
  )
}

function WidgetEvento({ evento }: { evento: Evento }) {
  const n = evento.participantes
  const dia = evento.fecha.split(' ')[0]?.toLowerCase() ?? ''
  return (
    <Widget
      titulo={`Club · ${dia} ${evento.hora}`.trim()}
      to={`/comunidad/eventos/${evento.id}`}
      testId="widget-evento"
    >
      <span className="text-[14px] font-bold text-text-primary mt-1.5 line-clamp-2">
        {evento.titulo}
      </span>
      <span className="text-[11.5px] text-c2-muted mt-1 truncate">
        {n === 0 ? 'Sé el primero' : `${n} van`}
      </span>
      <span className="mt-auto pt-2 self-start text-[12px] font-black text-c2-violeta">VOY</span>
    </Widget>
  )
}

const MESES_LARGOS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

function WidgetSeguridad() {
  const zona = useSeguridadZona()
  const resumen = !zona.cargando ? zona.resumen : null
  const n = resumen?.reportes7d ?? 0
  const ecu = resumen?.ecu ?? []
  const total = ecu.reduce((s, e) => s + e.conteo, 0)
  const top = ecu.reduce<{ servicio: string; conteo: number } | null>(
    (b, e) => (!b || e.conteo > b.conteo ? e : b),
    null
  )
  const mes = resumen?.mesEcu ? MESES_LARGOS[Number(resumen.mesEcu.slice(5, 7)) - 1] : null
  return (
    <Widget titulo="Seguridad en tu zona · ECU 911" to="/comunidad/mapa" testId="widget-seguridad">
      {zona.cargando ? (
        <span className="text-[12.5px] text-c2-muted mt-2">
          Consultando la seguridad de tu zona...
        </span>
      ) : (
        <span className="flex items-center gap-3 mt-2">
          <span className="flex flex-col items-center shrink-0">
            <span
              className={`cifra-c2 text-[36px] leading-none ${n === 0 ? 'text-c2-menta' : 'text-[#FBBF24]'}`}
              data-testid="seguridad-reportes"
            >
              {n}
            </span>
            <span className="text-[9.5px] text-c2-muted">7 días</span>
          </span>
          <span className="flex flex-col gap-1 min-w-0">
            <span className="text-[12.5px] text-text-primary leading-snug">
              {n === 0
                ? 'Sin reportes de corredores en los últimos 7 días.'
                : n === 1
                  ? '1 reporte de corredores en los últimos 7 días.'
                  : `${n} reportes de corredores en los últimos 7 días.`}
            </span>
            {top ? (
              <span className="text-[11.5px] text-c2-muted leading-snug">
                ECU 911{mes ? ` (${mes})` : ''}: {total} incidentes, sobre todo{' '}
                {top.servicio.toLowerCase()}.
              </span>
            ) : null}
          </span>
        </span>
      )}
    </Widget>
  )
}

function WidgetEventos({ proximos }: { proximos: number }) {
  return (
    <Widget titulo="Eventos" to="/comunidad/eventos" testId="widget-eventos" accion="Ver todos">
      {proximos > 0 ? (
        <span className="flex items-baseline gap-1.5 mt-1.5">
          <span
            className="cifra-c2 text-[26px] leading-none text-text-primary"
            data-testid="eventos-proximos"
          >
            {proximos}
          </span>
          <span className="text-[12px] text-c2-muted">
            {proximos === 1 ? 'evento próximo' : 'eventos próximos'}
          </span>
        </span>
      ) : (
        <span className="text-[16px] font-semibold text-text-primary mt-1.5">
          Sin eventos próximos
        </span>
      )}
      <span className="text-[12px] text-c2-muted mt-1">
        {proximos > 0
          ? 'Carreras de Loja y salidas de los clubes, con calendario.'
          : 'Mira el calendario de carreras de Loja y las salidas de los clubes.'}
      </span>
    </Widget>
  )
}

function WidgetComunidad({ compacto = false }: { compacto?: boolean }) {
  const sesion = useIdentidad((s) => s.sesion)
  const [enClub, setEnClub] = useState<boolean | null>(null)
  useEffect(() => {
    if (!sesion || !clubes.disponible()) return setEnClub(false)
    let vivo = true
    clubes
      .listar()
      .then((r) => vivo && setEnClub(r.mios.size > 0))
      .catch(() => vivo && setEnClub(false))
    return () => {
      vivo = false
    }
  }, [sesion])
  return (
    <Widget titulo="Comunidad" to="/comunidad/clubes" testId="widget-comunidad">
      {enClub ? (
        <span className="text-[12.5px] text-c2-muted mt-2 leading-snug">
          Aún no hay salidas próximas. Mira lo que publica tu club.
        </span>
      ) : (
        <>
          <span
            className={`font-semibold text-text-primary mt-1.5 ${compacto ? 'text-[14px]' : 'text-[16px]'}`}
          >
            Aún no estás en un club
          </span>
          <span className="mt-auto pt-2 text-[12px] font-bold text-c2-violeta">Buscar clubes</span>
        </>
      )}
    </Widget>
  )
}
