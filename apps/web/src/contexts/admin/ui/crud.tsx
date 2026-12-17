import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import type { ClubAdmin, EventoAdmin, PerfilEditable, RutaAdmin } from './fuente'

/*
 * Piezas del CRUD del panel: validacion pura por entidad (se prueba sin DOM), campos con su
 * error accesible, guardado con estado, borrado con deshacer y paginacion de listas.
 */

export type Errores = Partial<Record<string, string>>

const largo = (v: string | null | undefined) => (v ?? '').trim().length

export const DIFICULTADES = ['Fácil', 'Moderado', 'Difícil'] as const

/** Reglas del formulario de evento (mismas columnas y limites que eventos.events). */
export function validarEvento(e: Partial<EventoAdmin>): Errores {
  const x: Errores = {}
  if (largo(e.title) < 3 || largo(e.title) > 120)
    x.title = 'El título debe tener entre 3 y 120 caracteres.'
  if (largo(e.description) > 2000) x.description = 'La descripción admite hasta 2000 caracteres.'
  if (largo(e.location) > 120) x.location = 'El lugar admite hasta 120 caracteres.'
  if (e.published && largo(e.location) === 0) x.location = 'Para publicar, indica el lugar.'
  if (e.published && !e.starts_at) x.starts_at = 'Para publicar, indica la fecha y la hora.'
  if (e.starts_at && Number.isNaN(new Date(e.starts_at).getTime()))
    x.starts_at = 'La fecha no es válida.'
  const km = Number(e.distance_km ?? 0)
  if (!Number.isFinite(km) || km < 0 || km > 500) x.distance_km = 'La distancia va de 0 a 500 km.'
  const cupo = e.max_participants
  if (cupo != null && (!Number.isInteger(cupo) || cupo < 1 || cupo > 5000))
    x.max_participants = 'El cupo va de 1 a 5000 personas, o déjalo vacío.'
  if (e.es_pagado) {
    const precio = Number(e.precio)
    if (e.precio == null || !Number.isFinite(precio) || precio <= 0 || precio > 99999999)
      x.precio = 'Un evento pagado necesita un precio mayor que 0.'
    else if (Math.round(precio * 100) !== precio * 100)
      x.precio = 'El precio admite hasta dos decimales.'
  }
  if (largo(e.pago_instrucciones) > 1000)
    x.pago_instrucciones = 'Las notas de pago admiten hasta 1000 caracteres.'
  const fuente = (e.source_url ?? '').trim()
  if (fuente && (!/^https:\/\//i.test(fuente) || fuente.length > 500))
    x.source_url = 'El enlace debe empezar con https:// y tener hasta 500 caracteres.'
  if (e.es_pagado) Object.assign(x, validarCuenta(e))
  return x
}

/** Cuenta para transferir (events_pago_datos_check de 060). Todos los campos son opcionales. */
export function validarCuenta(e: Partial<EventoAdmin>): Errores {
  const x: Errores = {}
  const t = (s: string | null | undefined) => s?.trim() ?? ''
  if (t(e.pago_banco).length > 80) x.pago_banco = 'El banco admite hasta 80 caracteres.'
  const numero = t(e.pago_numero_cuenta)
  if (numero && !/^[0-9 -]{4,30}$/.test(numero))
    x.pago_numero_cuenta = 'El número de cuenta lleva de 4 a 30 dígitos, espacios o guiones.'
  if (t(e.pago_titular).length > 120) x.pago_titular = 'El titular admite hasta 120 caracteres.'
  const id = t(e.pago_identificacion)
  if (id && !/^[0-9]{10,13}$/.test(id))
    x.pago_identificacion = 'La cédula o el RUC lleva de 10 a 13 dígitos.'
  return x
}

/** Reglas de ruta (routes_name_check, numeric(6,2) y dificultades de 002). */
export function validarRuta(r: Partial<RutaAdmin>): Errores {
  const x: Errores = {}
  if (largo(r.name) < 3 || largo(r.name) > 80)
    x.name = 'El nombre debe tener entre 3 y 80 caracteres.'
  const km = Number(r.distance_km)
  if (!Number.isFinite(km) || km <= 0 || km > 9999)
    x.distance_km = 'La distancia debe ser mayor que 0 y menor que 9999 km.'
  if (!DIFICULTADES.includes(r.difficulty as (typeof DIFICULTADES)[number]))
    x.difficulty = 'Elige la dificultad.'
  const m = Number(r.elevation_m ?? 0)
  if (!Number.isInteger(m) || m < 0 || m > 9000)
    x.elevation_m = 'El desnivel es un número entero de 0 a 9000 m.'
  if (largo(r.description) > 1000) x.description = 'La descripción admite hasta 1000 caracteres.'
  return x
}

/** Reglas de club (clubs_name y clubs_comunidad_grupo_check de 012 y 034). */
export function validarClub(c: Partial<ClubAdmin>): Errores {
  const x: Errores = {}
  if (largo(c.name) < 3 || largo(c.name) > 60)
    x.name = 'El nombre debe tener entre 3 y 60 caracteres.'
  if (largo(c.description) > 500) x.description = 'La descripción admite hasta 500 caracteres.'
  if (largo(c.location) > 80) x.location = 'La zona admite hasta 80 caracteres.'
  if (largo(c.city) > 60) x.city = 'La ciudad admite hasta 60 caracteres.'
  if (largo(c.meeting_place) > 120)
    x.meeting_place = 'El punto de encuentro admite hasta 120 caracteres.'
  if (largo(c.frase) > 120) x.frase = 'La frase admite hasta 120 caracteres.'
  const enlace = errorEnlace(c.link_url)
  if (enlace) x.link_url = enlace
  return x
}

/** Enlace externo opcional: http o https, hasta 500 caracteres (clubs_link_url_check, 058). */
export function errorEnlace(url: string | null | undefined): string | undefined {
  const t = (url ?? '').trim()
  if (!t) return undefined
  if (!/^https?:\/\/\S+\.\S+/i.test(t)) return 'Usa un enlace completo que empiece con https://'
  if (t.length > 500) return 'El enlace admite hasta 500 caracteres.'
  return undefined
}

export const PATRON_USUARIO = /^[a-z0-9._]{3,30}$/

/** Reglas del perfil (las mismas que valida admin_editar_perfil en la migracion 057). */
export function validarPerfil(p: Partial<PerfilEditable>): Errores {
  const x: Errores = {}
  if (!PATRON_USUARIO.test((p.username ?? '').trim()))
    x.username = 'De 3 a 30 caracteres: minúsculas, números, punto o guion bajo.'
  if (largo(p.full_name) > 80) x.full_name = 'El nombre admite hasta 80 caracteres.'
  if (largo(p.bio) > 300) x.bio = 'La biografía admite hasta 300 caracteres.'
  if (largo(p.location) > 80) x.location = 'La ubicación admite hasta 80 caracteres.'
  if (largo(p.frase) > 120) x.frase = 'La frase admite hasta 120 caracteres.'
  return x
}

export const sinErrores = (x: Errores) => Object.values(x).every((v) => !v)

/** ISO del servidor a "AAAA-MM-DDTHH:MM" local para un input datetime-local. */
export function aLocal(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return (
    d.getFullYear() +
    '-' +
    p(d.getMonth() + 1) +
    '-' +
    p(d.getDate()) +
    'T' +
    p(d.getHours()) +
    ':' +
    p(d.getMinutes())
  )
}

/** Valor de datetime-local (hora local) a ISO; vacio queda null. */
export function deLocal(v: string): string | null {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/**
 * Campo de formulario: etiqueta, control y error accesible. El control recibe id,
 * aria-invalid y aria-describedby por render-prop.
 */
export function Campo({
  etiqueta,
  error,
  ayuda,
  children,
}: {
  etiqueta: string
  error?: string
  ayuda?: string
  children: (p: {
    id: string
    'aria-invalid'?: boolean
    'aria-describedby'?: string
  }) => ReactElement
}) {
  const id = useId()
  const desc = error ? id + '-e' : ayuda ? id + '-a' : undefined
  return (
    <div className="adm-campo" data-error={Boolean(error)}>
      <label htmlFor={id} className="adm-lbl">
        {etiqueta}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': desc })}
      {error ? (
        <p id={id + '-e'} className="adm-campo-error" role="alert">
          {error}
        </p>
      ) : (
        ayuda && (
          <p id={id + '-a'} className="adm-campo-ayuda">
            {ayuda}
          </p>
        )
      )}
    </div>
  )
}

/** Guardado con estado: deshabilita el boton mientras guarda y deja el error del servidor. */
export function useGuardar() {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ejecutar = useCallback(async (f: () => Promise<void>) => {
    setGuardando(true)
    setError(null)
    try {
      await f()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    } finally {
      setGuardando(false)
    }
  }, [])
  return { guardando, error, setError, ejecutar }
}

/** Segundos que se puede deshacer un borrado antes de enviarlo al servidor. */
export const ESPERA_DESHACER_MS = 6000

interface Pendiente {
  id: string
  texto: string
  hacer: () => Promise<void>
}

/**
 * Borrado con deshacer: el elemento desaparece de la lista al instante (optimista) y el borrado
 * real se envia pasados unos segundos, salvo que se pulse Deshacer. Cerrar el aviso lo envia ya.
 */
export function useDeshacer(alTerminar: () => void) {
  const [pend, setPend] = useState<Pendiente | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reloj = useRef<number | undefined>(undefined)
  const actual = useRef<Pendiente | null>(null)
  const fin = useRef(alTerminar)
  fin.current = alTerminar

  const enviar = useCallback(async () => {
    const p = actual.current
    window.clearTimeout(reloj.current)
    actual.current = null
    setPend(null)
    if (!p) return
    try {
      await p.hacer()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    fin.current()
  }, [])

  const programar = useCallback(
    (id: string, texto: string, hacer: () => Promise<void>) => {
      if (actual.current) void enviar()
      const p = { id, texto, hacer }
      actual.current = p
      setError(null)
      setPend(p)
      reloj.current = window.setTimeout(() => void enviar(), ESPERA_DESHACER_MS)
    },
    [enviar]
  )

  const deshacer = useCallback(() => {
    window.clearTimeout(reloj.current)
    actual.current = null
    setPend(null)
  }, [])

  // Al salir de la seccion, lo pendiente se envia (no se pierde el borrado confirmado).
  useEffect(
    () => () => {
      if (actual.current) void enviar()
    },
    [enviar]
  )

  const aviso = (
    <div className="adm-aviso-zona" aria-live="polite">
      {pend && (
        <div className="adm-aviso" role="status" data-testid="aviso-deshacer">
          <span className="adm-grow">{pend.texto}</span>
          <button type="button" className="adm-btn adm-b-pri sm" onClick={deshacer}>
            Deshacer
          </button>
          <button
            type="button"
            className="adm-btn adm-b-gho sm"
            onClick={() => void enviar()}
            aria-label="Cerrar aviso"
          >
            Cerrar
          </button>
        </div>
      )}
      {error && (
        <div className="adm-aviso adm-aviso-error" role="alert" data-testid="aviso-error">
          <span className="adm-grow">No se pudo eliminar: {error}</span>
          <button type="button" className="adm-btn adm-b-gho sm" onClick={() => setError(null)}>
            Cerrar
          </button>
        </div>
      )}
    </div>
  )
  return { oculto: pend?.id ?? null, programar, aviso }
}

/** Pagina de una lista; vuelve a la primera cuando cambia la busqueda o el filtro. */
export function usePagina<T>(lista: T[], tam: number, reinicio: unknown[]) {
  const [pagina, setPagina] = useState(0)
  const paginas = Math.max(1, Math.ceil(lista.length / tam))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPagina(0), reinicio)
  const p = Math.min(pagina, paginas - 1)
  const visibles = useMemo(() => lista.slice(p * tam, p * tam + tam), [lista, p, tam])
  return { visibles, pagina: p, paginas, setPagina, total: lista.length, tam }
}

export function Paginador({
  pagina,
  paginas,
  setPagina,
  total,
  tam,
  nombre,
}: {
  pagina: number
  paginas: number
  setPagina: (n: number) => void
  total: number
  tam: number
  nombre: string
}) {
  if (paginas <= 1) return null
  const desde = pagina * tam + 1
  const hasta = Math.min(total, desde + tam - 1)
  return (
    <nav className="adm-paginador" aria-label={'Páginas de ' + nombre} data-testid="paginador">
      <button
        type="button"
        className="adm-btn adm-b-gho sm"
        disabled={pagina === 0}
        onClick={() => setPagina(pagina - 1)}
      >
        Anterior
      </button>
      <span className="adm-t2" aria-live="polite">
        {desde}-{hasta} de {total}
      </span>
      <button
        type="button"
        className="adm-btn adm-b-gho sm"
        disabled={pagina >= paginas - 1}
        onClick={() => setPagina(pagina + 1)}
      >
        Siguiente
      </button>
    </nav>
  )
}

/** Esqueleto de lista mientras llegan los datos. */
export function CargandoLista({ filas = 4, etiqueta }: { filas?: number; etiqueta: string }) {
  return (
    <div className="adm-cargando" role="status" aria-label={etiqueta} data-testid="cargando-lista">
      {Array.from({ length: filas }, (_, i) => (
        <span key={i} className="adm-skeleton adm-cargando-fila" aria-hidden />
      ))}
    </div>
  )
}

/** Mensaje de error del servidor dentro de un formulario. */
export function ErrorFormulario({ mensaje }: { mensaje: string | null }): ReactNode {
  if (!mensaje) return null
  return (
    <p className="adm-campo-error adm-form-error" role="alert" data-testid="error-formulario">
      No se pudo guardar: {mensaje}
    </p>
  )
}
