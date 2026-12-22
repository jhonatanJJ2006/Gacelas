import { estiloEscalon } from '../../../../shared/lib/movimiento'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  desviado,
  giroHacia,
  pideCalibrar,
  precisionPorError,
  puntoCardinal,
  TEXTO_PRECISION,
  textoAltitud,
  textoGiro,
  textoPosicion,
} from '../../../../shared/lib/brujula'
import {
  brujulaPideToque,
  normalizar,
  pedirPermisoBrujula,
  useLecturaBrujula,
  usePermisoBrujula,
} from '../../../../shared/lib/rumbo'

/** Tiempo sin lecturas tras el cual se da por hecho que no hay sensor. */
const ESPERA_SENSOR_MS = 2500

interface Posicion {
  lat: number
  lng: number
  altitud: number | null
}

/** Ubicacion para altitud y posicion; solo se pide sola si el permiso ya estaba dado. */
function usePosicion() {
  const [posicion, setPosicion] = useState<Posicion | null>(null)
  const [usar, setUsar] = useState(false)
  useEffect(() => {
    let vivo = true
    const permisos = (
      navigator as Navigator & {
        permissions?: { query: (p: { name: string }) => Promise<{ state: string }> }
      }
    ).permissions
    permisos
      ?.query({ name: 'geolocation' })
      .then((r) => {
        if (vivo && r.state === 'granted') setUsar(true)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [])
  useEffect(() => {
    if (!usar || !navigator.geolocation) return
    const id = navigator.geolocation.watchPosition(
      (p) =>
        setPosicion({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          altitud: p.coords.altitude ?? null,
        }),
      () => undefined,
      { enableHighAccuracy: true }
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [usar])
  return { posicion, usar, activar: () => setUsar(true) }
}

const MARCAS = [
  { g: 0, t: 'N' },
  { g: 45, t: 'NE' },
  { g: 90, t: 'E' },
  { g: 135, t: 'SE' },
  { g: 180, t: 'S' },
  { g: 225, t: 'SO' },
  { g: 270, t: 'O' },
  { g: 315, t: 'NO' },
]
const GRADOS = [30, 60, 120, 150, 210, 240, 300, 330]

/** Punto sobre el circulo para un angulo medido desde arriba (sentido horario). */
const punto = (angulo: number, r: number) => {
  const rad = ((angulo - 90) * Math.PI) / 180
  return { x: 150 + r * Math.cos(rad), y: 150 + r * Math.sin(rad) }
}

/** Rosa de los vientos: gira con el rumbo, letras derechas y el rumbo fijado marcado. */
function Rosa({
  rumbo,
  fijado,
  apagada,
}: {
  rumbo: number
  fijado: number | null
  apagada?: boolean
}) {
  const rel = (g: number) => g - rumbo
  const arco =
    fijado == null
      ? null
      : (() => {
          const giro = giroHacia(rumbo, fijado)
          const fin = punto(giro, 140)
          const ini = punto(0, 140)
          return {
            d: `M ${ini.x} ${ini.y} A 140 140 0 0 ${giro > 0 ? 1 : 0} ${fin.x} ${fin.y}`,
            fin,
          }
        })()
  return (
    <svg
      viewBox="0 0 300 300"
      className={`w-full max-w-[320px] mx-auto ${apagada ? 'opacity-40' : ''}`}
      aria-hidden="true"
    >
      <circle cx="150" cy="150" r="128" fill="rgb(var(--c-c2-card))" />
      <circle
        cx="150"
        cy="150"
        r="128"
        fill="none"
        stroke="rgb(168 85 247 / 0.25)"
        strokeWidth="6"
        className="blur-[3px]"
      />
      <g transform={`rotate(${-rumbo} 150 150)`}>
        {Array.from({ length: 72 }, (_, k) => {
          const g = k * 5
          const largo = g % 90 === 0 ? 14 : g % 30 === 0 ? 10 : 6
          return (
            <line
              key={k}
              x1="150"
              y1={24}
              x2="150"
              y2={24 + largo}
              stroke={g % 90 === 0 ? 'rgb(var(--c-c2-violeta))' : 'rgb(var(--c-c2-muted) / 0.6)'}
              strokeWidth={g % 30 === 0 ? 2 : 1.2}
              transform={`rotate(${g} 150 150)`}
            />
          )
        })}
        {fijado != null && (
          <line
            x1="150"
            y1="14"
            x2="150"
            y2="40"
            stroke="#fbbf24"
            strokeWidth="3"
            transform={`rotate(${normalizar(fijado)} 150 150)`}
          />
        )}
      </g>
      {MARCAS.map((m) => {
        const p = punto(rel(m.g), m.g % 90 === 0 ? 92 : 96)
        return (
          <text
            key={m.t}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontWeight="800"
            fontSize={m.g % 90 === 0 ? 26 : 16}
            fill={
              m.t === 'N'
                ? '#f87171'
                : m.g % 90 === 0
                  ? 'rgb(var(--c-text-primary))'
                  : 'rgb(var(--c-c2-muted))'
            }
            className="font-display"
          >
            {m.t}
          </text>
        )
      })}
      {GRADOS.map((g) => {
        const p = punto(rel(g), 66)
        return (
          <text
            key={g}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="12"
            fill="rgb(var(--c-c2-muted))"
          >
            {g}
          </text>
        )
      })}
      {arco && (
        <>
          <path d={arco.d} fill="none" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />
          <circle
            cx={arco.fin.x}
            cy={arco.fin.y}
            r="8"
            fill="#fbbf24"
            stroke="#0c1322"
            strokeWidth="2"
          />
        </>
      )}
      <polygon points="150,0 160,16 140,16" fill="white" />
      <circle cx="150" cy="150" r="6" fill="white" />
    </svg>
  )
}

/** Brujula C2: rumbo enorme, rosa con grados, precision real del sensor y rumbo fijado. */
export function Brujula() {
  const navigate = useNavigate()
  const { rumbo, errorGrados } = useLecturaBrujula(true)
  const permiso = usePermisoBrujula()
  const pideToque = brujulaPideToque() && permiso === 'sin-pedir'
  const [esperaVencida, setEsperaVencida] = useState(false)
  const [fijado, setFijado] = useState<number | null>(null)
  const { posicion, usar, activar } = usePosicion()

  useEffect(() => {
    if (rumbo != null || pideToque) return
    const id = setTimeout(() => setEsperaVencida(true), ESPERA_SENSOR_MS)
    return () => clearTimeout(id)
  }, [rumbo, pideToque])

  const giro = rumbo != null && fijado != null ? giroHacia(rumbo, fijado) : null
  const fuera = giro != null && desviado(giro)
  const avisado = useRef(false)
  useEffect(() => {
    if (fuera && !avisado.current) navigator.vibrate?.(200)
    avisado.current = fuera
  }, [fuera])

  const precision = precisionPorError(errorGrados)
  const sinSensor = rumbo == null && !pideToque && (esperaVencida || permiso === 'negado')

  return (
    <div className="w-full min-h-screen bg-c2-bg">
      <div className="lg:max-w-xl lg:mx-auto px-4 pb-24">
        <header className="pt-[max(env(safe-area-inset-top),14px)] pb-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/ajustes')}
            aria-label="Volver"
            className="w-11 h-11 rounded-full bg-c2-card/80 border border-white/10 text-text-primary flex items-center justify-center"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-display italic uppercase text-[34px] leading-none text-text-primary">
            Brújula
          </h1>
        </header>

        {rumbo != null ? (
          <>
            {pideCalibrar(precision) && (
              <div
                role="status"
                className="mt-2 p-4 rounded-2xl border border-amber-400/60 bg-amber-400/10"
              >
                <p className="text-[16px] font-bold text-amber-300">La lectura está imprecisa</p>
                <p className="text-[14px] text-text-primary/90">
                  Mueve el teléfono en un ocho, lejos de metales
                </p>
              </div>
            )}
            <div className="pt-6 text-center">
              <p className="leading-none" data-testid="rumbo">
                <span className="font-display text-[88px] text-white tabular-nums">{rumbo}°</span>{' '}
                <span className="font-display text-[44px] text-c2-violeta">
                  {puntoCardinal(rumbo)}
                </span>
              </p>
              <p className="mt-2 text-[15px] text-c2-muted">
                Hacia donde apunta la parte de arriba del teléfono
              </p>
            </div>
            <div className="mt-6" data-testid="rosa-brujula">
              <Rosa rumbo={rumbo} fijado={fijado} />
            </div>

            {fijado != null && giro != null ? (
              <section
                style={estiloEscalon(0)}
                className="mov-escalon mt-6 p-4 rounded-3xl bg-c2-card border border-white/5 flex items-center gap-3"
                data-testid="rumbo-fijado"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-amber-300">
                    Rumbo fijado · {fijado}° {puntoCardinal(fijado)}
                  </p>
                  <p className="mt-1 font-display text-[30px] leading-none text-white">
                    {textoGiro(giro)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFijado(null)}
                  className="text-[15px] font-bold text-c2-violeta"
                >
                  Quitar
                </button>
              </section>
            ) : (
              <>
                <section
                  style={estiloEscalon(1)}
                  className="mov-escalon mt-6 p-4 rounded-3xl bg-c2-card border border-white/5"
                >
                  {posicion ? (
                    <div
                      className={`grid ${precision ? 'grid-cols-3' : 'grid-cols-2'} gap-2 text-center`}
                    >
                      <div>
                        <p className="font-display text-[26px] text-c2-cielo tabular-nums">
                          {textoAltitud(posicion.altitud)}
                        </p>
                        <p className="text-[13px] text-c2-muted">Altitud</p>
                      </div>
                      <div>
                        <p className="font-display text-[26px] text-white tabular-nums">
                          {textoPosicion(posicion.lat, posicion.lng)}
                        </p>
                        <p className="text-[13px] text-c2-muted">Tu posición</p>
                      </div>
                      {precision && (
                        <div>
                          <p
                            className={`font-display text-[26px] ${precision === 'baja' ? 'text-amber-300' : 'text-c2-menta'}`}
                          >
                            {TEXTO_PRECISION[precision]}
                          </p>
                          <p className="text-[13px] text-c2-muted">Precisión</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-bold text-text-primary">
                          Altitud y posición
                        </p>
                        <p className="text-[13px] text-c2-muted">
                          {usar ? 'Buscando tu ubicación...' : 'Salen de tu ubicación'}
                        </p>
                      </div>
                      {!usar && (
                        <button
                          type="button"
                          onClick={activar}
                          className="text-[15px] font-bold text-c2-violeta"
                        >
                          Usar mi ubicación
                        </button>
                      )}
                      {precision && (
                        <div className="text-center">
                          <p className="font-display text-[22px] text-c2-menta">
                            {TEXTO_PRECISION[precision]}
                          </p>
                          <p className="text-[12px] text-c2-muted">Precisión</p>
                        </div>
                      )}
                    </div>
                  )}
                </section>
                <button
                  type="button"
                  onClick={() => setFijado(rumbo)}
                  className="mt-6 w-full h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(168,85,247,0.45)]"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    check_circle
                  </span>
                  Fijar este rumbo
                </button>
                <p className="mt-3 text-center text-[14px] text-c2-muted">
                  Guarda la dirección y te avisa si te desvías
                </p>
              </>
            )}
          </>
        ) : pideToque ? (
          <div className="pt-10 text-center space-y-6">
            <Rosa rumbo={0} fijado={null} apagada />
            <p className="text-[15px] text-c2-muted">
              Tu teléfono pide permiso para usar la brújula.
            </p>
            <button
              type="button"
              onClick={() => void pedirPermisoBrujula()}
              className="w-full h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-bold shadow-[0_8px_22px_rgba(168,85,247,0.45)]"
            >
              Activar brújula
            </button>
          </div>
        ) : sinSensor ? (
          <div className="pt-8 text-center" data-testid="sin-brujula">
            <Rosa rumbo={0} fijado={null} apagada />
            <h2 className="mt-6 font-display italic uppercase text-[40px] leading-none text-white">
              Sin brújula
            </h2>
            <p className="mt-3 text-[15px] text-c2-muted max-w-[300px] mx-auto">
              {permiso === 'negado'
                ? 'No diste permiso para usar la brújula. Puedes darlo en los ajustes del navegador.'
                : 'Este dispositivo no tiene el sensor que hace falta para la brújula.'}
            </p>
            <section
              style={estiloEscalon(2)}
              className="mov-escalon mt-8 p-4 rounded-3xl bg-c2-card border border-white/5 text-left"
            >
              <p className="text-[16px] font-bold text-text-primary">En el mapa de Correr</p>
              <p className="mt-1 text-[14px] text-c2-muted">
                Tu flecha muestra hacia dónde vas mientras te mueves, sin necesidad de brújula
              </p>
            </section>
            <button
              type="button"
              onClick={() => navigate('/correr')}
              className="mt-8 w-full h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-bold shadow-[0_8px_22px_rgba(168,85,247,0.45)]"
            >
              Ir a Correr
            </button>
          </div>
        ) : (
          <div className="pt-16 text-center" data-testid="buscando-brujula">
            <Rosa rumbo={0} fijado={null} apagada />
            <p className="mt-6 text-[15px] text-c2-muted">Buscando la brújula del teléfono...</p>
          </div>
        )}
      </div>
    </div>
  )
}
