import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { MapaAdmin } from './MapaAdmin'
import { CampanaAdmin } from './CampanaAdmin'
import { useEnlaces } from './enlaces'
import { siguienteCaso, motivoDe } from './casos'
import { ErrorCarga, Icono, decimal1, entero, haceCuanto, iniciales, useCarga } from './kit'
import { Cifra } from './tablero'
import { enDias, esProximo, hoyISO, msEvento } from './contenido'
import {
  definicionTipo,
  type ComprobanteAdmin,
  type EventoAdmin,
  type FuenteAdmin,
  type Prioridad,
  type ReporteAdmin,
} from './fuente'

/*
 * Inicio del panel con el estilo de la app de usuario: saludo con titulo Anton, lo que espera por
 * el admin arriba (SOS, casos y pagos), el mapa en vivo como portada, la semana con pestanas,
 * los proximos eventos con su portada y la cola de moderacion. Todo en Tailwind con los tokens
 * c2 de la app, asi funciona en modo claro y oscuro.
 */

const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const primerNombre = (n: string) => n.trim().split(/\s+/)[0] || n

/** Precio corto: "$10" en dolares, "10 EUR" en otras monedas. */
function precioCorto(precio: number | null, moneda = 'USD') {
  if (precio == null) return null
  const n = Number.isInteger(precio) ? String(precio) : precio.toFixed(2).replace('.', ',')
  return moneda === 'USD' ? '$' + n : `${n} ${moneda}`
}

const COLOR_PUNTO = {
  violeta: 'bg-c2-morado',
  menta: 'bg-c2-menta',
  ambar: 'bg-amber-300',
  peligro: 'bg-rose-500',
  gris: 'bg-c2-muted',
}
type ColorPunto = keyof typeof COLOR_PUNTO

const COLOR_PRIORIDAD: Record<Prioridad, ColorPunto> = {
  alta: 'peligro',
  media: 'violeta',
  baja: 'gris',
}
const NOMBRE_PRIORIDAD: Record<Prioridad, string> = { alta: 'Alta', media: 'Media', baja: 'Baja' }

/** Chip con punto de color, como los de la app. sobreFoto: cristal oscuro para mapa o portada. */
function Chip({
  color,
  children,
  sobreFoto = false,
}: {
  color: ColorPunto
  children: ReactNode
  sobreFoto?: boolean
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
        sobreFoto
          ? 'bg-black/55 text-white backdrop-blur-md border border-white/15'
          : 'bg-c2-s2 text-text-primary border border-c2-linea/60'
      }`}
    >
      <span aria-hidden className={`w-2 h-2 rounded-full shrink-0 ${COLOR_PUNTO[color]}`} />
      {children}
    </span>
  )
}

/** Pastilla con el degradado violeta de la app (botones principales). */
const BOTON_VIOLETA =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-sm font-bold shadow-[0_8px_24px_rgb(168_85_247/0.3)] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:shadow-none'
const BOTON_BLANCO =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-white text-[#28164f] text-sm font-bold transition-transform active:scale-[0.98]'

function Titulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 mb-3">
      <h2 className="text-lg font-bold text-text-primary">{children}</h2>
      {accion}
    </div>
  )
}

export function Resumen({ f, nombre }: { f: FuenteAdmin; nombre: string }) {
  const m = useCarga(() => f.metricas(), [f])
  const cola = useCarga(() => f.reportes(), [f])
  const vivo = useCarga(() => f.enVivo(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const serie = useCarga(() => f.estadisticas(enDias(-13), hoyISO()), [f])
  const eventos = useCarga(() => f.eventos(), [f])
  const pagos = useCarga(() => f.comprobantes('pendiente'), [f])

  const activas = (sos.datos ?? []).filter((a) => a.activa)
  const pendientes = useMemo(
    () => (cola.datos ?? []).filter((r) => r.status === 'pendiente'),
    [cola.datos]
  )
  const totalCasos = cola.datos ? pendientes.length : (m.datos?.reportes_pendientes ?? 0)
  const listaPagos = pagos.datos ?? []
  const esperan =
    (activas.length > 0 ? 1 : 0) + (totalCasos > 0 ? 1 : 0) + (listaPagos.length > 0 ? 1 : 0)
  const hoy = new Date().toLocaleDateString('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const proximos = (eventos.datos ?? [])
    .filter((e) => e.published && e.starts_at && esProximo(e))
    .sort((a, b) => msEvento(a) - msEvento(b))
    .slice(0, 2)

  return (
    <div className="flex flex-col gap-7 pb-4 text-text-primary" data-testid="inicio-admin">
      <ErrorCarga mensaje={m.error} />

      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-c2-violeta">
            {hoy} · Loja
          </p>
          <h1 className="font-display uppercase text-[34px] leading-[1.1] lg:text-[46px] mt-1 truncate">
            Hola, {primerNombre(nombre)}
          </h1>
          <p className="text-sm text-text-secondary mt-1" data-testid="esperan">
            {esperan === 0
              ? 'Todo está al día por ahora'
              : `${esperan} ${esperan === 1 ? 'cosa espera' : 'cosas esperan'} por ti hoy · lo demás está en calma`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 pt-1">
          <CampanaAdmin f={f} />
          <span
            className="hidden lg:flex w-10 h-10 rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white text-xs font-bold items-center justify-center"
            title={nombre}
            aria-hidden
          >
            {iniciales(nombre)}
          </span>
        </div>
      </header>

      <ParaAtender
        sos={activas[0]}
        cola={cola.datos ? pendientes : null}
        total={totalCasos}
        pagos={pagos.datos ? listaPagos : null}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <LojaAhora
          corredores={vivo.datos?.corredores ?? []}
          incidentes={vivo.datos?.incidentes ?? []}
          cargado={!!vivo.datos}
          sos={activas}
        />
        <TuSemana dias={serie.datos?.serie ?? null} error={!!serie.error} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ProximosEventos eventos={proximos} pagos={listaPagos} />
        <ColaModeracion casos={pendientes.slice(0, 3)} cargando={!cola.datos} />
      </div>

      {f.demo && (
        <p className="text-[11px] tracking-[0.1em] uppercase text-text-secondary">
          Datos de ejemplo (solo desarrollo)
        </p>
      )}
    </div>
  )
}

/** Lo que espera por el admin: SOS activo (solo si hay), casos de moderacion y pagos. */
function ParaAtender({
  sos,
  cola,
  total,
  pagos,
}: {
  sos?: { id: string; nombre: string; started_at: string }
  cola: ReporteAdmin[] | null
  total: number
  pagos: ComprobanteAdmin[] | null
}) {
  const { href, ir } = useEnlaces()
  const siguiente = useMemo(() => (cola ? siguienteCaso(cola) : null), [cola])
  const altas = (cola ?? []).filter((r) => r.prioridad === 'alta').length
  const masViejo = (pagos ?? []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at))[0]
  const nPagos = pagos?.length ?? 0
  const precio = masViejo ? precioCorto(masViejo.precio, masViejo.moneda) : null
  return (
    <section aria-label="Para atender">
      <Titulo
        accion={
          <span className="text-xs text-text-secondary">
            {total + nPagos > 0 ? `${total + nPagos} pendientes` : 'Al día'}
          </span>
        }
      >
        Para atender
      </Titulo>
      <div className={`grid gap-4 ${sos ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        {sos && (
          <Link
            to={href('en-vivo', { sos: sos.id })}
            data-testid="alerta-sos"
            className="relative overflow-hidden flex flex-col gap-3 p-4 rounded-[20px] border border-rose-500/60 bg-[radial-gradient(180px_120px_at_100%_0%,rgb(225_29_72/0.45),transparent_70%),linear-gradient(160deg,#3a1226,#24101c)] text-white shadow-[0_18px_40px_-20px_rgb(225_29_72/0.6)]"
          >
            <span className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center shrink-0">
                <Icono nombre="sos" tam={22} />
              </span>
              <span className="min-w-0">
                <span className="block text-[10.5px] font-bold tracking-[0.08em] uppercase text-rose-300">
                  SOS activo · {haceCuanto(sos.started_at)}
                </span>
                <span className="block font-display uppercase text-[21px] leading-tight truncate">
                  {sos.nombre}
                </span>
              </span>
            </span>
            <span className="text-xs text-rose-100/80">
              Comparte su ubicación en vivo. Revisa dónde está y llama si hace falta.
            </span>
            <span className={`${BOTON_BLANCO} mt-auto w-full`}>Ver en el mapa</span>
          </Link>
        )}

        <article
          aria-label="Casos por revisar"
          className="flex flex-col gap-3 p-4 rounded-[20px] bg-c2-card border border-c2-linea/70"
        >
          <span className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-c2-morado/20 text-c2-violeta flex items-center justify-center shrink-0">
              <Icono nombre="shield" tam={22} />
            </span>
            <span className="min-w-0">
              <span className="block text-[10.5px] font-bold tracking-[0.08em] uppercase text-c2-violeta">
                Moderación
              </span>
              <span className="block font-display uppercase text-[21px] leading-tight">
                {total > 0 ? `${entero(total)} ${total === 1 ? 'caso' : 'casos'}` : 'Al día'}
              </span>
            </span>
          </span>
          <span className="flex flex-wrap gap-2 min-h-6">
            {altas > 0 && (
              <Link to={href('moderacion', { prioridad: 'alta' })}>
                <Chip color="peligro">{altas} de prioridad alta</Chip>
              </Link>
            )}
            {siguiente ? (
              <Chip color="gris">El más viejo: {haceCuanto(siguiente.created_at)}</Chip>
            ) : (
              <Chip color="menta">Nadie reportó nada nuevo</Chip>
            )}
          </span>
          <button
            type="button"
            className={`${BOTON_VIOLETA} mt-auto w-full`}
            disabled={!siguiente}
            onClick={() => siguiente && ir('moderacion', { caso: siguiente.id })}
            data-testid="atender-siguiente"
          >
            {siguiente ? 'Atender el siguiente' : 'Sin casos pendientes'}
            {siguiente && <Icono nombre="arrow_forward" tam={18} />}
          </button>
        </article>

        <article
          aria-label="Pagos en revisión"
          data-testid="pagos-resumen"
          className="flex flex-col gap-3 p-4 rounded-[20px] bg-c2-card border border-c2-linea/70"
        >
          <span className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-300/15 text-amber-300 flex items-center justify-center shrink-0">
              <Icono nombre="receipt_long" tam={22} />
            </span>
            <span className="min-w-0">
              <span className="block text-[10.5px] font-bold tracking-[0.08em] uppercase text-amber-300">
                Pagos en revisión
              </span>
              <span className="block font-display uppercase text-[21px] leading-tight">
                {nPagos > 0
                  ? `${entero(nPagos)} ${nPagos === 1 ? 'comprobante' : 'comprobantes'}`
                  : 'Al día'}
              </span>
            </span>
          </span>
          <span className="flex flex-wrap gap-2 min-h-6">
            {masViejo ? (
              <>
                <Chip color="violeta">{masViejo.evento}</Chip>
                {precio && (
                  <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold bg-amber-300 text-black">
                    {precio}
                  </span>
                )}
              </>
            ) : (
              <Chip color="menta">No hay comprobantes por revisar</Chip>
            )}
          </span>
          <Link
            to={href('eventos', { vista: 'pagos' })}
            className={`${BOTON_VIOLETA} mt-auto w-full`}
          >
            {nPagos > 0 ? 'Revisar pagos' : 'Ver los pagos'}
            <Icono nombre="arrow_forward" tam={18} />
          </Link>
        </article>
      </div>
    </section>
  )
}

/** El mapa en vivo armado como la portada de un evento: chips, titulo y cifras en cajitas. */
function LojaAhora({
  corredores,
  incidentes,
  cargado,
  sos,
}: {
  corredores: { lat: number; lng: number; id?: string; nombre?: string }[]
  incidentes: { lat: number; lng: number; id?: string }[]
  cargado: boolean
  sos: { id: string; nombre: string; lat: number | null; lng: number | null }[]
}) {
  const { href, ir } = useEnlaces()
  const hora = new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })
  const cifras: { n: string; t: string; color: string; capa: string }[] = [
    {
      n: cargado ? entero(corredores.length) : '-',
      t: 'corriendo',
      color: 'text-c2-menta',
      capa: 'corredores',
    },
    {
      n: cargado ? entero(incidentes.length) : '-',
      t: incidentes.length === 1 ? 'incidente' : 'incidentes',
      color: 'text-amber-300',
      capa: 'incidentes',
    },
    { n: entero(sos.length), t: 'SOS', color: 'text-rose-400', capa: 'sos' },
  ]
  return (
    <section
      aria-label="Loja ahora"
      className="relative min-h-[300px] lg:min-h-[340px] rounded-[22px] overflow-hidden border border-white/10 bg-[#0d1422]"
    >
      <div className="absolute inset-0">
        <MapaAdmin
          corredores={corredores}
          incidentes={incidentes}
          sos={sos.flatMap((a) =>
            a.lat != null && a.lng != null
              ? [{ id: a.id, lat: a.lat, lng: a.lng, titulo: a.nombre }]
              : []
          )}
          onSos={(id) => ir('en-vivo', { sos: id })}
          onIncidente={() => ir('en-vivo', { capa: 'incidentes' })}
          onCorredor={() => ir('en-vivo', { capa: 'corredores' })}
          etiqueta="Mapa de Loja con corredores visibles, incidentes y SOS"
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#060912] via-[#060912]/80 to-transparent"
      />
      <div className="absolute top-3.5 left-3.5 flex gap-2">
        <Chip color="menta" sobreFoto>
          En vivo
        </Chip>
        {sos.length > 0 && (
          <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold bg-rose-600 text-white">
            {sos.length} SOS
          </span>
        )}
      </div>
      <Link
        to={href('en-vivo')}
        aria-label="Abrir el mapa en vivo"
        className="absolute top-3 right-3 w-10 h-10 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center"
      >
        <Icono nombre="open_in_full" tam={18} />
      </Link>
      <div className="absolute inset-x-4 bottom-7 text-white">
        <p className="text-[10.5px] font-bold tracking-[0.1em] uppercase text-white/85">
          Ahora en la ciudad · {hora}
        </p>
        <h2 className="font-display uppercase text-[34px] lg:text-[42px] leading-none mt-1">
          Loja ahora
        </h2>
        <div className="flex items-end justify-between gap-3 mt-3">
          <div className="flex gap-2" data-testid="cifras-ahora">
            {cifras.map((c) => (
              <Link
                key={c.capa}
                to={href('en-vivo', { capa: c.capa })}
                className="flex flex-col items-center justify-center w-[62px] h-14 rounded-xl bg-black/55 backdrop-blur-md border border-white/15"
              >
                <span className={`font-display text-[24px] leading-none ${c.color}`}>{c.n}</span>
                <span className="text-[10px] text-white/75 mt-1">{c.t}</span>
              </Link>
            ))}
          </div>
          <Link to={href('en-vivo')} className={`${BOTON_BLANCO} h-10 px-4 shrink-0`}>
            Abrir el mapa
          </Link>
        </div>
      </div>
    </section>
  )
}

type Medida = 'km' | 'carreras' | 'nuevos'
const MEDIDAS: { id: Medida; etiqueta: string; unidad: string }[] = [
  { id: 'km', etiqueta: 'Km', unidad: 'km' },
  { id: 'carreras', etiqueta: 'Carreras', unidad: 'carreras' },
  { id: 'nuevos', etiqueta: 'Nuevos', unidad: 'nuevos' },
]
const LETRA_DIA = ['D', 'L', 'M', 'M', 'J', 'V', 'S']

/** La semana con pestanas Km, Carreras y Nuevos: total, cambio y barras de 14 dias. */
function TuSemana({
  dias,
  error,
}: {
  dias: { dia: string; km: number; carreras: number; nuevos: number }[] | null
  error: boolean
}) {
  const [medida, setMedida] = useState<Medida>('km')
  const { href } = useEnlaces()
  const valores = (dias ?? []).map((d) => ({ dia: d.dia, v: d[medida] }))
  const esta = valores.slice(-7)
  const antes = valores.slice(-14, -7)
  const total = suma(esta.map((x) => x.v))
  const previo = suma(antes.map((x) => x.v))
  const cambio = previo > 0 ? Math.round(((total - previo) / previo) * 100) : null
  const max = Math.max(1, ...valores.map((x) => x.v))
  const def = MEDIDAS.find((x) => x.id === medida)!
  const rango =
    esta.length > 0
      ? `${fechaCorta(esta[0].dia)} – ${fechaCorta(esta[esta.length - 1].dia)}`
      : 'Últimos 7 días'
  const formato = (n: number) => (medida === 'km' ? decimal1(n) : entero(Math.round(n)))
  return (
    <section
      aria-label="Tu semana"
      className="flex flex-col p-4 lg:p-5 rounded-[22px] bg-c2-card border border-c2-linea/70"
    >
      <div className="flex items-baseline justify-between gap-3">
        <Link
          to={href('estadisticas', { rango: 7 })}
          className="font-display uppercase text-[22px]"
        >
          Tu semana
        </Link>
        <span className="text-xs text-text-secondary">{rango}</span>
      </div>
      <div
        role="tablist"
        aria-label="Medida de la semana"
        className="grid grid-cols-3 gap-1 p-1 mt-3 rounded-full bg-c2-bg/70 border border-c2-linea/60"
      >
        {MEDIDAS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={medida === x.id}
            onClick={() => setMedida(x.id)}
            className={`h-8 rounded-full text-[12.5px] transition-colors ${
              medida === x.id
                ? 'bg-c2-morado/30 border border-c2-violeta/50 text-text-primary font-bold'
                : 'border border-transparent text-text-secondary font-medium'
            }`}
          >
            {x.etiqueta}
          </button>
        ))}
      </div>
      <div className="flex items-end justify-between gap-3 mt-4">
        <p className="flex items-baseline gap-1.5" data-testid="total-semana">
          <span className="font-display text-[40px] leading-none">
            {dias ? <Cifra valor={total} formato={formato} /> : '-'}
          </span>
          <span className="text-sm font-bold text-text-secondary">{def.unidad}</span>
        </p>
        {cambio != null && (
          <Chip color={cambio >= 0 ? 'menta' : 'peligro'}>
            {cambio >= 0 ? '+' : ''}
            {cambio} % vs la anterior
          </Chip>
        )}
      </div>
      {valores.length > 0 ? (
        <div className="mt-4 flex-1 flex flex-col">
          <div
            role="img"
            aria-label={`${def.etiqueta} por día en los últimos 14 días: ${valores
              .map((x) => formato(x.v))
              .join(', ')}`}
            className="flex-1 min-h-[110px] flex items-end gap-1.5"
            data-testid="barras-semana"
          >
            {valores.map((x, i) => (
              <span
                key={x.dia}
                className={`flex-1 rounded-md ${
                  i >= valores.length - 7
                    ? 'bg-gradient-to-t from-c2-morado to-fuchsia-500'
                    : 'bg-text-primary/15'
                }`}
                style={{ height: `${Math.max(4, (x.v / max) * 100)}%` }}
              />
            ))}
          </div>
          <div aria-hidden className="flex gap-1.5 mt-1.5">
            {valores.map((x, i) => (
              <span
                key={x.dia}
                className={`flex-1 text-center text-[10px] ${
                  i >= valores.length - 7 ? 'text-text-secondary' : 'text-text-secondary/50'
                }`}
              >
                {LETRA_DIA[new Date(x.dia + 'T12:00:00').getDay()]}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-6 text-sm text-text-secondary">
          {error ? 'No se pudo leer la semana.' : dias ? 'Sin datos de los últimos días.' : ''}
        </p>
      )}
    </section>
  )
}

function fechaCorta(dia: string) {
  return new Date(dia + 'T12:00:00').toLocaleDateString('es-EC', {
    weekday: 'short',
    day: 'numeric',
  })
}

/** Los dos proximos eventos con su portada, la fecha en cajita y los pagos por revisar. */
function ProximosEventos({
  eventos,
  pagos,
}: {
  eventos: EventoAdmin[]
  pagos: ComprobanteAdmin[]
}) {
  const { href } = useEnlaces()
  return (
    <section aria-label="Próximos eventos">
      <Titulo
        accion={
          <Link to={href('eventos')} className="text-[13px] font-bold text-c2-violeta">
            Ver todos
          </Link>
        }
      >
        Próximos eventos
      </Titulo>
      {eventos.length === 0 ? (
        <p className="p-5 rounded-[20px] bg-c2-card border border-c2-linea/70 text-sm text-text-secondary">
          No hay eventos publicados por venir.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {eventos.map((e) => (
            <PortadaEvento
              key={e.id}
              evento={e}
              pagos={pagos.filter((p) => p.event_id === e.id).length}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function PortadaEvento({ evento: e, pagos }: { evento: EventoAdmin; pagos: number }) {
  const { href } = useEnlaces()
  const fecha = e.starts_at ? new Date(e.starts_at) : null
  const dia = fecha
    ?.toLocaleDateString('es-EC', { weekday: 'short' })
    .replace('.', '')
    .toUpperCase()
  const hora = fecha?.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })
  const precio = e.es_pagado ? precioCorto(e.precio ?? null, e.moneda) : null
  return (
    <Link
      to={href('eventos', { evento: e.id })}
      aria-label={`Ver ${e.title}`}
      data-testid="evento-resumen"
      className="group relative block aspect-[4/5] rounded-[20px] overflow-hidden border border-white/10 text-white"
    >
      {e.cover_url ? (
        <img
          src={e.cover_url}
          alt=""
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <span
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(90%_60%_at_70%_20%,rgb(168_85_247/0.45),transparent_65%),radial-gradient(70%_50%_at_20%_0%,rgb(236_72_153/0.35),transparent_60%),linear-gradient(180deg,#1d0b26,#0a050d)]"
        />
      )}
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[65%] bg-gradient-to-t from-black/95 via-black/60 to-transparent"
      />
      {fecha && (
        <span className="absolute top-3 left-3 inline-flex flex-col items-center justify-center w-10 h-12 rounded-lg bg-black/55 backdrop-blur-md border border-white/15 leading-none">
          <span className="text-[9.5px] font-bold tracking-wider text-violet-200">{dia}</span>
          <span className="font-display text-[20px] mt-0.5">{fecha.getDate()}</span>
        </span>
      )}
      <span className="absolute top-3 right-3">
        {pagos > 0 ? (
          <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold bg-amber-300 text-black">
            {pagos} {pagos === 1 ? 'pago' : 'pagos'}
          </span>
        ) : precio ? (
          <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold bg-amber-300 text-black">
            {precio}
          </span>
        ) : (
          <Chip color="menta" sobreFoto>
            Gratis
          </Chip>
        )}
      </span>
      <span className="absolute inset-x-3 bottom-3">
        <span className="block font-display uppercase text-[20px] lg:text-[22px] leading-[1.05] line-clamp-2">
          {e.title}
        </span>
        <span className="block text-[11px] text-white/80 mt-1 truncate">
          {[hora, e.location].filter(Boolean).join(' · ')}
        </span>
      </span>
    </Link>
  )
}

const ICONO_TIPO: Record<string, string> = {
  post: 'image',
  usuario: 'person',
  comentario: 'chat_bubble',
  evento: 'event',
  incidente: 'warning',
}

/** Los tres casos mas urgentes con su prioridad y el boton Revisar. */
function ColaModeracion({ casos, cargando }: { casos: ReporteAdmin[]; cargando: boolean }) {
  const { href } = useEnlaces()
  return (
    <section aria-label="Cola de moderación">
      <Titulo
        accion={
          <Link to={href('moderacion')} className="text-[13px] font-bold text-c2-violeta">
            Ver la cola
          </Link>
        }
      >
        Cola de moderación
      </Titulo>
      {casos.length === 0 ? (
        <p className="p-5 rounded-[20px] bg-c2-card border border-c2-linea/70 text-sm text-text-secondary">
          {cargando ? 'Cargando casos...' : 'No hay casos pendientes.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {casos.map((r) => {
            const color = r.prioridad ? COLOR_PRIORIDAD[r.prioridad] : 'gris'
            return (
              <li key={r.id} data-testid="caso-resumen">
                <Link
                  to={href('moderacion', { caso: r.id })}
                  className="flex items-center gap-3 p-2.5 pr-3 rounded-2xl bg-c2-card border border-c2-linea/70 hover:border-c2-violeta/40 transition-colors"
                >
                  <span
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      color === 'peligro'
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-c2-morado/20 text-c2-violeta'
                    }`}
                  >
                    <Icono nombre={ICONO_TIPO[r.target_type] ?? 'flag'} tam={20} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13.5px] font-bold truncate">{r.resumen}</span>
                    <span className="block text-[11.5px] text-text-secondary truncate">
                      {definicionTipo(r.target_type).etiqueta} · {motivoDe(r)} ·{' '}
                      {haceCuanto(r.created_at)}
                    </span>
                  </span>
                  {r.prioridad && (
                    <span className="hidden sm:inline-flex">
                      <Chip color={color}>{NOMBRE_PRIORIDAD[r.prioridad]}</Chip>
                    </span>
                  )}
                  <span className="inline-flex items-center h-7 px-3 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[11.5px] font-bold">
                    Revisar
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
