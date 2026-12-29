import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { iniciarPuenteCronometro } from '../../../shared/lib/puenteCronometro'
import { sonarSilbato, sonarTic, vibrarCuenta } from './sonidoCuenta'

/** Duracion de cada numero y del "YA" final, en ms. */
export const PASO_CUENTA_MS = 1000
export const YA_MS = 650

/** Texto que se muestra en cada paso: los numeros y, al llegar a cero, "¡YA!". */
export function textoCuenta(n: number): string {
  return n > 0 ? String(n) : '¡YA!'
}

/**
 * Altura (en % de la pantalla) de la banda diagonal en cada numero: va de 58 % (primer numero) a
 * 42 % (ultimo numero). La animacion cr-banda recorre esa misma subida de forma continua.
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

/** Punto de la pantalla (px) desde el que nace la cuenta: el centro del boton Empezar. */
export interface OrigenCuenta {
  x: number
  y: number
}

/**
 * Cuenta regresiva previa a la carrera (3, 2, 1, ¡YA!). Nace en un circulo que se abre desde el
 * boton Empezar (`origen`) y tapa la pantalla de antes de correr. Fondo oscuro con las rayas de
 * Gacelas, numero gigante en cursiva que entra desde la derecha y sigue derivando despacio todo su
 * segundo, el anterior sale por la izquierda sin desenfoque, lineas de velocidad, una banda morada
 * que sube de forma continua y barras que se llenan con el segundo. En el "¡YA!" una onda morada
 * cubre la pantalla desde el centro. Todo va con CSS (sin re-render por fotograma): los numeros
 * cambian con un temporizador medido desde el inicio y cada animacion dura su segundo exacto.
 * Tic y vibracion corta por numero; silbato y vibracion larga al arrancar. La capa va en un portal
 * sobre el body. Al cerrar desde el "¡YA!", el tiempo de la carrera llega volando desde el centro
 * (shared/lib/puenteCronometro.ts). Con "reducir movimiento" no hay circulo, onda ni vuelo y los
 * numeros cambian sin animar.
 */
export function CuentaRegresiva({
  total,
  origen = null,
  onTerminar,
}: {
  total: number
  origen?: OrigenCuenta | null
  onTerminar: () => void
}) {
  const [n, setN] = useState(total)
  const [previo, setPrevio] = useState<number | null>(null)
  const terminar = useRef(onTerminar)
  terminar.current = onTerminar
  const terminado = useRef(false)
  const enYa = useRef(false)
  const cerrar = useRef(() => {
    if (terminado.current) return
    terminado.current = true
    // Desde el "¡YA!", la capa morada sigue un instante y el tiempo vuela a su sitio en la carrera.
    if (enYa.current) iniciarPuenteCronometro()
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
  enYa.current = ya
  const hechos = total - n
  // Variables del circulo de entrada y duracion de la subida de la banda (todo el conteo).
  const estilo = {
    '--cr-x': origen ? `${Math.round(origen.x)}px` : '50%',
    '--cr-y': origen ? `${Math.round(origen.y)}px` : '100%',
  } as CSSProperties

  const capa = (
    <div
      role="timer"
      aria-label="Cuenta regresiva"
      aria-live="assertive"
      data-ya={ya ? 'true' : 'false'}
      data-origen={origen ? 'boton' : 'centro'}
      style={estilo}
      className={`fixed inset-0 z-[60] overflow-hidden flex flex-col items-center px-6 pt-[max(56px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))] select-none bg-[#0B0813] ${
        ya ? 'text-[#0B0813]' : 'text-white'
      } ${origen ? 'animate-cr-revelar' : 'animate-cr-capa'} motion-reduce:animate-none`}
    >
      {/* Rayas finas de la marca */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(112deg,transparent_0_32px,rgba(255,255,255,0.035)_32px_34px)]"
      />
      {/* Resplandor detras del numero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_46%,rgba(168,85,247,0.32),transparent_60%)]"
      />
      {/* Banda diagonal de velocidad: sube sin saltos durante todo el conteo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[-40%] top-[58%] w-[180%] -rotate-[18deg] animate-cr-banda motion-reduce:animate-none"
        style={{ animationDuration: `${Math.max(1, total - 1) * PASO_CUENTA_MS}ms` }}
      >
        <div className="h-[3px] mb-14 bg-c2-violeta/45" />
        <div className="h-[150px] bg-[linear-gradient(90deg,#7B1FA2,#EC4899)] opacity-80" />
      </div>
      {/* "¡YA!": onda morada que cubre la pantalla desde el centro */}
      {ya && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#C478FF_0%,#A855F7_45%,#7B1FA2_100%)] animate-cr-onda motion-reduce:animate-none"
        >
          <div className="absolute inset-0 bg-[repeating-linear-gradient(112deg,transparent_0_32px,rgba(11,8,19,0.09)_32px_34px)]" />
        </div>
      )}

      <div
        key={ya ? 'ya' : 'cuenta'}
        className={`relative z-[1] flex flex-col items-center gap-2 text-center ${ya ? 'animate-cr-aparecer motion-reduce:animate-none' : ''}`}
      >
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
            className={`[grid-area:1/1] ${NUMERO} ${ya ? 'text-white/70' : 'text-c2-violeta'} animate-cr-salir motion-reduce:hidden`}
          >
            {textoCuenta(previo)}
          </span>
        )}
        {!ya && (
          <>
            <span
              key={'e2' + n}
              aria-hidden="true"
              className={`[grid-area:1/1] -translate-x-[16%] ${NUMERO} text-transparent [-webkit-text-stroke:2px_rgba(192,132,252,0.22)] animate-cr-eco motion-reduce:hidden`}
            >
              {textoCuenta(n)}
            </span>
            <span
              key={'e1' + n}
              aria-hidden="true"
              className={`[grid-area:1/1] -translate-x-[8%] ${NUMERO} text-transparent [-webkit-text-stroke:2px_rgba(192,132,252,0.45)] animate-cr-eco motion-reduce:hidden`}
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
              : `[grid-area:1/1] ${NUMERO} text-white drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)] animate-cr-numero motion-reduce:animate-none`
          }
        >
          {textoCuenta(n)}
        </span>
      </div>

      <div className="relative z-[1] w-full max-w-[380px] flex flex-col items-center gap-8">
        <p
          key={ya ? 'ya' : 'cuenta'}
          className={`font-body-lg text-body-lg ${ya ? 'text-[#0B0813] animate-cr-aparecer motion-reduce:animate-none' : 'text-c2-muted'}`}
        >
          {ya ? 'Cronómetro en marcha' : 'Respira y arranca suave'}
        </p>
        {/* Barras: cada una se llena durante su segundo, sin saltos */}
        <div
          className="flex w-full justify-center gap-3"
          aria-hidden="true"
          data-testid="barras-cuenta"
        >
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`relative h-2.5 flex-1 max-w-[120px] -skew-x-[30deg] overflow-hidden transition-colors duration-300 ${
                ya ? 'bg-[#0B0813]' : 'bg-white/15'
              }`}
            >
              {!ya && (
                <>
                  <span
                    className="absolute inset-0 origin-left bg-c2-violeta animate-cr-barra motion-reduce:hidden"
                    style={{ animationDelay: `${i * PASO_CUENTA_MS}ms` }}
                  />
                  {i < hechos && (
                    <span className="absolute inset-0 bg-c2-violeta hidden motion-reduce:block" />
                  )}
                </>
              )}
            </span>
          ))}
        </div>
        {ya ? (
          <button
            type="button"
            onClick={cerrar}
            className={`h-14 w-56 bg-[#0B0813] text-white font-label-lg text-label-lg animate-cr-aparecer motion-reduce:animate-none ${CORTE}`}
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
