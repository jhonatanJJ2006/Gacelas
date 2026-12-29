import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ritmoHistorico } from '../../../app/inicio/PanelesInicio'
import { MapaEditable } from '../../../shared/ui/MapaEditable'
import { MiniMapa } from '../../../shared/ui/Visual'
import { decimal } from '../../../shared/lib/geo'
import type { Dificultad } from '../../../mocks/data'
import { useActividad } from '../../actividad/api'
import { useIdentidad } from '../../identidad/api'
import { useRutas } from '../application/estado'
import {
  agregarPunto,
  borrar,
  cerrarVuelta,
  deshacer,
  dificultadSugerida,
  idaYVuelta,
  marcasKm,
  minutosARitmo,
  rehacer,
  reemplazar,
  trazoVacio,
} from '../domain/dibujo'
import { desnivelPositivo, perfilElevacion } from '../domain/elevacion'
import { ETIQUETAS_RUTA, longitudKm, type Coordenada } from '../domain/rutas'

const BOTON_PRINCIPAL =
  'flex-1 h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 active:scale-[0.98] text-white flex items-center justify-center gap-2 text-[16px] font-semibold shadow-[0_8px_22px_rgba(168,85,247,0.45)] transition disabled:opacity-50 disabled:shadow-none'
const BOTON_REDONDO =
  'w-11 h-11 rounded-full bg-c2-card/95 border border-white/15 backdrop-blur flex items-center justify-center text-white disabled:text-white/30'
const CHIP =
  'h-9 px-3.5 rounded-full bg-c2-s2 border border-white/10 text-[13px] font-semibold text-white flex items-center gap-1.5'
const CAMPO =
  'w-full h-[50px] px-4 rounded-2xl bg-[#1e2536] border border-white/10 text-text-primary placeholder-c2-muted text-[15px]'
const ETIQUETA = 'block mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-c2-muted'
const DIFICULTADES: { valor: Dificultad; nombre: string; color: string }[] = [
  { valor: 'Fácil', nombre: 'Fácil', color: 'border-c2-menta bg-c2-menta/15' },
  { valor: 'Moderado', nombre: 'Moderada', color: 'border-amber-400 bg-amber-400/15' },
  { valor: 'Difícil', nombre: 'Difícil', color: 'border-rose-400 bg-rose-400/15' },
]

/** Perfil de altura pequeño del trazo. */
function PerfilMini({ alturas, className = '' }: { alturas: number[]; className?: string }) {
  if (alturas.length < 2) return <div className={`h-10 border-b border-white/10 ${className}`} />
  const lo = Math.min(...alturas)
  const hi = Math.max(...alturas)
  const pts = alturas
    .map(
      (a, i) => `${(i / (alturas.length - 1)) * 100},${40 - ((a - lo) / Math.max(1, hi - lo)) * 36}`
    )
    .join(' ')
  return (
    <svg
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className={`h-10 w-full ${className}`}
      aria-hidden="true"
      data-testid="perfil-dibujo"
    >
      <polygon points={`0,40 ${pts} 100,40`} fill="rgb(56 189 248 / 0.18)" />
      <polyline
        points={pts}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Cifra({
  etiqueta,
  valor,
  color = 'text-white',
  testId,
}: {
  etiqueta: string
  valor: string
  color?: string
  testId?: string
}) {
  return (
    <div>
      <span className="block text-[10px] font-bold uppercase tracking-wider text-c2-muted">
        {etiqueta}
      </span>
      <span className={`block cifra-c2 text-[26px] leading-tight ${color}`} data-testid={testId}>
        {valor}
      </span>
    </div>
  )
}

/**
 * Dibujar ruta (igual en Android): mapa a pantalla completa con distancia, subida y tiempo en vivo,
 * marcas por km, deshacer y rehacer, cerrar la vuelta; después los detalles y publicar.
 */
export function DibujarRuta() {
  const navigate = useNavigate()
  const sesion = useIdentidad((s) => s.sesion)
  const sociales = useRutas((s) => s.rutasSociales)
  const publicarRuta = useRutas((s) => s.publicarRuta)
  const carreras = useActividad((s) => s.carreras)
  const ritmo = ritmoHistorico(carreras)
  const [paso, setPaso] = useState<1 | 2>(1)
  const [trazo, setTrazo] = useState(trazoVacio)
  const [alturas, setAlturas] = useState<number[]>([])
  const [centro, setCentro] = useState<Coordenada | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [conDescripcion, setConDescripcion] = useState(false)
  const [dificultad, setDificultad] = useState<Dificultad | null>(null)
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const puntos = trazo.puntos
  const km = longitudKm(puntos)
  const subida = desnivelPositivo(alturas)
  const marcas = useMemo(() => marcasKm(puntos), [puntos])
  const elegida = dificultad ?? dificultadSugerida(km, subida)
  const minutos = minutosARitmo(km, ritmo)

  // Alturas del trazo con una espera corta, para no pedirlas en cada toque.
  useEffect(() => {
    if (puntos.length < 2) {
      setAlturas([])
      return
    }
    let vivo = true
    const t = setTimeout(() => {
      void perfilElevacion(puntos)
        .then((a) => {
          if (vivo) setAlturas(a)
        })
        .catch(() => undefined)
    }, 900)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [puntos])

  const empezarAqui = () => {
    if (!navigator.geolocation) return setError('Este dispositivo no da tu ubicación')
    setBuscando(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) }
        setTrazo((t) => agregarPunto(t, p))
        setCentro(p)
        setBuscando(false)
        setError(null)
      },
      () => {
        setBuscando(false)
        setError('No pudimos leer tu ubicación. Toca el mapa en la salida.')
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    )
  }

  const siguiente = () => {
    if (puntos.length < 2) return setError('Toca el mapa al menos dos veces para trazar la ruta')
    setError(null)
    setPaso(2)
  }

  const publicar = async () => {
    if (nombre.trim().length < 3) return setError('Ponle un nombre de al menos 3 letras')
    setGuardando(true)
    setError(null)
    try {
      const perfil = alturas.length ? alturas : await perfilElevacion(puntos).catch(() => [])
      const r = await publicarRuta({
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        dificultad: elegida,
        etiquetas,
        puntos,
        elevacionM: desnivelPositivo(perfil),
        perfilElevacion: perfil,
        origen: 'dibujada',
      })
      navigate(`/rutas/${r.id}`, { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo publicar')
      setGuardando(false)
    }
  }

  if (!sesion || !sociales)
    return (
      <main className="w-full min-h-screen bg-c2-bg p-6">
        <button
          onClick={() => navigate(-1)}
          aria-label="Volver"
          className="w-11 h-11 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-white"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
        <h1 className="mt-6 font-display italic uppercase text-[24px] leading-none text-white">
          Dibujar ruta
        </h1>
        <p className="mt-3 text-text-secondary">Inicia sesión para dibujar y publicar rutas.</p>
      </main>
    )

  const cabecera = (titulo: string) => (
    <header className="absolute top-0 inset-x-0 z-10 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-6 bg-gradient-to-b from-[#080b14]/95 to-transparent">
      <div className="flex items-center gap-3">
        <button
          onClick={() => (paso === 2 ? setPaso(1) : navigate(-1))}
          aria-label={paso === 2 ? 'Volver al mapa' : 'Cerrar'}
          className="w-[42px] h-[42px] rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white"
        >
          <span className="material-symbols-outlined">{paso === 2 ? 'arrow_back' : 'close'}</span>
        </button>
        <h1 className="flex-1 font-display italic uppercase text-[24px] leading-none text-white">
          {titulo}
        </h1>
        <span className="text-[12px] text-c2-muted" data-testid="paso-dibujo">
          Paso {paso} de 2
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-1.5" aria-hidden="true">
        <span className="h-1 rounded-full bg-c2-violeta" />
        <span className={`h-1 rounded-full ${paso === 2 ? 'bg-c2-violeta' : 'bg-white/15'}`} />
      </div>
    </header>
  )

  if (paso === 2)
    return (
      <main className="relative w-full min-h-screen bg-c2-bg pb-32 lg:max-w-xl lg:mx-auto">
        {cabecera('Tu ruta')}
        <div className="px-4 pt-[120px] space-y-5">
          <section className="rounded-[22px] bg-c2-card border border-white/10 p-2">
            <div className="relative h-[150px] rounded-2xl overflow-hidden mapa-c2">
              <MiniMapa
                puntos={puntos}
                ancho={340}
                alto={150}
                grosor={4}
                className="w-full h-full"
                etiqueta="Mapa de tu ruta"
              />
              <button
                type="button"
                onClick={() => setPaso(1)}
                className="absolute top-2.5 left-2.5 h-7 px-3 rounded-full bg-black/60 border border-white/20 text-[12px] font-semibold text-white"
              >
                Cambiar trazo
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 px-3 pt-3">
              <Cifra etiqueta="Distancia" valor={`${decimal(km, 2)} km`} testId="km-dibujados" />
              <Cifra etiqueta="Subida" valor={`+${subida} m`} color="text-c2-cielo" />
              <Cifra etiqueta="A tu ritmo" valor={`≈ ${minutos} min`} color="text-c2-menta" />
            </div>
            <PerfilMini alturas={alturas} className="px-3 pb-2" />
          </section>
          <label className="block">
            <span className={ETIQUETA}>Nombre</span>
            <input
              aria-label="Nombre de la ruta"
              value={nombre}
              maxLength={80}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Vuelta Jipiro y Zamora"
              className={CAMPO}
            />
          </label>
          <div>
            <span className={ETIQUETA}>Dificultad</span>
            <div role="radiogroup" aria-label="Dificultad" className="grid grid-cols-3 gap-2">
              {DIFICULTADES.map((d) => (
                <button
                  key={d.valor}
                  type="button"
                  role="radio"
                  aria-checked={elegida === d.valor}
                  onClick={() => setDificultad(d.valor)}
                  className={`h-[46px] rounded-2xl border text-[14px] font-semibold text-white ${
                    elegida === d.valor ? d.color : 'border-white/10 bg-c2-s2'
                  }`}
                >
                  {d.nombre}
                </button>
              ))}
            </div>
            {dificultad == null && (
              <p
                className="mt-2 flex items-center gap-1.5 rounded-xl bg-c2-menta/10 px-3 py-2 text-[12px] font-semibold text-c2-menta"
                data-testid="dificultad-sugerida"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  check
                </span>
                Sugerida por {decimal(km, 1)} km y {subida} m de subida. Puedes cambiarla.
              </p>
            )}
          </div>
          <div>
            <span className={ETIQUETA}>Cómo es</span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Etiquetas">
              {Object.entries(ETIQUETAS_RUTA).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={etiquetas.includes(k)}
                  onClick={() =>
                    setEtiquetas((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))
                  }
                  className={`h-8 px-3.5 rounded-full border text-[13px] font-semibold text-white ${
                    etiquetas.includes(k)
                      ? 'bg-c2-violeta/20 border-c2-violeta'
                      : 'bg-c2-s2 border-white/10'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          {conDescripcion ? (
            <label className="block">
              <span className={ETIQUETA}>Descripción (opcional)</span>
              <textarea
                aria-label="Descripción"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                rows={3}
                placeholder="Por dónde pasa, si hay agua, buen horario…"
                className={`${CAMPO} h-auto py-3`}
              />
            </label>
          ) : (
            <button
              type="button"
              onClick={() => setConDescripcion(true)}
              className="text-[13px] font-semibold text-c2-violeta"
            >
              Descripción (opcional) · Añadir
            </button>
          )}
        </div>
        <footer className="fixed bottom-0 inset-x-0 z-20 bg-c2-bg/95 backdrop-blur border-t border-white/10 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
          <div className="max-w-xl mx-auto">
            {error && (
              <p role="alert" className="mb-2 text-[13px] text-peligro-texto">
                {error}
              </p>
            )}
            <div className="flex">
              <button
                type="button"
                onClick={() => void publicar()}
                disabled={guardando}
                data-testid="publicar-dibujada"
                className={BOTON_PRINCIPAL}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  check_circle
                </span>
                {guardando ? 'Publicando…' : 'Publicar ruta'}
              </button>
            </div>
          </div>
        </footer>
      </main>
    )

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-c2-bg">
      <MapaEditable
        puntos={puntos}
        marcasKm={marcas}
        centro={centro}
        onTocar={(p) => {
          setTrazo((t) => agregarPunto(t, p))
          setError(null)
        }}
        className="absolute inset-0 w-full h-full"
      />
      {cabecera('Dibujar ruta')}
      <p className="absolute z-10 top-[112px] left-4 h-[30px] px-3 rounded-full bg-black/70 border border-white/20 text-[12px] font-semibold text-white flex items-center gap-2 pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-c2-violeta" aria-hidden="true" />
        <span data-testid="aviso-dibujo">
          {puntos.length === 0
            ? 'Toca el mapa donde empieza tu ruta'
            : `${puntos.length} ${puntos.length === 1 ? 'punto' : 'puntos'} · toca para seguir`}
        </span>
      </p>
      <div className="absolute z-10 right-4 top-[180px] flex flex-col gap-2">
        <button
          type="button"
          aria-label="Deshacer"
          disabled={!trazo.atras.length}
          onClick={() => setTrazo(deshacer)}
          className={BOTON_REDONDO}
        >
          <span className="material-symbols-outlined">undo</span>
        </button>
        <button
          type="button"
          aria-label="Rehacer"
          disabled={!trazo.adelante.length}
          onClick={() => setTrazo(rehacer)}
          className={BOTON_REDONDO}
        >
          <span className="material-symbols-outlined">redo</span>
        </button>
        <button
          type="button"
          aria-label="Borrar trazo"
          disabled={!puntos.length}
          onClick={() => setTrazo(borrar)}
          className={BOTON_REDONDO}
        >
          <span className="material-symbols-outlined">delete</span>
        </button>
        <button
          type="button"
          aria-label="Mi ubicación"
          onClick={() =>
            navigator.geolocation?.getCurrentPosition((pos) =>
              setCentro({ lat: pos.coords.latitude, lng: pos.coords.longitude })
            )
          }
          className={`${BOTON_REDONDO} mt-3`}
        >
          <span className="material-symbols-outlined">my_location</span>
        </button>
      </div>
      <section
        className="absolute z-10 bottom-0 inset-x-0 rounded-t-[28px] bg-c2-bg/[0.98] border-t border-white/10 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] lg:max-w-md lg:left-6 lg:bottom-6 lg:rounded-[28px] lg:border"
        data-testid="hoja-dibujo"
      >
        <span className="mx-auto block w-9 h-1 rounded-full bg-white/20" aria-hidden="true" />
        {puntos.length < 2 ? (
          <div className="pt-4 space-y-3">
            <h2 className="font-display italic uppercase text-[28px] leading-none text-white">
              ¿Dónde empieza?
            </h2>
            <p className="text-[13px] text-c2-muted">
              Toca el mapa en la salida y luego cada giro, en orden. La distancia y la subida se
              calculan mientras trazas.
            </p>
            <button
              type="button"
              onClick={empezarAqui}
              disabled={buscando || puntos.length > 0}
              data-testid="empezar-aqui"
              className="w-full flex items-center gap-3 rounded-[20px] bg-c2-s2 border border-white/10 px-4 py-3 text-left disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-c2-cielo" aria-hidden="true">
                my_location
              </span>
              <span>
                <span className="block text-[14px] font-bold text-white">
                  {buscando ? 'Buscando tu ubicación…' : 'Empezar donde estoy'}
                </span>
                <span className="block text-[11.5px] text-c2-muted">
                  Pone la salida en tu ubicación
                </span>
              </span>
            </button>
          </div>
        ) : (
          <div className="pt-3 space-y-3">
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-c2-muted">
                  Distancia
                </span>
                <span className="flex items-baseline gap-1">
                  <span
                    className="cifra-c2 text-[56px] leading-none text-white"
                    data-testid="km-dibujados"
                  >
                    {decimal(km, 2)}
                  </span>
                  <span className="text-[14px] font-semibold text-c2-muted">km</span>
                </span>
              </div>
              <div className="space-y-1.5">
                <Cifra etiqueta="Subida" valor={`+${subida} m`} color="text-c2-cielo" />
                <Cifra
                  etiqueta={ritmo ? 'A tu ritmo' : 'A 6:00 /km'}
                  valor={`≈ ${minutos} min`}
                  color="text-c2-menta"
                  testId="minutos-dibujo"
                />
              </div>
            </div>
            <PerfilMini alturas={alturas} />
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setTrazo((t) => reemplazar(t, cerrarVuelta(t.puntos)))}
                className={CHIP}
              >
                <span
                  className="material-symbols-outlined text-[18px] text-c2-menta"
                  aria-hidden="true"
                >
                  replay
                </span>
                Volver a la salida
              </button>
              <button
                type="button"
                onClick={() => setTrazo((t) => reemplazar(t, idaYVuelta(t.puntos)))}
                className={CHIP}
              >
                <span
                  className="material-symbols-outlined text-[18px] text-c2-menta"
                  aria-hidden="true"
                >
                  sync_alt
                </span>
                Ida y vuelta
              </button>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 text-[13px] text-peligro-texto">
            {error}
          </p>
        )}
        <div className="flex mt-3">
          <button
            type="button"
            onClick={siguiente}
            data-testid="siguiente-dibujo"
            className={BOTON_PRINCIPAL}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
            Siguiente: detalles
          </button>
        </div>
      </section>
    </main>
  )
}
