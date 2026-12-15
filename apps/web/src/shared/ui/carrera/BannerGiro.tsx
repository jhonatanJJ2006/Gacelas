import type { ReactNode } from 'react'

/** Distancia corta para indicaciones: "250 m" o "1,2 km". */
export function metrosTexto(m: number): string {
  if (m < 1000) return `${Math.max(0, Math.round(m / 10) * 10)} m`
  return `${(m / 1000).toLocaleString('es-EC', { maximumFractionDigits: 1 })} km`
}

/**
 * Indicacion de la ruta arriba del mapa: el proximo giro con su distancia en grande. Una sola
 * franja, para no tapar la calle que viene.
 */
export function BannerGiro({
  icono,
  metros,
  texto,
  detalle,
  tono = 'violeta',
  rotarIcono,
  testIdMetros,
  children,
}: {
  icono: string
  metros: string
  texto: string
  detalle?: string
  tono?: 'violeta' | 'menta' | 'peligro'
  /** Gira el icono (grados); para la flecha que apunta al inicio de la ruta. */
  rotarIcono?: number
  testIdMetros?: string
  children?: ReactNode
}) {
  const fondo =
    tono === 'menta'
      ? 'from-emerald-400 to-c2-menta text-c2-bg'
      : tono === 'peligro'
        ? 'from-rose-600 to-c2-peligro text-white'
        : 'from-c2-morado to-fuchsia-500 text-white'
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="banner-giro"
      className="rounded-[18px] bg-c2-card/95 border border-c2-linea shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-md p-2 pr-4 flex items-center gap-3"
    >
      <span
        className={`w-14 h-14 shrink-0 rounded-[14px] bg-gradient-to-br ${fondo} flex items-center justify-center`}
      >
        <span
          className="material-symbols-outlined text-[34px] transition-transform duration-300"
          style={rotarIcono != null ? { transform: `rotate(${rotarIcono}deg)` } : undefined}
          aria-hidden="true"
        >
          {icono}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span
            className="font-display italic font-black text-[26px] leading-none text-text-primary tabular-nums"
            data-testid={testIdMetros}
          >
            {metros}
          </span>
          {detalle && (
            <span className="ml-auto text-[11px] font-semibold text-c2-muted shrink-0">{detalle}</span>
          )}
        </div>
        <div className="mt-0.5 text-[14px] font-bold text-text-primary/90 truncate">{texto}</div>
        {children}
      </div>
    </div>
  )
}

/** Boton redondo pequeno para los controles del mapa en carrera (Centrar, 2D/3D, Crono...). */
export function BotonRedondoMapa({
  icono,
  descripcion,
  onClick,
  texto,
  activo,
  testId,
}: {
  icono?: string
  descripcion: string
  onClick: () => void
  /** Texto corto en lugar de icono (por ejemplo 2D o 3D). */
  texto?: string
  activo?: boolean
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
      className="w-11 h-11 rounded-full bg-c2-card/95 border border-c2-linea text-text-primary flex items-center justify-center shadow-lg backdrop-blur-md active:scale-95 transition-transform"
    >
      {texto ? (
        <span className="text-[13px] font-black italic">{texto}</span>
      ) : (
        <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
          {icono}
        </span>
      )}
    </button>
  )
}
