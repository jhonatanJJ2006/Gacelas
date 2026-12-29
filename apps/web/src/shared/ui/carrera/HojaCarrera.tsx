import type { ReactNode } from 'react'
import { CifraRodante } from '../CifraRodante'
import { useMantener } from '../useMantener'

/**
 * Hoja de datos de la carrera sobre el mapa (opcion A del rediseno). Plegada muestra solo lo que
 * se mira corriendo (distancia, ritmo y tiempo) y deja libre casi todo el mapa; al deslizar o en
 * pausa se despliega con el resto de datos y los ajustes.
 */
export function HojaCarrera({
  distancia,
  unidad,
  ritmo,
  tiempo,
  pausada,
  progreso = null,
  expandida,
  onExpandir,
  onBloquear,
  onPausa,
  onTerminar,
  onTerminarYa,
  sobreHoja,
  children,
}: {
  distancia: string
  unidad: string
  ritmo: string
  tiempo: string
  pausada: boolean
  /** Avance sobre una ruta: fraccion 0..1 y textos a cada lado. */
  progreso?: { fraccion: number; izquierda: string; derecha: string } | null
  expandida: boolean
  onExpandir: (abierta: boolean) => void
  onBloquear: () => void
  onPausa: () => void
  onTerminar: () => void
  /**
   * Mantener presionado Terminar 1,2 s termina y guarda sin pasar por el aviso (un toque corto sigue
   * abriendo el aviso con sus opciones). Sin esta funcion, Terminar solo responde al toque.
   */
  onTerminarYa?: () => void
  /** Boton que flota sobre la esquina izquierda de la hoja (por ejemplo SOS). */
  sobreHoja?: ReactNode
  /** Datos y ajustes que se ven con la hoja desplegada. */
  children?: ReactNode
}) {
  const abierta = expandida || pausada
  const mantener = useMantener(onTerminarYa)
  return (
    <section
      aria-label="Datos de la carrera"
      data-testid="tarjeta-metricas"
      data-abierta={abierta}
      className="absolute inset-x-0 bottom-0 z-20 rounded-t-[26px] bg-c2-card/95 backdrop-blur-xl border-t border-x border-text-primary/10 shadow-[0_-16px_40px_rgba(0,0,0,0.55)] px-[22px] pt-1 pb-[max(env(safe-area-inset-bottom),14px)] lg:left-1/2 lg:-translate-x-1/2 lg:w-[440px] lg:bottom-4 lg:rounded-[26px] lg:border"
    >
      {sobreHoja && <div className="absolute left-3 bottom-full mb-3">{sobreHoja}</div>}
      <button
        type="button"
        onClick={() => onExpandir(!expandida)}
        aria-expanded={abierta}
        aria-label={abierta ? 'Ver menos datos' : 'Ver más datos'}
        data-testid="hoja-asa"
        disabled={pausada}
        className="block w-full pt-2 pb-3"
      >
        <span className="mx-auto block h-1 w-9 rounded-full bg-text-primary/25" />
      </button>
      {pausada && (
        <div className="mb-2 flex justify-center">
          <span className="h-[22px] px-3 rounded-full bg-amber-400/15 border border-amber-400/50 text-amber-400 text-[11px] font-bold uppercase tracking-wide flex items-center">
            En pausa
          </span>
        </div>
      )}
      <div className="grid grid-cols-[1.4fr_auto_1fr_auto_0.8fr] items-start gap-3">
        <Cifra etiqueta="Distancia" testId="distancia" unidad={unidad} grande>
          <CifraRodante texto={distancia} />
        </Cifra>
        <span className="mt-3 h-[52px] w-px bg-text-primary/10" aria-hidden="true" />
        <Cifra etiqueta="Ritmo" testId="ritmo" unidad="/km" color="text-c2-menta">
          {ritmo}
        </Cifra>
        <span className="mt-3 h-[52px] w-px bg-text-primary/10" aria-hidden="true" />
        <Cifra etiqueta="Tiempo" testId="tiempo">
          {tiempo}
        </Cifra>
      </div>
      {progreso && (
        <div className="mt-4" data-testid="progreso-ruta">
          <div className="h-1.5 rounded-full bg-text-primary/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-c2-violeta transition-[width] duration-700"
              style={{ width: `${Math.round(Math.min(1, Math.max(0, progreso.fraccion)) * 100)}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[11.5px] font-semibold text-c2-muted">
            <span className="truncate pr-2">{progreso.izquierda}</span>
            <span className="shrink-0 text-text-primary">{progreso.derecha}</span>
          </div>
        </div>
      )}
      {abierta && children && (
        <div className="mt-4" data-testid="hoja-detalles">
          {children}
        </div>
      )}
      <div className="mt-4 flex items-center gap-2.5">
        {pausada ? (
          <>
            <button
              type="button"
              onClick={onPausa}
              aria-label="Reanudar"
              data-testid="boton-pausa"
              className="flex-1 h-14 rounded-[16px] bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(168,85,247,0.45)] active:scale-[0.98] transition-transform"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                play_arrow
              </span>
              Reanudar
            </button>
            <button
              type="button"
              onClick={onTerminar}
              {...mantener.props}
              aria-label="Terminar carrera"
              title={onTerminarYa ? 'Mantén presionado para terminar y guardar' : undefined}
              data-testid="boton-stop"
              className="relative overflow-hidden w-[42%] h-14 rounded-[16px] bg-c2-peligro/15 border border-c2-peligro/70 text-rose-300 text-[16px] font-semibold flex items-center justify-center active:scale-[0.98] transition-transform select-none [-webkit-touch-callout:none]"
            >
              <span ref={mantener.relleno} className="mantener-relleno" aria-hidden="true" />
              <span className="relative">Terminar</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onBloquear}
              aria-label="Bloquear pantalla"
              data-testid="boton-bloqueo"
              className="w-14 h-14 shrink-0 rounded-[16px] bg-c2-s2 border border-text-primary/10 text-text-primary flex items-center justify-center active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                lock
              </span>
            </button>
            <button
              type="button"
              onClick={onPausa}
              aria-label="Pausar"
              data-testid="boton-pausa"
              className="flex-1 h-14 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(168,85,247,0.45)] active:scale-[0.98] transition-transform"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                pause
              </span>
              Pausar
            </button>
            {children ? (
              <button
                type="button"
                onClick={() => onExpandir(!expandida)}
                aria-label={expandida ? 'Ver menos datos' : 'Ver más datos'}
                aria-expanded={expandida}
                data-testid="boton-datos"
                className="w-14 h-14 shrink-0 rounded-[16px] bg-c2-s2 border border-text-primary/10 text-text-primary flex flex-col items-center justify-center active:scale-95 transition-transform"
              >
                <span
                  className="material-symbols-outlined text-[20px] leading-none"
                  aria-hidden="true"
                >
                  {expandida ? 'expand_more' : 'expand_less'}
                </span>
                <span className="text-[9px] font-bold text-c2-muted">Datos</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onTerminar}
                {...mantener.props}
                aria-label="Terminar carrera"
                title={onTerminarYa ? 'Mantén presionado para terminar y guardar' : undefined}
                data-testid="boton-stop"
                className="relative overflow-hidden w-14 h-14 shrink-0 rounded-[16px] bg-c2-s2 border border-text-primary/10 text-text-primary flex items-center justify-center active:scale-95 transition-transform select-none [-webkit-touch-callout:none]"
              >
                <span ref={mantener.relleno} className="mantener-relleno" aria-hidden="true" />
                <span className="relative material-symbols-outlined" aria-hidden="true">
                  flag
                </span>
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}

function Cifra({
  etiqueta,
  testId,
  unidad,
  grande = false,
  color = 'text-text-primary',
  children,
}: {
  etiqueta: string
  testId: string
  unidad?: string
  grande?: boolean
  color?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${grande ? '' : 'pt-2'}`}>
      <div className="text-[10.5px] font-bold uppercase tracking-wider text-c2-muted">
        {etiqueta}
      </div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span
          className={`font-display leading-none tabular-nums ${grande ? 'text-[52px]' : 'text-[36px]'} ${color}`}
          data-testid={testId}
        >
          {children}
        </span>
        {unidad && <span className="text-[12px] font-semibold text-c2-muted">{unidad}</span>}
      </div>
    </div>
  )
}

/** Dato secundario dentro de la hoja desplegada: rotulo, valor y unidad pequena. */
export function DatoHoja({
  etiqueta,
  valor,
  unidad,
  color = 'text-text-primary',
}: {
  etiqueta: string
  valor: ReactNode
  unidad?: string
  color?: string
}) {
  return (
    <div className="rounded-[14px] bg-text-primary/5 border border-text-primary/10 px-3 py-2.5">
      <div className="text-[10px] font-bold uppercase tracking-wider text-c2-muted">{etiqueta}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={`text-[21px] font-semibold tabular-nums leading-none ${color}`}>
          {valor}
        </span>
        {unidad && <span className="text-[10.5px] font-semibold text-c2-muted">{unidad}</span>}
      </div>
    </div>
  )
}

/** Ajuste rapido (Voz, Crono, Vista, Reportar) como pastilla de texto dentro de la hoja desplegada. */
export function ChipHoja({
  etiqueta,
  descripcion,
  onClick,
  activo,
  peligro = false,
  testId,
}: {
  etiqueta: string
  descripcion: string
  onClick: () => void
  activo?: boolean
  peligro?: boolean
  testId?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={descripcion}
      title={descripcion}
      aria-pressed={activo}
      data-testid={testId}
      className={`h-[34px] px-[13px] rounded-full bg-text-primary/5 border border-text-primary/10 text-[12px] font-bold transition-colors ${peligro ? 'text-rose-300' : activo ? 'text-c2-menta' : 'text-text-primary'}`}
    >
      {etiqueta}
    </button>
  )
}
