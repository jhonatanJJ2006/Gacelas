import type { ReactNode } from 'react'
import type { EventoAdmin } from './fuente'

/* Piezas compartidas por las secciones Rutas, Eventos y Clubes. */

export const hoyISO = () => new Date().toLocaleDateString('en-CA')
export const enDias = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA')
}

export const msEvento = (e: { starts_at: string | null }) =>
  e.starts_at ? new Date(e.starts_at).getTime() : Infinity
export const esProximo = (e: { starts_at: string | null }, ahora = Date.now()) =>
  msEvento(e) >= ahora

/** Primero los proximos (el mas cercano arriba), despues los pasados (el mas reciente arriba). */
export function ordenarEventos(lista: EventoAdmin[], ahora = Date.now()): EventoAdmin[] {
  const futuros = lista
    .filter((e) => msEvento(e) >= ahora)
    .sort((a, b) => msEvento(a) - msEvento(b))
  const pasados = lista.filter((e) => msEvento(e) < ahora).sort((a, b) => msEvento(b) - msEvento(a))
  return [...futuros, ...pasados]
}

export const fechaEvento = (iso: string | null, larga = false) =>
  iso
    ? new Date(iso).toLocaleString('es-EC', {
        weekday: larga ? 'long' : 'short',
        day: 'numeric',
        month: larga ? 'long' : 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Sin fecha'

export const primeraMayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** URL publica de una imagen (http o un recurso propio de la app que empieza por /). */
export const urlImagen = (path: string | null | undefined) =>
  path && (path.startsWith('http') || path.startsWith('/')) ? path : ''

/** Caja con el dia y el mes del evento. */
export function FechaCaja({ iso, chica }: { iso: string | null; chica?: boolean }) {
  if (!iso) return null
  const fecha = new Date(iso)
  return (
    <span className={chica ? 'adm-fecha chica' : 'adm-fecha'}>
      <b>{fecha.getDate()}</b>
      <small>{fecha.toLocaleDateString('es-EC', { month: 'short' }).replace('.', '')}</small>
    </span>
  )
}

/** Dato de ficha: etiqueta pequena y valor. */
export function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <p className="adm-lbl">{etiqueta}</p>
      <p>{children}</p>
    </div>
  )
}
