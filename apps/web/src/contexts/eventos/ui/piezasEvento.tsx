import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Evento, Ruta } from '../../../mocks/data'
import { Portada } from '../../../shared/ui/Portada'
import { MiniMapa } from '../../../shared/ui/Visual'
import { bloqueFecha, TIPOS_EVENTO, type TipoEvento } from '../api'
import { EQUIPO_GACELAS } from '../domain/oficiales'
import { textoPrecio } from '../domain/pagos'

/** Logo de Gacelas (el mismo del icono de la app). */
export const LOGO_GACELAS = '/icon-192.png'

/** Check verde de cuenta verificada, al lado del nombre del equipo. */
export function InsigniaVerificado({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Verificado"
      className={`inline-flex items-center justify-center w-4 h-4 rounded-full bg-c2-menta text-black shrink-0 ${className}`}
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[12px] font-bold">
        check
      </span>
    </span>
  )
}

/** Logo redondo de Gacelas; con sello, en la esquina de una miniatura. */
export function LogoGacelas({ tam = 40, className = '' }: { tam?: number; className?: string }) {
  return (
    <img
      src={LOGO_GACELAS}
      alt=""
      width={tam}
      height={tam}
      className={`rounded-full bg-black object-cover shrink-0 ${className}`}
      style={{ width: tam, height: tam }}
    />
  )
}

/** Pastilla "Gacelas oficial" para ir encima de una portada. */
export function PillOficial({ testId = 'pill-oficial' }: { testId?: string }) {
  return (
    <span
      data-testid={testId}
      className="inline-flex items-center gap-1 h-6 pl-0.5 pr-2 rounded-full bg-black/60 backdrop-blur-md border border-c2-menta/60 text-white text-[10.5px] font-bold tracking-wider uppercase"
    >
      <LogoGacelas tam={20} />
      Gacelas oficial
    </span>
  )
}

/** Linea "De Gacelas Running Team ✓" para una tarjeta o fila. */
export function LineaEquipo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11.5px] font-semibold text-c2-menta ${className}`}
    >
      {EQUIPO_GACELAS.nombre}
      <InsigniaVerificado className="!w-3.5 !h-3.5" />
    </span>
  )
}

/** Color de cada tipo de evento: punto, barra de cupo y calendario. */
export const COLOR_TIPO: Record<TipoEvento, string> = {
  grupal: 'bg-c2-morado',
  carrera: 'bg-pink-500',
  entrenamiento: 'bg-c2-menta',
}

export const tipoDe = (e: Evento): TipoEvento => e.tipo ?? 'grupal'

export function PuntoTipo({ tipo, className = '' }: { tipo: TipoEvento; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block w-2 h-2 rounded-full shrink-0 ${COLOR_TIPO[tipo]} ${className}`}
    />
  )
}

/** Chip del tipo con su punto de color. sobreFoto: cristal oscuro para ir encima de una portada. */
export function ChipTipo({ tipo, sobreFoto = false }: { tipo: TipoEvento; sobreFoto?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] font-semibold ${sobreFoto ? 'bg-black/55 text-white backdrop-blur-md border border-white/15' : 'bg-c2-s2 text-text-primary'}`}
    >
      <PuntoTipo tipo={tipo} />
      {TIPOS_EVENTO[tipo]}
    </span>
  )
}

/** Gratis en menta; con precio, en dorado. */
export function ChipPrecio({
  evento,
  sobreFoto = false,
  testId,
}: {
  evento: Evento
  sobreFoto?: boolean
  testId?: string
}) {
  const pagado = !!evento.esPagado && !!evento.precio
  return (
    <span
      data-testid={testId}
      className={`inline-flex items-center h-6 px-2 rounded-full text-[11px] font-bold ${pagado ? 'bg-amber-300 text-black' : sobreFoto ? 'bg-black/55 text-emerald-200 border border-emerald-300/50 backdrop-blur-md' : 'bg-c2-menta/15 text-c2-menta'}`}
    >
      {textoPrecio(evento.esPagado, evento.precio, evento.moneda)}
    </span>
  )
}

/** Dia corto y numero ("SÁB 19") en cristal, para la esquina de una portada. */
export function BloqueFecha({ ms, grande = false }: { ms?: number; grande?: boolean }) {
  if (ms == null) return null
  const { dia, numero } = bloqueFecha(ms)
  return (
    <span
      className={`inline-flex flex-col items-center justify-center rounded-lg bg-black/55 backdrop-blur-md border border-white/15 text-white leading-none ${grande ? 'w-12 h-14' : 'w-10 h-11'}`}
    >
      <span className="text-[9.5px] font-bold tracking-wider text-violet-200">{dia}</span>
      <span className={`cifra-c2 ${grande ? 'text-[24px]' : 'text-[19px]'} mt-0.5`}>{numero}</span>
    </span>
  )
}

/** Barra fina de cupo con el color del tipo; sin cupo no se dibuja. */
export function BarraCupo({
  inscritos,
  cupo,
  tipo,
  className = '',
}: {
  inscritos: number
  cupo?: number | null
  tipo: TipoEvento
  className?: string
}) {
  if (cupo == null || cupo <= 0) return null
  const pct = Math.min(100, Math.round((inscritos / cupo) * 100))
  return (
    <span
      aria-hidden="true"
      className={`block h-1.5 rounded-full bg-white/15 overflow-hidden ${className}`}
    >
      <span
        className={`block h-full rounded-full ${COLOR_TIPO[tipo]}`}
        style={{ width: `${pct}%` }}
      />
    </span>
  )
}

/**
 * Fondo del evento: su portada; sin portada, el mapa de su ruta como en Rutas; sin ruta, el
 * degradado neon de siempre.
 */
export function FondoEvento({
  evento,
  ruta,
  className = '',
  testId,
  ajuste = 'cubrir',
  grosor = 4,
}: {
  evento: Evento
  ruta?: Ruta
  className?: string
  testId?: string
  ajuste?: 'cubrir' | 'flyer'
  grosor?: number
}) {
  if (evento.portada)
    return (
      <Portada
        src={evento.portada}
        alt=""
        icono={null}
        ajuste={ajuste}
        className={className}
        testId={testId}
      />
    )
  if (ruta?.puntos && ruta.puntos.length > 1)
    return (
      <div className={`mapa-c2 ${className}`} data-testid={testId}>
        <MiniMapa
          puntos={ruta.puntos}
          ancho={200}
          alto={250}
          grosor={grosor}
          className="w-full h-full"
          etiqueta={`Mapa de la ruta de ${evento.titulo}`}
        />
      </div>
    )
  return (
    <div
      data-testid={testId}
      className={`bg-[radial-gradient(90%_60%_at_70%_20%,rgb(168_85_247/0.45),transparent_65%),radial-gradient(70%_50%_at_20%_0%,rgb(236_72_153/0.35),transparent_60%),linear-gradient(180deg,#1d0b26,#0a050d)] ${className}`}
    />
  )
}

/** Puntos de colores en fila como avatares de quienes van (sin nombres en la lista). */
export function AvataresVan({ cuantos, max = 4 }: { cuantos: number; max?: number }) {
  const n = Math.min(cuantos, max)
  if (n <= 0) return null
  const colores = ['#a855f7', '#68dba9', '#f59e0b', '#38bdf8', '#ec4899']
  return (
    <span aria-hidden="true" className="flex -space-x-2">
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className="w-7 h-7 rounded-full ring-2 ring-black/60"
          style={{ background: colores[i % colores.length] }}
        />
      ))}
    </span>
  )
}

/** Portada en la rejilla de la semana: fecha, estado, titulo, hora, lugar y tipo. */
export function TarjetaPortada({
  evento,
  ruta,
  inscrito,
  pendiente,
  participantes,
  accion,
  indice = 0,
}: {
  evento: Evento
  ruta?: Ruta
  inscrito: boolean
  pendiente?: boolean
  participantes: number
  accion?: ReactNode
  indice?: number
}) {
  const tipo = tipoDe(evento)
  return (
    <article
      data-testid="evento"
      className="mov-escalon min-w-0"
      style={{ animationDelay: `${Math.min(indice, 8) * 50}ms` }}
    >
      <Link
        to={`/comunidad/eventos/${evento.id}`}
        aria-label={`Ver ${evento.titulo}`}
        data-testid="portada-evento-semana"
        className="group relative block aspect-[4/5] rounded-2xl overflow-hidden border border-c2-linea bg-c2-card"
      >
        <FondoEvento
          evento={evento}
          ruta={ruta}
          className="absolute inset-0 w-full h-full transition-transform duration-700 group-hover:scale-105"
          testId="portada-fila"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_4_12/0.25)_0%,transparent_30%,rgb(6_4_12/0.7)_62%,rgb(6_4_12/0.95)_100%)]"
        />
        <span className="absolute top-2.5 left-2.5">
          <BloqueFecha ms={evento.inicioMs} />
        </span>
        <span className="absolute top-2.5 right-2.5 flex flex-col items-end gap-1">
          {inscrito ? (
            <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full bg-black/55 backdrop-blur-md border border-emerald-300/50 text-emerald-200 text-[11px] font-bold">
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
                check_circle
              </span>
              Inscrito
            </span>
          ) : pendiente ? (
            <span className="inline-flex items-center h-6 px-2 rounded-full bg-black/55 backdrop-blur-md border border-amber-300/50 text-amber-200 text-[11px] font-bold">
              En revisión
            </span>
          ) : (
            <ChipPrecio evento={evento} sobreFoto testId="precio-evento" />
          )}
          {evento.oficial && <PillOficial />}
          {evento.creadoPorUsuario && (
            <span className="inline-flex items-center h-6 px-2 rounded-full bg-black/55 backdrop-blur-md text-violet-200 text-[11px] font-bold">
              Organizas tú
            </span>
          )}
        </span>
        <span className="absolute inset-x-0 bottom-0 p-3 flex flex-col gap-1 text-white">
          <span className="titular-c2 text-[19px] leading-[1.02] uppercase line-clamp-2 [overflow-wrap:anywhere]">
            {evento.titulo}
          </span>
          <span className="text-[11.5px] text-white/80 truncate">
            {evento.hora} · {evento.ubicacion || 'Lugar por confirmar'} · {evento.distanciaKm} km
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
            <PuntoTipo tipo={tipo} />
            {TIPOS_EVENTO[tipo]}
          </span>
        </span>
      </Link>
      <div className="mt-2 flex items-center justify-between gap-2 min-w-0">
        <span className="inline-flex items-center gap-1 text-[12px] text-c2-muted min-w-0">
          <span aria-hidden="true" className="material-symbols-outlined text-[15px]">
            group
          </span>
          <span className="tabular-nums">
            {evento.cupo != null ? `${participantes}/${evento.cupo}` : `${participantes}`}
          </span>
        </span>
        {accion && <div className="shrink-0">{accion}</div>}
      </div>
    </article>
  )
}

/** Fila compacta: miniatura con la fecha, titulo, hora y lugar, tipo, precio, cupo y accion. */
export function FilaEvento({
  evento,
  ruta,
  participantes,
  accion,
  indice = 0,
}: {
  evento: Evento
  ruta?: Ruta
  participantes: number
  accion?: ReactNode
  indice?: number
}) {
  const tipo = tipoDe(evento)
  return (
    <article
      data-testid="evento"
      className="mov-escalon flex items-start gap-3 p-2.5 rounded-2xl bg-c2-card border border-c2-linea min-w-0"
      style={{ animationDelay: `${Math.min(indice, 8) * 50}ms` }}
    >
      <Link
        to={`/comunidad/eventos/${evento.id}`}
        aria-label={`Ver ${evento.titulo}`}
        className="flex items-start gap-3 flex-1 min-w-0 group"
      >
        <span className="relative w-[72px] h-[72px] rounded-xl overflow-hidden shrink-0 bg-c2-s2">
          <FondoEvento
            evento={evento}
            ruta={ruta}
            grosor={6}
            className="absolute inset-0 w-full h-full"
            testId="portada-fila"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-black/35" />
          <span className="absolute inset-0 flex items-center justify-center">
            <BloqueFecha ms={evento.inicioMs} />
          </span>
          {evento.oficial && (
            <span data-testid="sello-gacelas" className="absolute bottom-1 right-1">
              <LogoGacelas tam={22} className="ring-2 ring-c2-card" />
            </span>
          )}
        </span>
        <span className="flex flex-col gap-1 min-w-0 pt-0.5">
          {evento.oficial && <LineaEquipo />}
          <span className="text-[14.5px] font-bold text-text-primary leading-tight group-hover:text-c2-violeta line-clamp-2">
            {evento.titulo}
          </span>
          <span className="text-[12px] text-c2-muted truncate">
            {evento.hora} · {evento.ubicacion || 'Lugar por confirmar'} · {evento.distanciaKm} km
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary">
              <PuntoTipo tipo={tipo} />
              {TIPOS_EVENTO[tipo]}
            </span>
            {evento.esPagado && evento.precio ? (
              <ChipPrecio evento={evento} testId="precio-evento" />
            ) : null}
            {evento.creadoPorUsuario && (
              <span className="px-1.5 py-0.5 rounded-full bg-c2-morado/15 text-c2-violeta font-semibold">
                Organizas tú
              </span>
            )}
            {evento.cupo != null && (
              <span className="inline-flex items-center gap-1.5">
                <BarraCupo
                  inscritos={participantes}
                  cupo={evento.cupo}
                  tipo={tipo}
                  className="w-14 !bg-c2-s2"
                />
                <span className="text-c2-muted tabular-nums">{`${participantes}/${evento.cupo}`}</span>
              </span>
            )}
          </span>
        </span>
      </Link>
      {accion && <div className="shrink-0">{accion}</div>}
    </article>
  )
}

/**
 * Tarjeta grande del carrusel "De Gacelas Running Team": portada con la pastilla oficial y el
 * precio, la fecha, el titulo, lugar y km, el tipo, quienes van con el cupo y la accion.
 */
export function TarjetaOficial({
  evento,
  ruta,
  inscrito,
  pendiente,
  participantes,
  accion,
  indice = 0,
}: {
  evento: Evento
  ruta?: Ruta
  inscrito: boolean
  pendiente?: boolean
  participantes: number
  accion?: ReactNode
  indice?: number
}) {
  const tipo = tipoDe(evento)
  return (
    <article
      data-testid="evento"
      data-oficial="true"
      className="mov-escalon snap-start shrink-0 w-[78%] sm:w-[300px] min-w-0 rounded-2xl overflow-hidden border border-c2-menta/30 bg-c2-card"
      style={{ animationDelay: `${Math.min(indice, 8) * 50}ms` }}
    >
      <Link
        to={`/comunidad/eventos/${evento.id}`}
        aria-label={`Ver ${evento.titulo}`}
        className="group relative block aspect-[4/3] overflow-hidden"
      >
        <FondoEvento
          evento={evento}
          ruta={ruta}
          className="absolute inset-0 w-full h-full transition-transform duration-700 group-hover:scale-105"
          testId="portada-oficial"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_4_12/0.35)_0%,transparent_35%,rgb(6_4_12/0.85)_100%)]"
        />
        <span className="absolute top-2.5 left-2.5">
          <PillOficial />
        </span>
        <span className="absolute top-2.5 right-2.5">
          {inscrito ? (
            <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full bg-black/55 backdrop-blur-md border border-emerald-300/50 text-emerald-200 text-[11px] font-bold">
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
                check_circle
              </span>
              Inscrito
            </span>
          ) : pendiente ? (
            <span className="inline-flex items-center h-6 px-2 rounded-full bg-black/55 backdrop-blur-md border border-amber-300/50 text-amber-200 text-[11px] font-bold">
              En revisión
            </span>
          ) : (
            <ChipPrecio evento={evento} sobreFoto testId="precio-evento" />
          )}
        </span>
        <span className="absolute inset-x-0 bottom-0 p-3 flex flex-col gap-0.5 text-white">
          <span className="text-[11.5px] font-bold text-c2-menta capitalize">
            {evento.fecha} · {evento.hora}
          </span>
          <span className="titular-c2 text-[21px] leading-[1.02] uppercase line-clamp-2 [overflow-wrap:anywhere]">
            {evento.titulo}
          </span>
        </span>
      </Link>
      <div className="p-3 pt-2.5 flex flex-col gap-2">
        <span className="text-[12px] text-c2-muted truncate">
          {evento.ubicacion || 'Lugar por confirmar'} · {evento.distanciaKm} km ·{' '}
          <span className="inline-flex items-center gap-1 font-semibold text-text-primary">
            <PuntoTipo tipo={tipo} />
            {TIPOS_EVENTO[tipo]}
          </span>
        </span>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="flex items-center gap-2 min-w-0">
            <AvataresVan cuantos={participantes} max={3} />
            <span className="text-[12px] text-c2-muted tabular-nums truncate">
              {evento.cupo != null ? `${participantes}/${evento.cupo} van` : `${participantes} van`}
            </span>
          </span>
          {accion && <div className="shrink-0">{accion}</div>}
        </div>
      </div>
    </article>
  )
}
