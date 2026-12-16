import { useMemo, type ReactNode } from 'react'
import type { CategoriaRuta, Ruta } from '../../../mocks/data'
import { Unidades } from '../../../shared/lib/geo'
import { PerfilElevacion } from '../../../shared/ui/Visual'
import type { SeguridadRuta } from '../../../app/datosApp'
import { ritmoHistorico } from '../../../app/inicio/PanelesInicio'
import { useRutaSugerida } from '../../../app/inicio/SeccionesInicio'
import { useActividad } from '../../actividad/api'
import { CATEGORIAS_RUTA, ordenarPorCercania } from '../domain/rutas'
import { ChipDificultad, fotoPortada, PortadaRuta, TrazoVidrio } from './PortadaRuta'

/*
 * Portada de la pestana Explorar: una ruta grande para hoy y secciones con tarjetas distintas
 * (carrusel vertical, mosaicos por tipo, retos anchos y rejilla de 30 minutos) para que la
 * pantalla no sea una lista de tarjetas iguales. Debajo sigue la lista completa.
 */

/** Ritmo por defecto (6:30/km) cuando aun no hay carreras guardadas. */
const RITMO_BASE = 390

const km = (v: number, m: boolean) =>
  `${Unidades.texto(v, m, 1)} ${Unidades.etiquetaDistancia(m)}`

/** Rutas con mas desnivel o dificiles, de la mas exigente a la menos. */
export function retosDeMontana(rutas: Ruta[]) {
  return rutas
    .filter((r) => r.dificultad === 'Difícil' || r.elevacionM >= 300)
    .sort((a, b) => b.elevacionM - a.elevacionM)
}

/** Las rutas que mas se acercan a 30 minutos al ritmo dado (segundos por km). */
export function rutasDeTreintaMin(rutas: Ruta[], ritmo: number) {
  const objetivo = 30 * 60
  return [...rutas].sort(
    (a, b) => Math.abs(a.distanciaKm * ritmo - objetivo) - Math.abs(b.distanciaKm * ritmo - objetivo)
  )
}

/** Mejor valoradas primero; con empate, las que tienen fotos y mas me gusta. */
export function rutasPopulares(rutas: Ruta[]) {
  const nota = (r: Ruta) =>
    (r.valoracion ?? 0) * 10 + (r.resenas ?? 0) + (r.meGusta ?? 0) + (fotoPortada(r) ? 3 : 0)
  return [...rutas].sort((a, b) => nota(b) - nota(a))
}

function Seccion({
  titulo,
  nota,
  children,
  testId,
}: {
  titulo: string
  nota?: ReactNode
  children: ReactNode
  testId: string
}) {
  return (
    <section aria-label={titulo} data-testid={testId} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="titular-c2 text-[20px] leading-none text-text-primary">{titulo}</h2>
        {nota && <span className="text-[11.5px] text-c2-muted">{nota}</span>}
      </div>
      {children}
    </section>
  )
}

/** Fila deslizable con las tarjetas pegadas al borde de la pantalla en movil. */
function Carrusel({ children }: { children: ReactNode }) {
  return (
    <div className="fade-bordes-x -mx-4 px-4 lg:mx-0 lg:px-0 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
      {children}
    </div>
  )
}

export function ExplorarRutas({
  rutas,
  m,
  cerca,
  seguridad,
  onVer,
  onCorrer,
  onCategoria,
  onCerca,
  buscandoCerca = false,
}: {
  rutas: Ruta[]
  m: boolean
  cerca: Record<string, number> | null
  seguridad: Map<string, SeguridadRuta> | null
  /** Abre la vista previa de la ruta. */
  onVer: (id: string) => void
  onCorrer: (r: Ruta) => void
  onCategoria: (c: CategoriaRuta) => void
  /** Pide la ubicacion para ordenar el carrusel por cercania. */
  onCerca?: () => void
  buscandoCerca?: boolean
}) {
  const carreras = useActividad((s) => s.carreras)
  const sugerida = useRutaSugerida(rutas, carreras)
  const ritmo = ritmoHistorico(carreras)
  const paso = ritmo ?? RITMO_BASE
  const minutos = (r: Ruta) => Math.round((r.distanciaKm * paso) / 60)

  const portada = useMemo(() => {
    if (sugerida?.estado === 'ok') return sugerida.ruta
    return rutasPopulares(rutas.filter((r) => r.oficial))[0] ?? rutas[0] ?? null
  }, [sugerida, rutas])

  const resto = useMemo(() => rutas.filter((r) => r.id !== portada?.id), [rutas, portada])
  const cercanas = useMemo(
    () =>
      cerca
        ? ordenarPorCercania(resto, cerca).filter((r) => cerca[r.id] != null)
        : rutasPopulares(resto),
    [resto, cerca]
  ).slice(0, 8)
  const tipos = useMemo(
    () =>
      CATEGORIAS_RUTA.map(([k, v]) => {
        const deTipo = rutas.filter((r) => r.categoria === k)
        return { k, v, total: deTipo.length, ruta: deTipo.find(fotoPortada) ?? deTipo[0] }
      }).filter((t) => t.total > 0),
    [rutas]
  )
  const retos = useMemo(() => retosDeMontana(resto).slice(0, 6), [resto])
  const treinta = useMemo(() => rutasDeTreintaMin(resto, paso).slice(0, 4), [resto, paso])

  if (!portada) return null
  const seguraPortada = seguridad?.get(portada.id)?.nivel === 'bajo'

  return (
    <div className="space-y-7 mb-7" data-testid="explorar-rutas">
      {/* Portada grande: la ruta para hoy. */}
      <div className="relative">
        <button
          type="button"
          onClick={() => onVer(portada.id)}
          aria-label={`Vista previa de ${portada.nombre}`}
          className="block w-full text-left rounded-2xl overflow-hidden border border-white/10"
          data-testid="portada-hoy"
        >
          <PortadaRuta ruta={portada} className="h-[300px] sm:h-[340px] lg:h-[380px]">
            <span className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
              <span className="h-[24px] px-2.5 rounded-full bg-white text-[#0b1220] text-[11px] font-extrabold uppercase tracking-wide inline-flex items-center">
                Para hoy
              </span>
              {seguraPortada && (
                <span className="h-[24px] px-2.5 rounded-full bg-black/55 border border-c2-menta/60 text-c2-menta text-[11px] font-bold inline-flex items-center gap-1 backdrop-blur-sm">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
                    verified_user
                  </span>
                  Zona segura
                </span>
              )}
            </span>
            <TrazoVidrio ruta={portada} className="absolute right-4 top-4 w-[92px] h-[72px]" />
            <span className="absolute inset-x-4 bottom-4 pr-[112px] block">
              <ChipDificultad d={portada.dificultad} />
              <span className="mt-2 block titular-c2 text-[30px] sm:text-[36px] leading-[0.95] text-white uppercase line-clamp-2">
                {portada.nombre}
              </span>
              <span className="mt-1.5 block text-[13px] font-semibold text-white/85">
                {km(portada.distanciaKm, m)} · +{portada.elevacionM} m · {minutos(portada)} min
              </span>
            </span>
          </PortadaRuta>
        </button>
        <button
          type="button"
          onClick={() => onCorrer(portada)}
          className="absolute right-4 bottom-4 h-10 px-4 rounded-full bg-white text-[#0b1220] text-[13px] font-extrabold inline-flex items-center gap-1.5 shadow-lg hover:brightness-95"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
            directions_run
          </span>
          Correr
        </button>
      </div>

      {/* Carrusel vertical: cerca de ti (con ubicacion) o las mas populares. */}
      {cercanas.length > 0 && (
        <Seccion
          titulo={cerca ? 'Cerca de ti' : 'Populares en Loja'}
          nota={
            cerca ? (
              'las más cercanas primero'
            ) : onCerca ? (
              <button
                type="button"
                onClick={onCerca}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-c2-violeta"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                  near_me
                </span>
                {buscandoCerca ? 'Buscando…' : 'Ver cerca de mí'}
              </button>
            ) : undefined
          }
          testId="seccion-cercanas"
        >
          <Carrusel>
            {cercanas.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onVer(r.id)}
                aria-label={`Vista previa de ${r.nombre}`}
                className="snap-start shrink-0 w-[150px] sm:w-[170px] text-left rounded-xl overflow-hidden border border-white/10"
              >
                <PortadaRuta ruta={r} className="h-[200px] sm:h-[220px]">
                  {cerca?.[r.id] != null && (
                    <span className="absolute left-2 top-2 h-[22px] px-2 rounded-full bg-black/60 text-white text-[10.5px] font-bold inline-flex items-center gap-1 backdrop-blur-sm">
                      <span aria-hidden="true" className="material-symbols-outlined text-[13px]">
                        near_me
                      </span>
                      a {km(cerca[r.id]!, m)}
                    </span>
                  )}
                  <span className="absolute inset-x-2.5 bottom-2.5 block">
                    <span className="block text-[14px] font-bold leading-tight text-white line-clamp-2">
                      {r.nombre}
                    </span>
                    <span className="mt-1 block text-[11.5px] text-white/80">
                      {km(r.distanciaKm, m)} · +{r.elevacionM} m
                    </span>
                  </span>
                </PortadaRuta>
              </button>
            ))}
          </Carrusel>
        </Seccion>
      )}

      {/* Mosaicos por tipo: llevan a la lista filtrada. */}
      {tipos.length > 1 && (
        <Seccion titulo="Por tipo" testId="seccion-tipos">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {tipos.map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => onCategoria(t.k)}
                aria-label={`Ver rutas de ${t.v}`}
                className="text-left rounded-xl overflow-hidden border border-white/10"
              >
                <PortadaRuta ruta={t.ruta!} className="h-[96px] sm:h-[112px]">
                  <span className="absolute left-3 bottom-2.5 block">
                    <span className="block text-[15px] font-extrabold text-white">{t.v}</span>
                    <span className="block text-[11px] text-white/75">
                      {t.total} {t.total === 1 ? 'ruta' : 'rutas'}
                    </span>
                  </span>
                </PortadaRuta>
              </button>
            ))}
          </div>
        </Seccion>
      )}

      {/* Retos de montana: tarjetas anchas con el perfil de elevacion encima de la foto. */}
      {retos.length > 0 && (
        <Seccion titulo="Retos de montaña" nota="más desnivel primero" testId="seccion-retos">
          <Carrusel>
            {retos.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onVer(r.id)}
                aria-label={`Vista previa de ${r.nombre}`}
                className="snap-start shrink-0 w-[290px] sm:w-[320px] text-left rounded-xl overflow-hidden border border-white/10"
              >
                <PortadaRuta ruta={r} className="h-[176px]">
                  <span className="absolute left-3 top-3">
                    <ChipDificultad d={r.dificultad} />
                  </span>
                  <span className="absolute right-3 top-3 titular-c2 text-[22px] leading-none text-alerta drop-shadow">
                    +{r.elevacionM} m
                  </span>
                  <span className="absolute inset-x-3 bottom-3 block">
                    {(r.perfilElevacion?.length ?? 0) > 1 && (
                      <span className="block mb-1.5 text-white [&_path]:!stroke-white [&_path]:!fill-white/15">
                        <PerfilElevacion alturas={r.perfilElevacion} alto={30} />
                      </span>
                    )}
                    <span className="block text-[15px] font-bold leading-tight text-white truncate">
                      {r.nombre}
                    </span>
                    <span className="block text-[11.5px] text-white/80">
                      {km(r.distanciaKm, m)} · {minutos(r)} min
                    </span>
                  </span>
                </PortadaRuta>
              </button>
            ))}
          </Carrusel>
        </Seccion>
      )}

      {/* Rejilla de dos columnas: rutas que se corren en unos 30 minutos. */}
      {treinta.length > 0 && (
        <Seccion
          titulo={ritmo ? '30 min a tu ritmo' : '30 min a 6:30/km'}
          testId="seccion-treinta"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {treinta.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onVer(r.id)}
                aria-label={`Vista previa de ${r.nombre}`}
                className="text-left rounded-xl overflow-hidden bg-c2-card border border-c2-linea hover:border-c2-morado/50"
              >
                <PortadaRuta ruta={r} className="h-[110px]" degradado={false}>
                  <TrazoVidrio ruta={r} className="absolute right-2 bottom-2 w-[52px] h-[40px]" />
                </PortadaRuta>
                <span className="block p-2.5">
                  <span className="block text-[13.5px] font-bold text-text-primary leading-tight line-clamp-2 min-h-[2.4em]">
                    {r.nombre}
                  </span>
                  <span className="mt-1 flex items-baseline gap-2">
                    <span className="cifra-c2 text-[17px] text-c2-violeta">{minutos(r)} min</span>
                    <span className="text-[11.5px] text-c2-muted">{km(r.distanciaKm, m)}</span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Seccion>
      )}
    </div>
  )
}
