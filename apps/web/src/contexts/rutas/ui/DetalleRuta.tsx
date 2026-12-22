import { estiloEscalon } from '../../../shared/lib/movimiento'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { enlaceRuta, type DatosCompartir } from '../../../shared/lib/compartir'
import { Unidades, decimal } from '../../../shared/lib/geo'
import { CompartirDialogo } from '../../../shared/ui/CompartirDialogo'
import { MapaGoogle } from '../../../shared/ui/MapaGoogle'
import { TrazadoRuta } from '../../../shared/ui/TrazadoRuta'
import { useRacha } from '../../actividad'
import { aPuntosGps, useActividad } from '../../actividad/api'
import { useIdentidad } from '../../identidad/api'
import { TarjetaSeguridad } from '../../seguridad'
import { subirVistaPrevia } from '../api'
import { useRutas } from '../application/estado'
import type { CorredorRuta, FotoRuta, ResenaRuta } from '../domain/puertos'
import { CATEGORIAS_RUTA, ETIQUETAS_RUTA } from '../domain/rutas'
import { Estrellas, SelectorEstrellas } from './Estrellas'
import { InsigniaOficial } from './ListaRutas'
import { PerfilElevacion } from './PerfilElevacion'

export function DetalleRuta() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const ruta = useRutas((s) => s.rutas.find((r) => r.id === id))
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const sesion = useIdentidad((s) => s.sesion)
  const sociales = useRutas((s) => s.rutasSociales)
  const meGusta = useRutas((s) => s.rutasMeGusta.includes(id))
  const alternarMeGusta = useRutas((s) => s.alternarMeGustaRuta)
  const guardada = useRutas((s) => s.rutasGuardadas.includes(id))
  const alternarGuardada = useRutas((s) => s.alternarRutaGuardada)
  const resenasRuta = useRutas((s) => s.resenasRuta)
  const resenarRuta = useRutas((s) => s.resenarRuta)
  const [resenas, setResenas] = useState<ResenaRuta[]>([])
  const [estrellas, setEstrellas] = useState(0)
  const [comentario, setComentario] = useState('')
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const explorar = useRutas((s) => s.explorar)
  const elegirRutaActiva = useRutas((s) => s.elegirRutaActiva)
  const [fotos, setFotos] = useState<FotoRuta[]>([])
  const [corredores, setCorredores] = useState<{ lista: CorredorRuta[]; total: number }>({
    lista: [],
    total: 0,
  })
  const [subiendo, setSubiendo] = useState(false)
  const [compartiendo, setCompartiendo] = useState(false)
  const rachaDias = useRacha().diaria
  const carreras = useActividad((s) => s.carreras)
  const ritmoObjetivo = useIdentidad((s) => s.ajustes.ritmoObjetivoSeg)
  const [escribiendo, setEscribiendo] = useState(false)
  const [foto, setFoto] = useState(0)

  useEffect(() => {
    if (!sociales) return
    void resenasRuta(id).then(setResenas)
    void explorar()?.fotos(id).then(setFotos)
    void explorar()?.corredores(id).then(setCorredores)
  }, [id, sociales, resenasRuta, explorar])

  const subirFoto = async (archivo: File | undefined) => {
    const repo = explorar()
    if (!archivo || !repo) return
    setSubiendo(true)
    try {
      await repo.subirFoto(id, archivo)
      setFotos(await repo.fotos(id))
      setAviso('Foto subida')
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo subir la foto')
    } finally {
      setSubiendo(false)
    }
  }

  const datosCompartir = useMemo<DatosCompartir>(
    () => ({
      tipo: 'ruta',
      titulo: ruta?.nombre ?? 'Ruta',
      puntos: ruta?.puntos ?? [],
      distanciaKm: ruta?.distanciaKm ?? 0,
      desnivelM: ruta?.elevacionM,
      rachaDias,
      enlace: enlaceRuta(id),
    }),
    [ruta?.nombre, ruta?.puntos, ruta?.distanciaKm, ruta?.elevacionM, rachaDias, id]
  )
  const esPropia = !!ruta?.propia
  const alGenerarPost = useCallback(
    (b: Blob) => {
      if (esPropia) void subirVistaPrevia(id, b)
    },
    [esPropia, id]
  )
  if (!ruta)
    return (
      <main className="w-full min-h-screen bg-surface px-margin py-6">
        <h1 className="font-display italic uppercase text-[26px] leading-tight text-text-primary mb-2">
          Ruta no encontrada
        </h1>
        <Link to="/rutas" className="text-primary-400 underline">
          Volver a rutas
        </Link>
      </main>
    )

  const enviar = async () => {
    if (!estrellas) return setAviso('Elige de 1 a 5 estrellas')
    setEnviando(true)
    try {
      await resenarRuta(id, estrellas, comentario)
      setResenas(await resenasRuta(id))
      setComentario('')
      setAviso('¡Gracias por tu reseña!')
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo enviar la reseña')
    } finally {
      setEnviando(false)
    }
  }

  const puntos = ruta.puntos ?? []
  // Minutos a tu ritmo: media de tus ultimas 10 carreras o, sin carreras, tu ritmo objetivo.
  const recientes = [...carreras]
    .sort((x, y) => y.inicioMs - x.inicioMs)
    .slice(0, 10)
    .filter((c) => c.distanciaKm > 0.2)
  const kmRecientes = recientes.reduce((t, c) => t + c.distanciaKm, 0)
  const ritmo =
    kmRecientes > 0 ? recientes.reduce((t, c) => t + c.segundos, 0) / kmRecientes : ritmoObjetivo
  const minutos = Math.round((ritmo * ruta.distanciaKm) / 60)
  const carrerasTotales = corredores.lista.reduce((t, c) => t + c.veces, 0)
  const conFoto = fotos.length > 0
  const titulo = 'text-[11px] font-extrabold text-c2-violeta uppercase tracking-[.14em]'
  const iniciales = (n: string) =>
    n
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((x) => x[0]!.toUpperCase())
      .join('') || '?'
  return (
    <main className="w-full min-h-screen bg-c2-bg contenedor-escritorio lg:max-w-5xl pb-32">
      <div className="relative h-[300px] lg:h-[420px] lg:rounded-b-3xl overflow-hidden bg-c2-card">
        {conFoto ? (
          <>
            <img
              src={fotos[foto % fotos.length]!.url}
              alt={`Foto de ${ruta.nombre}`}
              className="w-full h-full object-cover"
              data-testid="foto-portada-ruta"
            />
            <button
              onClick={() => setFoto((i) => (i + 1) % fotos.length)}
              aria-label="Ver la siguiente foto"
              className="absolute left-4 bottom-4 h-8 px-3 rounded-full bg-black/55 backdrop-blur text-white text-[12px] font-semibold"
            >
              {(foto % fotos.length) + 1} / {fotos.length} fotos
            </button>
            <div className="absolute right-4 bottom-4 w-28 h-28 rounded-2xl overflow-hidden border border-white/15 bg-c2-bg/80 backdrop-blur">
              <TrazadoRuta puntos={aPuntosGps(puntos)} className="w-full h-full" />
            </div>
          </>
        ) : (
          <MapaGoogle
            puntos={puntos}
            zoom={14}
            className="w-full h-full"
            alternativa={<TrazadoRuta puntos={aPuntosGps(puntos)} className="w-full h-full" />}
          />
        )}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 top-0 p-4 flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            aria-label="Volver"
            className="w-11 h-11 rounded-full bg-black/45 backdrop-blur border border-white/15 flex items-center justify-center text-white"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <span className="flex-1" />
          <button
            onClick={() => setCompartiendo(true)}
            aria-label="Compartir ruta"
            data-testid="compartir-ruta"
            className="w-11 h-11 rounded-full bg-black/45 backdrop-blur border border-white/15 flex items-center justify-center text-white"
          >
            <span className="material-symbols-outlined">ios_share</span>
          </button>
          <button
            onClick={() => void alternarGuardada(id)}
            aria-pressed={guardada}
            aria-label={guardada ? 'Quitar de guardadas' : 'Guardar ruta'}
            className="w-11 h-11 rounded-full bg-black/45 backdrop-blur border border-white/15 flex items-center justify-center text-white"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontVariationSettings: guardada ? "'FILL' 1" : "'FILL' 0" }}
            >
              bookmark
            </span>
          </button>
        </div>
      </div>

      <div className="px-margin lg:px-0 pt-5 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 space-y-6 lg:space-y-0">
        <div className="space-y-5">
          <div className="space-y-2">
            <h1 className="font-display uppercase text-[30px] leading-[1.05] text-text-primary break-words">
              {ruta.nombre}
            </h1>
            <div className="flex flex-wrap items-center gap-2" data-testid="detalle-oficial">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-c2-menta/50 text-c2-menta text-[11px] font-bold uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-c2-menta" aria-hidden />
                {ruta.dificultad}
              </span>
              {ruta.oficial && <InsigniaOficial />}
              {ruta.valoracion != null && (
                <span className="text-[13px] text-text-primary" data-testid="valoracion-cabecera">
                  <span className="text-amber-300">★</span> {decimal(ruta.valoracion)} ·{' '}
                  {ruta.resenas} {ruta.resenas === 1 ? 'reseña' : 'reseñas'}
                </span>
              )}
            </div>
            {ruta.oficial && ruta.categoria && (
              <p className="text-[12px] text-c2-muted">
                {CATEGORIAS_RUTA.find(([k]) => k === ruta.categoria)?.[1]}
                {ruta.superficie ? ` · superficie ${ruta.superficie}` : ''}
              </p>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2" data-testid="cifras-ruta">
            {[
              [
                Unidades.texto(ruta.distanciaKm, m, 1),
                Unidades.etiquetaDistancia(m),
                'text-c2-violeta',
              ],
              [`+${ruta.elevacionM}`, 'm desnivel', 'text-c2-cielo'],
              [`${minutos}`, 'min a tu ritmo', 'text-text-primary'],
            ].map(([v, e, color]) => (
              <div
                key={e}
                className="rounded-[18px] bg-c2-card border border-white/[.08] py-3 text-center"
              >
                <div className={`font-display text-[30px] leading-none ${color}`}>{v}</div>
                <div className="text-[12px] text-c2-muted mt-1">{e}</div>
              </div>
            ))}
          </div>
          {ruta.descripcion && <p className="text-text-secondary">{ruta.descripcion}</p>}
          {(ruta.perfilElevacion?.length ?? 0) > 1 && (
            <section
              style={estiloEscalon(0)}
              aria-label="Subidas y bajadas"
              className="mov-escalon space-y-2"
            >
              <h2 className={titulo}>Subidas y bajadas</h2>
              <PerfilElevacion alturas={ruta.perfilElevacion!} distanciaKm={ruta.distanciaKm} />
            </section>
          )}
          <TarjetaSeguridad rutaId={id} />
          {(ruta.etiquetas?.length ?? 0) > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Etiquetas">
              {ruta.etiquetas!.map((t) => (
                <li key={t} className="px-3 py-1 rounded-full bg-c2-card text-sm text-text-primary">
                  #{ETIQUETAS_RUTA[t] ?? t}
                </li>
              ))}
            </ul>
          )}
          {ruta.fuente && (
            <p className="text-[11px] text-c2-muted" data-testid="fuente-ruta">
              Trazado: {ruta.fuente}. Datos (c) colaboradores de OpenStreetMap.
            </p>
          )}
          {ruta.autorNombre && (
            <p className="text-sm text-text-secondary">Creada por {ruta.autorNombre}</p>
          )}
        </div>

        {sociales && (
          <div className="space-y-6">
            <section
              style={estiloEscalon(1)}
              aria-labelledby="titulo-corredores"
              className="mov-escalon space-y-3"
            >
              <h2 id="titulo-corredores" className={titulo}>
                La han corrido
              </h2>
              <div className="flex items-center gap-3">
                {corredores.lista.length > 0 && (
                  <span className="flex -space-x-2" aria-hidden>
                    {corredores.lista.slice(0, 5).map((c) => (
                      <span
                        key={c.usuarioId}
                        className="w-10 h-10 rounded-full bg-c2-morado/40 border-2 border-c2-bg flex items-center justify-center text-[12px] font-bold text-text-primary"
                      >
                        {iniciales(c.nombre)}
                      </span>
                    ))}
                  </span>
                )}
                <p className="text-sm text-text-secondary" data-testid="total-corredores">
                  {corredores.total === 0 ? (
                    'Nadie la ha corrido todavía. ¡Sé el primero!'
                  ) : (
                    <>
                      <span className="block text-text-primary font-semibold">
                        {corredores.total} {corredores.total === 1 ? 'corredor' : 'corredores'}
                      </span>
                      {carrerasTotales} {carrerasTotales === 1 ? 'carrera' : 'carreras'} en total
                    </>
                  )}
                </p>
              </div>
              <ul className="space-y-1" data-testid="lista-corredores">
                {corredores.lista.map((c) => (
                  <li key={c.usuarioId} className="flex justify-between text-sm">
                    <span className="text-text-primary">{c.nombre}</span>
                    <span className="text-c2-muted">
                      {c.veces} {c.veces === 1 ? 'vez' : 'veces'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            <section
              style={estiloEscalon(2)}
              aria-labelledby="titulo-fotos"
              className="mov-escalon space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 id="titulo-fotos" className={titulo}>
                  Fotos de corredores
                </h2>
                {sesion && (
                  <label className="text-[13px] text-c2-violeta font-semibold cursor-pointer focus-within:underline">
                    {subiendo ? 'Subiendo…' : 'Añadir foto'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      data-testid="subir-foto"
                      onChange={(ev) => void subirFoto(ev.target.files?.[0])}
                    />
                  </label>
                )}
              </div>
              {fotos.length === 0 ? (
                <p className="text-sm text-c2-muted">Aún no hay fotos de esta ruta.</p>
              ) : (
                <ul className="grid grid-cols-4 gap-2" data-testid="fotos-ruta">
                  {fotos.map((f) => (
                    <li key={f.id}>
                      <a href={f.url} target="_blank" rel="noreferrer">
                        <img
                          src={f.url}
                          alt={`Foto de ${ruta.nombre}`}
                          loading="lazy"
                          className="w-full aspect-square object-cover rounded-2xl"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section
              style={estiloEscalon(3)}
              aria-labelledby="titulo-resenas"
              className="mov-escalon space-y-3"
            >
              <h2 id="titulo-resenas" className={titulo}>
                Reseñas
              </h2>
              <div className="rounded-[20px] bg-c2-card border border-white/[.08] p-4 space-y-4">
                <div className="flex items-center gap-3">
                  {ruta.valoracion != null ? (
                    <span className="flex items-center gap-3" data-testid="valoracion-ruta">
                      <span className="font-display text-[44px] leading-none text-text-primary">
                        {decimal(ruta.valoracion)}
                      </span>
                      <span>
                        <Estrellas valor={ruta.valoracion} />
                        <span className="block text-[12px] text-c2-muted">
                          {ruta.resenas} {ruta.resenas === 1 ? 'reseña' : 'reseñas'}
                        </span>
                      </span>
                    </span>
                  ) : (
                    <span className="text-sm text-c2-muted">Aún sin valoración</span>
                  )}
                  <span className="flex-1" />
                  {sesion && !escribiendo && (
                    <button
                      onClick={() => setEscribiendo(true)}
                      className="h-10 px-4 rounded-full bg-white text-black text-[13px] font-bold"
                    >
                      Escribir reseña
                    </button>
                  )}
                </div>
                {!sesion && (
                  <p className="text-sm text-c2-muted">Inicia sesión para dejar una reseña.</p>
                )}
                {sesion && escribiendo && (
                  <div className="space-y-3 pt-3 border-t border-white/[.08]">
                    <SelectorEstrellas valor={estrellas} onCambiar={setEstrellas} />
                    <label className="block">
                      <span className="sr-only">Comentario</span>
                      <textarea
                        value={comentario}
                        onChange={(e) => setComentario(e.target.value)}
                        maxLength={500}
                        rows={3}
                        placeholder="¿Qué tal la ruta? (opcional)"
                        className="w-full rounded-2xl bg-c2-s2 p-3 text-text-primary border border-white/10 placeholder-c2-muted"
                      />
                    </label>
                    <button
                      onClick={() => void enviar()}
                      disabled={enviando}
                      className="w-full h-11 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white font-semibold disabled:opacity-60"
                    >
                      {enviando ? 'Enviando…' : 'Publicar reseña'}
                    </button>
                  </div>
                )}
                <ul className="space-y-3 divide-y divide-white/[.06]" data-testid="lista-resenas">
                  {resenas.length === 0 && (
                    <li className="text-c2-muted text-sm">Aún no hay reseñas.</li>
                  )}
                  {resenas.map((r) => (
                    <li key={r.id} className="flex gap-3 pt-3 first:pt-0">
                      <span className="w-10 h-10 shrink-0 rounded-full border border-rose-400/60 text-rose-300 flex items-center justify-center text-[12px] font-bold">
                        {iniciales(r.nombre)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="font-semibold text-text-primary truncate">
                            {r.nombre}
                          </span>
                          <span
                            className="flex items-center"
                            aria-label={`${r.estrellas} de 5 estrellas`}
                          >
                            <Estrellas valor={r.estrellas} tamano={14} />
                          </span>
                        </span>
                        {r.comentario && (
                          <span className="block text-sm text-text-secondary mt-1">
                            {r.comentario}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              {aviso && (
                <p role="status" className="text-sm text-text-primary">
                  {aviso}
                </p>
              )}
            </section>
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 lg:static lg:mt-8 bg-gradient-to-t from-c2-bg via-c2-bg/95 to-transparent pt-6 pb-[calc(env(safe-area-inset-bottom)+16px)] px-margin">
        <div className="flex gap-3 max-w-5xl mx-auto">
          <button
            onClick={() => {
              elegirRutaActiva(ruta.id)
              navigate(`/rutas/buscar?ruta=${ruta.id}`)
            }}
            data-testid="correr-ruta"
            className="flex-1 h-14 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-semibold flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined">directions_run</span>
            Correr esta ruta
          </button>
          {sociales && (
            <button
              onClick={() =>
                sesion
                  ? void alternarMeGusta(id).catch((e: Error) => setAviso(e.message))
                  : setAviso('Inicia sesión para dar me gusta')
              }
              aria-pressed={meGusta}
              aria-label={meGusta ? 'Quitar me gusta' : 'Me gusta'}
              data-testid="me-gusta-ruta"
              className="h-14 px-4 rounded-full bg-c2-card border border-white/10 flex items-center gap-2 text-text-primary"
            >
              <span
                className={`material-symbols-outlined ${meGusta ? 'text-peligro-texto' : ''}`}
                style={{ fontVariationSettings: meGusta ? "'FILL' 1" : "'FILL' 0" }}
              >
                favorite
              </span>
              {ruta.meGusta ?? 0}
            </button>
          )}
        </div>
      </div>
      {compartiendo && (
        <CompartirDialogo
          datos={datosCompartir}
          onCerrar={() => setCompartiendo(false)}
          alGenerarPost={alGenerarPost}
        />
      )}
    </main>
  )
}
