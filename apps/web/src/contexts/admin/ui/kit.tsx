import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'

/* Piezas comunes del panel "Escenario". Los colores salen de los tokens de escenario.css. */

export type Tono = 'pri' | 'ok' | 'warn' | 'bad' | 'info' | 'neu'

/** Carga asincrona con estado de error simple. */
export function useCarga<T>(f: () => Promise<T>, deps: unknown[]) {
  const [datos, setDatos] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    let vivo = true
    f().then(
      (d) => vivo && setDatos(d),
      (e: Error) => vivo && setError(e.message)
    )
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n])
  const recargar = useCallback(() => setN((x) => x + 1), [])
  return { datos, error, recargar }
}

export function iniciales(nombre: string): string {
  const p = nombre.trim().split(/\s+/).filter(Boolean)
  if (p.length === 0) return '?'
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase()
}

/** "hace 6 min", "hace 3 h", "hace 2 d". Fechas invalidas devuelven cadena vacia. */
export function haceCuanto(iso: string | number, ahora = Date.now()): string {
  const ms = typeof iso === 'number' ? iso : new Date(iso).getTime()
  if (!Number.isFinite(ms)) return ''
  const min = Math.max(0, Math.round((ahora - ms) / 60_000))
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  if (min < 1440) return `hace ${Math.round(min / 60)} h`
  return `hace ${Math.round(min / 1440)} d`
}

export const entero = (n: number) => n.toLocaleString('es-EC')
/** Un decimal en es-EC (6.120,4), igual que el panel movil (FormatoAdmin.kt). */
export const decimal1 = (n: number) =>
  n.toLocaleString('es-EC', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function Chip({
  tono = 'neu',
  children,
  titulo,
}: {
  tono?: Tono
  children: ReactNode
  titulo?: string
}) {
  return (
    <span className={`adm-chip c-${tono}`} title={titulo}>
      {children}
    </span>
  )
}

export function Punto({ tono = 'neu' }: { tono?: Tono }) {
  return <span className={`adm-dot c-${tono}`} aria-hidden />
}

export function Avatar({
  nombre,
  tono = 'pri',
  tam = 36,
}: {
  nombre: string
  tono?: Tono
  tam?: number
}) {
  return (
    <span
      className={`adm-av c-${tono}`}
      style={{ width: tam, height: tam, fontSize: Math.round(tam * 0.36) }}
      aria-hidden
    >
      {iniciales(nombre)}
    </span>
  )
}

/** Flecha sutil que indica que la tarjeta lleva a otra vista. */
export function Flecha({ tam = 16 }: { tam?: number }) {
  return (
    <span className="adm-flecha" aria-hidden>
      <Icono nombre="arrow_forward" tam={tam} />
    </span>
  )
}

export function Icono({ nombre, tam = 20 }: { nombre: string; tam?: number }) {
  return (
    <span className="material-symbols-outlined" style={{ fontSize: tam }} aria-hidden>
      {nombre}
    </span>
  )
}

export function Boton({
  children,
  onClick,
  tipo = 'sec',
  chico,
  completo,
  deshabilitado,
  aria,
  testId,
}: {
  children: ReactNode
  onClick: () => void
  tipo?: 'pri' | 'sec' | 'bad' | 'ok' | 'gho'
  chico?: boolean
  completo?: boolean
  deshabilitado?: boolean
  aria?: string
  testId?: string
}) {
  return (
    <button
      type="button"
      aria-label={aria}
      data-testid={testId}
      disabled={deshabilitado}
      onClick={onClick}
      className={`adm-btn adm-b-${tipo}${chico ? ' sm' : ''}${completo ? ' full' : ''}`}
    >
      {children}
    </button>
  )
}

export function Cabecera({
  kicker,
  children,
  extra,
}: {
  kicker: string
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <header className="adm-cab">
      <div>
        <p className="adm-kicker">{kicker}</p>
        <h1 className="adm-h1">{children}</h1>
      </div>
      {extra && <div className="adm-fila adm-envuelve">{extra}</div>}
    </header>
  )
}

export function ErrorCarga({ mensaje }: { mensaje: string | null }) {
  if (!mensaje) return null
  return (
    <p
      role="alert"
      className="adm-card-el adm-pad"
      style={{ marginBottom: 16, borderColor: 'hsl(var(--peligro))' }}
    >
      No se pudo cargar: {mensaje}. Revisa que las migraciones 020 y 023 estén aplicadas.
    </p>
  )
}

/** Estado vacio o con fuente pendiente: dice que falta y por que, sin inventar cifras. */
export function Vacio({
  titulo,
  texto,
  testId,
}: {
  titulo: string
  texto?: string
  testId?: string
}) {
  return (
    <div
      data-testid={testId}
      className="adm-card-el"
      style={{ padding: 16, borderStyle: 'dashed', borderColor: 'hsl(var(--borde-fuerte))' }}
    >
      <p style={{ fontWeight: 700 }}>{titulo}</p>
      {texto && (
        <p className="adm-t3" style={{ fontSize: 13, marginTop: 4 }}>
          {texto}
        </p>
      )}
    </div>
  )
}

export interface PuntoBarra {
  etiqueta: string
  valor: number
}

/** Cifra corta para lecturas: entera si no tiene decimales, si no con un decimal. */
const cifra = (n: number) => (Number.isInteger(n) ? entero(n) : decimal1(n))

/**
 * Barras verticales por dia. Resalta la ultima barra (o el maximo) con el tono dado y, al pasar
 * el cursor o tocar una barra, muestra su fecha y su valor exacto; sin seleccion muestra el pico
 * y el promedio. Con `llenar` ocupa el alto libre de una tarjeta en columna.
 */
export function BarrasDia({
  datos,
  tono = 'pri',
  alto = 150,
  unidad = '',
  testId,
  resaltarMax = false,
  llenar = false,
}: {
  datos: PuntoBarra[]
  tono?: Tono
  alto?: number
  unidad?: string
  testId?: string
  resaltarMax?: boolean
  llenar?: boolean
}) {
  const [sel, setSel] = useState<number | null>(null)
  const max = Math.max(1, ...datos.map((d) => d.valor))
  const marca = resaltarMax ? datos.findIndex((d) => d.valor === max) : datos.length - 1
  const pico = datos.reduce((m, d, i) => (d.valor > datos[m].valor ? i : m), 0)
  const promedio = datos.length ? datos.reduce((a, d) => a + d.valor, 0) / datos.length : 0
  const cada = Math.max(1, Math.ceil(datos.length / 6))
  const elegido = sel != null ? datos[sel] : null
  return (
    <figure
      data-testid={testId}
      className={`c-${tono}`}
      style={{
        width: '100%',
        ...(llenar ? { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 } : {}),
      }}
    >
      {datos.length > 0 && (
        <div className="adm-lectura" aria-live="polite" data-testid="lectura-barras">
          {elegido ? (
            <span>
              <b>{elegido.etiqueta}</b> · {cifra(elegido.valor)}
              {unidad}
            </span>
          ) : (
            <span>
              Pico <b>{datos[pico].etiqueta}</b> · {cifra(datos[pico].valor)}
              {unidad}
            </span>
          )}
          <span>
            Promedio <b>{cifra(Math.round(promedio * 10) / 10)}</b>
            {unidad}
          </span>
        </div>
      )}
      <div
        className="adm-bars adm-bars-int"
        style={llenar ? { flex: 1, minHeight: alto } : { height: alto }}
        role="img"
        aria-label={datos.map((d) => `${d.etiqueta}: ${d.valor}${unidad}`).join(', ')}
        onMouseLeave={() => setSel(null)}
      >
        {datos.map((d, i) => (
          <i
            key={`${d.etiqueta}-${i}`}
            className={[i === marca ? 'on' : '', i === sel ? 'sel' : ''].join(' ').trim()}
            title={`${d.etiqueta}: ${d.valor}${unidad}`}
            data-testid="barra-dia"
            onMouseEnter={() => setSel(i)}
            onClick={() => setSel((s) => (s === i ? null : i))}
            style={
              {
                height: `${Math.max(d.valor > 0 ? 4 : 0, (d.valor / max) * 100)}%`,
                '--k': i,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <figcaption className="adm-t3" style={{ display: 'flex', fontSize: 11, marginTop: 6 }}>
        {datos.map((d, i) => (
          <span
            key={i}
            style={{ flex: 1, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'visible' }}
          >
            {i % cada === 0 ? d.etiqueta : ''}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

/** Mini serie de barras sin ejes, para tarjetas de cifras. */
export function MiniBarras({ valores, tono = 'pri' }: { valores: number[]; tono?: Tono }) {
  const max = Math.max(1, ...valores)
  return (
    <div className={`adm-bars c-${tono}`} style={{ height: 36, width: 96, gap: 3 }} aria-hidden>
      {valores.map((v, i) => (
        <i
          key={i}
          className={i === valores.length - 1 ? 'on' : 'soft'}
          style={{ height: `${Math.max(v > 0 ? 8 : 0, (v / max) * 100)}%`, minWidth: 2 }}
        />
      ))}
    </div>
  )
}

export function Interruptor({
  activo,
  onCambio,
  etiqueta,
}: {
  activo: boolean
  onCambio: () => void
  etiqueta: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={(e) => {
        // La fila entera del ajuste tambien cambia el valor: se evita el doble cambio.
        e.stopPropagation()
        onCambio()
      }}
      className="adm-sw"
    >
      <span />
    </button>
  )
}

/** Dialogo modal propio del panel (confirmaciones y formularios cortos). */
export function Dialogo({
  abierto,
  titulo,
  onCerrar,
  children,
  acciones,
  testId,
  ancho,
}: {
  abierto: boolean
  titulo: string
  onCerrar: () => void
  children?: ReactNode
  acciones: ReactNode
  testId?: string
  /** Ancho maximo en px (formularios); por defecto 440. */
  ancho?: number
}) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    ref.current?.focus()
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto, onCerrar])
  if (!abierto) return null
  return (
    <div className="adm-velo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        data-testid={testId}
        className="adm-dialogo"
        style={ancho ? { maxWidth: ancho } : undefined}
      >
        <h2 id={id} className="adm-h2" style={{ marginBottom: 8 }}>
          {titulo}
        </h2>
        {children}
        <div className="adm-fila" style={{ justifyContent: 'flex-end', marginTop: 20, gap: 8 }}>
          {acciones}
        </div>
      </div>
    </div>
  )
}

/** Panel lateral. En escritorio ocupa 420 px; por debajo de 1024 px, la pantalla. */
export function PanelLateral({
  abierto,
  titulo,
  onCerrar,
  children,
  testId,
  anclado = false,
}: {
  abierto: boolean
  titulo: string
  onCerrar: () => void
  children: ReactNode
  testId?: string
  /** En el flujo de la pagina (la ficha de Usuarios), sin velo. */
  anclado?: boolean
}) {
  const id = useId()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!abierto || anclado) return
    ref.current?.focus()
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto, anclado, onCerrar])
  if (!abierto) return null
  const cuerpo = (
    <aside
      ref={ref}
      tabIndex={-1}
      role={anclado ? 'complementary' : 'dialog'}
      aria-modal={anclado ? undefined : true}
      aria-labelledby={id}
      data-testid={testId ?? 'panel-ficha'}
      className={anclado ? 'adm-panel adm-panel-anclado' : 'adm-panel'}
    >
      <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <h2 id={id} className="adm-h2" style={{ margin: 0 }}>
          {titulo}
        </h2>
        {!anclado && (
          <button type="button" className="adm-btn adm-b-gho sm" onClick={onCerrar}>
            Cerrar
          </button>
        )}
      </div>
      {children}
    </aside>
  )
  if (anclado) return cuerpo
  return (
    <div className="adm-panel-velo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      {cuerpo}
    </div>
  )
}

/** Confirmacion de acciones peligrosas o irreversibles. */
export function Confirmar({
  abierto,
  titulo,
  texto,
  confirmar,
  onConfirmar,
  onCerrar,
  peligro = true,
}: {
  abierto: boolean
  titulo: string
  texto: string
  confirmar: string
  onConfirmar: () => void
  onCerrar: () => void
  peligro?: boolean
}) {
  return (
    <Dialogo
      abierto={abierto}
      titulo={titulo}
      onCerrar={onCerrar}
      acciones={
        <>
          <Boton onClick={onCerrar}>Cancelar</Boton>
          <Boton tipo={peligro ? 'bad' : 'pri'} onClick={onConfirmar}>
            {confirmar}
          </Boton>
        </>
      }
    >
      <p className="adm-t2" style={{ fontSize: 14 }}>
        {texto}
      </p>
    </Dialogo>
  )
}

/** true en pantallas anchas (por defecto 1200 px): la ficha va al lado de la lista. */
export function useAncho(min = 1200) {
  const consulta = `(min-width: ${min}px)`
  const leer = () =>
    typeof window === 'undefined' || typeof window.matchMedia !== 'function'
      ? true
      : window.matchMedia(consulta).matches
  const [ancho, setAncho] = useState(leer)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const m = window.matchMedia(consulta)
    const alCambiar = () => setAncho(m.matches)
    m.addEventListener('change', alCambiar)
    return () => m.removeEventListener('change', alCambiar)
  }, [consulta])
  return ancho
}

export type EstadoImagen = 'sin' | 'cargando' | 'listo' | 'error'

/**
 * Estado de carga de una imagen: "sin" (no hay URL), "cargando" (skeleton), "listo" o "error"
 * (se vuelve al fondo de respaldo). Cubre imagenes que ya estaban en cache al montar.
 */
export function useCargaImagen(src?: string | null) {
  const [estado, setEstado] = useState<EstadoImagen>(src ? 'cargando' : 'sin')
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    setEstado(src ? 'cargando' : 'sin')
    const img = ref.current
    if (src && img?.complete) setEstado(img.naturalWidth > 0 ? 'listo' : 'error')
  }, [src])
  return {
    estado,
    ref,
    onLoad: () => setEstado('listo'),
    onError: () => setEstado('error'),
  }
}

/** Imagen con skeleton animado mientras carga y respaldo si falla. */
export function ImagenCarga({
  src,
  alt,
  respaldo,
  className,
}: {
  src?: string | null
  alt: string
  respaldo: ReactNode
  className?: string
}) {
  const c = useCargaImagen(src)
  if (!src || c.estado === 'error') return <>{respaldo}</>
  return (
    <span className={'adm-img-caja ' + (className ?? '')} data-estado={c.estado}>
      {c.estado === 'cargando' && (
        <span className="adm-skeleton" data-testid="skeleton-imagen" aria-hidden />
      )}
      <img
        ref={c.ref}
        src={src}
        alt={alt}
        loading="lazy"
        className="adm-img-carga"
        data-listo={c.estado === 'listo'}
        onLoad={c.onLoad}
        onError={c.onError}
      />
    </span>
  )
}

/** Foto de perfil real si existe; si no, las iniciales. */
export function FotoAvatar({
  nombre,
  url,
  tam = 36,
  tono = 'pri',
}: {
  nombre: string
  url?: string | null
  tam?: number
  tono?: Tono
}) {
  const [fallo, setFallo] = useState(false)
  if (url && !fallo)
    return (
      <img
        src={url}
        alt=""
        className="adm-foto-av"
        style={{ width: tam, height: tam }}
        loading="lazy"
        onError={() => setFallo(true)}
      />
    )
  return <Avatar nombre={nombre} tono={tono} tam={tam} />
}

/** Fila de avatares superpuestos (miembros, inscritos, corredores). */
export function PilaAvatares({
  personas,
  max = 5,
  tam = 30,
}: {
  personas: { nombre: string; url?: string | null }[]
  max?: number
  tam?: number
}) {
  const extra = personas.length - max
  return (
    <span className="adm-avs" aria-hidden>
      {personas.slice(0, max).map((p, i) => (
        <FotoAvatar key={`${p.nombre}-${i}`} nombre={p.nombre} url={p.url} tam={tam} />
      ))}
      {extra > 0 && (
        <span className="adm-av c-neu" style={{ width: tam, height: tam, fontSize: 11 }}>
          +{extra}
        </span>
      )}
    </span>
  )
}

/** Bloque con titulo y accion opcional; da aire entre grupos de una pantalla. */
export function Seccion({
  titulo,
  extra,
  children,
  testId,
  className = '',
}: {
  titulo: string
  extra?: ReactNode
  children: ReactNode
  testId?: string
  className?: string
}) {
  return (
    <section className={`adm-seccion ${className}`} aria-label={titulo} data-testid={testId}>
      <div className="adm-seccion-t">
        <h2 className="adm-h2">{titulo}</h2>
        {extra}
      </div>
      {children}
    </section>
  )
}

/** Cifra de cabecera: enlace, boton (filtro) o solo lectura. Maximo cuatro por pantalla. */
export function Kpi({
  etiqueta,
  valor,
  unidad,
  nota,
  tono,
  a,
  onClick,
  activo,
  testId,
}: {
  etiqueta: string
  valor: ReactNode
  unidad?: string
  nota?: ReactNode
  tono?: Tono
  a?: string
  onClick?: () => void
  activo?: boolean
  testId?: string
}) {
  const cuerpo = (
    <>
      <span className="adm-fila" style={{ justifyContent: 'space-between' }}>
        <span className="adm-lbl">{etiqueta}</span>
        {(a || onClick) && <Flecha tam={14} />}
      </span>
      <span
        className={`adm-num adm-kpi-num${tono ? ` c-${tono}` : ''}`}
        style={tono ? { color: 'hsl(var(--tt))' } : undefined}
      >
        {valor}
        {unidad && <small className="adm-t2 adm-kpi-u">{unidad}</small>}
      </span>
      {nota && <span className="adm-t3 adm-kpi-nota">{nota}</span>}
    </>
  )
  if (a)
    return (
      <Link
        to={a}
        className="adm-kpi adm-clic"
        aria-current={activo ? 'page' : undefined}
        data-testid={testId}
      >
        {cuerpo}
      </Link>
    )
  if (onClick)
    return (
      <button
        type="button"
        className="adm-kpi adm-clic"
        aria-pressed={activo}
        onClick={onClick}
        data-testid={testId}
      >
        {cuerpo}
      </button>
    )
  return (
    <div className="adm-kpi" data-testid={testId}>
      {cuerpo}
    </div>
  )
}

/** Sub-pestanas de un dominio (cada una con su URL). */
export function SubNav({
  items,
  activo,
  etiqueta,
}: {
  items: { id: string; etiqueta: string; a: string; cuenta?: number | null }[]
  activo: string
  etiqueta: string
}) {
  return (
    <div
      className="inline-flex max-w-full overflow-x-auto gap-1 p-1 rounded-full bg-c2-card border border-c2-linea/60 [scrollbar-width:none]"
      role="tablist"
      aria-label={etiqueta}
    >
      {items.map((it) => {
        const sel = it.id === activo
        return (
          <Link
            key={it.id}
            to={it.a}
            role="tab"
            aria-selected={sel}
            data-testid={`subnav-${it.id}`}
            className={`shrink-0 inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-bold no-underline transition-colors ${
              sel
                ? 'bg-c2-morado/25 border border-c2-morado/60 text-text-primary'
                : 'border border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {it.etiqueta}
            {it.cuenta != null && (
              <span className="text-[11px] text-c2-muted">{entero(it.cuenta)}</span>
            )}
          </Link>
        )
      })}
    </div>
  )
}
