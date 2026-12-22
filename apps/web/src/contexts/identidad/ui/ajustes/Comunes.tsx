import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Interruptor } from '../../../../shared/ui/ui'

/** Colores de los iconos de cada opcion (igual que los avisos y Android). */
export type TonoAjuste = 'violeta' | 'menta' | 'cielo' | 'ambar' | 'rosa' | 'indigo' | 'gris'

const TONOS: Record<TonoAjuste, string> = {
  violeta: 'bg-c2-violeta/15 text-c2-violeta',
  menta: 'bg-c2-menta/15 text-c2-menta',
  cielo: 'bg-c2-cielo/15 text-c2-cielo',
  ambar: 'bg-amber-400/15 text-amber-400',
  rosa: 'bg-rose-400/15 text-rose-400',
  indigo: 'bg-indigo-400/15 text-indigo-400',
  gris: 'bg-white/10 text-c2-muted',
}

export function PantallaAjustes({
  titulo,
  subtitulo,
  volverA,
  children,
}: {
  titulo: string
  subtitulo?: string
  volverA: string | number
  children: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <div className="w-full min-h-screen bg-c2-bg flex flex-col">
      <header className="px-4 pt-3 pb-2">
        <div className="flex items-center gap-3 lg:max-w-3xl lg:mx-auto lg:w-full">
          <button
            onClick={() => (typeof volverA === 'number' ? navigate(volverA) : navigate(volverA))}
            aria-label="Volver"
            className="w-11 h-11 shrink-0 rounded-full border border-white/15 bg-black/30 flex items-center justify-center text-text-primary"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 className="font-display text-[26px] leading-none uppercase text-text-primary truncate">
            {titulo}
          </h1>
        </div>
      </header>
      <main className="mov-hijos flex-1 px-4 py-3 space-y-5 pb-24 lg:max-w-3xl lg:mx-auto lg:w-full lg:py-8">
        {subtitulo && <p className="text-body-sm text-text-secondary">{subtitulo}</p>}
        {children}
      </main>
    </div>
  )
}

/** Etiqueta de seccion: mayusculas violeta y un dato opcional a la derecha. */
function Etiqueta({ titulo, etiqueta }: { titulo: string; etiqueta?: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3 px-1">
      <h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-c2-violeta">
        {titulo}
      </h2>
      {etiqueta && <span className="text-[12px] text-c2-muted">{etiqueta}</span>}
    </div>
  )
}

const TARJETA = 'rounded-[20px] border border-white/10 bg-c2-card overflow-hidden'

export function Seccion({
  titulo,
  etiqueta,
  children,
}: {
  titulo: string
  etiqueta?: string
  children: ReactNode
}) {
  return (
    <section aria-label={titulo}>
      <Etiqueta titulo={titulo} etiqueta={etiqueta} />
      <div className={`${TARJETA} divide-y divide-white/[0.06]`}>{children}</div>
    </section>
  )
}

/** Icono de una opcion en su cuadro de color. */
export function IconoAjuste({ icono, tono = 'violeta' }: { icono: string; tono?: TonoAjuste }) {
  return (
    <span
      className={`w-[34px] h-[34px] shrink-0 rounded-[11px] flex items-center justify-center material-symbols-outlined fill text-[19px] ${TONOS[tono]}`}
      aria-hidden="true"
    >
      {icono}
    </span>
  )
}

/** Fila de ajuste: icono, titulo, descripcion y lo que va a la derecha. */
export function FilaAjuste({
  icono,
  tono,
  titulo,
  descripcion,
  children,
}: {
  icono: string
  tono?: TonoAjuste
  titulo: string
  descripcion?: string
  children?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <IconoAjuste icono={icono} tono={tono} />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-text-primary">{titulo}</div>
          {descripcion && <p className="text-[12.5px] text-c2-muted">{descripcion}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

/** Fila que lleva a otra pantalla, con su flecha. */
export function FilaEnlace({
  to,
  icono,
  tono,
  titulo,
  descripcion,
  detalle,
}: {
  to: string
  icono: string
  tono?: TonoAjuste
  titulo: string
  descripcion?: string
  detalle?: string
}) {
  return (
    <Link to={to} className="block hover:bg-white/[0.03] transition-colors">
      <FilaAjuste icono={icono} tono={tono} titulo={titulo} descripcion={descripcion}>
        <span className="flex items-center gap-1 text-[13px] text-c2-muted shrink-0">
          {detalle}
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            chevron_right
          </span>
        </span>
      </FilaAjuste>
    </Link>
  )
}

export function FilaInterruptor({
  icono,
  tono,
  titulo,
  descripcion,
  activo,
  onCambiar,
}: {
  icono: string
  tono?: TonoAjuste
  /** Clase de color antigua; se ignora (los colores van por tono). */
  color?: string
  titulo: string
  descripcion?: string
  activo: boolean
  onCambiar: (v: boolean) => void
}) {
  return (
    <FilaAjuste icono={icono} tono={tono} titulo={titulo} descripcion={descripcion}>
      <Interruptor etiqueta={titulo} activo={activo} onCambiar={onCambiar} />
    </FilaAjuste>
  )
}

/** Grupo C2: etiqueta violeta y tarjeta con filas separadas por lineas. */
export function GrupoC2({
  titulo,
  etiqueta,
  children,
}: {
  titulo: string
  etiqueta?: string
  children: ReactNode
}) {
  return (
    <Seccion titulo={titulo} etiqueta={etiqueta}>
      {children}
    </Seccion>
  )
}

/** Fila C2 con interruptor; con icono si se da. */
export function FilaC2({
  icono,
  tono,
  titulo,
  descripcion,
  activo,
  onCambiar,
}: {
  icono?: string
  tono?: TonoAjuste
  titulo: string
  descripcion?: string
  activo: boolean
  onCambiar: (v: boolean) => void
}) {
  if (icono)
    return (
      <FilaInterruptor
        icono={icono}
        tono={tono}
        titulo={titulo}
        descripcion={descripcion}
        activo={activo}
        onCambiar={onCambiar}
      />
    )
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
      <div>
        <div className="text-[15px] font-semibold text-text-primary">{titulo}</div>
        {descripcion && <p className="text-[12.5px] text-c2-muted">{descripcion}</p>}
      </div>
      <Interruptor etiqueta={titulo} activo={activo} onCambiar={onCambiar} />
    </div>
  )
}
