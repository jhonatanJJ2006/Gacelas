import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { CarreraGuardada } from '../../../shared/kernel/tipos'
import { formatearMs, formatearRitmo, Unidades } from '../../../shared/lib/geo'
import { proyectar, simplificar, type PuntoMapa } from '../../../shared/ui/Visual'
import { useIdentidad } from '../../identidad/api'
import { useActividad } from '../application/estado'
import {
  candidatas,
  distanciaParecida,
  filtroInicial,
  kmAKm,
  mismaRuta,
  tramoClave,
  ventaja,
  type FilaKm,
  type FiltroComparar,
  type PuntoVentaja,
} from '../domain/comparacion'

/*
 * Comparar carreras: primero eliges con cual medirte (tarjetas con su recorrido, las de la misma
 * ruta primero) y luego las ves frente a frente: las dos en el mapa, quien gano y por cuanto, la
 * ventaja en el camino y el km a km.
 */

const VIOLETA = 'rgb(var(--c-c2-violeta))'
const CIELO = 'rgb(var(--c-c2-cielo))'
const MENTA = 'rgb(var(--c-c2-menta))'
const BOTON_PRINCIPAL =
  'flex-1 h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 active:scale-[0.98] text-white flex items-center justify-center gap-2 text-[16px] font-semibold shadow-[0_8px_22px_rgba(168,85,247,0.45)] transition disabled:opacity-50 disabled:shadow-none'
const BOTON_REDONDO =
  'w-[42px] h-[42px] rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white'

const ritmoDe = (c: { segundos: number; distanciaKm: number }) =>
  c.distanciaKm > 0.01 ? c.segundos / c.distanciaKm : null

/** "Hoy", "Ayer" o "8 dic". */
function fechaCorta(ms: number, ahora = Date.now()): string {
  const d = new Date(ms)
  if (d.toDateString() === new Date(ahora).toDateString()) return 'Hoy'
  if (d.toDateString() === new Date(ahora - 86_400_000).toDateString()) return 'Ayer'
  return d.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }).replace(/\./g, '')
}

/** "hoy", "ayer" o "el 8 dic", para usar dentro de una frase. */
function elDia(ms: number): string {
  const f = fechaCorta(ms)
  return f === 'Hoy' ? 'hoy' : f === 'Ayer' ? 'ayer' : `el ${f}`
}

/** "la de hoy", "la de ayer" o "la del 8 dic". */
function laDe(ms: number): string {
  const f = fechaCorta(ms)
  return f === 'Hoy' ? 'la de hoy' : f === 'Ayer' ? 'la de ayer' : `la del ${f}`
}

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const duracion = (seg: number) => (seg < 60 ? `${seg} s` : formatearMs(seg))

const ICONO_SENSACION = [
  'sentiment_very_dissatisfied',
  'sentiment_dissatisfied',
  'sentiment_neutral',
  'sentiment_satisfied',
  'sentiment_very_satisfied',
]

// ---------------------------------------------------------------- mapas

/** Las dos pasadas en el mismo encuadre: A violeta continua, B celeste discontinua. */
function MapaDoble({
  a,
  b,
  ancho,
  alto,
  margen,
  grosor,
  className = '',
  etiqueta,
}: {
  a: PuntoMapa[]
  b: PuntoMapa[]
  ancho: number
  alto: number
  margen: number
  grosor: number
  className?: string
  etiqueta?: string
}) {
  const { da, db, ini } = useMemo(() => {
    const sa = simplificar(a, 120)
    const sb = simplificar(b, 120)
    const xy = proyectar([...sa, ...sb], ancho, alto, margen)
    const camino = (pts: { x: number; y: number }[]) =>
      pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
    return {
      da: sa.length > 1 ? camino(xy.slice(0, sa.length)) : '',
      db: sb.length > 1 ? camino(xy.slice(sa.length)) : '',
      ini: xy[0],
    }
  }, [a, b, ancho, alto, margen])
  return (
    <span className={`relative block overflow-hidden bg-[#0b1020] ${className}`}>
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.14] bg-[linear-gradient(rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.6)_1px,transparent_1px)] bg-[size:22px_22px]"
      />
      <svg
        viewBox={`0 0 ${ancho} ${alto}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={etiqueta ?? 'Las dos carreras en el mapa'}
        className="absolute inset-0 w-full h-full"
      >
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {da && <path d={da} stroke={VIOLETA} strokeWidth={grosor * 3} opacity={0.22} />}
          {da && <path d={da} stroke={VIOLETA} strokeWidth={grosor} />}
          {db && (
            <path
              d={db}
              stroke={CIELO}
              strokeWidth={grosor * 0.75}
              strokeDasharray={`${grosor * 2} ${grosor * 1.6}`}
            />
          )}
        </g>
        {ini && (da || db) && (
          <circle
            cx={ini.x}
            cy={ini.y}
            r={grosor * 1.4}
            fill="#34D399"
            stroke="#0b1020"
            strokeWidth={grosor * 0.6}
          />
        )}
      </svg>
    </span>
  )
}

function BarraInferior({ children }: { children: ReactNode }) {
  return (
    <div className="fixed bottom-0 inset-x-0 z-30 bg-c2-bg/90 backdrop-blur border-t border-c2-linea px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="max-w-2xl mx-auto flex gap-3">{children}</div>
    </div>
  )
}

function textoCarrera(c: CarreraGuardada, m: boolean): string {
  const r = ritmoDe(c)
  return `${fechaCorta(c.inicioMs)} · ${Unidades.texto(c.distanciaKm, m)} ${Unidades.etiquetaDistancia(
    m
  )} · ${formatearMs(c.segundos)} · ${formatearRitmo(
    Unidades.ritmo(r == null ? null : Math.round(r), m)
  )} ${Unidades.etiquetaRitmo(m)}`
}

// ---------------------------------------------------------------- paso 1: elegir

function TarjetaCarrera({
  c,
  base,
  elegida,
  sello,
  onElegir,
  m,
}: {
  c: CarreraGuardada
  base: CarreraGuardada | null
  elegida: boolean
  sello?: string
  onElegir: () => void
  m: boolean
}) {
  const r = ritmoDe(c)
  const rb = base ? ritmoDe(base) : null
  const dif = r != null && rb != null ? Math.round(r - rb) : null
  const ruta = base ? mismaRuta(base, c) : false
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-pressed={elegida}
      data-testid={`elegir-carrera-${c.id}`}
      className={`w-full text-left flex gap-3 p-2.5 rounded-[20px] border transition ${
        elegida ? 'bg-c2-cielo/10 border-c2-cielo/70' : 'bg-c2-card border-c2-linea'
      }`}
    >
      <MapaDoble
        a={[]}
        b={c.puntos}
        ancho={68}
        alto={68}
        margen={6}
        grosor={2}
        etiqueta={`Recorrido de ${c.titulo}`}
        className="w-[68px] h-[68px] shrink-0 rounded-xl"
      />
      <span className="min-w-0 flex-1 py-0.5">
        <span className="flex items-center gap-2">
          <span className="truncate text-[14px] font-bold text-text-primary">{c.titulo}</span>
          {sello && (
            <span className="shrink-0 h-[18px] px-[7px] rounded-full bg-amber-400/15 text-amber-300 text-[9.5px] font-bold inline-flex items-center">
              {sello}
            </span>
          )}
          <span
            aria-hidden="true"
            className={`ml-auto shrink-0 w-[22px] h-[22px] rounded-full grid place-items-center ${
              elegida ? 'bg-c2-cielo text-c2-bg' : 'border border-white/30'
            }`}
          >
            {elegida && <span className="material-symbols-outlined text-[16px]">check</span>}
          </span>
        </span>
        <span className="block text-[11.5px] text-c2-muted mt-0.5">{textoCarrera(c, m)}</span>
        <span className="flex items-center min-h-[18px] mt-1.5 text-[11px] font-semibold">
          {ruta && (
            <span className="inline-flex items-center gap-1 text-c2-menta">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                route
              </span>
              Misma ruta
            </span>
          )}
          {dif != null && (
            <span
              className={`ml-auto font-bold tabular-nums text-[12px] ${
                dif <= 0 ? 'text-c2-menta' : 'text-rose-400'
              }`}
            >
              {dif === 0
                ? 'Mismo ritmo'
                : `${dif > 0 ? '+' : '−'}${Unidades.ritmo(Math.abs(dif), m)} s${Unidades.etiquetaRitmo(m)}`}
            </span>
          )}
        </span>
      </span>
    </button>
  )
}

const FILTROS: { id: FiltroComparar; texto: string }[] = [
  { id: 'ruta', texto: 'Misma ruta' },
  { id: 'parecida', texto: 'Distancia parecida' },
  { id: 'todas', texto: 'Todas' },
]

function Elegir({
  todas,
  a,
  bId,
  onElegirA,
  onElegirB,
  onComparar,
  m,
}: {
  todas: CarreraGuardada[]
  a: CarreraGuardada
  bId: string | null
  onElegirA: (id: string) => void
  onElegirB: (id: string) => void
  onComparar: () => void
  m: boolean
}) {
  const [filtro, setFiltro] = useState<FiltroComparar>(() => filtroInicial(a, todas))
  const [cambiandoA, setCambiandoA] = useState(false)
  const conteo = useMemo(
    () =>
      Object.fromEntries(FILTROS.map((f) => [f.id, candidatas(a, todas, f.id).length])) as Record<
        FiltroComparar,
        number
      >,
    [a, todas]
  )
  const lista = useMemo(() => candidatas(a, todas, filtro), [a, todas, filtro])
  // Tu mejor marca en esta ruta: solo tiene sentido entre carreras de la misma ruta.
  const mejor = useMemo(() => {
    if (filtro !== 'ruta' || lista.length < 2) return null
    return lista.reduce((x, y) => ((ritmoDe(y) ?? 1e9) < (ritmoDe(x) ?? 1e9) ? y : x)).id
  }, [filtro, lista])
  const b = todas.find((c) => c.id === bId)

  return (
    <>
      <header className="flex items-center gap-3 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3">
        {cambiandoA ? (
          <button
            type="button"
            onClick={() => setCambiandoA(false)}
            aria-label="Atrás"
            className={BOTON_REDONDO}
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
        ) : (
          <Link to="/perfil" aria-label="Atrás" className={BOTON_REDONDO}>
            <span className="material-symbols-outlined">arrow_back</span>
          </Link>
        )}
        <div>
          <h1 className="text-[19px] font-bold text-text-primary leading-tight">
            Comparar carreras
          </h1>
          <p className="text-[12px] text-c2-muted">
            {cambiandoA ? 'Elige la carrera base' : 'Elige con cuál medirte'}
          </p>
        </div>
      </header>

      <div className="px-3.5 space-y-5">
        {cambiandoA ? (
          <ul className="space-y-2.5" data-testid="lista-base">
            {todas.map((c) => (
              <li key={c.id}>
                <TarjetaCarrera
                  c={c}
                  base={null}
                  elegida={c.id === a.id}
                  m={m}
                  onElegir={() => {
                    onElegirA(c.id)
                    setFiltro(filtroInicial(c, todas))
                    setCambiandoA(false)
                  }}
                />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <section
              className="flex gap-3 p-2.5 rounded-[22px] bg-[#281c46] border border-c2-violeta/50"
              data-testid="carrera-base"
            >
              <MapaDoble
                a={a.puntos}
                b={[]}
                ancho={72}
                alto={72}
                margen={6}
                grosor={2}
                etiqueta={`Recorrido de ${a.titulo}`}
                className="w-[72px] h-[72px] shrink-0 rounded-xl"
              />
              <div className="min-w-0 flex-1 py-0.5">
                <span className="inline-flex h-[18px] px-[7px] rounded-full bg-c2-violeta/20 text-c2-violeta text-[9.5px] font-bold items-center">
                  ESTA CARRERA
                </span>
                <p className="truncate text-[14.5px] font-bold text-text-primary mt-1">
                  {a.titulo}
                </p>
                <p className="text-[11.5px] text-c2-muted">{textoCarrera(a, m)}</p>
              </div>
              <button
                type="button"
                onClick={() => setCambiandoA(true)}
                data-testid="cambiar-base"
                className="self-center h-8 px-3 rounded-full bg-white/10 text-[12px] font-semibold text-text-primary"
              >
                Cambiar
              </button>
            </section>

            <section>
              <h2 className="text-[17px] font-bold text-text-primary mb-2.5 px-1">
                Compárala con
              </h2>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="group">
                {FILTROS.map((f) => {
                  const activo = filtro === f.id
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={activo}
                      data-testid={`filtro-${f.id}`}
                      onClick={() => setFiltro(f.id)}
                      className={`shrink-0 h-8 px-3.5 rounded-full text-[12px] font-semibold border ${
                        activo
                          ? 'bg-white text-c2-bg border-white'
                          : 'bg-c2-s2 text-text-primary border-white/10'
                      }`}
                    >
                      {f.texto}
                      <span className={activo ? 'ml-1.5' : 'ml-1.5 text-c2-muted'}>
                        {conteo[f.id]}
                      </span>
                    </button>
                  )
                })}
              </div>
              {lista.length === 0 ? (
                <div className="mt-4 rounded-[20px] bg-c2-card border border-c2-linea p-5 text-center">
                  <span
                    className="material-symbols-outlined text-[32px] text-c2-muted"
                    aria-hidden="true"
                  >
                    route
                  </span>
                  <p className="text-[14px] font-semibold text-text-primary mt-1">
                    {filtro === 'ruta'
                      ? 'Aún no repites esta ruta'
                      : 'No hay carreras de una distancia parecida'}
                  </p>
                  <p className="text-[12.5px] text-c2-muted mt-1">
                    Mira todas tus carreras para elegir otra.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFiltro('todas')}
                    className="mt-3 h-9 px-4 rounded-full bg-white/10 text-[12.5px] font-semibold text-text-primary"
                  >
                    Ver todas
                  </button>
                </div>
              ) : (
                <ul className="space-y-2.5 mt-3" data-testid="lista-candidatas">
                  {lista.map((c) => (
                    <li key={c.id}>
                      <TarjetaCarrera
                        c={c}
                        base={a}
                        elegida={c.id === bId}
                        sello={c.id === mejor ? 'Tu mejor' : undefined}
                        onElegir={() => onElegirB(c.id)}
                        m={m}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>

      {!cambiandoA && (
        <BarraInferior>
          <button
            type="button"
            onClick={onComparar}
            disabled={!b}
            data-testid="comparar-boton"
            className={BOTON_PRINCIPAL}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              compare_arrows
            </span>
            {b ? `Comparar con ${laDe(b.inicioMs)}` : 'Elige una carrera'}
          </button>
        </BarraInferior>
      )}
    </>
  )
}

// ---------------------------------------------------------------- paso 2: frente a frente

type Ganador = 'a' | 'b' | null

function FilaDuelo({
  id,
  etiqueta,
  va,
  vb,
  delta,
  gana,
}: {
  id: string
  etiqueta: string
  va: string
  vb: string
  delta: string
  gana: Ganador
}) {
  const color =
    gana === 'a'
      ? 'text-c2-menta bg-c2-menta/15'
      : gana === 'b'
        ? 'text-rose-400 bg-rose-400/15'
        : 'text-c2-muted bg-white/10'
  const valor = (v: string, gano: boolean, lado: 'a' | 'b') => (
    <span
      className={`inline-flex items-center gap-1 font-display tabular-nums ${
        gano ? 'text-[21px] text-text-primary' : 'text-[17px] text-text-secondary'
      } ${lado === 'b' ? 'flex-row-reverse justify-self-end' : ''}`}
    >
      {v}
      {gano && (
        <span className="material-symbols-outlined text-[16px] text-c2-menta" aria-label="Ganó">
          check_circle
        </span>
      )}
    </span>
  )
  return (
    <li
      className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-3 border-b border-white/5 last:border-0"
      data-testid={`cmp-${id}`}
    >
      {valor(va, gana === 'a', 'a')}
      <span className="flex flex-col items-center gap-1">
        <span className="text-[10px] font-bold tracking-wider uppercase text-c2-muted">
          {etiqueta}
        </span>
        <span
          className={`h-5 px-2 rounded-full text-[10.5px] font-bold inline-flex items-center ${color}`}
        >
          {delta}
        </span>
      </span>
      {valor(vb, gana === 'b', 'b')}
    </li>
  )
}

function GraficoVentaja({ serie }: { serie: PuntoVentaja[] }) {
  const W = 300
  const H = 96
  const fin = serie[serie.length - 1]?.km ?? 1
  const max = Math.max(10, ...serie.map((p) => p.segundos))
  const min = Math.min(-10, ...serie.map((p) => p.segundos))
  const x = (km: number) => (km / fin) * W
  const y = (s: number) => H - ((s - min) / (max - min)) * H
  const linea = serie
    .map((p, i) => `${i ? 'L' : 'M'}${x(p.km).toFixed(1)},${y(p.segundos).toFixed(1)}`)
    .join(' ')
  const area = `${linea} L${W},${y(0).toFixed(1)} L0,${y(0).toFixed(1)} Z`
  const kms = Array.from({ length: Math.floor(fin) }, (_, i) => i + 1)
  const ultimo = serie[serie.length - 1]
  return (
    <svg
      viewBox={`-4 -6 ${W + 8} ${H + 26}`}
      className="w-full h-auto"
      role="img"
      aria-label="Ventaja acumulada en el camino"
    >
      {kms.map((k) => (
        <g key={k}>
          <line x1={x(k)} x2={x(k)} y1={0} y2={H} stroke="white" strokeOpacity={0.08} />
          <text
            x={x(k)}
            y={H + 15}
            textAnchor="middle"
            fontSize="10"
            fontWeight={600}
            fill="rgb(var(--c-c2-muted))"
          >
            {k}
          </text>
        </g>
      ))}
      <path d={area} fill={MENTA} fillOpacity={0.18} />
      <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke={CIELO} strokeWidth={2} />
      <path
        d={linea}
        fill="none"
        stroke={MENTA}
        strokeWidth={2.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {ultimo && (
        <circle
          cx={x(ultimo.km)}
          cy={y(ultimo.segundos)}
          r={4.5}
          fill="white"
          stroke={MENTA}
          strokeWidth={2.5}
        />
      )}
    </svg>
  )
}

function TablaKm({
  filas,
  clave,
  fechaA,
  fechaB,
}: {
  filas: FilaKm[]
  clave: FilaKm | null
  fechaA: string
  fechaB: string
}) {
  return (
    <div className="rounded-[22px] bg-c2-card border border-c2-linea p-3" data-testid="cmp-km">
      <div className="grid grid-cols-[44px_1fr_1fr_auto] px-2 pb-2 text-[10px] font-bold tracking-wider uppercase text-c2-muted">
        <span>Km</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-c2-violeta" aria-hidden="true" />
          {fechaA}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-c2-cielo" aria-hidden="true" />
          {fechaB}
        </span>
        <span className="text-right">Diferencia</span>
      </div>
      <ul className="space-y-1">
        {filas.map((f) => {
          const destacada = clave?.numero === f.numero && f.diferencia < 0
          const corto = f.distanciaKm < 0.95
          return (
            <li
              key={f.numero}
              data-testid={`cmp-km-${f.numero}`}
              className={`grid grid-cols-[44px_1fr_1fr_auto] items-center px-2 h-9 rounded-xl ${
                destacada ? 'bg-c2-menta/10 ring-1 ring-c2-menta/40' : ''
              }`}
            >
              <span className="font-display text-[14px] text-text-primary">
                {corto ? f.distanciaKm.toFixed(2).replace('.', ',') : f.numero}
              </span>
              <span className="font-display text-[15px] text-text-primary tabular-nums">
                {formatearRitmo(Math.round(f.ritmoA))}
              </span>
              <span className="font-display text-[15px] text-text-secondary tabular-nums">
                {formatearRitmo(Math.round(f.ritmoB))}
              </span>
              <span
                className={`justify-self-end h-6 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center tabular-nums ${
                  f.diferencia < 0
                    ? 'bg-c2-menta/15 text-c2-menta'
                    : f.diferencia > 0
                      ? 'bg-rose-400/15 text-rose-400'
                      : 'bg-white/10 text-c2-muted'
                }`}
              >
                {f.diferencia === 0
                  ? 'Igual'
                  : `${f.diferencia < 0 ? '−' : '+'}${Math.abs(f.diferencia)} s`}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Texto corto para compartir la comparacion. */
function textoCompartir(a: CarreraGuardada, b: CarreraGuardada): string {
  const dt = b.segundos - a.segundos
  const ra = ritmoDe(a)
  const rb = ritmoDe(b)
  if (distanciaParecida(a, b) && dt !== 0) {
    return `${a.titulo}: ${duracion(Math.abs(dt))} más ${dt > 0 ? 'rápida' : 'lenta'} que ${laDe(
      b.inicioMs
    )} (${formatearMs(a.segundos)} frente a ${formatearMs(b.segundos)}). Comparado en Gacelas.`
  }
  if (ra != null && rb != null) {
    return `${a.titulo} a ${formatearRitmo(Math.round(ra))} /km frente a ${formatearRitmo(
      Math.round(rb)
    )} /km de ${laDe(b.inicioMs)}. Comparado en Gacelas.`
  }
  return `${a.titulo} frente a ${b.titulo}. Comparado en Gacelas.`
}

function FrenteAFrente({
  a,
  b,
  onVolver,
  onCambiar,
  m,
}: {
  a: CarreraGuardada
  b: CarreraGuardada
  onVolver: () => void
  onCambiar: () => void
  m: boolean
}) {
  const [aviso, setAviso] = useState<string | null>(null)
  const ra = ritmoDe(a)
  const rb = ritmoDe(b)
  const parecida = distanciaParecida(a, b)
  const ruta = mismaRuta(a, b)
  const filas = useMemo(() => kmAKm(a, b), [a, b])
  const serie = useMemo(() => ventaja(a, b), [a, b])
  const clave = tramoClave(filas)
  const fa = fechaCorta(a.inicioMs)
  const fb = fechaCorta(b.inicioMs)

  // Con distancias parecidas manda el tiempo; si no, el ritmo.
  const dt = b.segundos - a.segundos
  const dr = ra != null && rb != null ? Math.round(rb - ra) : 0
  const drU = Unidades.ritmo(Math.abs(dr), m) ?? 0
  const veredicto = parecida
    ? dt === 0
      ? 'EMPATE'
      : `${duracion(Math.abs(dt)).toUpperCase()} MÁS ${dt > 0 ? 'RÁPIDA' : 'LENTA'}`
    : dr === 0
      ? 'MISMO RITMO'
      : `${drU} S${Unidades.etiquetaRitmo(m).toUpperCase()} MÁS ${dr > 0 ? 'RÁPIDA' : 'LENTA'}`
  const subtitulo = ruta
    ? dr === 0
      ? `Misma ruta y el mismo ritmo que ${laDe(b.inicioMs)}.`
      : `Misma ruta: ${elDia(a.inicioMs)} fuiste ${drU} s${Unidades.etiquetaRitmo(m)} más ${
          dr > 0 ? 'rápido' : 'lento'
        } que ${laDe(b.inicioMs)}.`
    : parecida
      ? 'Distancia parecida en rutas distintas: el terreno también cuenta.'
      : 'Distancias distintas: el veredicto va por ritmo, no por tiempo.'

  const ritmoTxt = (r: number | null) =>
    formatearRitmo(Unidades.ritmo(r == null ? null : Math.round(r), m))
  const dDes = Math.round(a.desnivelM - b.desnivelM)
  const dDist = a.distanciaKm - b.distanciaKm
  const final = serie[serie.length - 1]?.segundos ?? 0

  async function compartir() {
    const texto = textoCompartir(a, b)
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Comparar carreras', text: texto })
        return
      }
      await navigator.clipboard.writeText(texto)
      setAviso('Copiado para pegar donde quieras')
    } catch {
      // Cerrar el menu de compartir no es un error para la persona.
    }
  }

  const chips = [
    {
      c: a,
      f: fa,
      letra: 'A',
      clase: 'bg-c2-violeta/15 border-c2-violeta/60',
      punto: 'bg-c2-violeta',
    },
    { c: b, f: fb, letra: 'B', clase: 'bg-c2-cielo/10 border-c2-cielo/60', punto: 'bg-c2-cielo' },
  ]
  const chip = (x: (typeof chips)[number]) => (
    <div
      key={x.letra}
      className={`min-w-0 flex items-center gap-2 h-[52px] px-2.5 rounded-2xl border ${x.clase}`}
    >
      <span
        className={`w-6 h-6 shrink-0 rounded-full grid place-items-center text-[11px] font-bold text-c2-bg ${x.punto}`}
      >
        {x.letra}
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-bold text-text-primary">{x.f}</span>
        <span className="block truncate text-[10.5px] text-c2-muted">{x.c.titulo}</span>
      </span>
    </div>
  )

  return (
    <>
      <section className="relative h-[300px] overflow-hidden">
        <MapaDoble
          a={a.puntos}
          b={b.puntos}
          ancho={390}
          alto={300}
          margen={42}
          grosor={4.5}
          className="absolute inset-0"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-c2-bg to-transparent pointer-events-none" />
        <header className="absolute top-0 inset-x-0 px-4 pt-[max(env(safe-area-inset-top),12px)] flex">
          <button
            type="button"
            onClick={onVolver}
            aria-label="Elegir otra carrera"
            className={BOTON_REDONDO}
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <button
            type="button"
            onClick={compartir}
            aria-label="Compartir comparación"
            className={`ml-auto ${BOTON_REDONDO}`}
          >
            <span className="material-symbols-outlined text-[20px]">ios_share</span>
          </button>
        </header>
        {a.puntos.length < 2 && b.puntos.length < 2 && (
          <p className="absolute inset-0 grid place-items-center text-[13px] text-c2-muted">
            Estas carreras no guardaron recorrido
          </p>
        )}
      </section>

      <div className="px-3.5 -mt-6 relative space-y-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {chip(chips[0]!)}
          <button
            type="button"
            onClick={onCambiar}
            aria-label="Cambiar el orden"
            data-testid="cambiar-orden"
            className="w-8 h-8 rounded-full bg-c2-s2 border border-white/15 grid place-items-center text-text-primary"
          >
            <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
          </button>
          {chip(chips[1]!)}
        </div>

        <div>
          <h1
            className="font-display text-[38px] leading-none text-text-primary"
            data-testid="cmp-veredicto"
          >
            {veredicto}
          </h1>
          <p className="text-[12.5px] text-c2-muted mt-1.5">{subtitulo}</p>
        </div>

        <ul className="rounded-[22px] bg-c2-card border border-c2-linea px-3.5 py-1">
          <FilaDuelo
            id="tiempo"
            etiqueta="Tiempo"
            va={formatearMs(a.segundos)}
            vb={formatearMs(b.segundos)}
            delta={dt === 0 ? 'Igual' : `${dt > 0 ? '−' : '+'}${formatearMs(Math.abs(dt))}`}
            gana={parecida && dt !== 0 ? (dt > 0 ? 'a' : 'b') : null}
          />
          <FilaDuelo
            id="ritmo"
            etiqueta={`Ritmo ${Unidades.etiquetaRitmo(m)}`}
            va={ritmoTxt(ra)}
            vb={ritmoTxt(rb)}
            delta={dr === 0 ? 'Igual' : `${dr > 0 ? '−' : '+'}${drU} s`}
            gana={dr === 0 ? null : dr > 0 ? 'a' : 'b'}
          />
          <FilaDuelo
            id="desnivel"
            etiqueta="Subida"
            va={`+${Math.round(a.desnivelM)} m`}
            vb={`+${Math.round(b.desnivelM)} m`}
            delta={dDes === 0 ? 'Igual' : `${dDes > 0 ? '+' : '−'}${Math.abs(dDes)} m`}
            gana={null}
          />
          <FilaDuelo
            id="distancia"
            etiqueta="Distancia"
            va={`${Unidades.texto(a.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}`}
            vb={`${Unidades.texto(b.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}`}
            delta={
              Math.abs(dDist) < 0.01
                ? 'Igual'
                : `${dDist > 0 ? '+' : '−'}${Unidades.texto(Math.abs(dDist), m)} ${Unidades.etiquetaDistancia(m)}`
            }
            gana={null}
          />
        </ul>

        {clave && (
          <div
            data-testid="cmp-clave"
            className={`rounded-[20px] border p-3.5 ${
              clave.diferencia < 0
                ? 'bg-c2-menta/10 border-c2-menta/40'
                : 'bg-amber-400/10 border-amber-400/40'
            }`}
          >
            <p
              className={`text-[12.5px] font-bold ${
                clave.diferencia < 0 ? 'text-c2-menta' : 'text-amber-300'
              }`}
            >
              {clave.diferencia < 0 ? 'Dónde la ganaste' : 'Dónde perdiste menos'}
            </p>
            <p className="text-[12.5px] text-text-primary mt-0.5">
              {clave.diferencia < 0
                ? `En el km ${clave.numero} fuiste ${Math.abs(clave.diferencia)} s más rápido que ${laDe(b.inicioMs)}.`
                : `En el km ${clave.numero} solo perdiste ${clave.diferencia} s frente a ${laDe(b.inicioMs)}.`}
            </p>
          </div>
        )}

        {serie.length > 1 && (
          <section data-testid="cmp-ventaja">
            <h2 className="text-[18px] font-bold text-text-primary mb-2.5 px-1">
              Ventaja en el camino
            </h2>
            <div className="rounded-[22px] bg-c2-card border border-c2-linea p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p
                    className={`text-[10px] font-bold tracking-wider uppercase ${
                      final >= 0 ? 'text-c2-menta' : 'text-rose-400'
                    }`}
                  >
                    {final >= 0 ? 'A adelante' : 'B adelante'}
                  </p>
                  <p className="font-display text-[26px] leading-tight text-text-primary">
                    {final >= 0 ? '+' : '−'}
                    {duracion(Math.abs(final))}
                  </p>
                </div>
                <span className="text-[11px] text-c2-muted">al llegar</span>
              </div>
              <GraficoVentaja serie={serie} />
              <p className="text-[11px] text-c2-muted mt-1">
                Sobre la línea celeste, A va adelante; debajo, va atrás.
              </p>
            </div>
          </section>
        )}

        {filas.length > 0 ? (
          <section>
            <h2 className="text-[18px] font-bold text-text-primary mb-2.5 px-1">Km a km</h2>
            <TablaKm filas={filas} clave={clave} fechaA={fa} fechaB={fb} />
          </section>
        ) : (
          <p className="text-[12.5px] text-c2-muted px-1">
            Una de las dos no guardó parciales por km, así que no hay km a km.
          </p>
        )}

        {(a.sensacion != null || b.sensacion != null) && (
          <section
            className="rounded-[20px] bg-c2-card border border-c2-linea p-3.5 flex items-center"
            data-testid="cmp-sensacion"
          >
            <div className="flex-1">
              <p className="text-[13px] font-bold text-text-primary">Cómo te sentiste</p>
              <p className="text-[11.5px] text-c2-muted">
                {a.sensacion != null && b.sensacion != null
                  ? a.sensacion === b.sensacion
                    ? 'Te sentiste igual en las dos'
                    : `${mayuscula(elDia(a.sensacion > b.sensacion ? a.inicioMs : b.inicioMs))} te sentiste mejor`
                  : 'Solo una tiene respuesta'}
              </p>
            </div>
            {[
              { s: a.sensacion, f: fa, color: 'text-c2-violeta' },
              { s: b.sensacion, f: fb, color: 'text-c2-cielo' },
            ].map((x, i) => (
              <span key={i} className={`w-14 flex flex-col items-center ${x.color}`}>
                <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                  {x.s != null ? (ICONO_SENSACION[x.s - 1] ?? 'remove') : 'remove'}
                </span>
                <span className="text-[10px] font-semibold">{x.f}</span>
              </span>
            ))}
          </section>
        )}
        {aviso && (
          <p role="status" className="text-center text-[12px] text-c2-menta">
            {aviso}
          </p>
        )}
      </div>

      <BarraInferior>
        <button
          type="button"
          onClick={compartir}
          data-testid="compartir-comparacion"
          className={BOTON_PRINCIPAL}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            ios_share
          </span>
          Compartir comparación
        </button>
      </BarraInferior>
    </>
  )
}

// ---------------------------------------------------------------- pantalla

/** Dos carreras del mismo usuario frente a frente. Acepta ?a=id y ?b=id para abrir directo. */
export function CompararCarreras() {
  const carreras = useActividad((s) => s.carreras)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const [params] = useSearchParams()
  const orden = useMemo(() => [...carreras].sort((x, y) => y.inicioMs - x.inicioMs), [carreras])
  const [ida, setA] = useState<string | null>(params.get('a'))
  const [idb, setB] = useState<string | null>(params.get('b'))
  const [viendo, setViendo] = useState(params.get('b') != null)

  const a = orden.find((c) => c.id === ida) ?? orden[0]
  // Sin B elegida se propone la mas reciente del filtro con que se abre (misma ruta primero).
  const bSugerida = useMemo(
    () => (a ? (candidatas(a, orden, filtroInicial(a, orden))[0]?.id ?? null) : null),
    [a, orden]
  )
  const bId = idb != null && idb !== a?.id ? idb : bSugerida
  const b = orden.find((c) => c.id === bId)

  return (
    <div className="w-full min-h-screen bg-c2-bg" data-testid="comparar-carreras">
      <main className="w-full max-w-2xl mx-auto pb-32">
        {orden.length < 2 || !a ? (
          <>
            <header className="flex items-center gap-3 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3">
              <Link to="/perfil" aria-label="Atrás" className={BOTON_REDONDO}>
                <span className="material-symbols-outlined">arrow_back</span>
              </Link>
              <h1 className="text-[19px] font-bold text-text-primary">Comparar carreras</h1>
            </header>
            <div className="mx-4 mt-6 rounded-[22px] bg-c2-card border border-c2-linea p-6 text-center">
              <span
                className="material-symbols-outlined text-[40px] text-c2-violeta"
                aria-hidden="true"
              >
                compare_arrows
              </span>
              <p className="text-[16px] font-bold text-text-primary mt-2">
                Guarda al menos dos carreras para compararlas.
              </p>
              <p className="text-[13px] text-c2-muted mt-1">
                Repite una ruta y verás dónde ganaste tiempo.
              </p>
            </div>
          </>
        ) : viendo && b ? (
          <FrenteAFrente
            a={a}
            b={b}
            m={m}
            onVolver={() => setViendo(false)}
            onCambiar={() => {
              setA(b.id)
              setB(a.id)
            }}
          />
        ) : (
          <Elegir
            todas={orden}
            a={a}
            bId={bId}
            m={m}
            onElegirA={(id) => {
              setA(id)
              setB(null)
            }}
            onElegirB={setB}
            onComparar={() => setViendo(true)}
          />
        )}
      </main>
    </div>
  )
}
