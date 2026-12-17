import type { ReactNode } from 'react'
import { COLOR_PUNTO, type ColorPunto } from './estiloApp'

/** Chip con punto de color, como los de la app. sobreFoto: cristal oscuro para mapa o portada. */
export function ChipApp({
  color,
  children,
  sobreFoto = false,
}: {
  color: ColorPunto
  children: ReactNode
  sobreFoto?: boolean
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
        sobreFoto
          ? 'bg-black/55 text-white backdrop-blur-md border border-white/15'
          : 'bg-c2-s2 text-text-primary border border-c2-linea/60'
      }`}
    >
      <span aria-hidden className={`w-2 h-2 rounded-full shrink-0 ${COLOR_PUNTO[color]}`} />
      {children}
    </span>
  )
}
