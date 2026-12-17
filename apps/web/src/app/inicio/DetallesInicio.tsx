import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useActividad } from '../../contexts/actividad/api'
import { useIdentidad } from '../../contexts/identidad/api'
import {
  carrerasPorDiaSemana,
  inicioDia,
  inicioSemana,
  MESES_CORTOS,
} from '../../shared/kernel/estadisticas'
import { formatearHms, formatearRitmo, Unidades } from '../../shared/lib/geo'
import { Anillo } from '../../shared/ui/Visual'

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

function Encabezado({ titulo }: { titulo: string }) {
  const navigate = useNavigate()
  return (
    <header className="flex items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-2 lg:px-0">
      <button
        type="button"
        onClick={() => navigate(-1)}
        aria-label="Atrás"
        className="w-11 h-11 rounded-full flex items-center justify-center text-text-primary hover:bg-surface-container"
      >
        <span aria-hidden="true" className="material-symbols-outlined">
          arrow_back
        </span>
      </button>
      <h1 className="titular-c2 text-[24px] leading-none text-text-primary">{titulo}</h1>
    </header>
  )
}

function Celda({
  rotulo,
  valor,
  unidad,
  color = 'text-text-primary',
  tamano = 'text-[20px]',
  testId,
}: {
  rotulo: string
  valor: string
  unidad?: string
  color?: string
  tamano?: string
  testId?: string
}) {
  return (
    <div className="rounded-xl bg-c2-s2 px-3 py-2 min-w-0" data-testid={testId}>
      <p className="rotulo-c2 !text-[9.5px] truncate">{rotulo}</p>
      <p className="flex items-baseline gap-1 min-w-0">
        <span className={`cifra-c2 leading-tight truncate ${tamano} ${color}`}>{valor}</span>
        {unidad ? <span className="text-[11px] text-c2-muted">{unidad}</span> : null}
      </p>
    </div>
  )
}

function Tarjeta({
  children,
  className = '',
  testId,
}: {
  children: ReactNode
  className?: string
  testId?: string
}) {
  return (
    <div
      className={`panel-c2 bg-c2-card border border-c2-linea p-4 ${className}`}
      data-testid={testId}
    >
      {children}
    </div>
  )
}

/** "4 - 10 dic", como rangoSemana de Android. */
export function rangoSemana(inicioMs: number): string {
  const lunes = new Date(inicioMs)
  const domingo = new Date(inicioMs)
  domingo.setDate(domingo.getDate() + 6)
  return `${lunes.getDate()} - ${domingo.getDate()} ${MESES_CORTOS[domingo.getMonth()]!.toLowerCase()}`
}

/** "Esta semana" (Android SemanaScreen): resumen y un dia por fila; se puede ir a semanas anteriores. */
export function SemanaPagina() {
  const carreras = useActividad((s) => s.carreras)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const metaKm = useIdentidad((s) => s.ajustes.metaKmSemana) || 25
  const ahora = useMemo(() => Date.now(), [])
  const [atras, setAtras] = useState(0)
  const inicio = useMemo(() => {
    const d = new Date(inicioSemana(ahora))
    d.setDate(d.getDate() - 7 * atras)
    return d.getTime()
  }, [ahora, atras])
  const dias = useMemo(() => carrerasPorDiaSemana(carreras, inicio), [carreras, inicio])
  const todas = dias.flat()
  const km = todas.reduce((s, c) => s + c.distanciaKm, 0)
  const seg = todas.reduce((s, c) => s + c.segundos, 0)
  const pct = metaKm > 0 ? Math.min(100, (km / metaKm) * 100) : 0
  const hoy = inicioDia(ahora)
  const u = Unidades.etiquetaDistancia(m)
  return (
    <div className="contenedor-escritorio max-w-3xl pb-space-3xl" data-testid="pagina-semana">
      <Encabezado titulo={atras === 0 ? 'Esta semana' : 'Semana anterior'} />
      <div className="px-4 lg:px-0 flex flex-col gap-3">
        <div className="flex items-center" data-testid="semana-selector">
          <button
            type="button"
            onClick={() => setAtras((a) => a + 1)}
            aria-label="Semana anterior"
            data-testid="semana-anterior"
            className="w-11 h-11 grid place-items-center text-text-primary"
          >
            <span aria-hidden="true" className="material-symbols-outlined">
              chevron_left
            </span>
          </button>
          <p className="flex-1 text-center text-[16px] font-semibold text-text-primary">
            {rangoSemana(inicio)}
          </p>
          <button
            type="button"
            onClick={() => setAtras((a) => Math.max(0, a - 1))}
            disabled={atras === 0}
            aria-label="Semana siguiente"
            data-testid="semana-siguiente"
            className="w-11 h-11 grid place-items-center text-text-primary disabled:opacity-30"
          >
            <span aria-hidden="true" className="material-symbols-outlined">
              chevron_right
            </span>
          </button>
        </div>
        <Tarjeta testId="semana-resumen" className="flex items-center gap-4">
          {metaKm > 0 ? (
            <Anillo
              pct={pct}
              tamano={92}
              grosor={10}
              texto={
                <span className="flex flex-col items-center">
                  <span className="text-[16px] font-bold text-text-primary">
                    {Math.floor(pct)}%
                  </span>
                  <span className="text-[10.5px] text-c2-muted">
                    de {Unidades.texto(metaKm, m, 0)} {u}
                  </span>
                </span>
              }
            />
          ) : null}
          <div className="flex-1 grid grid-cols-2 gap-2">
            <Celda
              rotulo="Distancia"
              valor={Unidades.texto(km, m, 1)}
              unidad={u}
              color="text-c2-violeta"
              tamano="text-[22px]"
            />
            <Celda rotulo="Carreras" valor={String(todas.length)} tamano="text-[22px]" />
            <Celda rotulo="Tiempo" valor={formatearHms(seg)} tamano="text-[18px]" />
            <Celda
              rotulo="Ritmo"
              valor={formatearRitmo(km > 0.01 ? Unidades.ritmo(Math.round(seg / km), m) : null)}
              unidad={Unidades.etiquetaRitmo(m)}
              tamano="text-[18px]"
            />
          </div>
        </Tarjeta>
        {dias.map((cs, i) => {
          const d = new Date(inicio)
          d.setDate(d.getDate() + i)
          const nombre = `${DIAS[i]} ${d.getDate()}`
          const ms = d.getTime()
          if (cs.length > 0) {
            const kmDia = cs.reduce((s, c) => s + c.distanciaKm, 0)
            const segDia = cs.reduce((s, c) => s + c.segundos, 0)
            const subida = Math.round(cs.reduce((s, c) => s + c.desnivelM, 0))
            return (
              <Link
                key={i}
                to={`/perfil/carrera/${cs[cs.length - 1]!.id}`}
                data-testid={`dia-${i}`}
                className="panel-c2 bg-c2-card border border-c2-violeta/50 p-4 flex flex-col gap-2"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[20px] text-c2-menta"
                  >
                    check_circle
                  </span>
                  <span className="flex-1 text-[16px] font-semibold text-text-primary">
                    {nombre}
                  </span>
                  {cs.length > 1 ? (
                    <span className="text-[12px] text-c2-muted">{cs.length} carreras</span>
                  ) : null}
                </span>
                <span className="grid grid-cols-4 gap-2">
                  <Celda
                    rotulo="Distancia"
                    valor={Unidades.texto(kmDia, m, 1)}
                    unidad={u}
                    color="text-c2-violeta"
                    tamano="text-[18px]"
                  />
                  <Celda rotulo="Tiempo" valor={formatearHms(segDia)} tamano="text-[15px]" />
                  <Celda
                    rotulo="Ritmo"
                    valor={formatearRitmo(
                      kmDia > 0.01 ? Unidades.ritmo(Math.round(segDia / kmDia), m) : null
                    )}
                    tamano="text-[15px]"
                  />
                  <Celda
                    rotulo="Subida"
                    valor={`+${subida}`}
                    unidad="m"
                    color="text-c2-cielo"
                    tamano="text-[15px]"
                  />
                </span>
              </Link>
            )
          }
          if (ms === hoy)
            return (
              <Tarjeta key={i} testId={`dia-${i}`} className="!border-c2-violeta">
                <div className="flex items-center gap-3" data-testid="dia-hoy">
                  <IconoDia icono="directions_run" acento />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-text-primary">{nombre} · Hoy</p>
                    <p className="text-[12.5px] text-c2-muted">
                      Aún estás a tiempo: una salida corta también suma a tu racha.
                    </p>
                  </div>
                  <Link
                    to="/correr"
                    className="h-10 px-4 shrink-0 rounded-xl bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-white text-[13px] font-bold grid place-items-center"
                  >
                    Correr
                  </Link>
                </div>
              </Tarjeta>
            )
          if (ms < hoy)
            return (
              <Tarjeta key={i} testId={`dia-${i}`}>
                <div className="flex items-center gap-3" data-testid="dia-sin-carrera">
                  <IconoDia icono="hourglass_empty" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-text-primary">{nombre}</p>
                    <p className="text-[12.5px] text-c2-muted">
                      Este día no corriste. El próximo es una nueva oportunidad.
                    </p>
                  </div>
                </div>
              </Tarjeta>
            )
          return (
            <Tarjeta key={i} testId={`dia-${i}`} className="opacity-55 !border-transparent">
              <div className="flex items-center gap-3">
                <IconoDia icono="event_available" />
                <div>
                  <p className="text-[14px] font-semibold text-text-primary">{nombre}</p>
                  <p className="text-[12.5px] text-c2-muted">Este día aún no llega.</p>
                </div>
              </div>
            </Tarjeta>
          )
        })}
      </div>
    </div>
  )
}

function IconoDia({ icono, acento = false }: { icono: string; acento?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`w-10 h-10 shrink-0 rounded-xl grid place-items-center bg-c2-s2 ${acento ? 'text-c2-violeta' : 'text-c2-muted'}`}
    >
      <span className="material-symbols-outlined text-[20px]">{icono}</span>
    </span>
  )
}

/**
 * "Pasos" (Android PasosScreen). Un navegador no puede leer el sensor de pasos del telefono, asi
 * que la web explica donde se cuentan y no muestra cifras inventadas.
 */
export function PasosPagina() {
  return (
    <div className="contenedor-escritorio max-w-3xl pb-space-3xl" data-testid="pagina-pasos">
      <Encabezado titulo="Pasos" />
      <div className="px-4 lg:px-0 flex flex-col gap-3">
        <Tarjeta
          testId="pasos-solo-android"
          className="flex flex-col items-center text-center gap-3 py-8"
        >
          <span
            aria-hidden="true"
            className="w-[120px] h-[120px] rounded-full grid place-items-center border-[10px] border-c2-menta/25"
          >
            <span className="material-symbols-outlined text-[48px] text-c2-menta">
              directions_walk
            </span>
          </span>
          <h2 className="titulo-panel !text-[20px]">Tus pasos se cuentan en el teléfono</h2>
          <p className="text-[13.5px] text-c2-muted max-w-[420px]">
            Gacelas usa el sensor de pasos del teléfono, y un navegador no puede leerlo. Abre la app
            de Gacelas en Android para ver tus pasos de hoy, tu semana y los últimos días.
          </p>
        </Tarjeta>
        <Tarjeta>
          <p className="rotulo-c2 !text-[10px]">En la app de Android verás</p>
          <ul className="mt-2 flex flex-col gap-2 text-[13.5px] text-text-primary">
            <ItemPasos icono="flag">Los pasos de hoy frente a la meta de 10.000</ItemPasos>
            <ItemPasos icono="bar_chart">
              El total, el promedio y el mejor día de la semana
            </ItemPasos>
            <ItemPasos icono="history">Tus pasos de los últimos 8 días</ItemPasos>
          </ul>
        </Tarjeta>
        <p className="text-[12px] text-c2-muted px-1">
          Los pasos los cuenta el sensor del teléfono, incluso con Gacelas cerrada, y el conteo
          vuelve a cero a medianoche.
        </p>
      </div>
    </div>
  )
}

function ItemPasos({ icono, children }: { icono: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <span aria-hidden="true" className="material-symbols-outlined text-[20px] text-c2-menta">
        {icono}
      </span>
      {children}
    </li>
  )
}
