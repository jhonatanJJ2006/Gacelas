// Piezas del rediseño de Comunidad (maqueta de diciembre de 2026): historias con "Tu +", el proximo
// encuentro del club, el mapa coloreado por ritmo, el bloque "Esta semana en Loja" y la pestaña
// Clubes. Android tiene las mismas piezas en FeedYEventos.kt.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Evento, Ruta } from '../../../mocks/data'
import { formatearMs, formatearRitmo, Unidades, type PuntoGps } from '../../../shared/lib/geo'
import { EtiquetaSeguir } from '../../../shared/ui/EtiquetaSeguir'
import { Portada } from '../../../shared/ui/Portada'
import type { SesionEnVivo } from '../../actividad/api'
import { clubes, proximaSalida, textoSalida, urlPublica, type Club } from '../../eventos/api'
import { useRutas } from '../../rutas/api'
import type { FilaRanking, PosicionSemanal } from '../domain/ranking'
import { tramosPorRitmo } from '../domain/comunidadSemana'
import { AvatarAro } from './PublicacionInsta'

const DIAS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const primerNombre = (n: string) => n.split(' ')[0]
const decimal1 = (km: number) => km.toFixed(1).replace('.', ',')

/** Bloque de fecha (SÁB / 20) de las tarjetas de encuentro. */
function BloqueFecha({ ms, grande = false }: { ms?: number; grande?: boolean }) {
  if (!ms) return null
  const d = new Date(ms)
  return (
    <span
      className={`shrink-0 flex flex-col items-center justify-center rounded-lg bg-black/55 backdrop-blur border border-white/15 text-white ${grande ? 'w-12 h-14' : 'w-11 h-12'}`}
    >
      <span className="text-[9.5px] font-bold tracking-wider leading-none">{DIAS[d.getDay()]}</span>
      <span className={`cifra-c2 leading-none mt-1 ${grande ? 'text-[24px]' : 'text-[20px]'}`}>
        {d.getDate()}
      </span>
    </span>
  )
}

// Fotos de rutas pedidas una sola vez por sesion (route_photos, la mas reciente primero).
const fotosRuta = new Map<string, Promise<string | null>>()
/** Primera foto de una ruta; null mientras carga o si no tiene. */
function useFotoRuta(rutaId: string | null | undefined): string | null {
  const [foto, setFoto] = useState<string | null>(null)
  useEffect(() => {
    setFoto(null)
    const repo = useRutas.getState().explorar()
    if (!rutaId || !repo) return
    let vivo = true
    if (!fotosRuta.has(rutaId))
      fotosRuta.set(
        rutaId,
        repo
          .fotos(rutaId)
          .then((f) => f[0]?.url ?? null)
          .catch(() => null)
      )
    void fotosRuta.get(rutaId)!.then((url) => vivo && setFoto(url))
    return () => {
      vivo = false
    }
  }, [rutaId])
  return foto
}

export interface HistoriaC2 {
  id: string
  nombre: string
  foto?: string | null
  vivo?: boolean
  onAbrir: () => void
}

/** Fila de historias: tu burbuja "Tú +" (abre Correr) y luego quien corre en vivo y los recientes. */
export function HistoriasComunidad({
  nombre,
  onPublicar,
  historias,
}: {
  nombre: string
  onPublicar: () => void
  historias: HistoriaC2[]
}) {
  return (
    <div className="pi-historias" data-testid="historias" aria-label="Historias">
      <button
        type="button"
        onClick={onPublicar}
        className="pi-historia"
        data-testid="boton-publicar"
        aria-label="Publicar una carrera"
      >
        <span className="relative">
          <AvatarAro nombre={nombre} tam={58} />
          <span className="absolute -right-0.5 -bottom-0.5 w-6 h-6 rounded-full bg-c2-violeta border-2 border-c2-bg grid place-items-center text-white">
            <span className="material-symbols-outlined text-[16px]">add</span>
          </span>
        </span>
        <span className="pi-historia-nombre">Tú</span>
      </button>
      {historias.map((h) => (
        <button key={h.id} type="button" onClick={h.onAbrir} className="pi-historia">
          <AvatarAro nombre={h.nombre} foto={h.foto} tam={58} vivo={h.vivo} />
          {h.vivo && <span className="pi-en-vivo">EN VIVO</span>}
          <span className="pi-historia-nombre">{primerNombre(h.nombre)}</span>
        </button>
      ))}
    </div>
  )
}

/** El proximo encuentro de tu club en grande, con la foto de su ruta o su portada. */
export function TarjetaEncuentro({
  evento,
  inscrito,
  onAlternar,
}: {
  evento: Evento
  inscrito: boolean
  onAlternar: () => void
}) {
  const fotoRuta = useFotoRuta(evento.portada ? null : evento.rutaId)
  const van = evento.participantes + (inscrito ? 1 : 0)
  return (
    <article
      className="mx-4 mt-4 rounded-2xl overflow-hidden border border-c2-linea lg:mx-0"
      data-testid="tarjeta-encuentro"
    >
      <Portada
        src={evento.portada ?? fotoRuta}
        icono="groups"
        className="relative h-[260px]"
        testId="portada-encuentro"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />
        <div className="absolute top-3 left-3 right-3 flex items-start gap-2">
          <BloqueFecha ms={evento.inicioMs} grande />
          <span className="mt-1 px-2.5 py-1 rounded-full bg-black/55 border border-white/15 text-white text-[11px] font-bold">
            {evento.tipo === 'carrera' ? 'Carrera' : 'Salida de tu club'}
          </span>
        </div>
        <div className="absolute left-4 right-4 bottom-4 text-white">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/80">
            {evento.inicioMs
              ? `Este ${DIAS_LARGOS[new Date(evento.inicioMs).getDay()]}`
              : 'Muy pronto'}{' '}
            con tu club
          </p>
          <Link
            to={`/comunidad/eventos/${evento.id}`}
            className="block font-display italic uppercase text-[28px] leading-[1.05] mt-1"
          >
            {evento.titulo}
          </Link>
          <p className="text-[12px] text-white/85 mt-1 truncate">
            {[
              evento.hora,
              evento.ubicacion,
              evento.distanciaKm ? `${decimal1(evento.distanciaKm)} km` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <span className="flex-1 text-[12.5px] font-semibold">
              {van} {van === 1 ? 'va' : 'van'}
            </span>
            <button
              onClick={onAlternar}
              aria-pressed={inscrito}
              className={`h-10 px-5 rounded-full text-[13.5px] font-bold ${inscrito ? 'bg-c2-menta/20 text-c2-menta border border-c2-menta/50' : 'bg-white text-black'}`}
            >
              {inscrito ? 'Voy' : 'Me apunto'}
            </button>
          </div>
        </div>
      </Portada>
    </article>
  )
}

/** Color de un tramo: lento en magenta, medio en violeta y rapido en menta. */
function colorRitmo(t: number) {
  const tramos: [number, [number, number, number]][] = [
    [0, [236, 72, 153]],
    [0.5, [168, 85, 247]],
    [1, [52, 211, 153]],
  ]
  const i = t <= 0.5 ? 0 : 1
  const [t0, c0] = tramos[i]
  const [t1, c1] = tramos[i + 1]
  const k = (t - t0) / (t1 - t0)
  const c = c0.map((v, j) => Math.round(v + (c1[j] - v) * k))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

/** Proyeccion simple (norte arriba) de puntos a un cuadro de 100 x alto. */
function proyectar(puntos: { lat: number; lng: number }[], alto: number, margen = 12) {
  const lats = puntos.map((p) => p.lat)
  const lngs = puntos.map((p) => p.lng)
  const [minLat, maxLat, minLng, maxLng] = [
    Math.min(...lats),
    Math.max(...lats),
    Math.min(...lngs),
    Math.max(...lngs),
  ]
  const kLng = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180))
  const ancho = Math.max((maxLng - minLng) * kLng, 1e-6)
  const largo = Math.max(maxLat - minLat, 1e-6)
  const util = [100 - margen * 2, alto - margen * 2]
  const escala = Math.min(util[0] / ancho, util[1] / largo)
  return (p: { lat: number; lng: number }) => ({
    x: margen + (p.lng - minLng) * kLng * escala + (util[0] - ancho * escala) / 2,
    y: alto - margen - (p.lat - minLat) * escala - (util[1] - largo * escala) / 2,
  })
}

/** Mapa del recorrido coloreado por ritmo, con salida y meta. Sin tiempos usa un degradado. */
export function MapaRitmo({ puntos, alto = 110 }: { puntos: PuntoGps[]; alto?: number }) {
  const tramos = useMemo(() => tramosPorRitmo(puntos), [puntos])
  if (puntos.length < 2) return null
  const p = proyectar(puntos, alto, 14)
  const ini = p(puntos[0])
  const fin = p(puntos[puntos.length - 1])
  const lineas = tramos ?? null
  return (
    <svg
      viewBox={`0 0 100 ${alto}`}
      className="absolute inset-0 w-full h-full"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Recorrido coloreado por ritmo"
      data-testid="mapa-ritmo"
    >
      <defs>
        <pattern id="rejilla-c2" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M8 0H0V8" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.3" />
        </pattern>
        <linearGradient id="degradado-c2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colorRitmo(1)} />
          <stop offset="0.5" stopColor={colorRitmo(0.5)} />
          <stop offset="1" stopColor={colorRitmo(0)} />
        </linearGradient>
      </defs>
      <rect x="-50" y="-50" width="200" height={alto + 100} fill="url(#rejilla-c2)" />
      {lineas ? (
        lineas.map((s, i) => {
          const a = p(s.a)
          const b = p(s.b)
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={colorRitmo(s.t)}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )
        })
      ) : (
        <polyline
          points={puntos.map((q) => `${p(q).x.toFixed(2)},${p(q).y.toFixed(2)}`).join(' ')}
          fill="none"
          stroke="url(#degradado-c2)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <circle cx={ini.x} cy={ini.y} r="2.6" fill="#34d399" stroke="#0d0a16" strokeWidth="0.8" />
      <rect
        x={fin.x - 2.6}
        y={fin.y - 2.6}
        width="5.2"
        height="5.2"
        rx="1"
        fill="#fff"
        stroke="#0d0a16"
        strokeWidth="0.8"
      />
    </svg>
  )
}

/** Trazo pequeño de una ruta (esquina de la foto de ruta). */
function MiniTrazo({ puntos }: { puntos: { lat: number; lng: number }[] }) {
  if (puntos.length < 2) return null
  const p = proyectar(puntos, 100, 14)
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
      <polyline
        points={puntos.map((q) => `${p(q).x.toFixed(1)},${p(q).y.toFixed(1)}`).join(' ')}
        fill="none"
        stroke="#fff"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Las cuatro cifras de la carrera sobre una franja de vidrio. */
export function CifrasVidrio({
  distanciaKm,
  segundos,
  ritmoSegKm,
  desnivelM,
  metricas,
}: {
  distanciaKm: number
  segundos: number
  ritmoSegKm: number | null
  desnivelM?: number
  metricas: boolean
}) {
  return (
    <div
      className="grid grid-cols-4 gap-1 px-3 py-2.5 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-white"
      data-testid="metricas-post"
    >
      <span>
        <span className="block cifra-c2 text-[22px] leading-none">
          {Unidades.texto(distanciaKm, metricas)}
        </span>
        <span className="block text-[10.5px] text-white/70 mt-1">
          {Unidades.etiquetaDistancia(metricas)}
        </span>
      </span>
      <span>
        <span className="block cifra-c2 text-[22px] leading-none">{formatearMs(segundos)}</span>
        <span className="block text-[10.5px] text-white/70 mt-1">tiempo</span>
      </span>
      <span>
        <span className="block cifra-c2 text-[22px] leading-none text-c2-menta">
          {formatearRitmo(Unidades.ritmo(ritmoSegKm, metricas))}
        </span>
        <span className="block text-[10.5px] text-white/70 mt-1">/{metricas ? 'km' : 'mi'}</span>
      </span>
      <span data-testid="desnivel-post">
        <span className="block cifra-c2 text-[22px] leading-none text-c2-cielo">
          +{desnivelM ?? 0}
        </span>
        <span className="block text-[10.5px] text-white/70 mt-1">m subida</span>
      </span>
    </div>
  )
}

/** Chip sobre la foto o el mapa (logro o ruta oficial). */
function Chip({ icono, children, tono }: { icono: string; children: ReactNode; tono: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-black/60 backdrop-blur border border-white/15 text-[11.5px] font-bold ${tono}`}
    >
      <span
        className="material-symbols-outlined text-[15px]"
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        {icono}
      </span>
      {children}
    </span>
  )
}

/**
 * Media de una carrera sin fotos propias: la foto de la ruta que corrio (si coincide con una) o el
 * mapa por ritmo, con el titulo en Anton y las cuatro cifras encima. Doble toque da me gusta.
 */
export function MediaCarrera({
  titulo,
  puntos,
  distanciaKm,
  segundos,
  ritmoSegKm,
  desnivelM,
  metricas,
  logro,
  ruta,
  onMeGusta,
}: {
  titulo: string
  puntos: PuntoGps[]
  distanciaKm: number
  segundos: number
  ritmoSegKm: number | null
  desnivelM?: number
  metricas: boolean
  logro: string | null
  ruta: Ruta | null
  onMeGusta: () => void
}) {
  const foto = useFotoRuta(ruta?.id)
  return (
    <div
      className="relative w-full aspect-[4/5] max-h-[620px] overflow-hidden bg-[#0d0a16] lg:rounded-2xl lg:border lg:border-c2-linea"
      onDoubleClick={onMeGusta}
      data-testid="media-carrera"
    >
      {foto ? (
        <img src={foto} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_80%_10%,rgba(168,85,247,0.28),transparent_60%),linear-gradient(160deg,#1d1030,#0d0a16)]">
          <div className="absolute inset-x-0 top-6 bottom-[150px]">
            <MapaRitmo puntos={puntos} />
          </div>
        </div>
      )}
      {foto && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/20" />
      )}
      <div className="absolute top-3 left-3 right-3 flex items-start gap-2">
        <div className="flex flex-col items-start gap-1.5 min-w-0">
          {ruta && (
            <Chip icono="verified" tono="text-c2-menta">
              {ruta.oficial ? 'Corrió una ruta oficial' : `Ruta: ${ruta.nombre}`}
            </Chip>
          )}
          {logro && (
            <Chip icono="star" tono="text-amber-300">
              {logro}
            </Chip>
          )}
        </div>
        {foto && ruta?.puntos && (
          <span
            className="ml-auto w-12 h-12 shrink-0 rounded-lg bg-black/55 border border-white/15 p-1.5"
            title={ruta.nombre}
          >
            <MiniTrazo puntos={ruta.puntos} />
          </span>
        )}
      </div>
      <div className="absolute left-3 right-3 bottom-3">
        {ruta && foto && (
          <p className="text-[11.5px] font-semibold text-white/85 mb-1 truncate">{ruta.nombre}</p>
        )}
        {/* Repite el pie del post: se oculta al lector de pantalla para no leerlo dos veces. */}
        <p
          aria-hidden="true"
          className="font-display italic uppercase text-white text-[26px] leading-[1.05] mb-2.5 line-clamp-2"
        >
          {titulo}
        </p>
        <CifrasVidrio
          distanciaKm={distanciaKm}
          segundos={segundos}
          ritmoSegKm={ritmoSegKm}
          desnivelM={desnivelM}
          metricas={metricas}
        />
      </div>
    </div>
  )
}

/** Posiciones de quien corre en vivo sobre una rejilla oscura (sin mapa base). */
function MapaEnVivo({ enVivo }: { enVivo: SesionEnVivo[] }) {
  const conPos = enVivo.filter((v) => v.posicion && !v.oculta)
  const p =
    conPos.length > 1
      ? proyectar(
          conPos.map((v) => v.posicion!),
          50,
          8
        )
      : null
  return (
    <svg viewBox="0 0 100 50" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <defs>
        <pattern id="rejilla-vivo" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M6 0H0V6" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.25" />
        </pattern>
      </defs>
      <rect width="100" height="50" fill="url(#rejilla-vivo)" />
      {conPos.map((v, i) => {
        const q = p ? p(v.posicion!) : { x: 50, y: 25 }
        return (
          <g key={v.id}>
            <circle cx={q.x} cy={q.y} r="4" fill="rgba(239,68,68,0.25)">
              <animate
                attributeName="r"
                values="3;6;3"
                dur="2s"
                begin={`${i * 0.3}s`}
                repeatCount="indefinite"
              />
            </circle>
            <circle cx={q.x} cy={q.y} r="1.8" fill="#ef4444" stroke="#fff" strokeWidth="0.5" />
          </g>
        )
      })}
    </svg>
  )
}

export interface CorredorZona {
  id: string
  nombre: string
  foto?: string | null
  portada?: string | null
  km: number
}

/** "Esta semana en Loja": mapa en vivo, podio, tu puesto y corredores de tu zona para seguir. */
export function BloqueSemana({
  enVivo,
  filas,
  posicion,
  totalKm,
  zona,
  siguiendo,
  onSeguir,
}: {
  enVivo: SesionEnVivo[]
  filas: FilaRanking[]
  posicion: PosicionSemanal | null
  totalKm: number
  zona: CorredorZona[]
  siguiendo: string[]
  onSeguir: (c: CorredorZona) => void
}) {
  const podio = filas.slice(0, 3)
  const orden = [podio[1], podio[0], podio[2]]
  const alturas = ['h-[92px]', 'h-[124px]', 'h-[74px]']
  return (
    <section className="px-4 py-5 border-b border-c2-linea lg:px-0" data-testid="semana-loja">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold text-text-primary">Esta semana en Loja</h2>
        <span className="text-[12px] text-c2-muted">{decimal1(totalKm)} km entre todos</span>
      </div>

      <Link
        to="/comunidad/en-vivo"
        className="relative block mt-3 h-[170px] rounded-2xl overflow-hidden border border-c2-linea bg-[linear-gradient(160deg,#1a1129,#0d0a16)]"
        data-testid="banner-en-vivo"
      >
        <MapaEnVivo enVivo={enVivo} />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-black/60 border border-white/15 text-white text-[11.5px] font-bold">
          <span
            className={`w-2 h-2 rounded-full ${enVivo.length ? 'bg-c2-peligro animate-pulse' : 'bg-c2-muted'}`}
          />
          {enVivo.length === 0
            ? 'Nadie corre ahora'
            : enVivo.length === 1
              ? `${primerNombre(enVivo[0].nombre)} corre ahora`
              : `${enVivo.length} corriendo ahora`}
        </span>
        <span className="absolute right-3 bottom-3 h-8 px-3 rounded-full bg-black/60 border border-white/20 text-white text-[12px] font-bold inline-flex items-center">
          Ver mapa en vivo
        </span>
      </Link>

      {podio.length > 0 && (
        <div
          className="mt-3 rounded-2xl border border-c2-linea bg-c2-card p-4"
          data-testid="podio-semana"
        >
          <div className="flex items-baseline justify-between">
            <h3 className="text-[14.5px] font-bold text-text-primary">Ranking de la semana</h3>
            <span className="text-[11.5px] text-c2-muted">Km · lun a dom</span>
          </div>
          <ol className="mt-3 grid grid-cols-3 items-end gap-2">
            {orden.map((f, i) =>
              f ? (
                <li key={f.nombre + i} className="flex flex-col items-center gap-1.5">
                  <span className="text-[12.5px] font-semibold text-text-primary truncate max-w-full">
                    {f.propio ? 'Tú' : primerNombre(f.nombre)}
                  </span>
                  <span
                    className={`w-full ${alturas[i]} rounded-t-xl flex flex-col items-center justify-center ${i === 1 ? 'bg-gradient-to-b from-amber-500/50 to-amber-900/30' : i === 0 ? 'bg-c2-s2' : 'bg-gradient-to-b from-orange-700/40 to-orange-950/30'}`}
                  >
                    <span className="cifra-c2 text-[22px] text-text-primary leading-none">
                      {i === 1 ? 1 : i === 0 ? 2 : 3}
                    </span>
                    <span className="text-[12px] font-semibold text-text-primary mt-1">
                      {decimal1(f.km)} km
                    </span>
                  </span>
                </li>
              ) : (
                <li key={'vacio' + i} />
              )
            )}
          </ol>
        </div>
      )}

      {posicion && (
        <div
          className="mt-3 flex items-center gap-3 px-4 py-3 rounded-2xl border border-c2-violeta/50 bg-c2-violeta/10"
          data-testid="mi-puesto"
        >
          <span className="cifra-c2 text-[26px] text-c2-violeta leading-none">
            {posicion.puesto}.º
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[14px] font-bold text-text-primary">
              Tú · {decimal1(posicion.km)} km
            </span>
            <span className="block text-[12px] text-c2-muted truncate">
              {posicion.siguiente
                ? `Te faltan ${decimal1(posicion.siguiente.faltaKm)} km para pasar a ${primerNombre(posicion.siguiente.nombre)}`
                : posicion.km > 0
                  ? 'Vas primero esta semana'
                  : 'Sal a correr para entrar al ranking'}
            </span>
          </span>
        </div>
      )}

      {zona.length > 0 && (
        <>
          <div className="mt-5 flex items-baseline justify-between">
            <h3 className="text-[15px] font-bold text-text-primary">Corredores de tu zona</h3>
            <Link
              to="/comunidad/corredores"
              className="text-[12.5px] font-semibold text-c2-violeta"
            >
              Ver más
            </Link>
          </div>
          <ul className="mt-2 -mx-4 px-4 flex gap-3 overflow-x-auto no-scrollbar lg:mx-0 lg:px-0">
            {zona.map((c) => {
              const sigo = siguiendo.includes(c.id)
              return (
                <li
                  key={c.id}
                  className="w-[150px] shrink-0 rounded-2xl overflow-hidden border border-c2-linea bg-c2-card"
                  data-testid="corredor-zona"
                >
                  <Portada src={c.portada} icono="directions_run" className="relative h-[84px]" />
                  <div className="px-3 pb-3 -mt-6 relative flex flex-col items-center text-center">
                    <AvatarAro nombre={c.nombre} foto={c.foto} tam={40} />
                    <span className="mt-1 text-[13px] font-bold text-text-primary truncate max-w-full">
                      {primerNombre(c.nombre)}
                    </span>
                    <span className="text-[11px] text-c2-muted">
                      {decimal1(c.km)} km esta semana
                    </span>
                    <button
                      onClick={() => onSeguir(c)}
                      aria-pressed={sigo}
                      className={`mt-2 w-full h-8 rounded-full text-[12.5px] font-bold transition-colors ${sigo ? 'border border-c2-linea text-c2-muted' : 'bg-c2-violeta text-c2-sobre-violeta'}`}
                    >
                      <EtiquetaSeguir sigo={sigo} iconoClase="text-[16px]" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

/** Pestaña Clubes: tus clubes con portada y los proximos encuentros con Asistir en la lista. */
export function PestanaClubes({
  eventos,
  inscritos,
  onAlternar,
}: {
  eventos: Evento[]
  inscritos: string[]
  onAlternar: (id: string) => void
}) {
  const [mios, setMios] = useState<Club[] | null>(null)
  useEffect(() => {
    if (!clubes.disponible()) return setMios([])
    let vivo = true
    clubes
      .listar()
      .then((r) => vivo && setMios(r.todos.filter((c) => r.mios.has(c.id))))
      .catch(() => vivo && setMios([]))
    return () => {
      vivo = false
    }
  }, [])
  return (
    <section className="px-4 py-4 lg:px-0" data-testid="pestana-clubes">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold text-text-primary">Tus clubes</h2>
        <Link to="/comunidad/clubes" className="text-[12.5px] font-semibold text-c2-violeta">
          Ver todos
        </Link>
      </div>
      {mios === null ? (
        <div className="mt-3 h-[190px] rounded-2xl bg-c2-card animate-pulse" />
      ) : mios.length === 0 ? (
        <p className="mt-2 text-[13px] text-c2-muted">
          Todavía no estás en ningún club. Únete a uno para ver sus salidas aquí.
        </p>
      ) : (
        <ul className="mt-3 -mx-4 px-4 flex gap-3 overflow-x-auto snap-x no-scrollbar lg:mx-0 lg:px-0">
          {mios.map((c) => {
            const salida = proximaSalida(c.dias, c.hora)
            return (
              <li key={c.id} className="w-[85%] max-w-[340px] shrink-0 snap-start">
                <Link
                  to={`/comunidad/clubes/${c.id}`}
                  className="block rounded-2xl overflow-hidden border border-c2-linea"
                  data-testid="club-propio"
                >
                  <Portada
                    src={urlPublica(c.portada)}
                    icono="groups"
                    className="relative h-[190px]"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    {c.logo && (
                      <img
                        src={urlPublica(c.logo) ?? undefined}
                        alt=""
                        className="absolute top-3 left-3 w-11 h-11 rounded-xl object-cover border border-white/20"
                      />
                    )}
                    <div className="absolute left-3 right-3 bottom-3 text-white">
                      <p className="font-display italic uppercase text-[22px] leading-none truncate">
                        {c.nombre}
                      </p>
                      <p className="text-[11.5px] text-white/80 mt-1 truncate">
                        {c.miembros} miembros
                        {salida ? ` · Próxima salida ${textoSalida(salida)}` : ''}
                      </p>
                    </div>
                  </Portada>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-6 flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold text-text-primary">Próximos encuentros</h2>
        <Link to="/comunidad/eventos" className="text-[12.5px] font-semibold text-c2-violeta">
          Calendario
        </Link>
      </div>
      {eventos.length === 0 ? (
        <p className="mt-2 text-[13px] text-c2-muted">No hay encuentros próximos.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {eventos.slice(0, 6).map((e) => {
            const voy = inscritos.includes(e.id)
            return (
              <li
                key={e.id}
                className="flex items-center gap-3 p-2.5 rounded-2xl border border-c2-linea bg-c2-card"
                data-testid="fila-encuentro"
              >
                <Portada
                  src={e.portada}
                  icono="event"
                  className="relative w-14 h-14 rounded-xl shrink-0 overflow-hidden"
                >
                  <span className="absolute inset-0 grid place-items-center">
                    <BloqueFecha ms={e.inicioMs} />
                  </span>
                </Portada>
                <Link to={`/comunidad/eventos/${e.id}`} className="flex-1 min-w-0">
                  <span className="block text-[14px] font-bold text-text-primary truncate">
                    {e.titulo}
                  </span>
                  <span className="block text-[11.5px] text-c2-muted truncate">
                    {[e.hora, e.ubicacion, `${e.participantes + (voy ? 1 : 0)} van`]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </Link>
                <button
                  onClick={() => onAlternar(e.id)}
                  aria-pressed={voy}
                  className={`h-8 px-3.5 rounded-full text-[12.5px] font-bold shrink-0 ${voy ? 'bg-c2-menta/15 text-c2-menta border border-c2-menta/50' : 'bg-c2-violeta text-c2-sobre-violeta'}`}
                >
                  {voy ? 'Asistiré' : 'Asistir'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <Link
        to="/comunidad/clubes"
        className="mt-5 flex items-center justify-center h-11 rounded-2xl border border-c2-linea text-[13.5px] font-bold text-c2-violeta"
      >
        Descubrir clubes de Loja
      </Link>
    </section>
  )
}
