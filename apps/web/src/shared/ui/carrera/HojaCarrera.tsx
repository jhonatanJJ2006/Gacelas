import type { ReactNode } from 'react'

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
  /** Datos y ajustes que se ven con la hoja desplegada. */
  children?: ReactNode
}) {
  const abierta = expandida || pausada
  return (
    <section
      aria-label="Datos de la carrera"
      data-testid="tarjeta-metricas"
      data-abierta={abierta}
      className="absolute inset-x-0 bottom-0 z-20 rounded-t-[24px] bg-c2-card/95 backdrop-blur-xl border-t border-x border-c2-linea shadow-[0_-16px_40px_rgba(0,0,0,0.55)] px-4 pt-1 pb-[max(env(safe-area-inset-bottom),14px)] lg:left-1/2 lg:-translate-x-1/2 lg:w-[440px] lg:bottom-4 lg:rounded-[24px] lg:border"
    >
      <button
        type="button"
        onClick={() => onExpandir(!expandida)}
        aria-expanded={abierta}
        aria-label={abierta ? 'Ver menos datos' : 'Ver más datos'}
        data-testid="hoja-asa"
        disabled={pausada}
        className="block w-full py-2"
      >
        <span className="mx-auto block h-1.5 w-10 rounded-full bg-text-primary/25" />
      </button>
      {pausada && (
        <div className="mb-2 flex items-center gap-2 text-[12px] font-black italic uppercase tracking-wide text-amber-300">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            pause_circle
          </span>
          En pausa
        </div>
      )}
      <div className="grid grid-cols-[1.25fr_1fr_1fr] items-end gap-2">
        <Cifra
          etiqueta="Distancia"
          testId="distancia"
          unidad={unidad}
          grande
          color="text-c2-violeta"
        >
          {distancia}
        </Cifra>
        <Cifra etiqueta="Ritmo" testId="ritmo" color="text-c2-menta">
          {ritmo}
        </Cifra>
        <Cifra etiqueta="Tiempo" testId="tiempo" color="text-text-primary">
          {tiempo}
        </Cifra>
      </div>
      {progreso && (
        <div className="mt-3" data-testid="progreso-ruta">
          <div className="h-1.5 rounded-full bg-text-primary/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-c2-menta to-c2-cielo transition-[width] duration-700"
              style={{ width: `${Math.round(Math.min(1, Math.max(0, progreso.fraccion)) * 100)}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] font-semibold text-c2-muted">
            <span className="truncate pr-2">{progreso.izquierda}</span>
            <span className="shrink-0 text-text-primary/90">{progreso.derecha}</span>
          </div>
        </div>
      )}
      {abierta && children && (
        <div className="mt-3 border-t border-c2-linea pt-3" data-testid="hoja-detalles">
          {children}
        </div>
      )}
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onBloquear}
          aria-label="Bloquear pantalla"
          data-testid="boton-bloqueo"
          className="w-[52px] h-[52px] shrink-0 rounded-full bg-c2-s2 border border-c2-linea text-text-primary flex items-center justify-center active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined">lock</span>
        </button>
        <button
          type="button"
          onClick={onPausa}
          aria-label={pausada ? 'Reanudar' : 'Pausar'}
          data-testid="boton-pausa"
          className="flex-1 h-[56px] rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[16px] font-black italic uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(168,85,247,0.45)] active:scale-[0.98] transition-transform"
        >
          <span className="material-symbols-outlined">{pausada ? 'play_arrow' : 'pause'}</span>
          {pausada ? 'Reanudar' : 'Pausar'}
        </button>
        <button
          type="button"
          onClick={onTerminar}
          aria-label="Terminar carrera"
          data-testid="boton-stop"
          className={`h-[52px] shrink-0 rounded-full border flex items-center justify-center gap-1 active:scale-95 transition-transform ${pausada ? 'px-4 bg-c2-peligro border-c2-peligro text-white font-bold' : 'w-[52px] bg-c2-s2 border-c2-linea text-text-primary'}`}
        >
          <span className="material-symbols-outlined">flag</span>
          {pausada && <span className="text-[13px] uppercase">Terminar</span>}
        </button>
      </div>
    </section>
  )
}

function Cifra({
  etiqueta,
  testId,
  unidad,
  grande = false,
  color,
  children,
}: {
  etiqueta: string
  testId: string
  unidad?: string
  grande?: boolean
  color: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-bold uppercase tracking-wider text-c2-muted">{etiqueta}</div>
      <div className="flex items-baseline gap-1">
        <span
          className={`font-display italic font-black leading-none tabular-nums ${grande ? 'text-[38px]' : 'text-[26px]'} ${color}`}
          data-testid={testId}
        >
          {children}
        </span>
        {unidad && <span className="text-[12px] italic text-c2-muted">{unidad}</span>}
      </div>
    </div>
  )
}

/** Dato secundario dentro de la hoja desplegada. */
export function DatoHoja({
  etiqueta,
  valor,
  color = 'text-text-primary',
}: {
  etiqueta: string
  valor: ReactNode
  color?: string
}) {
  return (
    <div className="rounded-[14px] bg-c2-s2/70 border border-c2-linea px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-c2-muted">{etiqueta}</div>
      <div className={`text-[18px] font-black italic tabular-nums leading-tight ${color}`}>
        {valor}
      </div>
    </div>
  )
}

/** Ajuste rapido (Voz, Crono, Vista, Reportar) como pastilla dentro de la hoja desplegada. */
export function ChipHoja({
  icono,
  etiqueta,
  descripcion,
  onClick,
  activo,
  peligro = false,
  testId,
}: {
  icono: string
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
      className={`h-10 px-3 rounded-full border flex items-center gap-1.5 text-[12px] font-bold transition-colors ${peligro ? 'bg-c2-peligro/15 border-c2-peligro/50 text-rose-300' : activo ? 'bg-c2-violeta/20 border-c2-violeta/60 text-c2-violeta' : 'bg-c2-s2 border-c2-linea text-text-primary'}`}
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        {icono}
      </span>
      {etiqueta}
    </button>
  )
}
