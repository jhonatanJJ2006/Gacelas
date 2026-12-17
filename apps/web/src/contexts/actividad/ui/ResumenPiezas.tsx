import { useMemo } from 'react'
import { formatearMs, formatearRitmo, type PuntoGps, Unidades } from '../../../shared/lib/geo'
import { MapaGoogle } from '../../../shared/ui/MapaGoogle'
import { MarcadorHtml, RutaPlan } from '../../../shared/ui/mapa/MapaBase'
import { serieElevacion } from '../domain/analisis'
import {
  type ElevacionResumen,
  type KmResumen,
  marcasKm,
  puntosDelKm,
  SENSACIONES,
  subidaMasDura,
} from '../domain/resumen'

/* Piezas del resumen al terminar una carrera. Sin estado propio: el resumen las coordina. */

const MENTA = [104, 219, 169]
const VIOLETA = [192, 132, 252]

/** Color de un km segun lo rapido que fue en esta carrera: menta el mas rapido, violeta el mas lento. */
export function colorKm(lentitud: number) {
  const c = MENTA.map((m, i) => Math.round(m + (VIOLETA[i] - m) * lentitud))
  return `rgb(${c.join(' ')})`
}

/* ---------------- Mapa ---------------- */

/** Recorrido en SVG cuando no hay mapa: cada km en su color, las marcas de km y el km elegido. */
export function TrazadoResumen({
  puntos,
  kms,
  kmElegido,
  className = '',
}: {
  puntos: PuntoGps[]
  kms: KmResumen[]
  kmElegido: number | null
  className?: string
}) {
  const geo = useMemo(() => {
    if (puntos.length < 2) return null
    const lats = puntos.map((p) => p.lat)
    const lngs = puntos.map((p) => p.lng)
    const [minLat, maxLat, minLng, maxLng] = [
      Math.min(...lats),
      Math.max(...lats),
      Math.min(...lngs),
      Math.max(...lngs),
    ]
    const kLng = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180))
    const ancho = Math.max((maxLng - minLng) * kLng, 1e-6)
    const alto = Math.max(maxLat - minLat, 1e-6)
    const escala = 80 / Math.max(ancho, alto)
    const x = (lng: number) => 10 + (lng - minLng) * kLng * escala + (80 - ancho * escala) / 2
    const y = (lat: number) => 90 - (lat - minLat) * escala - (80 - alto * escala) / 2
    const camino = (ps: PuntoGps[]) =>
      ps.map((p, i) => `${i ? 'L' : 'M'}${x(p.lng).toFixed(2)},${y(p.lat).toFixed(2)}`).join(' ')
    return { x, y, camino }
  }, [puntos])
  if (!geo) return null
  const tramos = kms.length
    ? kms.map((k) => ({ k, d: geo.camino(puntosDelKm(puntos, kms, k.numero)) }))
    : [{ k: null, d: geo.camino(puntos) }]
  const ini = puntos[0]
  const fin = puntos[puntos.length - 1]
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      data-testid="trazado-resumen"
      role="img"
      aria-label="Recorrido de la carrera"
    >
      <path
        d={geo.camino(puntos)}
        fill="none"
        stroke="rgb(var(--c-c2-bg))"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {tramos.map(({ k, d }, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={k ? colorKm(k.lentitud) : 'rgb(var(--c-c2-violeta))'}
          strokeOpacity={kmElegido != null && k?.numero !== kmElegido ? 0.35 : 1}
          strokeWidth={k?.numero === kmElegido ? 3.2 : 2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {marcasKm(puntos).map((m) => (
        <g key={m.km}>
          <circle
            cx={geo.x(m.lng)}
            cy={geo.y(m.lat)}
            r="3.2"
            fill="rgb(var(--c-c2-card))"
            stroke="rgb(var(--c-c2-violeta))"
            strokeWidth="0.8"
          />
          <text
            x={geo.x(m.lng)}
            y={geo.y(m.lat) + 1.3}
            textAnchor="middle"
            fontSize="3.4"
            fontWeight="700"
            fill="currentColor"
          >
            {m.km}
          </text>
        </g>
      ))}
      <circle
        cx={geo.x(ini.lng)}
        cy={geo.y(ini.lat)}
        r="2.6"
        fill="#10B981"
        stroke="#fff"
        strokeWidth="0.8"
      />
      <circle
        cx={geo.x(fin.lng)}
        cy={geo.y(fin.lat)}
        r="2.6"
        fill="#111827"
        stroke="#fff"
        strokeWidth="0.8"
      />
    </svg>
  )
}

/** Mapa del resumen: el recorrido por ritmo, la marca de cada km y el km elegido resaltado. */
export function MapaResumen({
  puntos,
  kms,
  kmElegido,
  modo3d = false,
}: {
  puntos: PuntoGps[]
  kms: KmResumen[]
  kmElegido: number | null
  modo3d?: boolean
}) {
  const marcas = useMemo(() => marcasKm(puntos), [puntos])
  const resaltado = useMemo(
    () => (kmElegido == null ? [] : puntosDelKm(puntos, kms, kmElegido)),
    [puntos, kms, kmElegido]
  )
  return (
    <MapaGoogle
      puntos={puntos}
      className="w-full h-full"
      controles={false}
      modo3d={modo3d}
      paddingEncuadre={{ top: 80, bottom: 220, left: 30, right: 30 }}
      alternativa={
        <div className="w-full h-full bg-c2-bg text-text-primary flex items-start justify-center pt-14 pb-48">
          <TrazadoResumen
            puntos={puntos}
            kms={kms}
            kmElegido={kmElegido}
            className="w-full h-full"
          />
        </div>
      }
      hijos={
        <>
          {resaltado.length > 1 && <RutaPlan camino={resaltado} />}
          {marcas.map((m) => (
            <MarcadorHtml key={m.km} pos={m} z={30}>
              <span
                className={`-translate-x-1/2 -translate-y-1/2 inline-flex w-6 h-6 rounded-full border-2 items-center justify-center text-[11px] font-bold shadow ${
                  kmElegido === m.km
                    ? 'bg-c2-menta border-white text-c2-sobre-menta'
                    : 'bg-c2-card border-c2-violeta text-text-primary'
                }`}
              >
                {m.km}
              </span>
            </MarcadorHtml>
          ))}
        </>
      }
    />
  )
}

/** Leyenda del color del recorrido. */
export function LeyendaRitmo() {
  return (
    <span className="inline-flex items-center gap-2 px-2.5 h-[26px] rounded-full bg-black/70 border border-white/15 backdrop-blur text-[9.5px] font-semibold">
      <span className="text-c2-menta">Rápido</span>
      <span className="w-10 h-[5px] rounded-full bg-gradient-to-r from-[#10B981] via-[#C084FC] to-[#FB7185]" />
      <span className="text-[#FB7185]">Lento</span>
    </span>
  )
}

/* ---------------- Lo que lograste hoy ---------------- */

export interface Logro {
  clave: string
  icono: string
  titulo: string
  cifra: string
  detalle: string
  /** Clases del fondo de la tarjeta. */
  fondo: string
  /** Progreso 0..1 para dibujar un anillo; sin el, va el icono. */
  progreso?: number
}

export function LogrosHoy({ logros }: { logros: Logro[] }) {
  if (logros.length === 0) return null
  return (
    <section aria-label="Lo que lograste hoy" data-testid="resumen-logros">
      <h2 className="px-6 mb-2 text-label-md uppercase tracking-wider text-text-secondary">
        Lo que lograste hoy
      </h2>
      <ul className="flex gap-3 overflow-x-auto px-6 pb-1 snap-x snap-mandatory [scrollbar-width:none]">
        {logros.map((l) => (
          <li
            key={l.clave}
            data-testid={`logro-${l.clave}`}
            className={`snap-start shrink-0 w-40 h-44 rounded-3xl p-4 flex flex-col justify-between text-white ${l.fondo}`}
          >
            {l.progreso != null ? (
              <Anillo progreso={l.progreso} />
            ) : (
              <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
                {l.icono}
              </span>
            )}
            <div>
              <div className="text-[11px] uppercase tracking-wider opacity-85">{l.titulo}</div>
              <div className="font-display text-[30px] leading-none mt-1">{l.cifra}</div>
              <div className="text-[12px] opacity-85 mt-1">{l.detalle}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Anillo({ progreso }: { progreso: number }) {
  const p = Math.min(Math.max(progreso, 0), 1)
  const r = 15
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 40 40" className="w-11 h-11 -rotate-90" aria-hidden="true">
      <circle cx="20" cy="20" r={r} fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="5" />
      <circle
        cx="20"
        cy="20"
        r={r}
        fill="none"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${c * p} ${c}`}
      />
    </svg>
  )
}

/* ---------------- Parciales ---------------- */

export function TablaParciales({
  kms,
  kmElegido,
  onElegir,
  metricas,
}: {
  kms: KmResumen[]
  kmElegido: number | null
  onElegir: (n: number | null) => void
  metricas: boolean
}) {
  if (kms.length === 0) return null
  const lento = Math.max(...kms.map((k) => k.ritmoSegKm))
  const rapido = Math.min(...kms.map((k) => k.ritmoSegKm))
  return (
    <section
      className="rounded-3xl bg-c2-card border border-c2-linea p-4"
      data-testid="resumen-parciales"
    >
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="font-title-md text-title-md text-text-primary">Parciales</h2>
        <span className="text-[12px] text-text-secondary">Toca un km para verlo en el mapa</span>
      </div>
      <ul className="space-y-1">
        {kms.map((k) => {
          const ancho =
            lento - rapido < 1 ? 80 : 45 + (55 * (lento - k.ritmoSegKm)) / (lento - rapido)
          const elegido = kmElegido === k.numero
          const corto = k.distanciaKm < 0.95
          return (
            <li key={k.numero}>
              <button
                type="button"
                aria-pressed={elegido}
                data-testid={`parcial-km-${k.numero}`}
                onClick={() => onElegir(elegido ? null : k.numero)}
                className={`w-full grid grid-cols-[2.2rem_1fr_3.4rem_3.2rem] items-center gap-2 px-2 h-10 rounded-xl text-left transition-colors ${
                  elegido ? 'bg-c2-s2 ring-1 ring-c2-menta' : 'hover:bg-c2-s2/60'
                }`}
              >
                <span className="text-[13px] font-semibold text-text-secondary">
                  {corto ? Unidades.texto(k.distanciaKm, metricas) : k.numero}
                </span>
                <span className="relative h-5">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ width: `${ancho}%`, background: colorKm(k.lentitud) }}
                  />
                  {k.mejor && (
                    <span className="absolute inset-y-0 left-2 flex items-center text-[10px] font-bold uppercase text-c2-sobre-menta">
                      Mejor
                    </span>
                  )}
                </span>
                <span
                  className={`text-[14px] font-semibold tabular-nums ${k.mejor ? 'text-c2-menta' : 'text-text-primary'}`}
                >
                  {formatearRitmo(Unidades.ritmo(k.ritmoSegKm, metricas))}
                </span>
                <span className="text-[12px] tabular-nums text-text-secondary text-right">
                  {k.subidaM >= 3 ? `+${k.subidaM} m` : k.bajadaM >= 3 ? `-${k.bajadaM} m` : '0 m'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------------- Desnivel ---------------- */

export function PerfilAltura({
  puntos,
  kms,
  resumen,
  kmElegido,
  onElegir,
}: {
  puntos: PuntoGps[]
  kms: KmResumen[]
  resumen: ElevacionResumen
  kmElegido: number | null
  onElegir: (n: number | null) => void
}) {
  const serie = useMemo(() => serieElevacion(puntos, 120), [puntos])
  const dura = subidaMasDura(kms)
  const w = 320
  const h = 110
  const total = serie.length ? serie[serie.length - 1].distanciaKm : 0
  const rango = Math.max(resumen.maxM - resumen.minM, 1)
  const px = (km: number) => (total > 0 ? (km / total) * w : 0)
  const py = (alt: number) => h - 6 - ((alt - resumen.minM) / rango) * (h - 26)
  const linea = serie
    .map((p, i) => `${i ? 'L' : 'M'}${px(p.distanciaKm).toFixed(1)},${py(p.altitudM).toFixed(1)}`)
    .join(' ')
  // Inicio y fin de cada km sobre el eje.
  const bordes = kms.reduce<number[]>(
    (acc, k) => [...acc, (acc[acc.length - 1] ?? 0) + k.distanciaKm],
    []
  )
  const tramoKm = (n: number) => {
    const i = kms.findIndex((k) => k.numero === n)
    return i < 0 ? null : { desde: i ? bordes[i - 1] : 0, hasta: bordes[i] }
  }
  const elegido = kmElegido != null ? tramoKm(kmElegido) : null
  const marcaDura = dura ? tramoKm(dura.numero) : null
  const tocar = (ev: React.MouseEvent<SVGSVGElement>) => {
    if (!kms.length || total <= 0) return
    const r = ev.currentTarget.getBoundingClientRect()
    const km = ((ev.clientX - r.left) / Math.max(r.width, 1)) * total
    const i = bordes.findIndex((b) => km <= b)
    onElegir(kms[i < 0 ? kms.length - 1 : i].numero)
  }
  return (
    <section
      className="rounded-3xl bg-c2-card border border-c2-linea p-4"
      data-testid="resumen-elevacion"
    >
      <h2 className="font-title-md text-title-md text-text-primary mb-3">Desnivel</h2>
      <dl className="grid grid-cols-3 gap-2 mb-3">
        {(
          [
            ['Subida', `+${resumen.subidaM} m`, 'text-c2-menta'],
            ['Bajada', `-${resumen.bajadaM} m`, 'text-c2-violeta'],
            ['Altura máx.', `${resumen.maxM} m`, 'text-text-primary'],
          ] as const
        ).map(([t, v, c]) => (
          <div key={t} className="rounded-2xl bg-c2-s2 px-3 py-2">
            <dt className="text-[11px] uppercase tracking-wider text-text-secondary">{t}</dt>
            <dd className={`font-display text-[22px] leading-tight ${c}`}>{v}</dd>
          </div>
        ))}
      </dl>
      {serie.length > 1 && (
        <svg
          viewBox={`0 0 ${w} ${h + 14}`}
          className="w-full h-auto cursor-pointer touch-manipulation"
          role="img"
          aria-label={`Perfil de altura, de ${resumen.minM} a ${resumen.maxM} metros`}
          onClick={tocar}
          data-testid="perfil-altura"
        >
          <defs>
            <linearGradient id="relleno-perfil" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--c-c2-violeta))" stopOpacity="0.45" />
              <stop offset="100%" stopColor="rgb(var(--c-c2-violeta))" stopOpacity="0" />
            </linearGradient>
          </defs>
          {elegido && (
            <rect
              x={px(elegido.desde)}
              y="0"
              width={Math.max(px(elegido.hasta) - px(elegido.desde), 1)}
              height={h}
              fill="rgb(var(--c-c2-menta))"
              fillOpacity="0.18"
            />
          )}
          <path d={`${linea} L${w},${h} L0,${h} Z`} fill="url(#relleno-perfil)" />
          <path d={linea} fill="none" stroke="rgb(var(--c-c2-violeta))" strokeWidth="2" />
          {bordes.slice(0, -1).map((b, i) => (
            <g key={i}>
              <line
                x1={px(b)}
                x2={px(b)}
                y1="8"
                y2={h}
                stroke="rgb(var(--c-c2-linea))"
                strokeDasharray="2 3"
              />
              <text
                x={px(b)}
                y={h + 12}
                textAnchor="middle"
                fontSize="10"
                fill="rgb(var(--c-c2-muted))"
              >
                {Math.round(b)}
              </text>
            </g>
          ))}
          {marcaDura && dura && (
            <g data-testid="subida-mas-dura">
              <rect
                x={Math.min(Math.max(px((marcaDura.desde + marcaDura.hasta) / 2) - 52, 0), w - 104)}
                y="0"
                width="104"
                height="16"
                rx="8"
                fill="rgb(var(--c-c2-peligro))"
              />
              <text
                x={Math.min(Math.max(px((marcaDura.desde + marcaDura.hasta) / 2), 52), w - 52)}
                y="11.5"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="white"
              >
                La subida más dura
              </text>
            </g>
          )}
        </svg>
      )}
    </section>
  )
}

/** Lo que dice un km al tocarlo: ritmo, desnivel y como fue contra la media. */
export function DetalleKm({
  km,
  mediaSegKm,
  metricas,
}: {
  km: KmResumen
  mediaSegKm: number | null
  metricas: boolean
}) {
  const dif = mediaSegKm != null ? Math.round(km.ritmoSegKm - mediaSegKm) : 0
  return (
    <div
      className="rounded-2xl bg-c2-s2 border border-c2-menta/40 px-4 py-3 flex items-center gap-3"
      data-testid="detalle-km"
      aria-live="polite"
    >
      <span className="w-10 h-10 shrink-0 rounded-full bg-c2-menta text-c2-sobre-menta font-display text-[18px] flex items-center justify-center">
        {km.numero}
      </span>
      <p className="text-[14px] text-text-primary">
        Km {km.numero}: {formatearRitmo(Unidades.ritmo(km.ritmoSegKm, metricas))}{' '}
        {Unidades.etiquetaRitmo(metricas)} en {formatearMs(Math.round(km.segundos))}.{' '}
        {km.subidaM >= 3
          ? `Subiste ${km.subidaM} m. `
          : km.bajadaM >= 3
            ? `Bajaste ${km.bajadaM} m. `
            : ''}
        {dif !== 0 && mediaSegKm != null && (
          <span className={dif < 0 ? 'text-c2-menta' : 'text-text-secondary'}>
            {Math.abs(dif)} s {dif < 0 ? 'más rápido' : 'más lento'} que tu media.
          </span>
        )}
      </p>
    </div>
  )
}

/* ---------------- Cuentalo ---------------- */

export function ElegirSensacion({
  valor,
  onCambiar,
}: {
  valor: number | null
  onCambiar: (v: number | null) => void
}) {
  return (
    <fieldset data-testid="resumen-sensacion">
      <legend className="text-label-md uppercase tracking-wider text-text-secondary mb-2">
        ¿Cómo te sentiste?
      </legend>
      <div role="radiogroup" aria-label="¿Cómo te sentiste?" className="grid grid-cols-5 gap-2">
        {SENSACIONES.map((s) => {
          const activo = valor === s.valor
          return (
            <button
              key={s.valor}
              type="button"
              role="radio"
              aria-checked={activo}
              aria-label={s.texto}
              onClick={() => onCambiar(activo ? null : s.valor)}
              className={`h-16 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition ${
                activo
                  ? 'bg-c2-violeta text-c2-sobre-violeta scale-105'
                  : 'bg-c2-s2 text-text-secondary hover:text-text-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                {s.icono}
              </span>
              <span className="text-[10px] font-semibold">{s.texto}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
