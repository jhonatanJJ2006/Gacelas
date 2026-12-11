import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { useConteo } from '../../../shared/lib/movimiento'
import type { PuntoBarra, Tono } from './kit'

/*
 * Piezas del tablero del Resumen: cifras que cuentan, anillos concentricos, dona por segmentos
 * y linea por dia. Los trazos se dibujan con CSS (tablero.css) y respetan "reducir movimiento":
 * las pruebas y quien lo pida ven el estado final al instante.
 */

/** Numero que cuenta desde 0 hasta [valor] con el formato dado (entero es-EC por defecto). */
export function Cifra({
  valor,
  formato = (n: number) => Math.round(n).toLocaleString('es-EC'),
  className,
  testId,
}: {
  valor: number
  formato?: (n: number) => string
  className?: string
  testId?: string
}) {
  const actual = useConteo(valor)
  return (
    <span className={className} data-testid={testId}>
      {formato(actual)}
    </span>
  )
}

export interface AnilloDato {
  etiqueta: string
  /** Valor de este periodo. */
  valor: number
  /** Referencia (por ejemplo, la semana anterior). El anillo se llena valor / referencia. */
  referencia: number
  unidad?: string
  icono: string
  tono: Tono
}

const pct = (v: number, ref: number) => (ref > 0 ? Math.min(1, v / ref) : v > 0 ? 1 : 0)

/** Anillos concentricos (hasta 3) con un icono al centro, como los de actividad. */
export function Anillos({
  datos,
  tam = 168,
  centro,
  testId,
}: {
  datos: AnilloDato[]
  tam?: number
  centro?: ReactNode
  testId?: string
}) {
  const grosor = 12
  const hueco = 5
  return (
    <div className="adm-tb-anillos" style={{ width: tam, height: tam }} data-testid={testId}>
      <svg
        viewBox={`0 0 ${tam} ${tam}`}
        width={tam}
        height={tam}
        role="img"
        aria-label={datos
          .map((d) => `${d.etiqueta}: ${Math.round(pct(d.valor, d.referencia) * 100)}%`)
          .join(', ')}
      >
        {datos.map((d, i) => {
          const r = tam / 2 - grosor / 2 - i * (grosor + hueco)
          const p = pct(d.valor, d.referencia)
          return (
            <g key={d.etiqueta} className={`c-${d.tono}`}>
              <circle
                className="adm-tb-pista"
                cx={tam / 2}
                cy={tam / 2}
                r={r}
                strokeWidth={grosor}
              />
              <circle
                className="adm-tb-arco"
                cx={tam / 2}
                cy={tam / 2}
                r={r}
                strokeWidth={grosor}
                pathLength={100}
                strokeDasharray={`${p * 100} 100`}
                style={{ '--n': i } as CSSProperties}
                transform={`rotate(-90 ${tam / 2} ${tam / 2})`}
              />
            </g>
          )
        })}
      </svg>
      {centro && <span className="adm-tb-centro">{centro}</span>}
    </div>
  )
}

export interface Segmento {
  etiqueta: string
  valor: number
  tono: Tono
}

/** Dona por segmentos con el total al centro. */
export function Dona({
  segmentos,
  total,
  unidad,
  tam = 168,
  testId,
}: {
  segmentos: Segmento[]
  total: ReactNode
  unidad?: string
  tam?: number
  testId?: string
}) {
  const grosor = 22
  const r = tam / 2 - grosor / 2
  const suma = segmentos.reduce((a, s) => a + s.valor, 0)
  let acumulado = 0
  return (
    <div className="adm-tb-dona" style={{ width: tam, height: tam }} data-testid={testId}>
      <svg
        viewBox={`0 0 ${tam} ${tam}`}
        width={tam}
        height={tam}
        role="img"
        aria-label={segmentos.map((s) => `${s.etiqueta}: ${s.valor}`).join(', ')}
      >
        <circle className="adm-tb-pista" cx={tam / 2} cy={tam / 2} r={r} strokeWidth={grosor} />
        {suma > 0 &&
          segmentos.map((s, i) => {
            const largo = (s.valor / suma) * 100
            const desde = acumulado
            acumulado += largo
            if (largo <= 0) return null
            // Un hueco de 1,2 unidades entre segmentos, salvo si es el unico.
            const visible = Math.max(0.5, largo - (segmentos.length > 1 ? 1.2 : 0))
            return (
              <circle
                key={s.etiqueta}
                className={`adm-tb-arco c-${s.tono}`}
                cx={tam / 2}
                cy={tam / 2}
                r={r}
                strokeWidth={grosor}
                pathLength={100}
                strokeDasharray={`${visible} 100`}
                strokeDashoffset={-desde}
                style={{ '--n': i } as CSSProperties}
                transform={`rotate(-90 ${tam / 2} ${tam / 2})`}
              />
            )
          })}
      </svg>
      <span className="adm-tb-centro">
        <b className="adm-num">{total}</b>
        {unidad && <small>{unidad}</small>}
      </span>
    </div>
  )
}

/** Linea por dia con puntos, guia al pasar el cursor y lectura del punto elegido. */
export function LineaDia({
  datos,
  unidad = '',
  alto = 150,
  testId,
}: {
  datos: PuntoBarra[]
  unidad?: string
  alto?: number
  testId?: string
}) {
  const id = useId().replace(/:/g, '')
  const [sel, setSel] = useState<number | null>(null)
  const ancho = 320
  const pad = 10
  const max = Math.max(1, ...datos.map((d) => d.valor))
  const min = Math.min(...datos.map((d) => d.valor), max)
  const rango = Math.max(1, max - min)
  const x = (i: number) => pad + (i * (ancho - pad * 2)) / Math.max(1, datos.length - 1)
  const y = (v: number) => pad + (1 - (v - min) / rango) * (alto - pad * 2 - 14)
  const puntos = datos.map((d, i) => [x(i), y(d.valor)] as const)
  const linea = puntos
    .map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`)
    .join(' ')
  const area = puntos.length
    ? `${linea} L${puntos[puntos.length - 1][0].toFixed(1)} ${alto - 14} L${puntos[0][0].toFixed(1)} ${alto - 14} Z`
    : ''
  const elegido = sel != null ? datos[sel] : null
  const cada = Math.max(1, Math.ceil(datos.length / 6))
  return (
    <figure className="adm-tb-linea" data-testid={testId}>
      <div className="adm-lectura" aria-live="polite">
        {elegido ? (
          <span>
            <b>{elegido.etiqueta}</b> · {elegido.valor.toLocaleString('es-EC')}
            {unidad}
          </span>
        ) : (
          <span>
            Máximo <b>{max.toLocaleString('es-EC')}</b>
            {unidad}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${ancho} ${alto}`}
        preserveAspectRatio="none"
        width="100%"
        height={alto}
        role="img"
        aria-label={datos.map((d) => `${d.etiqueta}: ${d.valor}${unidad}`).join(', ')}
        onMouseLeave={() => setSel(null)}
      >
        <defs>
          <linearGradient id={`tb-area-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primario))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="hsl(var(--primario))" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            className="adm-tb-reja"
            x1={pad}
            x2={ancho - pad}
            y1={pad + f * (alto - pad * 2 - 14)}
            y2={pad + f * (alto - pad * 2 - 14)}
          />
        ))}
        {area && <path className="adm-tb-area" d={area} fill={`url(#tb-area-${id})`} />}
        {linea && <path className="adm-tb-trazo" d={linea} pathLength={1} />}
        {sel != null && (
          <line className="adm-tb-guia" x1={x(sel)} x2={x(sel)} y1={pad} y2={alto - 14} />
        )}
        {puntos.map(([a, b], i) => (
          <circle
            key={i}
            className={
              'adm-tb-punto' + (i === sel || (sel == null && i === datos.length - 1) ? ' on' : '')
            }
            cx={a}
            cy={b}
            r={i === sel ? 5 : 3.2}
            style={{ '--n': i } as CSSProperties}
          />
        ))}
        {datos.map((d, i) => (
          <rect
            key={d.etiqueta + i}
            x={x(i) - (ancho - pad * 2) / Math.max(1, datos.length - 1) / 2}
            y={0}
            width={(ancho - pad * 2) / Math.max(1, datos.length - 1)}
            height={alto}
            fill="transparent"
            onMouseEnter={() => setSel(i)}
            onClick={() => setSel((s) => (s === i ? null : i))}
          >
            <title>{`${d.etiqueta}: ${d.valor}${unidad}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="adm-t3" style={{ display: 'flex', fontSize: 11, marginTop: 4 }}>
        {datos.map((d, i) => (
          <span key={i} style={{ flex: 1, textAlign: 'center', whiteSpace: 'nowrap' }}>
            {i % cada === 0 ? d.etiqueta : ''}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
