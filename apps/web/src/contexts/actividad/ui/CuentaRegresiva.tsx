import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { sonarSilbato, sonarTic, vibrarCuenta } from './sonidoCuenta'

/** Duracion de cada numero y del "YA" final, en ms. */
export const PASO_CUENTA_MS = 1000
export const YA_MS = 650

/** Texto que se muestra en cada paso: los numeros y, al llegar a cero, "¡YA!". */
export function textoCuenta(n: number): string {
  return n > 0 ? String(n) : '¡YA!'
}

/**
 * Altura (en % de la pantalla) de la banda diagonal: sube un poco con cada numero para que la
 * cuenta se sienta como avance. Va de 58 % (primer numero) a 42 % (ultimo numero).
 */
export function alturaBanda(total: number, n: number): number {
  if (total <= 1) return 50
  const avance = Math.min(1, Math.max(0, (total - n) / (total - 1)))
  return Math.round(58 - avance * 16)
}

/** Lineas de velocidad detras del numero: posicion, largo y retraso fijos (no saltan al renderizar). */
export const LINEAS_VELOCIDAD = Array.from({ length: 9 }, (_, i) => {
  const r = (k: number) => (((Math.sin((i + 1) * 78.233 * k) * 43758.5453) % 1) + 1) % 1
  return {
    y: Math.round(32 + r(1) * 36),
    x: Math.round(2 + r(2) * 30),
    largo: Math.round(50 + r(3) * 110),
    grosor: 1 + Math.round(r(4) * 2),
    retraso: Math.round(r(5) * 160),
  }
})

/** Esquinas cortadas de la marca (arriba a la izquierda y abajo a la derecha). */
const CORTE =
  '[clip-path:polygon(14px_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%,0_14px)]'
const NUMERO =
  'font-display leading-none whitespace-nowrap -skew-x-[11deg] text-[clamp(150px,44vw,280px)]'

/**
 * Cuenta regresiva previa a la carrera (3, 2, 1, ¡YA!). Pantalla completa oscura con las rayas de
 * Gacelas, numero gigante en cursiva que entra desde la derecha, el anterior sale desenfocado por
 * la izquierda, lineas de velocidad y una banda morada que sube cada segundo. En el "¡YA!" toda la
 * pantalla se vuelve morada. Tic y vibracion corta por numero; silbato y vibracion larga al
 * arrancar. Los tiempos se miden desde el inicio (sin acumular desfase) y la capa va en un portal
 * sobre el body. Con "reducir movimiento" los numeros cambian sin animar.
 */
export function CuentaRegresiva({ total, onTerminar }: { total: number; onTerminar: () => void }) {
  const [n, setN] = useState(total)
  const [previo, setPrevio] = useState<number | null>(null)
  const terminar = useRef(onTerminar)
  terminar.current = onTerminar
  const terminado = useRef(false)
  const cerrar = useRef(() => {
    if (terminado.current) return
    terminado.current = true
    terminar.current()
  }).current

  useEffect(() => {
    const inicio = Date.now()
    let paso = total
    let t: ReturnType<typeof setTimeout>
    sonarTic()
    vibrarCuenta(false)
    const siguiente = () => {
      const transcurrido = Date.now() - inicio
      if (paso > 0) {
        const objetivo = (total - paso + 1) * PASO_CUENTA_MS
        t = setTimeout(
          () => {
            setPrevio(paso)
            paso -= 1
            setN(paso)
            if (paso > 0) sonarTic()
            else sonarSilbato()
            vibrarCuenta(paso <= 0)
            siguiente()
          },
          Math.max(0, objetivo - transcurrido)
        )
      } else {
        t = setTimeout(cerrar, YA_MS)
      }
    }
    siguiente()
    return () => clearTimeout(t)
  }, [total, cerrar])

  const ya = n <= 0
  const hechos = total - n

  const capa = (
    <div
      role="timer"
      aria-label="Cuenta regresiva"
      aria-live="assertive"
      data-ya={ya ? 'true' : 'false'}
      className={`fixed inset-0 z-[60] overflow-hidden flex flex-col items-center px-6 pt-[max(56px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))] select-none animate-cr-capa motion-reduce:animate-none ${
        ya
          ? 'bg-[linear-gradient(180deg,#C478FF_0%,#A855F7_45%,#7B1FA2_100%)] text-[#0B0813]'
          : 'bg-[#0B0813] text-white'
      }`}
    >
      {/* Rayas finas de la marca */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          ya
            ? 'bg-[repeating-linear-gradient(112deg,transparent_0_32px,rgba(11,8,19,0.09)_32px_34px)]'
            : 'bg-[repeating-linear-gradient(112deg,transparent_0_32px,rgba(255,255,255,0.035)_32px_34px)]'
        }`}
      />
      {/* Resplandor detras del numero */}
      {!ya && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_46%,rgba(168,85,247,0.32),transparent_60%)]"
        />
      )}
      {/* Banda diagonal de velocidad: sube con cada numero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[-40%] w-[180%] -rotate-[18deg] transition-[top] duration-700 ease-out motion-reduce:transition-none"
        style={{ top: `${ya ? 44 : alturaBanda(total, n)}%` }}
      >
        <div className={`h-[3px] mb-14 ${ya ? 'bg-white/25' : 'bg-c2-violeta/45'}`} />
        <div
          className={`h-[150px] ${
            ya
              ? 'bg-[linear-gradient(90deg,rgba(255,255,255,0.10),rgba(236,72,153,0.22))]'
              : 'bg-[linear-gradient(90deg,#7B1FA2,#EC4899)] opacity-80'
          }`}
        />
      </div>

      <div className="relative z-[1] flex flex-col items-center gap-2 text-center">
        <span className="font-label-md text-label-md uppercase tracking-[0.32em]">
          {ya ? 'En marcha' : 'Prepárate'}
        </span>
        {!ya && (
          <span className="flex items-center gap-2 font-body-sm text-body-sm text-c2-muted">
            <span className="w-2 h-2 rounded-full bg-c2-menta" aria-hidden="true" />
            GPS listo
          </span>
        )}
      </div>

      {/* Escena del numero */}
      <div className="relative z-[1] flex-1 w-full grid place-items-center">
        {!ya &&
          LINEAS_VELOCIDAD.map((l, i) => (
            <span
              key={`${n}-${i}`}
              aria-hidden="true"
              className="pointer-events-none absolute -rotate-[18deg] rounded-full bg-white/60 animate-cr-linea motion-reduce:hidden"
              style={{
                top: `${l.y}%`,
                left: `${l.x}%`,
                width: l.largo,
                height: l.grosor,
                animationDelay: `${l.retraso}ms`,
              }}
            />
          ))}
        {previo !== null && previo > 0 && (
          <span
            key={'p' + previo}
            aria-hidden="true"
            className={`[grid-area:1/1] ${NUMERO} text-c2-violeta animate-cr-salir motion-reduce:hidden`}
          >
            {textoCuenta(previo)}
          </span>
        )}
        {!ya && (
          <>
            <span
              key={'e2' + n}
              aria-hidden="true"
              className={`[grid-area:1/1] -translate-x-[16%] ${NUMERO} text-transparent [-webkit-text-stroke:2px_rgba(192,132,252,0.22)] animate-cr-entrar motion-reduce:animate-none`}
            >
              {textoCuenta(n)}
            </span>
            <span
              key={'e1' + n}
              aria-hidden="true"
              className={`[grid-area:1/1] -translate-x-[8%] ${NUMERO} text-transparent [-webkit-text-stroke:2px_rgba(192,132,252,0.45)] animate-cr-entrar motion-reduce:animate-none`}
            >
              {textoCuenta(n)}
            </span>
          </>
        )}
        <span
          key={'n' + n}
          data-testid="cuenta-regresiva"
          className={
            ya
              ? '[grid-area:1/1] font-display leading-none whitespace-nowrap -skew-x-[11deg] text-[clamp(110px,32vw,200px)] text-[#0B0813] animate-cr-ya motion-reduce:animate-none'
              : `[grid-area:1/1] ${NUMERO} text-white drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)] animate-cr-entrar motion-reduce:animate-none`
          }
        >
          {textoCuenta(n)}
        </span>
      </div>

      <div className="relative z-[1] w-full max-w-[380px] flex flex-col items-center gap-8">
        <p className={`font-body-lg text-body-lg ${ya ? 'text-[#0B0813]' : 'text-c2-muted'}`}>
          {ya ? 'Cronómetro en marcha' : 'Respira y arranca suave'}
        </p>
        <div className="flex w-full justify-center gap-3" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`h-2.5 flex-1 max-w-[120px] -skew-x-[30deg] transition-colors duration-300 ${
                ya ? 'bg-[#0B0813]' : i < hechos ? 'bg-c2-violeta' : 'bg-white/15'
              }`}
            />
          ))}
        </div>
        {ya ? (
          <button
            type="button"
            onClick={cerrar}
            className={`h-14 w-56 bg-[#0B0813] text-white font-label-lg text-label-lg ${CORTE}`}
          >
            Ver carrera
          </button>
        ) : (
          <button
            type="button"
            onClick={cerrar}
            className={`h-14 w-56 p-[2px] bg-white/45 hover:bg-white/70 transition-colors ${CORTE}`}
          >
            <span
              className={`flex h-full w-full items-center justify-center bg-[#0B0813] font-label-lg text-label-lg text-white ${CORTE}`}
            >
              Empezar ya
            </span>
          </button>
        )}
      </div>
    </div>
  )
  return typeof document === 'undefined' ? capa : createPortal(capa, document.body)
}
