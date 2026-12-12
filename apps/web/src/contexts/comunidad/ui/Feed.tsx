import { estiloEscalon } from '../../../shared/lib/movimiento'
import { Fragment, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { compartir, useAviso } from '../../../hooks'
import type { ComentarioPublicacion } from '../../../shared/kernel/comunidad'
import { nivelCorredor } from '../../../shared/kernel/nivel'
import { formatearMs, formatearRitmo, Unidades } from '../../../shared/lib/geo'
import { useAnchoMinimo, useEsEscritorio } from '../../../shared/lib/useEsEscritorio'
import { ModalC2 } from '../../../shared/ui/modales'
import { Aviso, BotonTexto, Dialogo } from '../../../shared/ui/ui'
import { listarEnVivo, suscribirLista, useActividad, type SesionEnVivo } from '../../actividad/api'
import { ProximosEventos } from '../../eventos'
import { filtrarEventos, useEventos } from '../../eventos/api'
import { useIdentidad } from '../../identidad/api'
import { yaReportada, yaReportado } from '../../moderacion/api'
import { useComunidad } from '../application/estado'
import {
  construirFeed,
  filtrarFeed,
  kmPorAutor,
  type FiltroFeed,
  type Publicacion,
} from '../domain/feed'
import { AvatarLetra, handle, InsigniaNivel, TarjetaClub } from './PostSocial'
import { AvatarAro, FilaHistorias, MediaInsta, type Historia } from './PublicacionInsta'
import { RankingSemanal } from './RankingSemanal'
import { ModalReporte } from './Social'

export function Feed() {
  const [enVivo, setEnVivo] = useState<SesionEnVivo[]>([])
  useEffect(() => {
    let vivo = true
    const cargar = () => void listarEnVivo().then((l) => vivo && setEnVivo(l))
    cargar()
    const salir = suscribirLista(cargar)
    return () => {
      vivo = false
      salir()
    }
  }, [])
  const escritorio = useEsEscritorio()
  const tresColumnas = useAnchoMinimo(1400) && escritorio
  const seguidores = useComunidad((s) => s.seguidores)
  const navigate = useNavigate()
  const sesion = useIdentidad((s) => s.sesion)
  const carreras = useActividad((s) => s.carreras)
  const remotas = useComunidad((s) => s.publicaciones)
  const siguiendo = useComunidad((s) => s.siguiendo)
  const alternarSeguir = useComunidad((s) => s.alternarSeguir)
  const [dejar, setDejar] = useState<{ id: string; nombre: string } | null>(null)
  const ajustes = useIdentidad((s) => s.ajustes)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const m = ajustes.unidadesMetricas
  const [filtro, setFiltro] = useState<FiltroFeed>('Todos')
  const [menuFiltro, setMenuFiltro] = useState(false)
  const [menuPost, setMenuPost] = useState<string | null>(null)
  const [comentando, setComentando] = useState<Publicacion | null>(null)
  const [texto, setTexto] = useState('')
  const [aviso, mostrarAviso] = useAviso()

  const feedSocial = useComunidad((s) => s.feedSocial)
  const alternarMeGustaPost = useComunidad((s) => s.alternarMeGustaPost)
  const comentarPost = useComunidad((s) => s.comentarPost)
  const comentariosPost = useComunidad((s) => s.comentariosPost)
  const suscribirFeed = useComunidad((s) => s.suscribirFeed)
  const refrescarFeed = useComunidad((s) => s.refrescarFeed)
  const [hilo, setHilo] = useState<ComentarioPublicacion[]>([])
  const alternarCompartidaPost = useComunidad((s) => s.alternarCompartidaPost)
  const subirFotosPost = useComunidad((s) => s.subirFotosPost)
  const creados = useEventos((s) => s.eventosCreados)
  const inscritos = useEventos((s) => s.inscritos)
  const alternarInscripcion = useEventos((s) => s.alternarInscripcion)
  const [fotosPara, setFotosPara] = useState<string | null>(null)
  const [reportando, setReportando] = useState<string | null>(null)
  const [reportandoComentario, setReportandoComentario] = useState<string | null>(null)

  // Feed real: se refresca al entrar y con cada cambio en la base (realtime).
  useEffect(() => {
    if (!sesion) return
    void refrescarFeed()
    return suscribirFeed()
  }, [sesion, refrescarFeed, suscribirFeed])

  const posts = filtrarFeed(
    construirFeed(carreras, sesion?.nombre ?? 'Tú', Date.now(), remotas, feedSocial),
    filtro,
    ajustes.ocultas,
    siguiendo
  )

  const kms = kmPorAutor(posts)
  const nivelDe = (p: Publicacion) =>
    nivelCorredor(p.autorKm ?? kms.get(p.propia ? 'yo' : (p.autorId ?? p.autor)) ?? 0)
  const eventoClub = feedSocial ? filtrarEventos(creados, 'Próximos', inscritos)[0] : undefined
  const repostear = (p: Publicacion) => {
    if (!p.remota) return mostrarAviso('Publica la carrera para poder compartirla')
    alternarCompartidaPost(p.id).catch(() => mostrarAviso('No se pudo compartir'))
  }
  const subirFotos = async (id: string, archivos: FileList | null) => {
    setFotosPara(null)
    if (!archivos?.length) return
    try {
      await subirFotosPost(id, Array.from(archivos))
      mostrarAviso('Fotos publicadas')
    } catch {
      mostrarAviso('No se pudieron subir las fotos')
    }
  }

  const meGustaDe = (p: Publicacion) =>
    p.remota ? Boolean(p.meGusta) : ajustes.likes.includes(p.id)
  const likesDe = (p: Publicacion) =>
    p.remota ? p.likes : p.likes + (ajustes.likes.includes(p.id) ? 1 : 0)
  const comentariosLocales = (p: Publicacion) => (p.remota ? [] : (ajustes.comentarios[p.id] ?? []))

  const alternarLike = (p: Publicacion) => {
    if (p.remota) {
      alternarMeGustaPost(p.id).catch(() => mostrarAviso('No se pudo guardar el aplauso'))
      return
    }
    void actualizar((a) => ({
      likes: a.likes.includes(p.id) ? a.likes.filter((x) => x !== p.id) : [...a.likes, p.id],
    }))
  }

  const abrirComentarios = (p: Publicacion) => {
    setComentando(p)
    setHilo([])
    if (p.remota) void comentariosPost(p.id).then(setHilo)
  }

  const enviarComentario = async (p: Publicacion | null = comentando, cuerpo = texto) => {
    if (!p || !cuerpo.trim()) return
    if (p.remota) {
      try {
        await comentarPost(p.id, cuerpo.trim())
        if (comentando?.id === p.id) setHilo(await comentariosPost(p.id))
      } catch {
        return mostrarAviso('No se pudo publicar el comentario')
      }
    } else {
      const id = p.id
      void actualizar((a) => ({
        comentarios: { ...a.comentarios, [id]: [...(a.comentarios[id] ?? []), cuerpo.trim()] },
      }))
    }
    setTexto('')
    mostrarAviso('Comentario publicado')
  }

  const compartirPost = async (p: Publicacion) => {
    const r = await compartir(
      p.titulo,
      `${p.autor} corrió ${Unidades.texto(p.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)} en ${formatearMs(p.segundos)} con Runcity.`
    )
    if (r === 'copiado') mostrarAviso('Enlace copiado')
    else if (r === 'error') mostrarAviso('No se pudo compartir')
  }

  // Historias: quien corre en vivo primero y luego los autores recientes (sin repetir).
  const historias: Historia[] = [
    ...enVivo.slice(0, 8).map((v) => ({
      id: 'vivo-' + v.id,
      nombre: v.nombre,
      vivo: true,
      onAbrir: () => navigate(`/comunidad/en-vivo/${v.id}`),
    })),
    ...posts
      .filter((p, i, l) => !p.propia && l.findIndex((x) => x.autor === p.autor) === i)
      .slice(0, 12)
      .map((p) => ({
        id: 'post-' + p.id,
        nombre: p.autor,
        foto: p.avatar,
        onAbrir: () =>
          document
            .getElementById(`post-${p.id}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      })),
  ]

  const pestanas: { id: FiltroFeed; etiqueta: string }[] = [
    { id: 'Todos', etiqueta: 'Para ti' },
    { id: 'Siguiendo', etiqueta: 'Siguiendo' },
  ]

  return (
    <div className="w-full lg:px-8 lg:max-w-[1440px] lg:mx-auto lg:grid lg:grid-cols-[minmax(0,1fr)_320px] ancho:grid-cols-[240px_minmax(0,1fr)_320px] lg:gap-6 lg:items-start">
      {tresColumnas && (
        <aside className="space-y-5 lg:sticky lg:top-[88px] lg:pt-6" aria-label="Tu comunidad">
          <section
            className="panel-c2 bg-c2-card border border-c2-linea p-4"
            data-testid="tarjeta-yo-comunidad"
          >
            <Link to="/perfil" className="flex items-center gap-3 group">
              <AvatarLetra nombre={sesion?.nombre ?? 'Tú'} />
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-text-primary truncate group-hover:text-c2-violeta">
                  {sesion?.nombre ?? 'Tú'}
                </span>
                {sesion?.username && (
                  <span className="block text-[11.5px] text-c2-muted truncate">
                    @{sesion.username}
                  </span>
                )}
              </span>
            </Link>
            <div className="mt-4 pt-3 border-t border-c2-linea grid grid-cols-3 text-center">
              {[
                [carreras.length, 'carreras'],
                [seguidores, 'seguidores'],
                [siguiendo.length, 'siguiendo'],
              ].map(([v, t]) => (
                <div key={t}>
                  <div className="cifra-c2 text-[20px] text-text-primary leading-none">{v}</div>
                  <div className="text-[10.5px] text-c2-muted mt-1">{t}</div>
                </div>
              ))}
            </div>
          </section>
          <nav
            className="panel-c2 bg-c2-card border border-c2-linea p-2"
            aria-label="Filtrar el feed"
          >
            {(
              [
                ['Todos', 'Para ti'],
                ['Siguiendo', 'Siguiendo'],
                ['Comunidad', 'Comunidad'],
                ['Mías', 'Mis publicaciones'],
              ] as [FiltroFeed, string][]
            ).map(([f, t]) => (
              <button
                key={f}
                onClick={() => setFiltro(f)}
                aria-pressed={filtro === f}
                className={`w-full h-9 px-3 rounded text-left text-[13px] font-semibold ${filtro === f ? 'bg-c2-s2 text-text-primary' : 'text-c2-muted hover:text-text-primary'}`}
              >
                {t}
              </button>
            ))}
            <div className="my-2 border-t border-c2-linea" />
            {(
              [
                ['/comunidad/clubes', 'Clubes y grupos'],
                ['/comunidad/en-vivo', enVivo.length ? `En vivo (${enVivo.length})` : 'En vivo'],
                ['/comunidad/corredores', 'Buscar corredores'],
                ['/comunidad/eventos', 'Eventos'],
              ] as [string, string][]
            ).map(([to, t]) => (
              <Link
                key={to}
                to={to}
                className="flex items-center h-9 px-3 rounded text-[13px] text-c2-muted hover:text-text-primary hover:bg-c2-s2/50"
              >
                {t}
              </Link>
            ))}
          </nav>
        </aside>
      )}
      <div className="flex flex-col w-full min-w-0 lg:max-w-[680px] lg:mx-auto">
        <div className="pt-[max(env(safe-area-inset-top),8px)] lg:pt-4">
          <div className="relative h-14 px-4 flex items-center justify-between lg:px-0">
            <span className="lg:hidden">
              <AvatarLetra nombre={sesion?.nombre ?? 'Tú'} />
            </span>
            <h1 className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 lg:flex-1 font-display italic font-black uppercase text-[22px] text-text-primary tracking-wide">
              Comunidad
            </h1>
            <button
              onClick={() => setMenuFiltro((v) => !v)}
              aria-label="Filtrar publicaciones"
              aria-expanded={menuFiltro}
              data-testid="boton-buscar-feed"
              className="w-9 h-9 rounded-full bg-c2-s2 border border-c2-linea flex items-center justify-center text-text-primary"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>
            {menuFiltro && (
              <div
                role="menu"
                className="absolute right-4 top-12 z-30 min-w-[200px] bg-c2-card border border-c2-linea rounded-xl shadow-xl overflow-hidden lg:right-0"
              >
                {(['Todos', 'Siguiendo', 'Comunidad', 'Mías'] as FiltroFeed[]).map((f) => (
                  <button
                    key={f}
                    role="menuitemradio"
                    aria-checked={filtro === f}
                    onClick={() => {
                      setFiltro(f)
                      setMenuFiltro(false)
                    }}
                    className={`block w-full text-left px-4 py-2 text-sm hover:bg-c2-s2 ${filtro === f ? 'text-c2-violeta' : 'text-text-primary'}`}
                  >
                    {f}
                  </button>
                ))}
                <div className="border-t border-c2-linea" />
                <button
                  role="menuitem"
                  onClick={() => navigate('/comunidad/corredores')}
                  className="block w-full text-left px-4 py-2 text-sm hover:bg-c2-s2 text-text-primary"
                >
                  Buscar corredores
                </button>
                <button
                  role="menuitem"
                  onClick={() => navigate('/comunidad/en-vivo')}
                  className="block w-full text-left px-4 py-2 text-sm hover:bg-c2-s2 text-text-primary"
                >
                  Corredores en vivo
                </button>
                <button
                  role="menuitem"
                  onClick={() => navigate('/comunidad/eventos')}
                  className="block w-full text-left px-4 py-2 text-sm hover:bg-c2-s2 text-text-primary"
                >
                  Eventos
                </button>
              </div>
            )}
          </div>

          <nav
            aria-label="Secciones de comunidad"
            className={`flex border-b border-c2-linea ${tresColumnas ? 'hidden' : ''}`}
          >
            {pestanas.map((t) => (
              <button
                key={t.id}
                onClick={() => setFiltro(t.id)}
                aria-current={filtro === t.id ? 'page' : undefined}
                className={`flex-1 h-11 text-[13px] font-black italic uppercase tracking-wide border-b-2 transition-colors ${
                  filtro === t.id
                    ? 'text-text-primary border-c2-violeta'
                    : 'text-c2-muted border-transparent'
                }`}
              >
                {t.etiqueta}
              </button>
            ))}
            <button
              onClick={() => navigate('/comunidad/clubes')}
              className="flex-1 h-11 text-[13px] font-black italic uppercase tracking-wide text-c2-muted border-b-2 border-transparent"
            >
              Clubes
            </button>
          </nav>

          <FilaHistorias historias={historias} />

          {enVivo.length > 0 && (
            <Link
              to="/comunidad/en-vivo"
              data-testid="banner-en-vivo"
              className="flex items-center gap-3 min-h-[44px] mx-4 mt-3 px-4 rounded-[10px] bg-c2-peligro/15 border border-c2-peligro/40 text-text-primary text-sm lg:mx-0"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-c2-peligro animate-pulse" />
              <span className="flex-1 font-semibold">
                {enVivo.length === 1
                  ? `${enVivo[0].nombre} está corriendo en vivo`
                  : `${enVivo.length} corredores en vivo ahora`}
              </span>
              <span className="material-symbols-outlined">chevron_right</span>
            </Link>
          )}

          <div
            className="px-4 pt-3 pb-3 border-b border-c2-linea lg:mt-3 lg:p-4 lg:border lg:panel-c2 lg:bg-c2-card"
            data-testid="compositor-feed"
          >
            <div className="flex items-center gap-3">
              <AvatarLetra nombre={sesion?.nombre ?? 'Tú'} />
              <button
                onClick={() => navigate('/correr')}
                className="flex-1 text-left text-[14px] text-c2-muted"
              >
                ¿Cómo te fue hoy{sesion?.nombre ? `, ${sesion.nombre.split(' ')[0]}` : ''}?
              </button>
            </div>
            <div className="mt-2 pl-12 flex items-center gap-4 text-c2-violeta [&_.material-symbols-outlined]:text-[18px]">
              <span className="material-symbols-outlined" aria-hidden="true">
                image
              </span>
              <span className="material-symbols-outlined" aria-hidden="true">
                directions_run
              </span>
              <span className="material-symbols-outlined" aria-hidden="true">
                map
              </span>
              <button
                onClick={() => navigate('/correr')}
                data-testid="boton-publicar"
                className="ml-auto h-9 px-5 text-on-primary text-[13px] font-black italic uppercase bg-gradient-to-r from-[#7b1fa2] to-c2-morado [clip-path:polygon(8px_0,100%_0,calc(100%-8px)_100%,0_100%)]"
              >
                Publicar
              </button>
            </div>
          </div>
          {filtro !== 'Todos' && filtro !== 'Siguiendo' && (
            <p className="px-4 mt-2 text-[12px] text-c2-muted lg:px-0">Filtro: {filtro}</p>
          )}
        </div>

        <div className="pb-space-3xl">
          {posts.length === 0 && (
            <p className="text-center text-text-secondary py-8">
              {filtro === 'Mías'
                ? 'Aún no tienes carreras públicas.'
                : filtro === 'Siguiendo'
                  ? 'Las carreras de quienes sigues aparecerán aquí. Busca corredores para seguir.'
                  : 'No hay publicaciones todavía.'}
            </p>
          )}
          {posts.map((post, indice) => {
            const meGusta = meGustaDe(post)
            const locales = comentariosLocales(post)
            return (
              <Fragment key={post.id}>
                {indice === 1 && eventoClub && (
                  <TarjetaClub
                    evento={eventoClub}
                    inscrito={inscritos.includes(eventoClub.id)}
                    onAlternar={() => void alternarInscripcion(eventoClub.id)}
                  />
                )}
                <article
                  style={estiloEscalon(indice)}
                  className="mov-escalon relative pb-3 border-b border-c2-linea lg:border-none lg:pb-6"
                  data-testid="publicacion"
                  id={`post-${post.id}`}
                >
                  <header className="relative flex items-center gap-2.5 px-4 py-2.5 min-w-0 lg:px-0">
                    <AvatarAro nombre={post.autor} foto={post.avatar} tam={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[14px] font-bold text-text-primary truncate">
                          {post.autor}
                        </span>
                        <InsigniaNivel nivel={nivelDe(post)} />
                      </div>
                      <span className="block text-[11.5px] text-c2-muted truncate">
                        {post.usuario ? `@${post.usuario}` : handle(post.autor)} · {post.tiempo}
                      </span>
                    </div>
                    <button
                      onClick={() => setMenuPost(menuPost === post.id ? null : post.id)}
                      aria-label="Más opciones"
                      className="w-9 h-9 -mr-1 shrink-0 flex items-center justify-center text-text-primary"
                    >
                      <span className="material-symbols-outlined text-[20px]">more_horiz</span>
                    </button>
                    {menuPost === post.id && (
                      <div
                        role="menu"
                        className="absolute right-0 top-12 mr-4 lg:mr-0 z-30 bg-c2-card border border-c2-linea rounded-xl shadow-xl overflow-hidden"
                      >
                        {post.autorId && (
                          <button
                            role="menuitem"
                            onClick={() => {
                              setMenuPost(null)
                              if (siguiendo.includes(post.autorId!))
                                setDejar({ id: post.autorId!, nombre: post.autor })
                              else void alternarSeguir(post.autorId!)
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-text-primary hover:bg-c2-s2"
                          >
                            {siguiendo.includes(post.autorId) ? 'Dejar de seguir' : 'Seguir'}
                          </button>
                        )}
                        {post.propia && post.remota && (
                          <label
                            role="menuitem"
                            className="block w-full text-left px-4 py-2 text-sm text-text-primary hover:bg-c2-s2 cursor-pointer"
                          >
                            Agregar fotos
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              multiple
                              className="sr-only"
                              aria-label="Agregar fotos"
                              onClick={() => setFotosPara(post.id)}
                              onChange={(e) => {
                                setMenuPost(null)
                                void subirFotos(fotosPara ?? post.id, e.target.files)
                              }}
                            />
                          </label>
                        )}
                        <button
                          role="menuitem"
                          onClick={() => {
                            void actualizar((a) => ({ ocultas: [...a.ocultas, post.id] }))
                            setMenuPost(null)
                            mostrarAviso('Publicación oculta')
                          }}
                          className="block w-full text-left px-4 py-2 text-sm text-text-primary hover:bg-c2-s2"
                        >
                          Ocultar publicación
                        </button>
                        {!post.propia && (
                          <button
                            role="menuitem"
                            onClick={() => {
                              setMenuPost(null)
                              if (yaReportada(post.id))
                                mostrarAviso('Ya reportaste esta publicación')
                              else setReportando(post.id)
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-c2-peligro hover:bg-c2-s2"
                          >
                            Reportar publicación
                          </button>
                        )}
                      </div>
                    )}
                  </header>
                  {(post.distanciaKm > 0 || (post.imagenes ?? []).length > 0) && (
                    <MediaInsta
                      imagenes={post.imagenes ?? []}
                      puntos={post.puntos}
                      meGusta={meGusta}
                      onMeGusta={() => alternarLike(post)}
                      superpuesto={
                        post.distanciaKm > 0 ? (
                          <div className="pi-stats" data-testid="metricas-post">
                            <span>
                              <span className="pi-stat-valor">
                                {Unidades.texto(post.distanciaKm, m, 1)}
                              </span>
                              <span className="pi-stat-etq">{Unidades.etiquetaDistancia(m)}</span>
                            </span>
                            <span>
                              <span className="pi-stat-valor">
                                {formatearRitmo(Unidades.ritmo(post.ritmoSegKm, m))}
                              </span>
                              <span className="pi-stat-etq">ritmo /{m ? 'km' : 'mi'}</span>
                            </span>
                            <span>
                              <span className="pi-stat-valor">{formatearMs(post.segundos)}</span>
                              <span className="pi-stat-etq">tiempo</span>
                            </span>
                            <span data-testid="desnivel-post">
                              <span className="pi-stat-valor">+{post.desnivelM ?? 0}</span>
                              <span className="pi-stat-etq">m desnivel</span>
                            </span>
                          </div>
                        ) : undefined
                      }
                    />
                  )}
                  <div className="px-2.5 pt-1 flex items-center [&_.material-symbols-outlined]:text-[25px] lg:px-0 lg:-ml-2">
                    <button
                      onClick={() => alternarLike(post)}
                      aria-pressed={meGusta}
                      aria-label={meGusta ? 'Quitar me gusta' : 'Me gusta'}
                      data-testid="accion-like"
                      className="pi-accion pi-accion-like"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={meGusta ? { fontVariationSettings: "'FILL' 1" } : undefined}
                      >
                        favorite
                      </span>
                    </button>
                    <button
                      onClick={() => abrirComentarios(post)}
                      aria-label="Comentar"
                      data-testid="accion-comentar"
                      className="pi-accion"
                    >
                      <span className="material-symbols-outlined">mode_comment</span>
                    </button>
                    <button
                      onClick={() => repostear(post)}
                      aria-pressed={Boolean(post.compartida)}
                      aria-label={post.compartida ? 'Dejar de compartir' : 'Compartir en mi perfil'}
                      data-testid="accion-repost"
                      className={post.compartida ? 'pi-accion !text-c2-menta' : 'pi-accion'}
                    >
                      <span className="material-symbols-outlined">repeat</span>
                      {(post.compartidos ?? 0) > 0 && (
                        <span className="text-[12px] font-bold tabular-nums">
                          {post.compartidos}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => void compartirPost(post)}
                      aria-label="Compartir"
                      className="pi-accion"
                    >
                      <span className="material-symbols-outlined">send</span>
                    </button>
                  </div>
                  <div className="px-4 lg:px-0">
                    <p className="text-[13.5px] font-bold text-text-primary">
                      {likesDe(post)} {likesDe(post) === 1 ? 'me gusta' : 'me gusta'}
                    </p>
                    <p className="mt-0.5 text-[13.5px] leading-snug text-text-primary/90">
                      <strong className="text-text-primary mr-1.5">
                        {post.usuario ?? handle(post.autor).slice(1)}
                      </strong>
                      {post.titulo}
                    </p>
                    {locales.length > 0 && (
                      <ul className="mt-1 space-y-0.5">
                        {locales.map((c, i) => (
                          <li key={i} className="text-[13px] text-text-primary/85">
                            <strong className="text-text-primary">Tú</strong> {c}
                          </li>
                        ))}
                      </ul>
                    )}
                    {post.comentarios + locales.length > 0 && (
                      <button
                        onClick={() => abrirComentarios(post)}
                        className="mt-1 text-[13px] text-c2-muted"
                      >
                        Ver{' '}
                        {post.comentarios + locales.length === 1
                          ? 'el comentario'
                          : `los ${post.comentarios + locales.length} comentarios`}
                      </button>
                    )}
                    {post.ultimoComentario && (
                      <button
                        onClick={() => abrirComentarios(post)}
                        className="block w-full text-left text-[13px] text-text-primary/85"
                        data-testid="vista-comentario"
                      >
                        <strong className="text-text-primary mr-1.5">
                          {post.ultimoComentario.autor}
                        </strong>
                        {post.ultimoComentario.texto}
                      </button>
                    )}
                  </div>
                </article>
              </Fragment>
            )
          })}
        </div>

        <Dialogo
          titulo={`Comentar: ${comentando?.titulo ?? ''}`}
          abierto={comentando != null}
          onCerrar={() => setComentando(null)}
          acciones={
            <>
              <BotonTexto onClick={() => setComentando(null)}>Cerrar</BotonTexto>
              <BotonTexto onClick={() => void enviarComentario()} disabled={!texto.trim()}>
                Publicar
              </BotonTexto>
            </>
          }
        >
          {hilo.length > 0 && (
            <ul
              className="fade-bordes-y mb-3 max-h-60 overflow-y-auto space-y-2"
              aria-label="Comentarios"
            >
              {hilo.map((c) => (
                <li key={c.id} className="text-body-sm flex items-start gap-2">
                  <span className="flex-1">
                    <strong className="text-text-primary">{c.autor}:</strong>{' '}
                    <span className="text-text-secondary">{c.texto}</span>
                  </span>
                  {sesion && c.autor !== sesion.nombre && (
                    <button
                      type="button"
                      aria-label={`Reportar comentario de ${c.autor}`}
                      onClick={() =>
                        yaReportado('comentario', c.id)
                          ? mostrarAviso('Ya reportaste este comentario')
                          : setReportandoComentario(c.id)
                      }
                      className="text-c2-muted hover:text-c2-peligro"
                    >
                      <span className="material-symbols-outlined text-[16px]">flag</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <textarea
            aria-label="Comentario"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Escribe un aplauso o comentario..."
            className="w-full px-3 py-2 bg-surface-container border border-border-subtle rounded-lg text-text-primary resize-none"
          />
        </Dialogo>
      </div>
      {escritorio && (
        <aside
          className="space-y-5 lg:sticky lg:top-[88px] lg:pt-6"
          aria-label="Resumen de la comunidad"
        >
          <RankingSemanal />
          <ProximosEventos />
        </aside>
      )}
      <ModalC2
        abierto={dejar != null}
        icono="person_remove"
        titulo="Dejar de seguir"
        texto={`Ya no verás las carreras de ${dejar?.nombre ?? ''} en tu feed de Siguiendo.`}
        primario="Dejar de seguir"
        peligro
        onPrimario={() => {
          if (dejar) void alternarSeguir(dejar.id)
          setDejar(null)
        }}
        onCerrar={() => setDejar(null)}
        secundario="Cancelar"
      />
      <ModalReporte
        tipo="comentario"
        postId={reportandoComentario}
        onCerrar={() => setReportandoComentario(null)}
        onEnviado={(ok) => {
          setReportandoComentario(null)
          mostrarAviso(ok ? 'Reporte enviado' : 'No se pudo enviar el reporte. Revisa tu conexión')
        }}
      />
      <ModalReporte
        postId={reportando}
        onCerrar={() => setReportando(null)}
        onEnviado={(ok) => {
          setReportando(null)
          mostrarAviso(
            ok
              ? 'Reporte enviado. Gracias por cuidar la comunidad'
              : 'No se pudo enviar el reporte. Revisa tu conexión'
          )
        }}
      />
      <Aviso mensaje={aviso} />
    </div>
  )
}
