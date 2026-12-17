import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { compartir, useAviso } from '../../../hooks'
import type { Evento } from '../../../mocks/data'
import { Hoja } from '../../../shared/ui/Hoja'
import { Portada } from '../../../shared/ui/Portada'
import { Aviso } from '../../../shared/ui/ui'
import { BarraCupo, ChipPrecio, ChipTipo, tipoDe } from './piezasEvento'

/*
 * Inscripcion a un evento gratuito: hoja "Confirma tu lugar" y, al confirmar, el pase
 * "¡Estás dentro!". Las piezas (pase, fila del evento, boton principal) las usa tambien el flujo
 * de pago (PagoEvento.tsx), asi gratis y pagado se ven iguales.
 */

/** Boton principal en degradado, ancho completo. */
export function BotonPrincipal({
  children,
  icono,
  onClick,
  disabled,
  testId,
}: {
  children: ReactNode
  icono?: string
  onClick: () => void
  disabled?: boolean
  testId?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className="w-full min-h-[52px] rounded-[18px] font-bold text-[15px] text-white flex items-center justify-center gap-2 bg-[linear-gradient(90deg,#7B1FA2,#A855F7,#D946EF)] shadow-[0_10px_24px_-8px_rgb(168_85_247/0.7)] hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
    >
      {icono && (
        <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
          {icono}
        </span>
      )}
      {children}
    </button>
  )
}

/** Boton secundario de cristal, ancho completo. */
export function BotonVidrio({
  children,
  icono,
  onClick,
}: {
  children: ReactNode
  icono?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-[48px] rounded-full font-bold text-[14px] text-text-primary bg-c2-s2 border border-white/15 hover:bg-c2-linea flex items-center justify-center gap-2"
    >
      {icono && (
        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
          {icono}
        </span>
      )}
      {children}
    </button>
  )
}

/** Fila del evento con su portada, igual en la hoja de gratis y en los pasos del pago. */
export function FilaEventoMini({ evento }: { evento: Evento }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-[18px] bg-c2-s2 border border-white/10">
      <Portada
        src={evento.portada}
        className="w-[60px] h-[60px] shrink-0 rounded-[13px] overflow-hidden"
        testId="portada-mini"
      />
      <div className="min-w-0">
        <p className="text-[14px] font-bold text-text-primary truncate">{evento.titulo}</p>
        <p className="text-[12px] text-c2-muted truncate">
          {evento.fecha} · {evento.hora} · {evento.ubicacion}
        </p>
        <div className="mt-1 flex gap-1.5">
          <ChipTipo tipo={tipoDe(evento)} />
          <ChipPrecio evento={evento} />
        </div>
      </div>
    </div>
  )
}

export type EstadoPase = 'inscrito' | 'espera' | 'revision' | 'rechazado'

const CHIP_PASE: Record<EstadoPase, [string, string]> = {
  inscrito: ['Inscrito', 'bg-c2-menta text-c2-sobre-menta'],
  espera: ['En lista de espera', 'bg-c2-cielo text-black'],
  revision: ['En revisión', 'bg-amber-300 text-black'],
  rechazado: ['Pago rechazado', 'bg-c2-peligro text-white'],
}

/** Pase de inscripcion: portada arriba, muescas y los datos de la salida abajo. */
export function PaseEvento({
  evento,
  estado,
  esquina,
  linea1,
  linea2,
}: {
  evento: Evento
  estado: EstadoPase
  /** Numero de inscrito o precio, arriba a la derecha. */
  esquina?: string
  linea1: string
  linea2: string
}) {
  const [chip, colores] = CHIP_PASE[estado]
  return (
    <article
      data-testid="pase-evento"
      data-estado={estado}
      className="rounded-[22px] overflow-hidden bg-c2-card border border-white/10 shadow-[0_24px_60px_-30px_rgb(168_85_247/0.6)]"
    >
      <Portada src={evento.portada} className="relative h-[170px]" testId="portada-pase">
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/20" />
        <span
          className={`absolute top-3.5 left-4 h-6 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center ${colores}`}
        >
          {chip}
        </span>
        {esquina && (
          <span className="absolute top-3 right-4 font-display text-[22px] text-white">
            {esquina}
          </span>
        )}
        <h3 className="absolute left-4 right-4 bottom-3 font-display uppercase text-[26px] leading-[1.05] text-white line-clamp-2">
          {evento.titulo}
        </h3>
      </Portada>
      <div className="relative h-0" aria-hidden="true">
        <span className="absolute -left-3 -top-3 w-6 h-6 rounded-full bg-c2-bg" />
        <span className="absolute -right-3 -top-3 w-6 h-6 rounded-full bg-c2-bg" />
      </div>
      <div className="px-4 pt-5 pb-4 border-t border-dashed border-white/25 mx-0">
        <dl className="grid grid-cols-3 gap-2">
          {[
            ['Fecha', evento.fecha],
            ['Salida', evento.hora],
            ['Distancia', `${evento.distanciaKm} km`],
          ].map(([e, v]) => (
            <div key={e}>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-c2-muted">{e}</dt>
              <dd className="text-[15px] font-semibold text-text-primary">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[13px] font-bold text-text-primary">{linea1}</p>
        <p className="text-[12px] text-c2-muted">{linea2}</p>
      </div>
    </article>
  )
}

/** Confeti quieto a los lados del titulo; se oculta para lectores de pantalla. */
function Confeti() {
  const colores = ['#C084FC', '#D946EF', '#34D399', '#FBBF24']
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-24" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => {
        const izq = i % 2 === 0
        const x = izq ? 4 + ((i * 7) % 16) : 80 + ((i * 5) % 16)
        return (
          <span
            key={i}
            className="absolute w-2.5 h-[3px] rounded-full"
            style={{
              left: `${x}%`,
              top: `${18 + ((i * 13) % 60)}px`,
              background: colores[i % 4],
              transform: `rotate(${(i * 47) % 180}deg)`,
            }}
          />
        )
      })}
    </div>
  )
}

/** Fila de "Lo que necesitas saber". */
function Dato({ icono, titulo, sub }: { icono: string; titulo: string; sub: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span
        className="material-symbols-outlined w-9 h-9 shrink-0 rounded-xl bg-c2-s2 text-c2-violeta flex items-center justify-center text-[20px]"
        aria-hidden="true"
      >
        {icono}
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-bold text-text-primary">{titulo}</p>
        <p className="text-[12px] text-c2-muted">{sub}</p>
      </div>
    </li>
  )
}

export interface ResultadoInscripcion {
  /** Puesto en la lista de espera si el evento estaba lleno. */
  espera?: number
}

/**
 * Hoja para inscribirse a un evento gratis: el evento, lo que necesitas saber y los cupos. Al
 * confirmar cambia al pase "¡Estás dentro!" (o lista de espera si ya no habia cupo).
 */
export function HojaInscripcion({
  evento,
  onCerrar,
  onConfirmar,
  minutos,
  cupo,
}: {
  evento: Evento | null
  onCerrar: () => void
  onConfirmar: () => Promise<ResultadoInscripcion | void>
  /** Tiempo estimado segun el ritmo del usuario, si se conoce. */
  minutos?: number | null
  /** Cupo maximo; por defecto el del evento. */
  cupo?: number | null
}) {
  // El numero del pase se fija al confirmar: luego el evento ya cuenta al nuevo inscrito.
  const [listo, setListo] = useState<(ResultadoInscripcion & { numero: number }) | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [aviso, mostrarAviso] = useAviso()
  useEffect(() => {
    setListo(null)
    setEnviando(false)
  }, [evento?.id])
  if (!evento) return null

  const total = cupo ?? evento.cupo ?? null
  const inscritos = evento.participantes
  const lleno = total != null && inscritos >= total
  const libres = total != null ? Math.max(total - inscritos, 0) : null
  const comoLlegar = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${evento.ubicacion}, Loja, Ecuador`)}`

  const confirmar = async () => {
    setEnviando(true)
    try {
      const numero = inscritos + 1
      setListo({ ...((await onConfirmar()) ?? {}), numero })
    } finally {
      setEnviando(false)
    }
  }
  const compartirPase = async () => {
    const r = await compartir(
      evento.titulo,
      `Me inscribí a ${evento.titulo}: ${evento.fecha}, ${evento.hora} en ${evento.ubicacion}. ¿Vienes?`
    )
    if (r === 'copiado') mostrarAviso('Enlace copiado')
    else if (r === 'error') mostrarAviso('No se pudo compartir')
  }

  if (listo) {
    const espera = listo.espera != null
    return (
      <Hoja
        abierta
        onCerrar={onCerrar}
        titulo={espera ? 'Estás en la lista de espera' : '¡Estás dentro!'}
        ocultarTitulo
        variante="completa"
        testId="inscripcion-lista"
      >
        <div className="relative px-5 pt-10 pb-6 flex flex-col gap-5 min-h-full bg-[radial-gradient(90%_40%_at_50%_0%,rgb(168_85_247/0.35),transparent_70%)]">
          {!espera && <Confeti />}
          <div className="text-center">
            <p
              className="font-display uppercase text-[40px] leading-none text-text-primary"
              aria-hidden="true"
            >
              {espera ? 'En lista de espera' : '¡Estás dentro!'}
            </p>
            <p className="mt-2 text-[13px] text-c2-muted">
              {espera
                ? `El evento está lleno. Tu puesto en la lista es el ${listo.espera}.`
                : 'Tu lugar está guardado. Nos vemos en la salida.'}
            </p>
          </div>
          <PaseEvento
            evento={evento}
            estado={espera ? 'espera' : 'inscrito'}
            esquina={espera ? `#${listo.espera} en espera` : `#${listo.numero}`}
            linea1={`${evento.ubicacion} · llega 30 min antes`}
            linea2="Lo encuentras siempre en Mis eventos"
          />
          <div className="mt-auto flex flex-col gap-3">
            <BotonPrincipal icono="ios_share" onClick={() => void compartirPase()}>
              Compartir mi inscripción
            </BotonPrincipal>
            <Link
              to={`/comunidad/eventos/${evento.id}`}
              onClick={onCerrar}
              className="w-full min-h-[48px] rounded-full font-bold text-[14px] text-text-primary bg-c2-s2 border border-white/15 hover:bg-c2-linea flex items-center justify-center"
            >
              Ver el evento
            </Link>
            <p className="text-center text-[11.5px] text-c2-muted">
              Gratis · Puedes cancelar desde el evento
            </p>
          </div>
        </div>
        <Aviso mensaje={aviso} />
      </Hoja>
    )
  }

  return (
    <Hoja abierta onCerrar={onCerrar} titulo="Confirma tu lugar" testId="inscripcion-confirmar">
      <div className="px-5 pb-5 flex flex-col gap-4">
        <p className="-mt-1 text-[12.5px] text-c2-muted">
          Revisa los datos y queda inscrito al instante
        </p>
        <FilaEventoMini evento={evento} />
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-c2-muted mb-3">
            Lo que necesitas saber
          </p>
          <ul className="space-y-3">
            <Dato
              icono="calendar_month"
              titulo={`${evento.fecha} · ${evento.hora}`}
              sub="Llega 30 min antes de la salida"
            />
            <Dato
              icono="location_on"
              titulo={evento.ubicacion}
              sub={
                <a
                  href={comoLlegar}
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-text-primary"
                >
                  Cómo llegar
                </a>
              }
            />
            <Dato
              icono="timer"
              titulo={
                minutos != null
                  ? `${evento.distanciaKm} km · unos ${minutos} min a tu ritmo`
                  : `${evento.distanciaKm} km`
              }
              sub={minutos != null ? 'Según tus últimas carreras' : 'Distancia del recorrido'}
            />
          </ul>
        </div>
        <div className="rounded-[18px] bg-c2-s2 border border-white/10 p-3.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-bold text-text-primary">
              {inscritos} {inscritos === 1 ? 'va' : 'van'}
            </span>
            {libres != null && (
              <span className={`font-semibold ${lleno ? 'text-alerta' : 'text-c2-menta'}`}>
                {lleno ? 'Sin cupos' : `${libres} ${libres === 1 ? 'libre' : 'libres'}`}
              </span>
            )}
          </div>
          <BarraCupo inscritos={inscritos} cupo={total} tipo={tipoDe(evento)} className="mt-2" />
        </div>
        <BotonPrincipal
          icono={lleno ? 'hourglass_top' : 'check_circle'}
          onClick={() => void confirmar()}
          disabled={enviando}
          testId="confirmar-inscripcion"
        >
          {enviando
            ? 'Inscribiendo...'
            : lleno
              ? 'Unirme a la lista de espera'
              : 'Confirmar inscripción'}
        </BotonPrincipal>
        <p className="-mt-1 text-center text-[11.5px] text-c2-muted">
          Gratis · Puedes cancelar desde el evento
        </p>
      </div>
    </Hoja>
  )
}
