import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { nombreTipo } from '../../seguridad'
import { MapaAdmin, MapaPunto } from './MapaAdmin'
import type { CapaMapa } from './MapaEscenario'
import { useEnlaces, useParamUrl } from './enlaces'
import { ErrorCarga, FotoAvatar, Icono, entero, haceCuanto, useAncho, useCarga } from './kit'
import { FichaPanel, type Seleccion } from './Fichas'
import { urlImagen } from './contenido'
import { BOTON_BLANCO, BOTON_BORDE, COLOR_PUNTO, type ColorPunto } from './estiloApp'
import { ChipApp } from './ChipApp'
import type { AlertaSos, FuenteAdmin } from './fuente'

type Lista = 'sos' | 'corredores' | 'incidentes'
type Corredor = {
  id?: string
  nombre?: string
  avatarUrl?: string | null
  lat: number
  lng: number
}

const coord = (lat: number, lng: number) => lat.toFixed(4) + ', ' + lng.toFixed(4)
const horaCorta = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) : '-'
const minutos = (desde: string, hasta: string | null) => {
  const fin = hasta ? new Date(hasta).getTime() : Date.now()
  const m = Math.max(0, Math.round((fin - new Date(desde).getTime()) / 60_000))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`
}
const nombreCorredor = (c: Corredor) =>
  c.nombre && c.nombre !== 'Corredor' ? c.nombre : 'Corredor anónimo'

const CAPAS: [CapaMapa | null, string, ColorPunto | null][] = [
  [null, 'Todo', null],
  ['corredores', 'Corriendo', 'violeta'],
  ['incidentes', 'Incidentes', 'ambar'],
  ['sos', 'SOS 24 h', 'peligro'],
]

/**
 * SOS y en vivo con el estilo de la app: el mapa real de Loja grande, con quien comparte su
 * posicion, los incidentes sin verificar y los SOS. Las pastillas de arriba resaltan una capa; al
 * lado, una lista a la vez (SOS, corredores o incidentes). El SOS elegido se abre dentro de su
 * tarjeta en pantallas anchas y a pantalla completa en el telefono.
 */
export function EnVivo({ f }: { f: FuenteAdmin }) {
  const vivo = useCarga(() => f.enVivo(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const ancho = useAncho()
  const [capaUrl, setCapaUrl] = useParamUrl('capa')
  const [sosUrl, setSosUrl] = useParamUrl('sos')
  const capa: CapaMapa | null =
    capaUrl === 'corredores' || capaUrl === 'incidentes' || capaUrl === 'sos' ? capaUrl : null
  const [lista, setLista] = useState<Lista | null>(capa)
  const [sel, setSel] = useState<Seleccion>(null)
  const alertas = sos.datos ?? []
  const activas = alertas.filter((a) => a.activa)
  const corredores: Corredor[] = vivo.datos?.corredores ?? []
  const incidentes = vivo.datos?.incidentes ?? []
  const vista: Lista = lista ?? (activas.length > 0 ? 'sos' : 'corredores')
  const elegida = alertas.find((a) => a.id === sosUrl) ?? null
  const cerrarSos = useCallback(() => setSosUrl(null), [setSosUrl])

  const cuentaCapa = (c: CapaMapa | null) =>
    c === 'corredores'
      ? vivo.datos && corredores.length
      : c === 'incidentes'
        ? vivo.datos && incidentes.length
        : c === 'sos'
          ? sos.datos && alertas.length
          : null
  const alternar = (c: CapaMapa | null) => {
    setCapaUrl(c && capa !== c ? c : null)
    if (c) setLista(c)
  }
  const verEnMapa = () => {
    setCapaUrl('sos')
    if (!ancho) setSosUrl(null)
  }
  const verIncidente = (i: (typeof incidentes)[number], k: number) =>
    setSel({
      tipo: 'incidente',
      id: i.id ?? String(k),
      tipoId: i.tipo,
      estado: i.estado,
      ocurridoMs: i.ocurridoMs,
      foto: i.foto,
    })

  const resumen = [
    vivo.datos ? `${entero(corredores.length)} corriendo ahora` : null,
    sos.datos ? `${entero(activas.length)} SOS activo${activas.length === 1 ? '' : 's'}` : null,
    vivo.datos ? `${entero(incidentes.length)} incidentes sin verificar` : null,
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-5" data-testid="pantalla-en-vivo">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-text-secondary">
          {resumen.length ? resumen.join(' · ') : 'Leyendo lo que pasa ahora…'}
        </p>
        <span
          className={`inline-flex items-center gap-2 h-8 px-3 rounded-full text-[12px] font-bold border ${
            vivo.datos
              ? 'bg-rose-600/15 border-rose-500/70 text-text-primary'
              : 'bg-c2-card border-c2-linea/60 text-text-secondary'
          }`}
        >
          <span
            aria-hidden
            className={`w-2 h-2 rounded-full ${vivo.datos ? 'bg-rose-500 animate-pulse' : 'bg-c2-muted'}`}
          />
          {vivo.datos ? 'En vivo' : 'Sin fuente'}
        </span>
      </div>
      <ErrorCarga mensaje={vivo.error ?? sos.error} />

      <div
        role="group"
        aria-label="Capas del mapa"
        data-testid="escenario-cifras"
        className="flex gap-2 overflow-x-auto pb-1 -mb-1 [scrollbar-width:none]"
      >
        {CAPAS.map(([c, t, color]) => {
          const n = cuentaCapa(c)
          const activo = capa === c
          return (
            <button
              key={t}
              type="button"
              aria-pressed={activo}
              title={c ? `Resaltar en el mapa: ${t.toLowerCase()}` : 'Ver todas las capas'}
              onClick={() => alternar(c)}
              className={`shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full text-[13px] font-bold border transition-colors ${
                activo
                  ? 'bg-white text-[#28164f] border-white'
                  : 'bg-c2-card text-text-primary border-c2-linea/70 hover:bg-c2-s2'
              }`}
            >
              {color && (
                <span aria-hidden className={`w-2.5 h-2.5 rounded-full ${COLOR_PUNTO[color]}`} />
              )}
              {t}
              {typeof n === 'number' && (
                <span
                  aria-hidden
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] leading-5 text-center ${
                    c === 'sos' && activas.length > 0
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
      {capa && vivo.datos && (
        <p className="-mt-2 text-[13px] text-text-secondary" data-testid="capa-mapa">
          {capa === 'corredores' &&
            entero(corredores.length) + ' corredores con la posición visible ahora.'}
          {capa === 'incidentes' &&
            entero(incidentes.length) + ' incidentes de corredores sin verificar.'}
          {capa === 'sos' &&
            entero(alertas.length) + ' alertas SOS en 24 h. Elige una para ver su detalle.'}
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] items-start">
        <div className="relative min-w-0 h-[360px] md:h-[460px] xl:h-[clamp(420px,calc(100vh_-_300px),760px)] rounded-[24px] overflow-hidden border border-c2-linea/60 shadow-[0_20px_50px_rgb(0_0_0/0.25)]">
          <MapaAdmin
            corredores={corredores}
            incidentes={incidentes}
            sos={activas.flatMap((a) =>
              a.lat != null && a.lng != null
                ? [{ id: a.id, lat: a.lat, lng: a.lng, titulo: a.nombre }]
                : []
            )}
            capa={capa}
            sosElegida={sosUrl}
            inclinado
            interactivo
            onSos={(id) => setSosUrl(id)}
            onCorredor={(p) => {
              const c = corredores.find((x) => x.lat === p.lat && x.lng === p.lng)
              if (c?.id) setSel({ tipo: 'usuario', id: c.id })
            }}
            onIncidente={(p) => {
              const k = incidentes.findIndex((x) => x.lat === p.lat && x.lng === p.lng)
              if (k >= 0) verIncidente(incidentes[k], k)
            }}
            etiqueta="Mapa de Loja con corredores en vivo, incidentes y SOS"
          />
          <span
            data-testid="sos-chip"
            className={`absolute top-3.5 left-3.5 inline-flex items-center gap-2 h-8 px-3 rounded-full text-[12px] font-bold backdrop-blur-md border ${
              activas.length > 0
                ? 'bg-rose-600/90 border-rose-400/60 text-white'
                : 'bg-black/55 border-white/15 text-white'
            }`}
          >
            <Icono nombre="sos" tam={16} />
            {!sos.datos
              ? 'SOS: sin lectura'
              : activas.length === 0
                ? 'Sin SOS activos'
                : activas.length === 1
                  ? '1 SOS activo · ' + activas[0].nombre
                  : activas.length + ' SOS activos'}
          </span>
          <span
            aria-hidden
            className="absolute left-3.5 bottom-3.5 hidden sm:inline-flex items-center gap-3 h-8 px-3 rounded-full text-[12px] font-medium text-white bg-black/55 backdrop-blur-md border border-white/15"
          >
            {(
              [
                ['Corriendo', 'violeta'],
                ['Incidente', 'ambar'],
                ['SOS', 'peligro'],
              ] as [string, ColorPunto][]
            ).map(([t, c]) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${COLOR_PUNTO[c]}`} />
                {t}
              </span>
            ))}
          </span>
        </div>

        <aside
          aria-label="Lista en vivo"
          className="min-w-0 flex flex-col gap-3 xl:max-h-[clamp(420px,calc(100vh_-_300px),760px)] xl:overflow-y-auto xl:pr-1 [scrollbar-width:thin]"
        >
          <div
            role="tablist"
            aria-label="Lista en vivo"
            className="grid grid-cols-3 gap-1 p-1 rounded-full bg-c2-card border border-c2-linea/60"
          >
            {(
              [
                ['sos', 'SOS', alertas.length],
                ['corredores', 'Corredores', corredores.length],
                ['incidentes', 'Incidentes', incidentes.length],
              ] as [Lista, string, number][]
            ).map(([k, t, n]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={vista === k}
                onClick={() => setLista(k)}
                className={`min-w-0 inline-flex items-center justify-center gap-1.5 h-9 px-2 rounded-full text-[13px] font-bold border transition-colors ${
                  vista === k
                    ? 'bg-c2-morado/25 border-c2-morado/60 text-text-primary'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                <span className="truncate">{t}</span>
                <span
                  className={`text-[11px] ${vista === k ? 'text-c2-violeta' : 'text-c2-muted'}`}
                >
                  {entero(n)}
                </span>
              </button>
            ))}
          </div>

          {vista === 'sos' &&
            (alertas.length === 0 ? (
              <VacioApp
                icono="health_and_safety"
                titulo="Sin SOS en 24 horas"
                texto={sos.error ?? 'Nadie pidió ayuda.'}
              />
            ) : (
              <ul className="flex flex-col gap-2.5" data-testid="lista-sos">
                {alertas.map((a) => {
                  const abierta = ancho && sosUrl === a.id
                  return (
                    <li
                      key={a.id}
                      data-testid={abierta ? 'detalle-sos' : undefined}
                      className={`relative overflow-hidden rounded-[22px] border transition-colors ${
                        a.activa
                          ? 'bg-rose-950/40 border-rose-500/80 shadow-[0_12px_36px_rgb(225_29_72/0.18)]'
                          : sosUrl === a.id
                            ? 'bg-c2-card border-c2-violeta'
                            : 'bg-c2-card border-c2-linea/60'
                      }`}
                    >
                      <TarjetaSos
                        a={a}
                        actual={sosUrl === a.id}
                        abierta={abierta}
                        onClick={() => setSosUrl(sosUrl === a.id ? null : a.id)}
                      />
                      {abierta && <DetalleSos a={a} onVerMapa={verEnMapa} encabezado={false} />}
                    </li>
                  )
                })}
              </ul>
            ))}

          {vista === 'corredores' &&
            (corredores.length === 0 ? (
              <VacioApp
                icono="directions_run"
                titulo="Nadie corriendo"
                texto="Nadie comparte su ubicación ahora."
              />
            ) : (
              <ul className="flex flex-col gap-2.5" data-testid="lista-corredores">
                {corredores.map((c, k) => (
                  <li key={c.id ?? k}>
                    <Tarjeta
                      onClick={c.id ? () => setSel({ tipo: 'usuario', id: c.id! }) : undefined}
                      etiqueta={c.id ? 'Ver la ficha de ' + nombreCorredor(c) : undefined}
                    >
                      <span className="shrink-0 p-[2px] rounded-full bg-gradient-to-br from-c2-violeta to-fuchsia-500">
                        <span className="block rounded-full ring-2 ring-c2-card">
                          <FotoAvatar
                            nombre={nombreCorredor(c)}
                            url={c.avatarUrl}
                            tam={40}
                            tono="ok"
                          />
                        </span>
                      </span>
                      <span className="flex-1 min-w-0">
                        <b className="block truncate text-[14px] text-text-primary">
                          {nombreCorredor(c)}
                        </b>
                        <span className="block text-[12px] text-c2-muted">
                          {coord(c.lat, c.lng)}
                        </span>
                      </span>
                      <span className="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-semibold text-c2-menta">
                        <span
                          aria-hidden
                          className="w-2 h-2 rounded-full bg-c2-menta animate-pulse"
                        />
                        En carrera
                      </span>
                    </Tarjeta>
                  </li>
                ))}
              </ul>
            ))}

          {vista === 'incidentes' &&
            (incidentes.length === 0 ? (
              <VacioApp
                icono="task_alt"
                titulo="Sin incidentes"
                texto="No hay reportes pendientes."
              />
            ) : (
              <ul className="flex flex-col gap-2.5" data-testid="lista-incidentes">
                {incidentes.map((i, k) => {
                  const foto = urlImagen(i.foto)
                  return (
                    <li key={i.id ?? k}>
                      <Tarjeta
                        onClick={() => verIncidente(i, k)}
                        etiqueta={'Ver el incidente: ' + nombreTipo(i.tipo ?? '')}
                      >
                        {foto ? (
                          <img
                            src={foto}
                            alt=""
                            loading="lazy"
                            className="shrink-0 w-[52px] h-[52px] rounded-[14px] object-cover"
                          />
                        ) : (
                          <span className="shrink-0 w-[52px] h-[52px] rounded-[14px] bg-amber-400/15 text-amber-300 flex items-center justify-center">
                            <Icono nombre="report" tam={22} />
                          </span>
                        )}
                        <span className="flex-1 min-w-0">
                          <b className="block truncate text-[14px] text-text-primary">
                            {nombreTipo(i.tipo ?? '')}
                          </b>
                          <span className="block text-[12px] text-c2-muted first-letter:uppercase">
                            {i.ocurridoMs ? haceCuanto(i.ocurridoMs) : 'Sin hora'}
                          </span>
                        </span>
                        <span className="shrink-0 h-5 px-2 rounded-full bg-amber-300 text-[#2a1a00] text-[10.5px] font-bold leading-5">
                          Sin verificar
                        </span>
                      </Tarjeta>
                    </li>
                  )
                })}
              </ul>
            ))}

          <p className="px-1 text-[12px] text-c2-muted">
            Solo aparece quien comparte su ubicación. La posición de un SOS se oculta al cerrarse.
          </p>
        </aside>
      </div>

      {elegida && !ancho && <SosPantalla a={elegida} onCerrar={cerrarSos} onVerMapa={verEnMapa} />}
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
    </div>
  )
}

/** Tarjeta de la lista, como las de la app. Con onClick es un boton. */
function Tarjeta({
  children,
  onClick,
  etiqueta,
}: {
  children: ReactNode
  onClick?: () => void
  etiqueta?: string
}) {
  const clase =
    'w-full flex items-center gap-3 p-3 rounded-[20px] bg-c2-card border border-c2-linea/60 text-left'
  if (!onClick) return <div className={clase}>{children}</div>
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      className={`${clase} transition-colors hover:border-c2-violeta/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-c2-violeta`}
    >
      {children}
    </button>
  )
}

function VacioApp({ icono, titulo, texto }: { icono: string; titulo: string; texto: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 px-4 rounded-[22px] bg-c2-card border border-c2-linea/60 text-center">
      <span className="w-12 h-12 rounded-full bg-c2-morado/20 text-c2-violeta flex items-center justify-center">
        <Icono nombre={icono} tam={24} />
      </span>
      <b className="text-[15px] text-text-primary">{titulo}</b>
      <p className="text-[13px] text-text-secondary">{texto}</p>
    </div>
  )
}

function FotoSos({ a, tam = 48 }: { a: AlertaSos; tam?: number }) {
  return (
    <span className="relative shrink-0">
      <span
        className={`block rounded-full p-[2px] ${
          a.activa ? 'bg-gradient-to-br from-rose-500 to-fuchsia-500' : 'bg-c2-s2'
        }`}
      >
        <span className="block rounded-full ring-2 ring-c2-card overflow-hidden">
          <FotoAvatar nombre={a.nombre} tam={tam - 8} tono={a.activa ? 'bad' : 'neu'} />
        </span>
      </span>
      {a.activa && (
        <span
          aria-hidden
          className="absolute -right-0.5 -bottom-0.5 w-5 h-5 rounded-full bg-rose-600 border-2 border-rose-950 text-white text-[11px] font-bold leading-4 text-center"
        >
          !
        </span>
      )}
    </span>
  )
}

const lineaSos = (a: AlertaSos) =>
  a.activa
    ? 'Pidió ayuda a las ' + horaCorta(a.started_at) + ' · ' + haceCuanto(a.started_at)
    : 'Cerrada ' +
      haceCuanto(a.ended_at ?? a.started_at) +
      ' · duró ' +
      minutos(a.started_at, a.ended_at ?? a.last_at)

function TarjetaSos({
  a,
  actual,
  abierta,
  onClick,
}: {
  a: AlertaSos
  actual: boolean
  abierta: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      data-testid="fila-sos"
      aria-label={'Ver detalle del SOS de ' + a.nombre}
      aria-current={actual}
      aria-expanded={abierta}
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3.5 text-left rounded-[22px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-c2-violeta"
    >
      <FotoSos a={a} />
      <span className="flex-1 min-w-0">
        <b className="block truncate text-[15px] text-text-primary">{a.nombre}</b>
        <span
          className={`block text-[12px] truncate ${a.activa ? 'text-rose-300 font-medium' : 'text-c2-muted'}`}
        >
          {lineaSos(a)}
        </span>
      </span>
      {a.activa ? (
        <span className="shrink-0 h-[22px] px-2.5 rounded-full bg-rose-600 text-white text-[11px] font-bold leading-[22px]">
          Activa
        </span>
      ) : (
        <ChipApp color="gris">Cerrada</ChipApp>
      )}
    </button>
  )
}

function Cajita({ titulo, valor, alerta }: { titulo: string; valor: string; alerta?: boolean }) {
  return (
    <div className="min-w-0 px-3 py-2.5 rounded-[14px] bg-c2-s2 border border-c2-linea/50">
      <p className="text-[9.5px] font-bold tracking-wide uppercase text-c2-muted">{titulo}</p>
      <p
        className={`font-display text-[21px] leading-tight truncate ${alerta ? 'text-rose-300' : 'text-text-primary'}`}
      >
        {valor}
      </p>
    </div>
  )
}

/** Datos del SOS elegido: el ultimo punto en el mapa, las cifras, la posicion y las acciones. */
function DetalleSos({
  a,
  onVerMapa,
  encabezado,
}: {
  a: AlertaSos
  onVerMapa: () => void
  /** true: va bajo la cabecera de pantalla completa, sin mapa ni acciones propias. */
  encabezado: boolean
}) {
  const conPunto = a.activa && a.lat != null && a.lng != null
  return (
    <section
      aria-label={'SOS de ' + a.nombre}
      className={`flex flex-col gap-3.5 ${encabezado ? '' : 'px-3.5 pb-3.5'}`}
    >
      <h3 className="sr-only">SOS de {a.nombre}</h3>
      {conPunto && !encabezado && (
        <div className="relative rounded-[16px] overflow-hidden border border-white/10">
          <MapaPunto lat={a.lat!} lng={a.lng!} etiqueta={'SOS de ' + a.nombre} alto={160} />
          <span className="absolute top-2.5 left-2.5 z-10">
            <ChipApp color="peligro" sobreFoto>
              {entero(a.puntos)} {a.puntos === 1 ? 'punto' : 'puntos'}
            </ChipApp>
          </span>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Cajita titulo="Inicio" valor={horaCorta(a.started_at)} />
        {a.activa ? (
          <Cajita
            titulo="Última señal"
            valor={a.last_at ? haceCuanto(a.last_at).replace('hace ', '') : '-'}
            alerta
          />
        ) : (
          <Cajita titulo="Cierre" valor={horaCorta(a.ended_at ?? a.started_at)} />
        )}
        <Cajita titulo="Puntos" valor={entero(a.puntos)} />
      </div>
      <dl className="flex flex-col gap-2 text-[13px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-text-secondary">Estado</dt>
          <dd className={`font-bold ${a.activa ? 'text-rose-300' : 'text-text-primary'}`}>
            {a.activa ? 'Activa' : 'Cerrada'}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-text-secondary">Posición</dt>
          <dd className="font-bold text-text-primary text-right">
            {conPunto ? coord(a.lat!, a.lng!) : 'Oculta al cerrarse'}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-text-secondary">Duración</dt>
          <dd className="font-bold text-text-primary">
            {minutos(a.started_at, a.activa ? null : (a.ended_at ?? a.last_at))}
          </dd>
        </div>
      </dl>
      <p className="text-[12px] text-c2-muted">
        {entero(a.puntos)} {a.puntos === 1 ? 'posición enviada' : 'posiciones enviadas'} durante la
        alerta.
      </p>
      {!encabezado && <AccionesSos a={a} onVerMapa={onVerMapa} />}
    </section>
  )
}

function AccionesSos({ a, onVerMapa }: { a: AlertaSos; onVerMapa: () => void }) {
  const { href } = useEnlaces()
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {a.user_id ? (
        <Link
          to={href('usuarios', { usuario: a.user_id })}
          className={`${BOTON_BLANCO} no-underline`}
          data-testid="sos-ver-perfil"
        >
          Ver perfil
        </Link>
      ) : (
        <span className={`${BOTON_BLANCO} opacity-50`} aria-disabled>
          Ver perfil
        </span>
      )}
      <button type="button" onClick={onVerMapa} className={BOTON_BORDE}>
        Ver en el mapa
      </button>
    </div>
  )
}

/** En el telefono, el SOS a pantalla completa: mapa arriba, datos y acciones abajo. */
function SosPantalla({
  a,
  onCerrar,
  onVerMapa,
}: {
  a: AlertaSos
  onCerrar: () => void
  onVerMapa: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [onCerrar])
  const conPunto = a.activa && a.lat != null && a.lng != null
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal
      aria-label={'SOS de ' + a.nombre}
      data-testid="detalle-sos"
      className="fixed inset-0 z-50 flex flex-col bg-c2-bg outline-none"
    >
      <div className="flex-1 overflow-y-auto">
        <div className="relative">
          {conPunto ? (
            <MapaPunto lat={a.lat!} lng={a.lng!} etiqueta={'SOS de ' + a.nombre} alto={300} />
          ) : (
            <div className="h-[180px] bg-gradient-to-br from-c2-morado via-fuchsia-700 to-rose-700" />
          )}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-c2-bg pointer-events-none" />
          <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3.5 pt-[max(14px,env(safe-area-inset-top))]">
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Volver a la lista"
              className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center text-white"
            >
              <Icono nombre="arrow_back" tam={22} />
            </button>
            <span
              className={`h-6 px-2.5 rounded-full text-[11px] font-bold leading-6 ${
                a.activa
                  ? 'bg-rose-600 text-white'
                  : 'bg-black/55 text-white border border-white/15'
              }`}
            >
              {a.activa ? 'SOS activo' : 'SOS cerrado'}
            </span>
          </div>
        </div>
        <div className="relative -mt-6 px-4 pb-6 flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <FotoSos a={a} tam={64} />
            <div className="min-w-0">
              <h2 className="font-display text-[28px] leading-none uppercase text-text-primary truncate">
                {a.nombre}
              </h2>
              <p className={`mt-1.5 text-[13px] ${a.activa ? 'text-rose-300' : 'text-c2-muted'}`}>
                {lineaSos(a)}
              </p>
            </div>
          </div>
          <DetalleSos a={a} onVerMapa={onVerMapa} encabezado />
        </div>
      </div>
      <div className="shrink-0 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-c2-card/95 backdrop-blur-md border-t border-c2-linea/60 rounded-t-[24px]">
        <AccionesSos a={a} onVerMapa={onVerMapa} />
      </div>
    </div>
  )
}
