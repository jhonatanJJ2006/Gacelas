import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { Ruta } from '../../../../mocks/data'
import type { CarreraGuardada } from '../../../../shared/kernel/tipos'
import { formatearMs, formatearRitmo, Unidades } from '../../../../shared/lib/geo'
import { MiniMapa, proyectar, simplificar } from '../../../../shared/ui/Visual'
import { PortadaRuta, TrazoVidrio, fotoPortada, useRutas } from '../../../rutas/api'
import { agruparPorMes, colorRitmo, cuandoCorriste, tramosRitmo } from './perfilVista'

/*
 * Pestaña Carreras del Perfil: tarjetas grandes por mes. Cada una muestra el mapa coloreado por
 * ritmo o, si seguiste una ruta con fotos, la foto de esa ruta.
 */

const POR_PAGINA = 10

const ritmoDe = (c: CarreraGuardada, m: boolean) =>
  formatearRitmo(
    Unidades.ritmo(c.distanciaKm > 0.01 ? Math.floor(c.segundos / c.distanciaKm) : null, m)
  )

/** Ruta que siguio cada carrera (route_runs), ya resuelta contra las rutas cargadas. */
function useRutaDeCarrera() {
  const corridas = useRutas((s) => s.corridasRuta)
  const rutas = useRutas((s) => s.rutas)
  return useMemo(() => {
    const porId = new Map(rutas.map((r) => [r.id, r]))
    return (carreraId: string): Ruta | undefined => {
      const id = corridas[carreraId]
      return id ? porId.get(id) : undefined
    }
  }, [corridas, rutas])
}

/** Recorrido de la carrera con cada tramo del color de su ritmo, sobre una cuadricula oscura. */
export function MapaRitmo({
  carrera,
  className = '',
}: {
  carrera: CarreraGuardada
  className?: string
}) {
  const { tramos, inicio, fin } = useMemo(() => {
    const ts = tramosRitmo(carrera.puntos)
    const cortos = ts.map((t) => simplificar(t.puntos, 24))
    const xy = proyectar(cortos.flat(), 360, 200, 22)
    let i = 0
    const caminos = cortos.map((t, k) => ({
      d: t
        .map(() => xy[i++]!)
        .map((p, j) => `${j ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(' '),
      color: colorRitmo(ts[k]!.lentitud),
    }))
    return { tramos: caminos, inicio: xy[0], fin: xy.at(-1) }
  }, [carrera.puntos])
  return (
    <span className={`relative block overflow-hidden bg-[#0b1020] ${className}`}>
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.14] bg-[linear-gradient(rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.6)_1px,transparent_1px)] bg-[size:22px_22px]"
      />
      {tramos.length > 0 ? (
        <svg
          viewBox="0 0 360 200"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Mapa del recorrido coloreado por ritmo"
          className="absolute inset-0 w-full h-full"
        >
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {tramos.map((t, i) => (
              <path key={`s${i}`} d={t.d} stroke={t.color} strokeWidth={9} opacity={0.25} />
            ))}
            {tramos.map((t, i) => (
              <path key={i} d={t.d} stroke={t.color} strokeWidth={4} />
            ))}
          </g>
          {inicio && (
            <circle
              cx={inicio.x}
              cy={inicio.y}
              r={6}
              fill="#34D399"
              stroke="#0b1020"
              strokeWidth={2.5}
            />
          )}
          {fin && (
            <circle cx={fin.x} cy={fin.y} r={6} fill="#fff" stroke="#0b1020" strokeWidth={2.5} />
          )}
        </svg>
      ) : (
        <span className="absolute inset-0 grid place-items-center text-c2-muted">
          <span aria-hidden="true" className="material-symbols-outlined text-[40px]">
            directions_run
          </span>
        </span>
      )}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,0.35)_0%,rgba(5,8,15,0)_30%,rgba(5,8,15,0)_50%,rgba(5,8,15,0.9)_100%)]"
      />
    </span>
  )
}

function Cifra({ v, u, color = 'text-text-primary' }: { v: string; u: string; color?: string }) {
  return (
    <span className="min-w-0">
      <span className={`block cifra-c2 text-[24px] leading-none ${color}`}>{v}</span>
      <span className="block text-[11px] text-c2-muted mt-1">{u}</span>
    </span>
  )
}

function BotonBorrar({
  c,
  onBorrar,
  claro = false,
}: {
  c: CarreraGuardada
  onBorrar: (id: string) => void
  claro?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => onBorrar(c.id)}
      aria-label={`Eliminar ${c.titulo}`}
      className={`w-9 h-9 rounded-full grid place-items-center hover:text-rosa ${claro ? 'bg-black/45 border border-white/15 text-white backdrop-blur-sm' : 'text-c2-muted'}`}
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
        delete
      </span>
    </button>
  )
}

/** Tarjeta grande de una carrera: foto de la ruta o mapa por ritmo, titulo y cuatro cifras. */
export function TarjetaCarrera({
  c,
  ruta,
  m,
  onBorrar,
  esRecord,
}: {
  c: CarreraGuardada
  ruta: Ruta | undefined
  m: boolean
  onBorrar: (id: string) => void
  esRecord?: string | null
}) {
  const conFoto = ruta && fotoPortada(ruta) ? ruta : undefined
  const encabezado = (
    <>
      <span className="absolute top-3 left-3 right-14 flex flex-wrap gap-1.5">
        {conFoto && (
          <span className="h-6 px-2 rounded-full bg-black/55 border border-white/15 text-white text-[11px] font-semibold flex items-center backdrop-blur-sm truncate max-w-full">
            Ruta que seguiste · {conFoto.nombre}
          </span>
        )}
        {esRecord && (
          <span className="h-6 px-2 rounded-full bg-black/55 border border-alerta/50 text-alerta text-[11px] font-semibold flex items-center gap-1 backdrop-blur-sm">
            <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
              star
            </span>
            Récord en {esRecord}
          </span>
        )}
        <span className="h-6 px-2 rounded-full bg-black/55 border border-white/15 text-white text-[11px] font-semibold flex items-center backdrop-blur-sm">
          {c.publica ? 'Pública' : 'Privada'}
        </span>
      </span>
      <span className="absolute top-3 right-3">
        <BotonBorrar c={c} onBorrar={onBorrar} claro />
      </span>
      {conFoto && <TrazoVidrio ruta={conFoto} className="absolute right-3 top-14 w-16 h-12" />}
      <span className="absolute left-4 right-4 bottom-3">
        <Link
          to={`/perfil/carrera/${c.id}`}
          className="block font-display uppercase text-[26px] leading-[0.95] text-white truncate hover:text-c2-violeta"
        >
          {c.titulo}
        </Link>
        <span className="block text-[12px] text-white/75 mt-1">{cuandoCorriste(c.inicioMs)}</span>
      </span>
    </>
  )
  return (
    <li
      data-testid="carrera-guardada"
      className="panel-c2 overflow-hidden border border-c2-linea bg-c2-card"
    >
      <div className="relative h-[200px] lg:h-[220px]">
        {conFoto ? (
          <PortadaRuta ruta={conFoto} className="absolute inset-0" />
        ) : (
          <MapaRitmo carrera={c} className="absolute inset-0" />
        )}
        {encabezado}
      </div>
      <div className="px-4 pt-3 pb-3 grid grid-cols-4 gap-2">
        <Cifra v={Unidades.texto(c.distanciaKm, m)} u={Unidades.etiquetaDistancia(m)} />
        <Cifra v={formatearMs(c.segundos)} u="tiempo" />
        <Cifra v={ritmoDe(c, m)} u={Unidades.etiquetaRitmo(m)} color="text-c2-menta" />
        <Cifra v={`+${Math.round(c.desnivelM)}`} u="m subida" color="text-c2-cielo" />
      </div>
      {c.nota.trim() && (
        <p className="px-4 pb-3 -mt-1 text-[12.5px] text-c2-muted line-clamp-2">{c.nota}</p>
      )}
    </li>
  )
}

/** Fila compacta para "Últimas carreras" del Resumen. */
export function FilaCarrera({
  c,
  m,
  onBorrar,
}: {
  c: CarreraGuardada
  m: boolean
  onBorrar: (id: string) => void
}) {
  return (
    <li data-testid="carrera-guardada" className="py-2.5 flex items-center gap-3">
      <MiniMapa
        puntos={c.puntos}
        ancho={64}
        alto={44}
        grosor={2}
        className="w-16 h-11 rounded-md shrink-0"
      />
      <span className="flex-1 min-w-0">
        <Link
          to={`/perfil/carrera/${c.id}`}
          className="block text-[13.5px] font-semibold text-text-primary truncate hover:text-c2-violeta"
        >
          {c.titulo}
        </Link>
        <span className="block text-[11.5px] text-c2-muted truncate">
          {cuandoCorriste(c.inicioMs)}
          {!c.publica ? ' · Privada' : ''}
        </span>
      </span>
      <span className="text-right shrink-0">
        <span className="block cifra-c2 text-[17px] text-text-primary">
          {Unidades.texto(c.distanciaKm, m)} {Unidades.etiquetaDistancia(m)}
        </span>
        <span className="block text-[11.5px] text-c2-menta">
          {ritmoDe(c, m)} {Unidades.etiquetaRitmo(m)}
        </span>
      </span>
      <BotonBorrar c={c} onBorrar={onBorrar} />
    </li>
  )
}

/** Todas las carreras en tarjetas, agrupadas por mes y de 10 en 10. */
export function CarrerasPestana({
  carreras,
  m,
  pagina,
  onPagina,
  onBorrar,
  records,
}: {
  carreras: CarreraGuardada[]
  m: boolean
  pagina: number
  onPagina: (n: number) => void
  onBorrar: (id: string) => void
  /** id de carrera -> distancia de la que tiene el récord (5K, 10K...). */
  records: Map<string, string>
}) {
  const rutaDe = useRutaDeCarrera()
  const paginas = Math.max(1, Math.ceil(carreras.length / POR_PAGINA))
  const pag = Math.min(pagina, paginas - 1)
  const grupos = agruparPorMes(carreras.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA))
  // Totales del mes con todas sus carreras, no solo las de esta pagina.
  const delMes = new Map(agruparPorMes(carreras).map((g) => [g.clave, g]))
  if (carreras.length === 0)
    return (
      <section
        data-testid="tabla-actividades"
        className="panel-c2 border border-c2-linea bg-c2-card p-6 text-center"
      >
        <p className="text-[14px] text-text-primary font-semibold">Todavía no guardas carreras</p>
        <Link to="/correr" className="inline-block mt-2 text-[13px] font-semibold text-c2-violeta">
          Graba la primera
        </Link>
      </section>
    )
  return (
    <section data-testid="tabla-actividades" aria-label="Todas tus carreras">
      {grupos.map((g, i) => {
        const total = delMes.get(g.clave) ?? g
        return (
          <div key={g.clave} className="mb-6 last:mb-0">
            <div className="flex items-center gap-3 mb-3">
              <h2 className="font-semibold text-[18px] text-text-primary">{g.titulo}</h2>
              <span className="text-[12.5px] text-c2-muted flex-1 truncate">
                {total.carreras.length} {total.carreras.length === 1 ? 'carrera' : 'carreras'} ·{' '}
                {Unidades.texto(total.km, m, 1)} {Unidades.etiquetaDistancia(m)}
              </span>
              {i === 0 && carreras.length >= 2 && (
                <Link
                  to="/perfil/comparar"
                  data-testid="ir-comparar"
                  className="h-8 px-3 rounded-full flex items-center bg-c2-morado/20 border border-c2-violeta/40 text-c2-violeta text-[12.5px] font-semibold"
                >
                  Comparar
                </Link>
              )}
            </div>
            <ul className="grid gap-4 lg:grid-cols-2">
              {g.carreras.map((c) => (
                <TarjetaCarrera
                  key={c.id}
                  c={c}
                  ruta={rutaDe(c.id)}
                  m={m}
                  onBorrar={onBorrar}
                  esRecord={records.get(c.id)}
                />
              ))}
            </ul>
          </div>
        )
      })}
      {paginas > 1 && (
        <nav
          className="mt-5 flex items-center justify-between text-[12.5px]"
          aria-label="Páginas de carreras"
        >
          <button
            type="button"
            disabled={pag === 0}
            onClick={() => onPagina(pag - 1)}
            className="h-9 px-4 rounded-full border border-c2-linea text-text-primary disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="text-c2-muted">
            Página {pag + 1} de {paginas}
          </span>
          <button
            type="button"
            disabled={pag >= paginas - 1}
            onClick={() => onPagina(pag + 1)}
            className="h-9 px-4 rounded-full border border-c2-linea text-text-primary disabled:opacity-40"
          >
            Siguiente
          </button>
        </nav>
      )}
    </section>
  )
}
