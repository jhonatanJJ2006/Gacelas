import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Ruta } from '../../../../mocks/data'
import { kmMensual } from '../../../../shared/kernel/estadisticas'
import { rachaEnRiesgo } from '../../../../shared/kernel/rachas'
import type { CarreraGuardada } from '../../../../shared/kernel/tipos'
import { formatearHms, formatearRitmo, Unidades } from '../../../../shared/lib/geo'
import { CifraTexto } from '../../../../shared/ui/Animaciones'
import { Barras, diaLoja, MapaCalor, MiniMapa, Panel, Rotulo } from '../../../../shared/ui/Visual'
import { BotonRacha, useRacha } from '../../../actividad'
import { ListaLogros, useEstadoLogros } from '../../../comunidad'
import { useRutas } from '../../../rutas/api'
import { FilaCarrera } from './CarrerasPerfil'
import {
  carrerasDelPeriodo,
  carrerasPeriodoAnterior,
  kmPorSemanas,
  PERIODOS,
  semanasDe,
  SEMANA_MS,
  tendenciaPct,
  totales,
  type Periodo,
} from './perfilVista'

/*
 * Pestaña Resumen del Perfil: la distancia del periodo en grande con su tendencia, km por
 * semana frente a tu meta, constancia, logros y ultimas carreras.
 */

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

function Tendencia({ pct }: { pct: number | null }) {
  if (pct == null || pct === 0) return null
  const sube = pct > 0
  return (
    <span
      className={`inline-flex items-center gap-0.5 h-6 px-2 rounded-full text-[11.5px] font-semibold border ${sube ? 'text-c2-menta border-c2-menta/40 bg-c2-menta/10' : 'text-c2-muted border-c2-linea'}`}
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
        {sube ? 'trending_up' : 'trending_down'}
      </span>
      {sube ? '+' : ''}
      {pct}% que antes
    </span>
  )
}

function Celda({
  t,
  v,
  delta,
  color = 'text-text-primary',
  unidad,
}: {
  t: string
  v: string
  delta?: string | null
  color?: string
  unidad?: string
}) {
  return (
    <div className="panel-c2 bg-c2-card border border-c2-linea p-3 min-w-0">
      <Rotulo>{t}</Rotulo>
      <p className="mt-1.5 flex items-baseline justify-between gap-1 whitespace-nowrap">
        <span className={`cifra-c2 text-[26px] leading-none ${color}`}>
          <CifraTexto texto={v} />
        </span>
        <span className="text-[11px] text-c2-muted truncate">{delta ?? unidad ?? ''}</span>
      </p>
    </div>
  )
}

/** Barras de km por semana con la linea punteada de la meta semanal. */
function BarrasMeta({
  barras,
  meta,
  m,
}: {
  barras: { etiqueta: string; km: number }[]
  meta: number | null
  m: boolean
}) {
  const max = Math.max(1, meta ?? 0, ...barras.map((b) => b.km)) * 1.1
  const ult = barras.length - 1
  return (
    <div>
      <div
        className="relative h-[150px] flex items-end gap-1"
        role="img"
        aria-label="Kilómetros por periodo"
      >
        {meta != null && (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 border-t-2 border-dashed border-alerta/80"
            style={{ bottom: `${(meta / max) * 100}%` }}
          />
        )}
        {barras.map((b, i) => (
          <span
            key={`${b.etiqueta}-${i}`}
            title={`${b.etiqueta}: ${Unidades.texto(b.km, m, 1)} ${Unidades.etiquetaDistancia(m)}`}
            className={`flex-1 rounded-t-md ${
              i === ult
                ? 'bg-[linear-gradient(180deg,#E879F9,#A855F7)]'
                : meta != null && b.km >= meta
                  ? 'bg-c2-violeta/85'
                  : 'bg-c2-violeta/35'
            }`}
            style={{ height: `${Math.max(b.km > 0 ? 4 : 1.5, (b.km / max) * 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-c2-muted">
        <span>{barras[0]?.etiqueta}</span>
        <span className="text-c2-violeta font-semibold">
          {barras.length > 13 || meta == null ? 'Este mes' : 'Esta semana'}
        </span>
      </div>
    </div>
  )
}

export function ResumenPerfil({
  carreras,
  periodo,
  onPeriodo,
  metaKm,
  m,
  onBorrar,
  onVerCarreras,
  onVerLogros,
}: {
  carreras: CarreraGuardada[]
  periodo: Periodo
  onPeriodo: (p: Periodo) => void
  metaKm: number
  m: boolean
  onBorrar: (id: string) => void
  onVerCarreras: () => void
  onVerLogros: () => void
}) {
  const semanas = semanasDe(periodo)
  const [ahora] = useState(() => Date.now())
  const desde = new Date(carreras.at(-1)?.inicioMs ?? ahora)
  const act = useMemo(
    () => totales(carrerasDelPeriodo(carreras, semanas, ahora)),
    [carreras, semanas, ahora]
  )
  const ant = useMemo(
    () => totales(carrerasPeriodoAnterior(carreras, semanas, ahora)),
    [carreras, semanas, ahora]
  )
  const logros = useEstadoLogros()
  const u = Unidades.etiquetaDistancia(m)
  const porSemana = semanas === 4 || semanas === 12
  const barras = porSemana
    ? kmPorSemanas(carreras, semanas, ahora)
    : kmMensual(
        carreras,
        ahora,
        semanas === 52
          ? 12
          : Math.min(24, Math.max(6, Math.ceil((ahora - desde.getTime()) / (30 * 86_400_000)) + 1))
      ).map((x) => ({ etiqueta: x.etiqueta, km: x.km }))
  const textoPeriodo =
    periodo === 'Todo'
      ? 'desde el inicio'
      : periodo === 'Año'
        ? 'últimas 52 semanas'
        : `últimas ${semanas} semanas`
  const conAntes = ant.carreras > 0
  const dRitmo = act.ritmo != null && ant.ritmo != null ? act.ritmo - ant.ritmo : null

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12">
      <section
        className="lg:col-span-12"
        data-testid="estadisticas-historicas"
        aria-label="Cifras del periodo"
      >
        <div className="flex gap-2 mb-4" role="group" aria-label="Periodo">
          {PERIODOS.map(([p]) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === periodo}
              onClick={() => onPeriodo(p)}
              className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold border ${p === periodo ? 'bg-text-primary text-bg-primary border-text-primary' : 'border-c2-linea text-c2-muted hover:text-text-primary'}`}
            >
              {p}
            </button>
          ))}
        </div>
        <p className="rotulo-c2">Distancia · {textoPeriodo}</p>
        <div className="mt-1 flex flex-wrap items-end gap-x-3 gap-y-1">
          <span className="cifra-c2 text-[72px] lg:text-[88px] leading-[0.9] text-text-primary">
            <CifraTexto texto={Unidades.texto(act.km, m, 1)} />
          </span>
          <span className="text-[16px] text-c2-muted pb-2">{u}</span>
          <span className="pb-2">
            <Tendencia pct={conAntes ? tendenciaPct(act.km, ant.km) : null} />
          </span>
        </div>
        <p className="mt-1 text-[12px] text-c2-muted">
          {act.carreras} carreras, {textoPeriodo} · {formatearHms(act.segundos)} en movimiento
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 lg:max-w-[720px]">
          <Celda
            t="Carreras"
            v={String(act.carreras)}
            delta={
              conAntes && act.carreras !== ant.carreras
                ? `${act.carreras > ant.carreras ? '+' : ''}${act.carreras - ant.carreras}`
                : null
            }
          />
          <Celda
            t="Ritmo"
            v={formatearRitmo(Unidades.ritmo(act.ritmo, m))}
            color="text-c2-menta"
            delta={dRitmo ? `${dRitmo > 0 ? '+' : '−'}${Math.abs(dRitmo)} s` : null}
            unidad={Unidades.etiquetaRitmo(m)}
          />
          <Celda t="Subida" v={`+${Math.round(act.desnivelM)}`} color="text-c2-cielo" unidad="m" />
        </div>
      </section>

      <Panel
        titulo={porSemana ? 'Km por semana' : 'Km por mes'}
        className="lg:col-span-7"
        testId="km-mensual"
      >
        {porSemana && (
          <span className="absolute top-5 right-5 text-[12px] font-semibold text-alerta">
            Meta {Unidades.texto(metaKm, m, 0)} {u}
          </span>
        )}
        {carreras.length === 0 ? (
          <p className="text-[13px] text-c2-muted">
            Tus kilómetros aparecerán aquí cuando guardes carreras.
          </p>
        ) : (
          <BarrasMeta barras={barras} meta={porSemana ? metaKm : null} m={m} />
        )}
      </Panel>

      <Constancia className="lg:col-span-5" carreras={carreras} />

      <Panel
        titulo="Últimas carreras"
        className="lg:col-span-7"
        accion={
          carreras.length > 5
            ? { texto: `Ver las ${carreras.length}`, onClick: onVerCarreras }
            : undefined
        }
      >
        {carreras.length === 0 ? (
          <p className="text-[13px] text-c2-muted">
            Todavía no guardas carreras.{' '}
            <Link to="/correr" className="text-c2-violeta font-semibold">
              Graba la primera
            </Link>
            .
          </p>
        ) : (
          <ul className="divide-y divide-c2-linea -my-2">
            {carreras.slice(0, 5).map((c) => (
              <FilaCarrera key={c.id} c={c} m={m} onBorrar={onBorrar} />
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        titulo="Logros"
        className="lg:col-span-5"
        accion={{
          texto: `${logros.filter((x) => x.lograda).length} de ${logros.length}`,
          onClick: onVerLogros,
        }}
      >
        <ListaLogros modo="resumen" />
      </Panel>

      <RutasFavoritas className="lg:col-span-12" carreras={carreras} m={m} />
    </div>
  )
}

function Constancia({
  carreras,
  className = '',
}: {
  carreras: CarreraGuardada[]
  className?: string
}) {
  const r = useRacha()
  const porDia = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const c of carreras)
      mapa.set(diaLoja(c.inicioMs), (mapa.get(diaLoja(c.inicioMs)) ?? 0) + c.distanciaKm)
    return mapa
  }, [carreras])
  const desde = Date.now() - 26 * SEMANA_MS
  const en26 = carreras.filter((c) => c.inicioMs >= desde)
  const dias = [0, 0, 0, 0, 0, 0, 0]
  en26.forEach((c) => dias[(new Date(c.inicioMs).getDay() + 6) % 7]!++)
  const NOMBRES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos']
  const top = dias
    .map((n, i) => [n, i] as const)
    .sort((a, b) => b[0] - a[0])
    .filter(([n]) => n > 0)
    .slice(0, 2)
  return (
    <Panel titulo="Constancia" className={className} testId="tarjeta-racha">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <BotonRacha conTexto testId="abrir-racha-perfil" />
        <span
          className={`text-[11.5px] font-semibold px-2.5 py-1 rounded-full ${rachaEnRiesgo(r, Date.now()) ? 'bg-alerta/15 text-alerta' : 'bg-c2-morado/20 text-c2-violeta'}`}
        >
          Racha diaria <span data-testid="racha-diaria">{plural(r.diaria, 'día', 'días')}</span>,
          mejor {r.mejorDiaria}
        </span>
        <span className="text-[11.5px] font-semibold px-2.5 py-1 rounded-full bg-c2-menta/15 text-c2-menta">
          Racha semanal{' '}
          <span data-testid="racha-semanal">{plural(r.semanal, 'semana', 'semanas')}</span>
        </span>
      </div>
      <div data-testid="mapa-calor" className="overflow-x-auto no-scrollbar">
        <MapaCalor kmPorDia={porDia} semanas={26} />
      </div>
      <p className="mt-3 text-[11.5px] text-c2-muted">
        {plural(en26.length, 'carrera', 'carreras')} en 26 semanas.
        {top.length ? ` Corres más los ${top.map(([, i]) => NOMBRES[i]).join(' y ')}.` : ''}
      </p>
    </Panel>
  )
}

function RutasFavoritas({
  carreras,
  m,
  className = '',
}: {
  carreras: CarreraGuardada[]
  m: boolean
  className?: string
}) {
  const guardadas = useRutas((s) => s.rutasGuardadas)
  const rutas = useRutas((s) => s.rutas)
  const favoritas = guardadas
    .map((id) => rutas.find((r) => r.id === id))
    .filter((r): r is Ruta => !!r)
    .slice(0, 4)
  const horas = [5, 7, 9, 11, 13, 15, 17, 19]
  const conteo = horas.map(
    (h) =>
      carreras.filter((c) => {
        const x = new Date(c.inicioMs).getHours()
        return x >= h && x < h + 2
      }).length
  )
  if (!favoritas.length && !carreras.length) return null
  return (
    <Panel titulo="Rutas favoritas" className={className} accion={{ texto: 'Rutas', to: '/rutas' }}>
      <div className="flex flex-col lg:flex-row gap-5">
        <div className="flex-1 min-w-0">
          {favoritas.length === 0 ? (
            <p className="text-[13px] text-c2-muted">
              Guarda rutas con el marcador para verlas aquí.
            </p>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-2.5">
              {favoritas.map((r) => (
                <li key={r.id}>
                  <Link
                    to={`/rutas/${r.id}`}
                    className="flex items-center gap-3 hover:bg-c2-s2/40 rounded"
                  >
                    <MiniMapa
                      puntos={r.puntos}
                      ancho={56}
                      alto={36}
                      grosor={2}
                      className="w-14 h-9 rounded shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] text-text-primary font-semibold truncate">
                        {r.nombre}
                      </span>
                      <span className="block text-[11px] text-c2-muted">{`${Unidades.texto(r.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)}`}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        {carreras.length > 0 && (
          <div className="lg:w-[320px] shrink-0">
            <Rotulo className="mb-2">Cuándo corres</Rotulo>
            <Barras
              valores={conteo}
              etiquetas={horas.map((h) => `${h}h`)}
              resaltar={conteo.indexOf(Math.max(...conteo))}
              alto={56}
              formato={(v) => `${v} carreras`}
              className="!gap-1"
            />
          </div>
        )}
      </div>
    </Panel>
  )
}
