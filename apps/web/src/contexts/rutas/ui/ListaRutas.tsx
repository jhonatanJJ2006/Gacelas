import { estiloEscalon } from '../../../shared/lib/movimiento'
import { EsqueletoLista } from '../../../shared/ui/Esqueletos'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ID_USUARIO, type CategoriaRuta, type Ruta } from '../../../mocks/data'
import { Unidades, decimal } from '../../../shared/lib/geo'
import { useEsEscritorio } from '../../../shared/lib/useEsEscritorio'
import { CifraTexto } from '../../../shared/ui/Animaciones'
import { Hoja } from '../../../shared/ui/Hoja'
import { MapaRutas } from '../../../shared/ui/MapaEditable'
import { MiniMapa, PerfilElevacion, Rotulo } from '../../../shared/ui/Visual'
import { useSeguridadDeRutas, textoNivelSeguridad, type SeguridadRuta } from '../../../app/datosApp'
import { ritmoHistorico } from '../../../app/inicio/PanelesInicio'
import { useActividad } from '../../actividad/api'
import { useIdentidad } from '../../identidad/api'
import { useRutas } from '../application/estado'
import type { CorredorRuta } from '../domain/puertos'
import { ExplorarRutas } from './ExplorarRutas'
import { ChipDificultad, InsigniaOficial, PortadaRuta } from './PortadaRuta'
import { filtrarRutas, PESTANAS_RUTAS, type PestanaRutas } from '../domain/filtros'
import {
  aplicarFiltros,
  CATEGORIAS_RUTA,
  ETIQUETAS_RUTA,
  type FiltroDistancia,
  FILTROS_DISTANCIA,
  FILTROS_INICIALES,
  fotoPortada,
  ordenarPorCercania,
} from '../domain/rutas'

export { InsigniaOficial } from './PortadaRuta'

const ORDENES = [
  'Recomendadas',
  'Más seguras',
  'Más cortas',
  'Más largas',
  'Menos desnivel',
] as const
type Orden = (typeof ORDENES)[number]

const PESO_NIVEL: Record<string, number> = { bajo: 0, medio: 1, alto: 2 }

/** Ordena la lista visible; "Más seguras" usa el nivel real y los reportes de 7 dias. */
export function ordenarRutas(rutas: Ruta[], orden: Orden, seg: Map<string, SeguridadRuta> | null) {
  const copia = [...rutas]
  if (orden === 'Más cortas') return copia.sort((a, b) => a.distanciaKm - b.distanciaKm)
  if (orden === 'Más largas') return copia.sort((a, b) => b.distanciaKm - a.distanciaKm)
  if (orden === 'Menos desnivel') return copia.sort((a, b) => a.elevacionM - b.elevacionM)
  if (orden === 'Más seguras' && seg)
    return copia.sort((a, b) => {
      const x = seg.get(a.id)
      const y = seg.get(b.id)
      return (
        (PESO_NIVEL[x?.nivel ?? 'medio'] ?? 1) - (PESO_NIVEL[y?.nivel ?? 'medio'] ?? 1) ||
        (x?.reportes7d ?? 0) - (y?.reportes7d ?? 0)
      )
    })
  return copia
}

function ChipSeguridad({ s }: { s: SeguridadRuta | undefined }) {
  if (!s) return null
  const color =
    s.nivel === 'bajo' ? 'text-c2-menta' : s.nivel === 'alto' ? 'text-rosa' : 'text-alerta'
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11.5px] font-semibold ${color}`}
      title={`${textoNivelSeguridad(s.nivel)} a esta hora. ${s.reportes7d} reportes de corredores en 7 días.`}
      data-testid="seguridad-ruta"
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
        shield
      </span>
      {s.puntaje != null ? `${s.puntaje}/100` : textoNivelSeguridad(s.nivel)}
    </span>
  )
}

export function ListaRutas() {
  const [pestana, setPestana] = useState<PestanaRutas>('Explorar')
  const [consulta, setConsulta] = useState('')
  const guardadas = useRutas((s) => s.rutasGuardadas)
  const alternar = useRutas((s) => s.alternarRutaGuardada)
  const elegirRutaActiva = useRutas((s) => s.elegirRutaActiva)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const todas = useRutas((s) => s.rutas)
  const rutasCercanas = useRutas((s) => s.rutasCercanas)
  const [filtros, setFiltros] = useState(FILTROS_INICIALES)
  const [verMapa, setVerMapa] = useState(false)
  const [orden, setOrden] = useState<Orden>('Recomendadas')
  /** En movil, dificultad, distancia y etiquetas van plegadas tras el boton Filtros. */
  const [masFiltros, setMasFiltros] = useState(false)
  /** Ruta que la camara del mapa muestra entera (marcador o boton "Ver en el mapa"). */
  const [enMapa, setEnMapa] = useState<string | null>(null)
  const zonaMapa = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const sociales = useRutas((s) => s.rutasSociales)
  const cargando = useRutas((s) => s.cargandoRutas)
  const [cerca, setCerca] = useState<Record<string, number> | null>(null)
  const [buscandoCerca, setBuscandoCerca] = useState(false)
  const escritorio = useEsEscritorio()
  const filtrosActivos =
    (filtros.dificultad !== 'Todas' ? 1 : 0) +
    (filtros.distancia !== 'Todas' ? 1 : 0) +
    (filtros.etiqueta ? 1 : 0)
  // Explorar sin busqueda ni filtros abre con la portada y las secciones con fotos.
  const conPortada =
    pestana === 'Explorar' && !consulta.trim() && filtrosActivos === 0 && !filtros.categoria
  const seguridad = useSeguridadDeRutas()
  const filtradas = aplicarFiltros(
    filtrarRutas(todas, pestana, guardadas, ID_USUARIO, consulta),
    filtros
  )
  const rutas = cerca
    ? ordenarPorCercania(filtradas, cerca)
    : ordenarRutas(filtradas, orden, seguridad)
  const [abierta, setAbierta] = useState<string | null>(null)
  const rutaAbierta = todas.find((r) => r.id === abierta) ?? null
  const rutasMapa = useMemo(
    () =>
      rutas
        .filter((r) => (r.puntos?.length ?? 0) > 0)
        .map((r) => ({
          id: r.id,
          nombre: r.nombre,
          salida: r.puntos![0],
          camino: r.puntos,
          detalle: `${Unidades.texto(r.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)} · +${r.elevacionM} m · ${r.dificultad}`,
        })),
    [rutas, m]
  )
  const abrirRuta = useCallback((id: string) => navigate(`/rutas/${id}`), [navigate])
  const verEnMapa = (id: string) => {
    setEnMapa(id)
    zonaMapa.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const oficiales = todas.filter((r) => r.oficial).length
  const zonaLista = useRef<HTMLDivElement>(null)
  const elegirCategoria = (c: CategoriaRuta) => {
    setFiltros({ ...filtros, categoria: c })
    zonaLista.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const alternarCerca = () => {
    if (cerca) return setCerca(null)
    if (!navigator.geolocation) return
    setBuscandoCerca(true)
    navigator.geolocation.getCurrentPosition(
      (p) =>
        void rutasCercanas(p.coords.latitude, p.coords.longitude)
          .then(setCerca)
          .finally(() => setBuscandoCerca(false)),
      () => setBuscandoCerca(false),
      { maximumAge: 60_000, timeout: 10_000 }
    )
  }
  const correr = (r: Ruta) => {
    elegirRutaActiva(r.id)
    navigate(`/rutas/buscar?ruta=${r.id}`)
  }
  // Linea de datos extra, igual que Android: valoracion, me gusta, distancia a ti y autor.
  const extras = (r: Ruta) =>
    [
      r.valoracion != null ? `${decimal(r.valoracion)} de 5 (${r.resenas ?? 0})` : null,
      (r.meGusta ?? 0) > 0 ? `${r.meGusta} me gusta` : null,
      cerca?.[r.id] != null
        ? `a ${Unidades.texto(cerca[r.id], m, 1)} ${Unidades.etiquetaDistancia(m)}`
        : null,
      r.autorNombre ? `por ${r.autorNombre}` : null,
    ].filter((x): x is string => x != null)
  const porCategoria = (k: string | null) =>
    k ? todas.filter((r) => r.categoria === k).length : todas.length
  const opcion = () => 'pastilla-c2 opcion-filtro'

  return (
    <div className="flex flex-col w-full px-4 lg:px-8 lg:max-w-[1440px] lg:mx-auto pb-space-3xl lg:pb-10">
      <div className="pt-[calc(env(safe-area-inset-top)+16px)] lg:pt-0 pb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="titular-c2 text-[32px] lg:text-[30px] leading-none text-text-primary">
            Rutas
          </h1>
          <p className="text-[11.5px] text-c2-muted mt-2">
            Loja · {todas.length} rutas para correr
            <span className="hidden lg:inline">
              {' '}
              · {oficiales} oficiales · {todas.length - oficiales} de la comunidad
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setVerMapa((v) => !v)}
            aria-pressed={verMapa}
            data-testid="ver-mapa-rutas"
            aria-label={verMapa ? 'Ver lista' : 'Ver mapa'}
            className="h-10 w-10 lg:w-auto lg:px-3 rounded-full lg:rounded-md bg-c2-card border border-text-primary/10 text-text-primary flex items-center justify-center gap-2 text-[13px]"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
              {verMapa ? 'list' : 'map'}
            </span>
            <span className="hidden lg:inline">{verMapa ? 'Lista' : 'Mapa'}</span>
          </button>
          <Link
            to="/rutas/buscar"
            aria-label="Planificar ruta"
            className="hidden lg:flex h-10 w-10 lg:w-auto lg:px-3 rounded-md bg-c2-card border border-c2-linea text-text-primary flex items-center justify-center gap-2 text-[13px]"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
              directions
            </span>
            <span className="hidden lg:inline">Planificar</span>
          </Link>
          {sociales && (
            <Link
              to="/rutas/crear"
              aria-label="Dibujar ruta"
              className="h-10 w-10 lg:w-auto lg:px-4 rounded-full lg:rounded-md bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white flex items-center justify-center gap-2 text-[13px] font-bold"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
                add
              </span>
              <span className="hidden lg:inline">Crear ruta</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex gap-2 mb-3">
        <div className="relative flex-1 min-w-0">
          <label htmlFor="buscar-rutas" className="sr-only">
            Buscar
          </label>
          <input
            id="buscar-rutas"
            type="search"
            aria-label="Buscar rutas"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            placeholder="Ruta, parque o barrio"
            className="w-full h-11 pl-10 pr-3 text-[13.5px] bg-c2-card border border-text-primary/10 rounded-[14px] lg:rounded-md text-text-primary placeholder:text-c2-muted focus:outline-none focus:border-c2-morado"
          />
          <span
            aria-hidden="true"
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-c2-muted text-[20px]"
          >
            search
          </span>
        </div>
        {!escritorio && (
          <button
            type="button"
            onClick={() => setMasFiltros((v) => !v)}
            aria-expanded={masFiltros}
            data-testid="boton-filtros"
            className="h-11 shrink-0 px-3 rounded-[14px] border border-c2-violeta/40 bg-c2-card text-text-primary inline-flex items-center gap-1.5 text-[13px] font-bold"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
              tune
            </span>
            Filtros
            {filtrosActivos > 0 && (
              <span className="ml-0.5 w-[18px] h-[18px] rounded-full bg-c2-morado text-white text-[10px] flex items-center justify-center">
                {filtrosActivos}
              </span>
            )}
          </button>
        )}
        <label
          className={`${masFiltros ? 'flex' : 'hidden lg:flex'} h-11 shrink-0 rounded-md bg-c2-card border border-c2-linea items-center gap-1 pl-3 pr-1 text-[12.5px] text-c2-muted`}
        >
          <span className="hidden sm:inline">Ordenar:</span>
          <select
            aria-label="Ordenar rutas"
            value={orden}
            onChange={(e) => setOrden(e.target.value as Orden)}
            className="bg-transparent text-text-primary font-semibold text-[12.5px] outline-none pr-1 max-w-[132px]"
          >
            {ORDENES.map((o) => (
              <option key={o} value={o} className="bg-c2-card">
                {o}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!escritorio && (
        <div
          className="fade-bordes-x -mx-4 px-4 mb-4 flex gap-1.5 overflow-x-auto no-scrollbar"
          role="group"
          aria-label="Filtros rápidos"
        >
          <button
            type="button"
            onClick={alternarCerca}
            aria-pressed={!!cerca}
            className={`h-[30px] shrink-0 px-[11px] rounded-full border text-[12px] font-semibold inline-flex items-center gap-1 ${cerca ? 'bg-c2-morado/80 border-c2-violeta text-white' : 'bg-c2-card border-c2-violeta/60 text-text-primary'}`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
              near_me
            </span>
            {buscandoCerca ? 'Buscando…' : 'Cerca de mí'}
          </button>
          {CATEGORIAS_RUTA.map(([k, v]) => (
            <button
              type="button"
              key={k}
              aria-pressed={filtros.categoria === k}
              onClick={() =>
                setFiltros({ ...filtros, categoria: filtros.categoria === k ? null : k })
              }
              className={`h-[30px] shrink-0 px-[11px] rounded-full border text-[12px] font-semibold ${filtros.categoria === k ? 'bg-c2-morado/80 border-c2-violeta text-white' : 'bg-c2-card border-text-primary/10 text-text-primary'}`}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      {conPortada && !cargando && (
        <ExplorarRutas
          rutas={todas}
          m={m}
          cerca={cerca}
          seguridad={seguridad}
          onVer={setAbierta}
          onCorrer={correr}
          onCategoria={elegirCategoria}
          onCerca={alternarCerca}
          buscandoCerca={buscandoCerca}
        />
      )}

      <div className="flex items-center justify-between gap-3 mb-4">
        <div
          className="flex gap-1 p-1 rounded-md bg-c2-card border border-c2-linea overflow-x-auto no-scrollbar"
          role="tablist"
        >
          {PESTANAS_RUTAS.map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={tab === pestana}
              onClick={() => setPestana(tab)}
              className={`h-8 px-3 rounded text-[13px] font-semibold whitespace-nowrap ${
                tab === pestana
                  ? 'bg-c2-s2 text-text-primary'
                  : 'text-c2-muted hover:text-text-primary'
              }`}
            >
              {tab === 'Guardadas' ? `Guardadas (${guardadas.length})` : tab}
            </button>
          ))}
        </div>
        <span className="hidden lg:block text-[11.5px] text-c2-muted">
          Datos de rutas: OpenStreetMap y comunidad Runcity
        </span>
      </div>

      <div ref={zonaLista} className="scroll-mt-20">
        {conPortada && !cargando && (
          <h2 className="titular-c2 text-[20px] leading-none text-text-primary mb-3">
            Todas las rutas
          </h2>
        )}
      </div>

      <div className="lg:grid lg:gap-5 lg:items-start lg:grid-cols-[210px_minmax(0,1fr)]">
        <aside
          aria-label="Filtros de rutas"
          className="lg:panel-c2 lg:bg-c2-card lg:border lg:border-c2-linea lg:p-4 lg:sticky lg:top-[84px] space-y-2 lg:space-y-4 mb-3 lg:mb-0"
        >
          <div className={escritorio ? '' : 'hidden'}>
            <Rotulo className="hidden lg:block mb-2">Tipo</Rotulo>
            <div
              className="fade-bordes-x flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0"
              role="group"
              aria-label="Categoría"
              data-testid="filtro-categoria"
            >
              <button
                aria-pressed={!filtros.categoria}
                onClick={() => setFiltros({ ...filtros, categoria: null })}
                className={opcion()}
              >
                Todas
                <span className="hidden lg:inline text-[11px] text-c2-muted">
                  {porCategoria(null)}
                </span>
              </button>
              {CATEGORIAS_RUTA.map(([k, v]) => (
                <button
                  key={k}
                  aria-pressed={filtros.categoria === k}
                  onClick={() =>
                    setFiltros({ ...filtros, categoria: filtros.categoria === k ? null : k })
                  }
                  className={opcion()}
                >
                  {v}
                  <span className="hidden lg:inline text-[11px] text-c2-muted">
                    {porCategoria(k)}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className={masFiltros ? '' : 'hidden lg:block'} data-testid="filtros-extra">
            <Rotulo className="hidden lg:block mb-2">Dificultad y cercanía</Rotulo>
            <div
              className="fade-bordes-x flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0"
              aria-label="Filtros de dificultad"
              role="group"
            >
              <button
                onClick={alternarCerca}
                aria-pressed={!!cerca}
                data-testid="rutas-cerca"
                className={opcion()}
              >
                {buscandoCerca ? 'Buscando…' : 'Cerca de mí'}
              </button>
              {(['Todas', 'Fácil', 'Moderado', 'Difícil'] as const).map((d) => (
                <button
                  key={d}
                  aria-pressed={filtros.dificultad === d}
                  onClick={() => setFiltros({ ...filtros, dificultad: d })}
                  className={opcion()}
                >
                  {d === 'Todas' ? 'Toda dificultad' : d}
                </button>
              ))}
            </div>
          </div>
          <div className={masFiltros ? '' : 'hidden lg:block'}>
            <Rotulo className="hidden lg:block mb-2">Distancia y etiquetas</Rotulo>
            <div
              className="fade-bordes-x flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0"
              role="group"
              aria-label="Distancia y tipo"
            >
              {FILTROS_DISTANCIA.map((d: FiltroDistancia) => (
                <button
                  key={d}
                  aria-pressed={filtros.distancia === d}
                  onClick={() => setFiltros({ ...filtros, distancia: d })}
                  className={opcion()}
                >
                  {d === 'Todas' ? 'Toda distancia' : d}
                </button>
              ))}
              {Object.entries(ETIQUETAS_RUTA).map(([k, v]) => (
                <button
                  key={k}
                  aria-pressed={filtros.etiqueta === k}
                  onClick={() =>
                    setFiltros({ ...filtros, etiqueta: filtros.etiqueta === k ? null : k })
                  }
                  className={opcion()}
                >
                  #{v}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="pb-3" data-testid="encabezado-lista-rutas">
            <h2 className="sr-only">Rutas locales de Loja</h2>
            <p className="text-[12px] text-c2-muted">
              {rutas.length} {rutas.length === 1 ? 'sendero coincide' : 'senderos coinciden'}
              {cerca ? ', los más cercanos a ti primero' : ''}
            </p>
          </div>

          {verMapa && (
            <div className="pb-4" ref={zonaMapa}>
              <MapaRutas
                className="h-[420px] lg:h-[520px] rounded-[10px] border border-c2-linea overflow-hidden"
                onAbrir={abrirRuta}
                elegida={enMapa}
                onElegir={(id) => {
                  setEnMapa(id)
                }}
                rutas={rutasMapa}
              />
              {/* Portadas para elegir la ruta en el mapa sin bajar a la lista. */}
              <div
                className="fade-bordes-x mt-3 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1"
                data-testid="carrusel-mapa"
              >
                {rutas
                  .filter((r) => (r.puntos?.length ?? 0) > 0)
                  .slice(0, 20)
                  .map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setEnMapa(r.id)}
                      aria-pressed={enMapa === r.id}
                      aria-label={`Mostrar ${r.nombre} en el mapa`}
                      className={`snap-start shrink-0 w-[220px] text-left rounded-xl overflow-hidden border-2 ${
                        enMapa === r.id ? 'border-c2-violeta' : 'border-transparent'
                      }`}
                    >
                      <PortadaRuta ruta={r} className="h-[120px]">
                        <span className="absolute left-2.5 top-2.5">
                          <ChipDificultad d={r.dificultad} />
                        </span>
                        {fotoPortada(r) && (r.fotos?.length ?? 0) > 1 && (
                          <span className="absolute right-2.5 top-2.5 h-[22px] px-2 rounded-full bg-black/60 text-white text-[10.5px] font-semibold inline-flex items-center">
                            {r.fotos!.length} fotos
                          </span>
                        )}
                        <span className="absolute inset-x-2.5 bottom-2 block">
                          <span className="block text-[13px] font-bold text-white truncate">
                            {r.nombre}
                          </span>
                          <span className="block text-[11px] text-white/80">
                            {`${Unidades.texto(r.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)} · +${r.elevacionM} m`}
                          </span>
                        </span>
                      </PortadaRuta>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {cargando && <EsqueletoLista filas={4} conImagen testId="cargando-rutas" />}
          {!cargando && rutas.length === 0 && (
            <p
              className="panel-c2 bg-c2-card border border-c2-linea p-4 text-[14px] text-c2-muted"
              data-testid="rutas-vacio"
            >
              {pestana === 'Guardadas'
                ? 'Aún no guardas rutas. Toca el marcador de una ruta para guardarla.'
                : pestana === 'Mis Rutas'
                  ? 'Todavía no creaste rutas.'
                  : 'No hay rutas que coincidan con la búsqueda.'}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2" data-testid="lista-rutas">
            {!cargando &&
              rutas.map((ruta, indice) => {
                const guardada = guardadas.includes(ruta.id)
                const activa = abierta === ruta.id
                const categoria = CATEGORIAS_RUTA.find(([k]) => k === ruta.categoria)?.[1]
                const fotos = ruta.fotos?.length ?? 0
                return (
                  <article
                    key={ruta.id}
                    style={estiloEscalon(indice)}
                    className={`mov-escalon panel-c2 relative overflow-hidden border transition-colors ${
                      activa
                        ? 'fondo-acento !border-c2-morado/60'
                        : 'bg-c2-card border-c2-linea hover:border-c2-morado/40'
                    }`}
                  >
                    <Link
                      to={`/rutas/${ruta.id}`}
                      data-testid="abrir-ruta"
                      onClick={(e) => {
                        // Clic normal: vista previa. Ctrl, Cmd o clic central: pagina completa.
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                        e.preventDefault()
                        setAbierta(ruta.id)
                      }}
                      className="block"
                      aria-label={`Abrir ${ruta.nombre}`}
                    >
                      <PortadaRuta ruta={ruta} className="h-[150px] sm:h-[164px]">
                        <span className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 pr-12">
                          <ChipDificultad d={ruta.dificultad} />
                          {categoria && (
                            <span className="h-[22px] px-2 rounded-full bg-black/60 text-white text-[10.5px] font-semibold inline-flex items-center backdrop-blur-sm">
                              {categoria}
                            </span>
                          )}
                        </span>
                        {fotos > 1 && (
                          <span className="absolute right-3 bottom-3 h-[22px] px-2 rounded-full bg-black/60 text-white text-[10.5px] font-semibold inline-flex items-center gap-1 backdrop-blur-sm">
                            <span
                              aria-hidden="true"
                              className="material-symbols-outlined text-[13px]"
                            >
                              photo_library
                            </span>
                            {fotos} fotos
                          </span>
                        )}
                        <span className="absolute left-3 bottom-3 right-24 block">
                          <span className="flex items-baseline gap-2.5">
                            <span className="cifra-c2 text-[20px] text-white">
                              {`${Unidades.texto(ruta.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)}`}
                            </span>
                            <span className="cifra-c2 text-[16px] text-white/80">{`+${ruta.elevacionM} m`}</span>
                          </span>
                        </span>
                      </PortadaRuta>
                      <span className="flex flex-col gap-1 p-3 pt-2.5">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h2 className="titulo-panel !text-[17px] min-w-0">{ruta.nombre}</h2>
                          {ruta.oficial && <InsigniaOficial />}
                        </span>
                        {extras(ruta).length > 0 ? (
                          <span
                            className="text-[11.5px] font-semibold text-c2-muted truncate"
                            data-testid="ruta-extra"
                          >
                            {extras(ruta).join('  ·  ')}
                          </span>
                        ) : (
                          <span className="text-[12px] text-c2-muted line-clamp-1">
                            {ruta.descripcion}
                          </span>
                        )}
                        <span
                          className="flex flex-wrap items-center gap-x-3 gap-y-1"
                          data-testid="metricas-ruta"
                        >
                          <ChipSeguridad s={seguridad?.get(ruta.id)} />
                          <span className="flex-1 min-w-[120px] max-w-[260px]">
                            <PerfilElevacion alturas={ruta.perfilElevacion} alto={20} />
                          </span>
                        </span>
                      </span>
                    </Link>
                    {verMapa && (ruta.puntos?.length ?? 0) > 0 && (
                      <button
                        onClick={() => verEnMapa(ruta.id)}
                        aria-label={`Ver ${ruta.nombre} en el mapa`}
                        aria-pressed={enMapa === ruta.id}
                        data-testid="ver-en-mapa"
                        className="absolute bottom-2.5 right-2.5 h-8 px-3 rounded-md border border-c2-morado/50 text-c2-violeta hover:text-white hover:bg-c2-morado/30 text-[12px] font-semibold inline-flex items-center gap-1"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                          my_location
                        </span>
                        Ver en el mapa
                      </button>
                    )}
                    <button
                      onClick={() => void alternar(ruta.id)}
                      aria-label={
                        guardada ? `Quitar ${ruta.nombre} de guardadas` : `Guardar ${ruta.nombre}`
                      }
                      aria-pressed={guardada}
                      className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:text-c2-violeta"
                    >
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined text-[20px]"
                        style={{ fontVariationSettings: guardada ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        bookmark
                      </span>
                    </button>
                  </article>
                )
              })}
          </div>
        </div>

        <Hoja
          abierta={!!rutaAbierta}
          onCerrar={() => setAbierta(null)}
          titulo={rutaAbierta?.nombre ?? 'Ruta'}
          ocultarTitulo
          testId="modal-ruta"
        >
          {rutaAbierta && (
            <PanelRuta
              ruta={rutaAbierta}
              m={m}
              seg={seguridad?.get(rutaAbierta.id)}
              guardada={guardadas.includes(rutaAbierta.id)}
              onGuardar={() => void alternar(rutaAbierta.id)}
              onCorrer={() => correr(rutaAbierta)}
            />
          )}
        </Hoja>
      </div>
    </div>
  )
}

/** Iniciales para las burbujas de corredores (no hay fotos de perfil en la consulta). */
const iniciales = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

/** Vista previa de una ruta: galeria de fotos con mini mapa, cifras, perfil y quien la corrio. */
function PanelRuta({
  ruta,
  m,
  seg,
  guardada,
  onGuardar,
  onCorrer,
}: {
  ruta: Ruta
  m: boolean
  seg: SeguridadRuta | undefined
  guardada: boolean
  onGuardar: () => void
  onCorrer: () => void
}) {
  const carreras = useActividad((s) => s.carreras)
  const explorar = useRutas((s) => s.explorar)
  const ritmo = ritmoHistorico(carreras)
  const minutos = Math.round((ruta.distanciaKm * (ritmo ?? 390)) / 60)
  const [fotos, setFotos] = useState<string[]>(ruta.fotos ?? [])
  const [corredores, setCorredores] = useState<{ lista: CorredorRuta[]; total: number }>({
    lista: [],
    total: 0,
  })
  const [fotoActual, setFotoActual] = useState(0)
  useEffect(() => {
    let vivo = true
    const repo = explorar()
    setFotos(ruta.fotos ?? [])
    setFotoActual(0)
    void repo
      ?.fotos(ruta.id)
      .then((f) => vivo && f.length > 0 && setFotos(f.map((x) => x.url)))
      .catch(() => undefined)
    void repo
      ?.corredores(ruta.id)
      .then((c) => vivo && setCorredores(c))
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [ruta.id, ruta.fotos, explorar])
  const resumen = [
    ruta.valoracion != null
      ? `${decimal(ruta.valoracion)} de 5 · ${ruta.resenas ?? 0} reseñas`
      : null,
    fotos.length > 0 ? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}` : null,
  ].filter((x): x is string => x != null)
  return (
    <div data-testid="panel-ruta-elegida" className="pt-2">
      {fotos.length > 0 ? (
        <div className="relative mov-escalon" data-testid="galeria-ruta">
          <div
            className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory h-[240px] sm:h-[280px]"
            onScroll={(e) => {
              const el = e.currentTarget
              setFotoActual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
            }}
          >
            {fotos.map((url, i) => (
              <img
                key={url}
                src={url}
                alt={`Foto ${i + 1} de ${ruta.nombre}`}
                loading={i === 0 ? 'eager' : 'lazy'}
                className="snap-center shrink-0 w-full h-full object-cover"
              />
            ))}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,0)_55%,rgba(5,8,15,0.75)_100%)]"
          />
          {fotos.length > 1 && (
            <span className="absolute left-3 bottom-3 h-[24px] px-2.5 rounded-full bg-black/60 text-white text-[11px] font-semibold inline-flex items-center backdrop-blur-sm">
              {Math.min(fotoActual, fotos.length - 1) + 1} / {fotos.length} fotos
            </span>
          )}
          {(ruta.puntos?.length ?? 0) > 1 && (
            <span className="absolute right-3 bottom-3 w-[112px] h-[80px] rounded-lg overflow-hidden border border-white/20 shadow-lg">
              <MiniMapa
                puntos={ruta.puntos}
                ancho={112}
                alto={80}
                grosor={2.5}
                className="w-full h-full"
                etiqueta={`Mapa de ${ruta.nombre}`}
              />
            </span>
          )}
        </div>
      ) : (
        <MiniMapa
          puntos={ruta.puntos}
          ancho={560}
          alto={240}
          grosor={4}
          className="mov-escalon mapa-c2 w-full h-[220px] sm:h-[240px]"
          etiqueta={`Mapa de ${ruta.nombre}`}
        />
      )}
      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="titulo-panel !text-[24px]" aria-hidden="true">
            {ruta.nombre}
          </p>
          <ChipSeguridad s={seg} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ChipDificultad d={ruta.dificultad} />
          {ruta.oficial && <InsigniaOficial />}
          {resumen.length > 0 && (
            <span className="text-[12px] text-c2-muted" data-testid="resumen-ruta">
              {resumen.join(' · ')}
            </span>
          )}
        </div>
        <p className="mt-1 text-[12.5px] text-c2-muted line-clamp-3">{ruta.descripcion}</p>
        <div className="grid grid-cols-3 gap-2 mt-4">
          {[
            [Unidades.texto(ruta.distanciaKm, m, 1), Unidades.etiquetaDistancia(m)],
            [`+${ruta.elevacionM}`, 'm desnivel'],
            [`${minutos}`, ritmo ? 'min a tu ritmo' : 'min a 6:30/km'],
          ].map(([v, u], i) => (
            <div
              key={u}
              style={estiloEscalon(i + 1)}
              className="mov-escalon rounded-lg bg-c2-s2 border border-c2-violeta/15 px-2 py-2.5 text-center"
            >
              <CifraTexto texto={v} className="block cifra-c2 text-[22px] text-text-primary" />
              <span className="block text-[10px] text-c2-muted">{u}</span>
            </div>
          ))}
        </div>
        {(ruta.perfilElevacion?.length ?? 0) > 1 && (
          <div className="mt-4">
            <Rotulo className="mb-2">Perfil de elevación</Rotulo>
            <PerfilElevacion alturas={ruta.perfilElevacion} alto={56} />
          </div>
        )}
        {corredores.total > 0 && (
          <div className="mt-4" data-testid="corredores-ruta">
            <Rotulo className="mb-2">La corrieron</Rotulo>
            <div className="flex items-center gap-3">
              <span className="flex -space-x-2">
                {corredores.lista.slice(0, 5).map((c) => (
                  <span
                    key={c.usuarioId}
                    title={c.nombre}
                    className="w-8 h-8 rounded-full border-2 border-c2-card bg-c2-morado/40 text-white text-[11px] font-bold grid place-items-center"
                  >
                    {iniciales(c.nombre)}
                  </span>
                ))}
              </span>
              <span className="text-[12.5px] text-text-primary font-semibold">
                {corredores.total} {corredores.total === 1 ? 'corredor' : 'corredores'}
              </span>
            </div>
          </div>
        )}
        {seg && (
          <p className="mt-3 text-[11.5px] text-c2-muted">
            {seg.reportes7d} {seg.reportes7d === 1 ? 'reporte' : 'reportes'} de corredores en 7 días
            y {seg.reportes30d} en 30 días cerca del trazado.
          </p>
        )}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onCorrer}
            className="panel-c2 flex-1 h-11 bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-on-primary text-[13.5px] font-bold hover:brightness-110"
          >
            Correr esta ruta
          </button>
          <button
            type="button"
            onClick={onGuardar}
            aria-pressed={guardada}
            className="h-11 px-4 rounded-md border border-c2-linea text-text-primary text-[13px] hover:border-c2-morado"
          >
            {guardada ? 'Guardada' : 'Guardar'}
          </button>
        </div>
        <Link
          to={`/rutas/${ruta.id}`}
          className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-c2-violeta"
        >
          Ver detalle, reseñas y seguridad
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
            arrow_forward
          </span>
        </Link>
      </div>
    </div>
  )
}
