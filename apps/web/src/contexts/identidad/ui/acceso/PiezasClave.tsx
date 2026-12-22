import type { ReactNode } from 'react'

/** Fondo y cabecera de las pantallas para recuperar la contraseña. */
export function PantallaClave({
  onAtras,
  children,
}: {
  onAtras?: () => void
  children: ReactNode
}) {
  return (
    <div className="relative w-full min-h-[100dvh] overflow-hidden bg-c2-bg text-white flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-24 h-80 w-[130%] -translate-x-1/2 rounded-full bg-c2-morado/30 blur-3xl"
      />
      <header className="relative z-10 px-4 pt-3 h-16">
        {onAtras && (
          <button
            type="button"
            onClick={onAtras}
            aria-label="Atrás"
            className="w-11 h-11 rounded-full border border-white/15 bg-black/30 backdrop-blur flex items-center justify-center"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
          </button>
        )}
      </header>
      <main className="relative z-10 flex-1 px-5 pb-10">
        <div className="mov-hijos mx-auto flex w-full max-w-md flex-col items-center text-center">
          {children}
        </div>
      </main>
    </div>
  )
}

/** Icono grande con anillos, arriba del título. */
export function Emblema({
  icono,
  tono = 'violeta',
}: {
  icono: string
  tono?: 'violeta' | 'menta'
}) {
  const color =
    tono === 'menta' ? 'text-c2-menta border-c2-menta' : 'text-c2-violeta border-c2-violeta'
  return (
    <div className={`mt-6 mb-6 relative h-32 w-32 ${color}`} aria-hidden="true">
      <span className="mov-latido absolute inset-0 rounded-full border opacity-20" />
      <span className="absolute inset-3 rounded-full border opacity-40" />
      <span className="absolute inset-6 rounded-full border opacity-70 bg-black/20" />
      <span className="material-symbols-outlined absolute inset-0 flex items-center justify-center text-[44px] text-white">
        {icono}
      </span>
    </div>
  )
}

export const TITULO_CLAVE = 'font-display text-[34px] leading-[1.05] uppercase'
export const ENTRADA_CLAVE =
  'w-full h-14 px-4 rounded-2xl bg-[#131928] border border-white/15 text-base text-white placeholder-white/40 focus:outline-none focus:border-c2-violeta'
export const BOTON_CLAVE =
  'w-full h-14 rounded-2xl bg-gradient-to-r from-c2-morado to-fuchsia-500 font-bold text-white shadow-[0_10px_24px_-10px_rgba(168,85,247,0.9)] flex items-center justify-center gap-2 disabled:opacity-60'
