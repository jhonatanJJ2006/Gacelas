import { useEffect, useState, type ReactNode } from 'react'
import { consultarSeguridadDeRuta, type Nivel } from '../../seguridad'
import { Boton, Chip, Dialogo, type Tono } from './kit'
import type { EventoAdmin, FuenteAdmin } from './fuente'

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

const NIVEL_ORDEN: Nivel[] = ['bajo', 'medio', 'alto']
const NIVEL_TONO: Record<Nivel, Tono> = { bajo: 'ok', medio: 'warn', alto: 'bad' }

/** Nivel de riesgo del peor dia segun el indice de seguridad (ECU 911 y reportes de corredores). */
export function SeguridadRuta({ id, f }: { id: string; f: FuenteAdmin }) {
  const [nivel, setNivel] = useState<Nivel | null | undefined>(undefined)
  useEffect(() => {
    let vivo = true
    // Los datos de ejemplo traen su propio nivel: el modo demo no consulta el servidor.
    const consulta: Promise<Nivel | null> = f.seguridadRuta
      ? f.seguridadRuta(id)
      : consultarSeguridadDeRuta(id).then((z) => {
          const niveles = (z?.dias ?? []).map((d) => NIVEL_ORDEN.indexOf(d.nivel))
          return niveles.length ? NIVEL_ORDEN[Math.max(...niveles)] : null
        })
    consulta.then(
      (n) => vivo && setNivel(n),
      () => vivo && setNivel(null)
    )
    return () => {
      vivo = false
    }
  }, [id, f])
  if (nivel === undefined) return <span className="adm-t3">Cargando</span>
  if (nivel === null)
    return (
      <span className="adm-t3" title="La ruta no tiene datos de seguridad del ECU 911 todavía.">
        Sin datos
      </span>
    )
  return (
    <Chip
      tono={NIVEL_TONO[nivel]}
      titulo="Nivel del peor día de la semana. Fuente: ECU 911 y reportes de corredores."
    >
      Peor día: {nivel}
    </Chip>
  )
}

export function EditorEvento({
  f,
  editando,
  setEditando,
  alGuardar,
}: {
  f: FuenteAdmin
  editando: Partial<EventoAdmin> | null
  setEditando: (e: Partial<EventoAdmin> | null) => void
  alGuardar: () => void
}) {
  const campo = (k: keyof EventoAdmin, etiqueta: string, tipo = 'text') => (
    <label className="adm-label">
      {etiqueta}
      <input
        aria-label={etiqueta}
        type={tipo}
        value={String(editando?.[k] ?? '')}
        onChange={(e) =>
          setEditando({
            ...editando,
            [k]: tipo === 'number' ? Number(e.target.value) : e.target.value,
          })
        }
        className="adm-input"
      />
    </label>
  )
  return (
    <Dialogo
      abierto={editando != null}
      titulo={editando?.id ? 'Editar evento' : 'Nuevo evento'}
      onCerrar={() => setEditando(null)}
      acciones={
        <>
          <Boton onClick={() => setEditando(null)}>Cancelar</Boton>
          <Boton
            tipo="pri"
            onClick={() => {
              if (!editando?.title?.trim()) return
              void f.guardarEvento({ ...editando, title: editando.title.trim() }).then(alGuardar)
            }}
          >
            Guardar
          </Boton>
        </>
      }
    >
      <p className="adm-t2" style={{ fontSize: 14 }}>
        Los eventos publicados aparecen en la app para todos los corredores.
      </p>
      {campo('title', 'Título')}
      {campo('description', 'Descripción')}
      {campo('location', 'Lugar')}
      {campo('starts_at', 'Fecha y hora', 'datetime-local')}
      {campo('distance_km', 'Distancia en km', 'number')}
    </Dialogo>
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
