import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MapaEditable } from '../../../shared/ui/MapaEditable'
import { Interruptor, MensajeError } from '../../../shared/ui/ui'
import {
  borradorDesdeClub,
  borradorVacio,
  clubes,
  DIAS_CORTOS,
  ETIQUETA_NIVEL,
  LIMITE_CREACION,
  LIMITE_DIARIO,
  urlPublica,
  type BorradorClub,
  type Club,
  type NivelGrupo,
  type TipoClub,
} from '../api'
import {
  ajustarCupoClub,
  ajustarRitmoClub,
  CUPO_INICIAL,
  errorPasoClub,
  HORAS_CLUB,
  pasosClub,
  RITMO_INICIAL,
  ritmoCorto,
  TITULO_PASO,
  type PasoClub,
} from '../domain/formularioClub'
import { Esqueleto } from '../../../shared/ui/Esqueletos'

const CAMPO =
  'w-full h-[52px] px-4 rounded-2xl bg-[#1e2536] border border-white/10 text-text-primary placeholder-c2-muted text-[15px]'
const ETIQUETA = 'block mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-c2-muted'
const BOTON_PRINCIPAL =
  'flex-1 h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 active:scale-[0.98] text-white flex items-center justify-center gap-2 text-[16px] font-semibold shadow-[0_8px_22px_rgba(168,85,247,0.45)] transition disabled:opacity-60 disabled:shadow-none'
const NIVELES = Object.keys(ETIQUETA_NIVEL) as NivelGrupo[]
const NIVEL_CORTO: Record<NivelGrupo, string> = {
  todos: 'Todos',
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
}

function Campo({
  etiqueta,
  children,
  ayuda,
}: {
  etiqueta: string
  children: ReactNode
  ayuda?: string
}) {
  return (
    <label className="block">
      <span className={ETIQUETA}>{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1.5 block text-[12px] text-c2-muted">{ayuda}</span>}
    </label>
  )
}

function Chip({
  activo,
  onClick,
  children,
  etiqueta,
  color = 'violeta',
}: {
  activo: boolean
  onClick: () => void
  children: ReactNode
  etiqueta?: string
  color?: 'violeta' | 'menta'
}) {
  const encendido =
    color === 'menta' ? 'bg-c2-menta/15 border-c2-menta' : 'bg-c2-violeta/20 border-c2-violeta'
  return (
    <button
      type="button"
      aria-pressed={activo}
      aria-label={etiqueta}
      onClick={onClick}
      className={`h-11 px-4 rounded-full border text-[14px] font-semibold text-text-primary ${
        activo ? encendido : 'bg-c2-s2 border-white/10'
      }`}
    >
      {children}
    </button>
  )
}

const iniciales = (nombre: string) =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase() || '?'

/** Tarjeta del club que se arma mientras se llena el formulario. */
function VistaPrevia({ b, conImagen = false }: { b: BorradorClub; conImagen?: boolean }) {
  const portada = conImagen ? urlPublica(b.portada) : null
  const logo = conImagen ? urlPublica(b.logo) : null
  return (
    <div
      className="relative h-[168px] rounded-[22px] overflow-hidden border border-c2-violeta/40 bg-gradient-to-br from-[#3b1d6e] via-[#241339] to-[#140c22]"
      data-testid="vista-previa-club"
    >
      {portada && (
        <img src={portada} alt="" className="absolute inset-0 w-full h-full object-cover" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <span className="absolute top-3 left-3 h-6 px-2.5 rounded-full bg-black/60 border border-white/20 text-[10px] font-bold uppercase tracking-wide text-white leading-6">
        Vista previa
      </span>
      <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3">
        {logo ? (
          <img
            src={logo}
            alt=""
            className="w-14 h-14 rounded-full object-cover ring-4 ring-black/40"
          />
        ) : (
          <span className="w-14 h-14 shrink-0 rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 ring-4 ring-black/40 flex items-center justify-center font-display italic text-[22px] text-white">
            {iniciales(b.nombre || (b.tipo === 'grupo' ? 'Tu grupo' : 'Tu comunidad'))}
          </span>
        )}
        <div className="min-w-0">
          <p className="font-display italic uppercase text-[24px] leading-none text-white truncate">
            {b.nombre.trim() || (b.tipo === 'grupo' ? 'Tu grupo' : 'Tu comunidad')}
          </p>
          {b.frase.trim() && (
            <p className="mt-1 text-[13px] text-white/85 truncate">“{b.frase.trim()}”</p>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Registrar o editar una comunidad o un grupo de running (igual en Android): quiénes son,
 * entrenamientos (solo grupos) e imagen y privacidad, con la tarjeta del club en vivo.
 */
export function FormularioClub() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [params] = useSearchParams()
  const tipoInicial: TipoClub = params.get('tipo') === 'comunidad' ? 'comunidad' : 'grupo'
  const [b, setB] = useState<BorradorClub>(() => ({
    ...borradorVacio(tipoInicial),
    comunidadId: params.get('comunidad'),
  }))
  const [todos, setTodos] = useState<Club[]>([])
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [cargado, setCargado] = useState(!id)
  const [paso, setPaso] = useState<PasoClub>('quienes')
  const [otraHora, setOtraHora] = useState(false)

  useEffect(() => {
    if (!clubes.disponible()) return
    void clubes
      .listar()
      .then((r) => setTodos(r.todos))
      .catch(() => undefined)
    if (id)
      void clubes.detalle(id).then((c) => {
        if (c) {
          setB(borradorDesdeClub(c))
          setOtraHora(!!c.hora && !HORAS_CLUB.includes(c.hora))
        }
        setCargado(true)
      })
  }, [id])

  const set = <K extends keyof BorradorClub>(k: K, v: BorradorClub[K]) =>
    setB((x) => ({ ...x, [k]: v }))
  const grupo = b.tipo === 'grupo'
  const comunidades = todos.filter((c) => c.tipo === 'comunidad' && !c.oculto)
  const pasos = pasosClub(b.tipo)
  const indice = Math.max(0, pasos.indexOf(paso))
  const ultimo = indice === pasos.length - 1

  const subir = async (k: 'logo' | 'portada', f: File | undefined) => {
    if (!f) return
    if (f.size > 5 * 1024 * 1024) return setError('La imagen debe pesar menos de 5 MB')
    try {
      set(k, await clubes.subirImagen(f, f.name))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo subir la imagen')
    }
  }

  /** Cambia de paso; al avanzar, revisa lo que hay antes. */
  const irA = (destino: PasoClub) => {
    const hasta = pasos.indexOf(destino)
    for (let i = 0; i < hasta; i++) {
      const e = errorPasoClub(pasos[i], b, todos, id)
      if (e) {
        setPaso(pasos[i])
        return setError(e)
      }
    }
    setError(null)
    setPaso(destino)
  }

  const guardar = async () => {
    const e = errorPasoClub('imagen', b, todos, id)
    if (e) return setError(e)
    setGuardando(true)
    setError(null)
    try {
      if (id) {
        await clubes.editar(id, b)
        navigate(`/comunidad/clubes/${id}`, { replace: true })
      } else {
        const c = await clubes.crear(b)
        navigate(`/comunidad/clubes/${c.id}`, { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  const titulo = id
    ? grupo
      ? 'Editar grupo'
      : 'Editar comunidad'
    : paso === 'quienes'
      ? grupo
        ? 'Registrar grupo'
        : 'Registrar comunidad'
      : TITULO_PASO[paso]
  const textoBoton = ultimo
    ? guardando
      ? 'Guardando…'
      : id
        ? 'Guardar cambios'
        : grupo
          ? 'Crear grupo'
          : 'Crear comunidad'
    : `Siguiente: ${TITULO_PASO[pasos[indice + 1]].toLowerCase()}`

  return (
    <main className="w-full min-h-screen bg-c2-bg pb-36 lg:max-w-xl lg:mx-auto">
      <header className="sticky top-0 z-10 bg-c2-bg/95 backdrop-blur px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => (indice > 0 ? setPaso(pasos[indice - 1]) : navigate(-1))}
            aria-label={indice > 0 ? 'Paso anterior' : 'Cerrar'}
            className="w-[42px] h-[42px] shrink-0 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-text-primary"
          >
            <span className="material-symbols-outlined">{indice > 0 ? 'arrow_back' : 'close'}</span>
          </button>
          <h1 className="flex-1 min-w-0 text-[22px] font-bold text-text-primary truncate">
            {titulo}
          </h1>
          <span className="text-[12px] text-c2-muted" data-testid="paso-club">
            Paso {indice + 1} de {pasos.length}
          </span>
        </div>
        <nav
          aria-label="Pasos"
          className="mt-3 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${pasos.length}, minmax(0, 1fr))` }}
        >
          {pasos.map((p, i) => (
            <button
              key={p}
              type="button"
              aria-label={TITULO_PASO[p]}
              aria-current={p === paso ? 'step' : undefined}
              onClick={() => irA(p)}
              className="h-4 flex items-center"
            >
              <span
                className={`block h-1 w-full rounded-full ${i <= indice ? 'bg-c2-violeta' : 'bg-white/15'}`}
              />
            </button>
          ))}
        </nav>
      </header>

      {!cargado ? (
        <div className="px-4 space-y-4" aria-busy="true" data-testid="cargando-formulario">
          <Esqueleto className="h-28 w-full rounded-[14px]" />
          <Esqueleto className="h-11 w-full rounded-lg" />
          <Esqueleto className="h-24 w-full rounded-lg" />
          <Esqueleto className="h-11 w-1/2 rounded-lg" />
        </div>
      ) : (
        <form
          className="px-4 pt-2 space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (ultimo) void guardar()
            else irA(pasos[indice + 1])
          }}
        >
          {paso === 'quienes' && (
            <>
              {!id && (
                <div>
                  <span className={ETIQUETA}>Qué quieres crear</span>
                  <div
                    role="radiogroup"
                    aria-label="Qué quieres registrar"
                    className="grid grid-cols-2 gap-2"
                  >
                    {(['grupo', 'comunidad'] as const).map((t) => (
                      <button
                        type="button"
                        key={t}
                        role="radio"
                        aria-checked={b.tipo === t}
                        onClick={() => set('tipo', t)}
                        className={`relative rounded-[20px] border p-4 text-left ${
                          b.tipo === t
                            ? 'border-c2-violeta bg-c2-morado/15'
                            : 'border-white/10 bg-c2-card'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-c2-violeta"
                          aria-hidden="true"
                        >
                          {t === 'grupo' ? 'bolt' : 'groups'}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 ${
                            b.tipo === t ? 'border-c2-violeta border-[6px]' : 'border-white/30'
                          }`}
                        />
                        <span className="mt-3 block font-bold text-text-primary">
                          {t === 'grupo' ? 'Grupo' : 'Comunidad'}
                        </span>
                        <span className="block text-[12px] text-c2-muted">
                          {t === 'grupo'
                            ? 'Entrenan juntos, con días, hora y lugar'
                            : 'Reúne varios grupos de una ciudad o institución'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <VistaPrevia b={b} conImagen={!!id} />
              <Campo etiqueta="Nombre">
                <input
                  aria-label="Nombre"
                  className={CAMPO}
                  value={b.nombre}
                  maxLength={60}
                  placeholder={grupo ? 'Gacelas del Jipiro' : 'Runners Loja'}
                  onChange={(e) => set('nombre', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Frase (opcional)">
                <input
                  aria-label="Frase del club"
                  className={CAMPO}
                  value={b.frase}
                  maxLength={120}
                  placeholder="Nadie se queda atrás."
                  onChange={(e) => set('frase', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Qué hacen">
                <textarea
                  aria-label="Descripción"
                  className={`${CAMPO} h-28 py-3`}
                  value={b.descripcion}
                  maxLength={500}
                  placeholder="Cuándo salen, a qué ritmo, a quién buscan"
                  onChange={(e) => set('descripcion', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Ciudad o zona">
                <input
                  aria-label="Ciudad o zona"
                  className={CAMPO}
                  value={b.ciudad}
                  maxLength={60}
                  onChange={(e) => set('ciudad', e.target.value)}
                />
              </Campo>
            </>
          )}

          {paso === 'entrenamientos' && grupo && (
            <section aria-label="Entrenamientos" className="space-y-5">
              <fieldset>
                <legend className={ETIQUETA}>Días</legend>
                <div className="grid grid-cols-7 gap-1.5">
                  {DIAS_CORTOS.map((d, i) => {
                    const n = i + 1
                    const activo = b.dias.includes(n)
                    return (
                      <button
                        type="button"
                        key={d}
                        aria-label={d}
                        aria-pressed={activo}
                        onClick={() =>
                          set('dias', activo ? b.dias.filter((x) => x !== n) : [...b.dias, n])
                        }
                        className={`aspect-square rounded-full text-[15px] font-bold ${
                          activo
                            ? 'bg-c2-violeta text-[#0b0813]'
                            : 'bg-c2-s2 border border-white/10 text-text-primary'
                        }`}
                      >
                        {d[0]}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
              <div>
                <span className={ETIQUETA}>Hora</span>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Hora rápida">
                  {HORAS_CLUB.map((h) => (
                    <Chip
                      key={h}
                      activo={b.hora === h && !otraHora}
                      onClick={() => {
                        setOtraHora(false)
                        set('hora', b.hora === h ? null : h)
                      }}
                    >
                      {h}
                    </Chip>
                  ))}
                  <Chip activo={otraHora} onClick={() => setOtraHora(!otraHora)}>
                    Otra
                  </Chip>
                </div>
                {otraHora && (
                  <input
                    aria-label="Hora"
                    type="time"
                    className={`${CAMPO} mt-2`}
                    value={b.hora ?? ''}
                    onChange={(e) => set('hora', e.target.value || null)}
                  />
                )}
              </div>
              <div>
                <span className={ETIQUETA}>Punto de encuentro</span>
                <div className="relative rounded-[22px] overflow-hidden border border-white/10">
                  <MapaEditable
                    className="h-48 bg-c2-card"
                    puntos={b.punto ? [b.punto] : []}
                    onTocar={(p) => set('punto', { lat: p.lat, lng: p.lng })}
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-2xl bg-c2-bg/95 border border-white/10 px-3 py-1.5">
                    <span
                      className="material-symbols-outlined text-c2-violeta text-[20px]"
                      aria-hidden="true"
                    >
                      location_on
                    </span>
                    <input
                      aria-label="Punto de encuentro"
                      className="flex-1 min-w-0 h-9 bg-transparent text-[14px] text-text-primary placeholder-c2-muted outline-none"
                      value={b.lugarEncuentro}
                      maxLength={120}
                      placeholder="Parque Jipiro, entrada principal"
                      onChange={(e) => set('lugarEncuentro', e.target.value)}
                    />
                    <button
                      type="button"
                      className="text-[13px] font-semibold text-c2-violeta"
                      onClick={() =>
                        navigator.geolocation?.getCurrentPosition((pos) =>
                          set('punto', { lat: pos.coords.latitude, lng: pos.coords.longitude })
                        )
                      }
                    >
                      Aquí
                    </button>
                  </div>
                </div>
                <span
                  className="mt-1.5 block text-[12px] text-c2-muted"
                  data-testid="punto-elegido"
                >
                  {b.punto
                    ? `Punto marcado: ${b.punto.lat.toFixed(4)}, ${b.punto.lng.toFixed(4)}`
                    : 'Toca el mapa para marcar el punto, o "Aquí" para usar tu ubicación'}
                </span>
              </div>
              <div>
                <span className={ETIQUETA}>Nivel</span>
                <div role="radiogroup" aria-label="Nivel" className="grid grid-cols-4 gap-1.5">
                  {NIVELES.map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={b.nivel === n}
                      onClick={() => set('nivel', n)}
                      className={`h-11 rounded-full border text-[13px] font-semibold text-text-primary ${
                        b.nivel === n
                          ? 'bg-c2-menta/15 border-c2-menta'
                          : 'bg-c2-s2 border-white/10'
                      }`}
                    >
                      {NIVEL_CORTO[n]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`${ETIQUETA} !mb-0`}>Ritmo del grupo</span>
                  <Chip
                    activo={b.ritmoSegKm == null}
                    onClick={() => set('ritmoSegKm', b.ritmoSegKm == null ? RITMO_INICIAL : null)}
                  >
                    Libre
                  </Chip>
                </div>
                {b.ritmoSegKm != null && (
                  <div className="flex items-center justify-between rounded-[20px] bg-c2-card border border-white/10 px-3 py-2">
                    <button
                      type="button"
                      aria-label="Ritmo más rápido"
                      onClick={() => set('ritmoSegKm', ajustarRitmoClub(b.ritmoSegKm!, -15))}
                      className="w-11 h-11 rounded-full bg-c2-s2 text-text-primary text-[22px]"
                    >
                      −
                    </button>
                    <span className="flex items-baseline gap-1" data-testid="ritmo-club">
                      <span className="cifra-c2 text-[34px] text-text-primary">
                        {ritmoCorto(b.ritmoSegKm)}
                      </span>
                      <span className="text-[13px] text-c2-muted">/km</span>
                    </span>
                    <button
                      type="button"
                      aria-label="Ritmo más lento"
                      onClick={() => set('ritmoSegKm', ajustarRitmoClub(b.ritmoSegKm!, 15))}
                      className="w-11 h-11 rounded-full bg-c2-s2 text-text-primary text-[22px]"
                    >
                      +
                    </button>
                  </div>
                )}
                <span className="mt-1.5 block text-[12px] text-c2-muted">
                  Los botones suben o bajan 15 s. Déjalo en Libre si el grupo no tiene un ritmo
                  fijo.
                </span>
              </div>
              <div className="rounded-[20px] bg-c2-card border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-text-primary">
                      {b.cupo != null ? `Cupo de ${b.cupo} personas` : 'Sin cupo'}
                    </p>
                    <p className="text-[12px] text-c2-muted">
                      {b.cupo != null
                        ? 'Con el cupo lleno no entra nadie más'
                        : 'Puede unirse cualquier cantidad de personas'}
                    </p>
                  </div>
                  <Interruptor
                    etiqueta="Poner cupo"
                    activo={b.cupo != null}
                    onCambiar={(v) => set('cupo', v ? CUPO_INICIAL : null)}
                  />
                </div>
                {b.cupo != null && (
                  <div className="flex items-center justify-center gap-4" data-testid="cupo-club">
                    <button
                      type="button"
                      aria-label="Menos cupo"
                      onClick={() => set('cupo', ajustarCupoClub(b.cupo!, -5))}
                      className="w-11 h-11 rounded-full bg-c2-s2 text-text-primary text-[22px]"
                    >
                      −
                    </button>
                    <span className="cifra-c2 text-[28px] text-text-primary w-16 text-center">
                      {b.cupo}
                    </span>
                    <button
                      type="button"
                      aria-label="Más cupo"
                      onClick={() => set('cupo', ajustarCupoClub(b.cupo!, 5))}
                      className="w-11 h-11 rounded-full bg-c2-s2 text-text-primary text-[22px]"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
              {comunidades.length > 0 && (
                <label className="flex items-center gap-3 rounded-[20px] bg-c2-card border border-white/10 px-4 py-3">
                  <span className="text-[14px] font-semibold text-text-primary shrink-0">
                    Parte de:
                  </span>
                  <select
                    aria-label="Comunidad"
                    className="flex-1 min-w-0 h-9 bg-transparent text-[14px] font-semibold text-c2-violeta outline-none"
                    value={b.comunidadId ?? ''}
                    onChange={(e) => set('comunidadId', e.target.value || null)}
                  >
                    <option value="">Ninguna comunidad</option>
                    {comunidades.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </section>
          )}

          {paso === 'imagen' && (
            <section aria-label="Imagen y privacidad" className="space-y-5">
              <div className="space-y-2">
                <div className="relative">
                  <VistaPrevia b={b} conImagen />
                  <label className="absolute top-3 right-3 h-8 px-3 rounded-full bg-black/60 border border-white/20 text-[12px] font-semibold text-white flex items-center cursor-pointer">
                    {b.portada ? 'Cambiar portada' : 'Poner portada'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      aria-label="Subir portada"
                      onChange={(e) => void subir('portada', e.target.files?.[0])}
                    />
                  </label>
                  <label className="absolute bottom-4 left-4 w-14 h-14 rounded-full cursor-pointer">
                    <span className="sr-only">Logo</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      aria-label="Subir logo"
                      onChange={(e) => void subir('logo', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <p className="text-[12px] text-c2-muted px-1">
                  Toca el logo o la portada para cambiarlos (hasta 5 MB).
                </p>
              </div>
              <div>
                <span className={ETIQUETA}>Quién puede entrar</span>
                <div role="radiogroup" aria-label="Quién puede entrar" className="space-y-2">
                  {[
                    {
                      valor: false,
                      titulo: 'Cualquiera',
                      detalle: 'Se unen con un toque',
                    },
                    {
                      valor: true,
                      titulo: 'Con solicitud',
                      detalle: 'Tú o un admin aprueban a cada persona',
                    },
                  ].map((o) => (
                    <button
                      key={o.titulo}
                      type="button"
                      role="radio"
                      aria-checked={b.conAprobacion === o.valor}
                      onClick={() => set('conAprobacion', o.valor)}
                      className={`w-full flex items-center gap-3 rounded-[20px] border p-4 text-left ${
                        b.conAprobacion === o.valor
                          ? 'border-c2-violeta bg-c2-morado/15'
                          : 'border-white/10 bg-c2-card'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 shrink-0 rounded-full border-2 ${
                          b.conAprobacion === o.valor
                            ? 'border-c2-violeta border-[6px]'
                            : 'border-white/30'
                        }`}
                      />
                      <span>
                        <span className="block font-bold text-text-primary">{o.titulo}</span>
                        <span className="block text-[13px] text-c2-muted">{o.detalle}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <Campo etiqueta="Enlace (opcional)">
                <input
                  aria-label="Enlace del club"
                  className={CAMPO}
                  value={b.enlace}
                  maxLength={300}
                  inputMode="url"
                  placeholder="instagram.com/tuclub o tu página web"
                  onChange={(e) => set('enlace', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Contacto (opcional)">
                <input
                  aria-label="Redes o contacto"
                  className={CAMPO}
                  value={b.contacto}
                  maxLength={200}
                  placeholder="WhatsApp o correo"
                  onChange={(e) => set('contacto', e.target.value)}
                />
              </Campo>
              <p className="text-[12px] text-c2-muted">
                {id
                  ? 'Los cambios se ven apenas los guardas.'
                  : `Puedes cambiar todo esto después desde Editar. Puedes registrar hasta ${LIMITE_CREACION.grupo} grupos y ${LIMITE_CREACION.comunidad} comunidades, y no más de ${LIMITE_DIARIO} por día. Al registrar ${grupo ? 'el grupo' : 'la comunidad'} quedas como administrador.`}
              </p>
            </section>
          )}

          <footer className="fixed bottom-0 inset-x-0 z-20 bg-c2-bg/95 backdrop-blur border-t border-white/10 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
            <div className="max-w-xl mx-auto space-y-2">
              <MensajeError mensaje={error} />
              <div className="flex">
                <button
                  type="submit"
                  disabled={guardando}
                  data-testid={ultimo ? 'guardar-club' : 'siguiente-club'}
                  className={BOTON_PRINCIPAL}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {ultimo ? 'check_circle' : 'arrow_forward'}
                  </span>
                  {textoBoton}
                </button>
              </div>
            </div>
          </footer>
        </form>
      )}
    </main>
  )
}
