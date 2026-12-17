/*
 * Piezas visuales del admin con el estilo de la app de usuario (Tailwind y tokens c2): el chip con
 * punto de color, las pastillas de boton y el precio corto. Las comparten Inicio y Eventos; el chip esta en ChipApp.tsx.
 */

/** Precio corto: "$10" en dolares, "10 EUR" en otras monedas. */
export function precioCorto(precio: number | null | undefined, moneda = 'USD') {
  if (precio == null) return null
  const n = Number.isInteger(precio) ? String(precio) : precio.toFixed(2).replace('.', ',')
  return moneda === 'USD' ? '$' + n : `${n} ${moneda}`
}

export const COLOR_PUNTO = {
  violeta: 'bg-c2-morado',
  menta: 'bg-c2-menta',
  ambar: 'bg-amber-300',
  peligro: 'bg-rose-500',
  gris: 'bg-c2-muted',
}
export type ColorPunto = keyof typeof COLOR_PUNTO

/** Pastilla con el degradado violeta de la app (botones principales). */
export const BOTON_VIOLETA =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-sm font-bold shadow-[0_8px_24px_rgb(168_85_247/0.3)] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:shadow-none'
export const BOTON_BLANCO =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-white text-[#28164f] text-sm font-bold transition-transform active:scale-[0.98]'
/** Pastilla con borde, para la accion secundaria. */
export const BOTON_BORDE =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border border-c2-linea bg-transparent text-text-primary text-sm font-bold transition-colors hover:bg-c2-s2 active:scale-[0.98]'
