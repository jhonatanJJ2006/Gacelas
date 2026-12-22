import { estiloEscalon } from '../../../shared/lib/movimiento'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TrazadoRuta } from '../../../shared/ui/TrazadoRuta'
import { aPuntosGps, useActividad } from '../../actividad/api'
import { useRutas } from '../../rutas/api'
import { decimal } from '../../../shared/lib/geo'
import {
  aCsv,
  aPdf,
  descargar,
  duracionTexto,
  etiquetaRango,
  NOMBRE_PERIODO,
  rangoPeriodo,
  reportePersonal,
  ritmoTexto,
  textoCompartir,
  type Periodo,
  type ReportePersonal,
} from '../api'

const DIA_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const cuando = (ms: number | null) => (ms == null ? '' : DIA_SEMANA[new Date(ms).getDay()])

/** Cambio frente al periodo anterior, con el signo y su color (verde si mejora). */
function Cambio({ texto, mejora }: { texto: string | null; mejora: boolean }) {
  if (!texto) return null
  return (
    <span className={`text-[12px] font-semibold ${mejora ? 'text-c2-menta' : 'text-c2-muted'}`}>
      {texto}
    </span>
  )
}

function Tile({
  etiqueta,
  valor,
  cambio,
  mejora,
  color = 'text-text-primary',
}: {
  etiqueta: string
  valor: string
  cambio: string | null
  mejora: boolean
  color?: string
}) {
  return (
    <div className="rounded-[20px] bg-c2-card border border-white/[.08] p-4 min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] text-c2-muted">{etiqueta}</span>
        <Cambio texto={cambio} mejora={mejora} />
      </div>
      <p className={`font-display text-[32px] leading-none mt-2 truncate ${color}`}>{valor}</p>
    </div>
  )
}

const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`
const signo = (n: number) => (n > 0 ? `+${n}` : `${n}`)

function variacion(a: number, b: number) {
  if (b === 0) return a > 0 ? 'nuevo' : 'igual'
  const p = Math.round(((a - b) / b) * 100)
  return `${p >= 0 ? '+' : ''}${p}% vs. anterior`
}

export function exportarCsv(rep: ReportePersonal) {
  const filas = rep.serie.map((s) => [s.etiqueta, s.km])
  return aCsv(
    ['Periodo', 'Km'],
    [
      ...filas,
      [],
      ['Carreras', rep.actual.carreras],
      ['Km', rep.actual.km],
      ['Tiempo (s)', rep.actual.segundos],
      ['Ritmo medio', ritmoTexto(rep.actual.ritmoSegKm)],
      ['Desnivel (m)', rep.actual.desnivelM],
    ]
  )
}

export function exportarPdf(rep: ReportePersonal) {
  return aPdf(`Mi reporte: ${NOMBRE_PERIODO[rep.periodo]}`, [
    {
      lineas: [
        etiquetaRango(rep),
        `Distancia: ${decimal(rep.actual.km)} km (anterior ${decimal(rep.previo.km)} km)`,
        `Carreras: ${rep.actual.carreras}   Tiempo: ${duracionTexto(rep.actual.segundos)}`,
        `Ritmo medio: ${ritmoTexto(rep.actual.ritmoSegKm)} /km   Desnivel: ${rep.actual.desnivelM} m`,
        `Racha actual: ${rep.racha.actual} dias (mejor ${rep.racha.mejor})`,
      ],
    },
    { titulo: 'Kilometros', barras: rep.serie.map((s) => ({ etiqueta: s.etiqueta, valor: s.km })) },
    {
      titulo: 'Rutas favoritas',
      lineas: rep.rutasFavoritas.length
        ? rep.rutasFavoritas.map((r) => `${r.nombre}: ${r.veces} veces`)
        : ['Sin rutas registradas en este periodo'],
    },
  ])
}

/** Reporte personal del corredor: semana, mes o año con comparacion y exportacion. */
export function MisReportes() {
  const navigate = useNavigate()
  const carreras = useActividad((s) => s.carreras)
  const rutas = useRutas((s) => s.rutas)
  const [periodo, setPeriodo] = useState<Periodo>('semana')
  const [atras, setAtras] = useState(0)
  const [aviso, setAviso] = useState<string | null>(null)
  const rep = useMemo(() => {
    const ref = atras === 0 ? Date.now() : rangoPeriodo(periodo, Date.now(), atras)[0]
    return reportePersonal(carreras, periodo, ref, rutas)
  }, [carreras, periodo, rutas, atras])
  const nombre = `gacelas-reporte-${periodo}-${new Date(rep.desdeMs).toISOString().slice(0, 10)}`
  const { actual: a, previo: p } = rep
  const maximo = Math.max(1, ...rep.serie.map((x) => x.km), ...rep.seriePrevia)
  const anterior = periodo === 'semana' ? 'la semana' : periodo === 'mes' ? 'el mes' : 'el año'

  const compartir = async () => {
    const texto = textoCompartir(rep)
    try {
      if (navigator.share) await navigator.share({ title: 'Mi reporte en Gacelas', text: texto })
      else {
        await navigator.clipboard.writeText(texto)
        setAviso('Resumen copiado al portapapeles')
      }
    } catch {
      /* cancelado */
    }
  }

  const minutos = Math.round((a.segundos - p.segundos) / 60)
  const difRitmo = a.ritmoSegKm != null && p.ritmoSegKm != null ? a.ritmoSegKm - p.ritmoSegKm : null
  const titulo = 'text-[11px] font-extrabold text-c2-violeta uppercase tracking-[.14em]'

  return (
    <div
      className="contenedor-escritorio max-w-3xl pb-36 bg-c2-bg min-h-screen"
      data-testid="mis-reportes"
    >
      <header className="flex items-center gap-3 px-margin pt-4 pb-3 lg:px-0">
        <button
          onClick={() => navigate(-1)}
          aria-label="Atrás"
          className="w-11 h-11 rounded-full bg-white/[.06] border border-white/10 flex items-center justify-center text-text-primary"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-display uppercase text-[28px] leading-none text-text-primary">
          Mis reportes
        </h1>
      </header>
      <div className="px-margin lg:px-0 space-y-5">
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-full bg-c2-card border border-white/10"
          role="tablist"
          aria-label="Periodo"
        >
          {(['semana', 'mes', 'anio'] as const).map((x) => (
            <button
              key={x}
              role="tab"
              aria-selected={periodo === x}
              onClick={() => {
                setPeriodo(x)
                setAtras(0)
              }}
              className={`h-10 rounded-full text-[14px] font-semibold ${periodo === x ? 'bg-white text-black' : 'text-c2-muted'}`}
            >
              {NOMBRE_PERIODO[x]}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <button
            onClick={() => setAtras((n) => n + 1)}
            aria-label="Periodo anterior"
            className="w-10 h-10 flex items-center justify-center text-c2-muted"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <p className="text-[14px] font-semibold text-text-primary" data-testid="rango-reporte">
            {etiquetaRango(rep)}
          </p>
          <button
            onClick={() => setAtras((n) => Math.max(0, n - 1))}
            disabled={atras === 0}
            aria-label="Periodo siguiente"
            className="w-10 h-10 flex items-center justify-center text-c2-muted disabled:opacity-30"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        </div>

        <section style={estiloEscalon(0)} aria-label="Distancia" className="mov-escalon space-y-2">
          <h2 className={titulo}>Distancia</h2>
          <p className="flex items-baseline gap-2">
            <span
              className="font-display text-[84px] leading-[0.9] text-text-primary"
              data-testid="km-reporte"
            >
              {decimal(a.km)}
            </span>
            <span className="text-c2-muted text-[18px] font-semibold">km</span>
          </p>
          <span
            className={`inline-flex items-center h-7 px-3 rounded-full text-[12px] font-semibold ${a.km < p.km ? 'bg-white/[.06] text-c2-muted' : 'bg-c2-menta/15 text-c2-menta'}`}
            data-testid="variacion-reporte"
          >
            {variacion(a.km, p.km)}
          </span>
        </section>

        <section
          key={`${periodo}-${atras}`}
          style={estiloEscalon(1)}
          className="mov-escalon rounded-[22px] bg-c2-card border border-white/[.08] p-4"
          data-testid="grafico-reporte"
          aria-label={periodo === 'anio' ? 'Km por mes' : 'Km por día'}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[14px] font-semibold text-text-primary">
              {periodo === 'anio' ? 'Por mes' : 'Por día'}
            </span>
            <span className="flex items-center gap-3 text-[11px] text-c2-muted">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-c2-violeta" /> este periodo
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-white/15" /> anterior
              </span>
            </span>
          </div>
          <div className="flex items-end gap-1 h-36">
            {rep.serie.map((x, i) => (
              <div
                key={`${x.etiqueta}-${i}`}
                className="flex-1 min-w-0 flex flex-col items-center gap-1"
              >
                <span className="text-[10px] text-text-primary h-3">
                  {x.km > 0 && rep.serie.length <= 12 ? decimal(x.km) : ''}
                </span>
                <div className="w-full flex items-end justify-center gap-[2px] h-28">
                  <span
                    className="mov-barra-v w-[38%] max-w-[10px] rounded-t bg-white/15"
                    style={{
                      height: `${(rep.seriePrevia[i]! / maximo) * 100}%`,
                      ...estiloEscalon(i),
                    }}
                  />
                  <span
                    className="mov-barra-v w-[38%] max-w-[10px] rounded-t bg-gradient-to-t from-c2-morado to-fuchsia-400"
                    style={{ height: `${(x.km / maximo) * 100}%`, ...estiloEscalon(i) }}
                  />
                </div>
                <span className="text-[10px] text-c2-muted truncate w-full text-center">
                  {rep.serie.length > 12 && i % 5 !== 0 ? '' : x.etiqueta}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-2 gap-2">
          <Tile
            etiqueta="Carreras"
            valor={String(a.carreras)}
            cambio={a.carreras !== p.carreras ? signo(a.carreras - p.carreras) : null}
            mejora={a.carreras > p.carreras}
          />
          <Tile
            etiqueta="Tiempo"
            valor={duracionTexto(a.segundos)}
            cambio={minutos !== 0 ? `${signo(minutos)} min` : null}
            mejora={minutos > 0}
          />
          <Tile
            etiqueta="Ritmo medio"
            valor={ritmoTexto(a.ritmoSegKm)}
            cambio={difRitmo ? `${signo(difRitmo)} s` : null}
            mejora={difRitmo != null && difRitmo < 0}
            color="text-c2-menta"
          />
          <Tile
            etiqueta="Subida"
            valor={`+${a.desnivelM} m`}
            cambio={a.desnivelM !== p.desnivelM ? `${signo(a.desnivelM - p.desnivelM)} m` : null}
            mejora={a.desnivelM > p.desnivelM}
          />
        </div>
        <p className="text-[12px] text-c2-muted -mt-2">
          Cada cambio es frente a {anterior} anterior.
        </p>

        <section
          style={estiloEscalon(2)}
          aria-label="Mejores marcas"
          className="mov-escalon space-y-2"
        >
          <h2 className={titulo}>Mejores marcas del periodo</h2>
          <ul className="flex gap-2 overflow-x-auto no-scrollbar -mx-margin px-margin lg:mx-0 lg:px-0">
            {(
              [
                [
                  'Más larga',
                  decimal(rep.mejores.masLargaKm),
                  'km',
                  rep.cuandoMejores.masLarga,
                  'bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white',
                ],
                [
                  'Mejor ritmo',
                  ritmoTexto(rep.mejores.mejorRitmoSegKm),
                  '/km',
                  rep.cuandoMejores.mejorRitmo,
                  'bg-emerald-950/70 border border-c2-menta/40 text-c2-menta',
                ],
                [
                  'Más subida',
                  `+${Math.round(rep.mejores.masDesnivelM)}`,
                  'm',
                  rep.cuandoMejores.masDesnivel,
                  'bg-sky-950/70 border border-c2-cielo/40 text-c2-cielo',
                ],
              ] as const
            ).map(([t, v, u, ms, estilo]) => (
              <li key={t} className={`shrink-0 w-[44%] max-w-[190px] rounded-[20px] p-4 ${estilo}`}>
                <span className="block text-[11px] font-extrabold uppercase tracking-wide opacity-90">
                  {t}
                </span>
                <span className="block font-display text-[38px] leading-none mt-2">{v}</span>
                <span className="block text-[12px] opacity-80 mt-1">
                  {u}
                  {ms != null ? ` · ${cuando(ms)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section
          style={estiloEscalon(3)}
          className="mov-escalon rounded-[20px] p-4 bg-amber-950/40 border border-amber-400/40 flex items-center gap-3"
        >
          <span
            className="material-symbols-outlined text-amber-300"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            local_fire_department
          </span>
          <span>
            <span className="block text-text-primary font-semibold">
              {dias(rep.racha.actual)} de racha
            </span>
            <span className="block text-[12.5px] text-c2-muted">
              Tu mejor racha es de {dias(rep.racha.mejor)}
            </span>
          </span>
        </section>

        <section
          style={estiloEscalon(4)}
          aria-label="Rutas que más corriste"
          className="mov-escalon space-y-2"
        >
          <h2 className={titulo}>Rutas que más corriste</h2>
          {rep.rutasFavoritas.length ? (
            <ul
              className="rounded-[20px] bg-c2-card border border-white/[.08] divide-y divide-white/[.06]"
              data-testid="rutas-favoritas"
            >
              {rep.rutasFavoritas.map((r) => {
                const ruta = rutas.find((x) => x.id === r.id)
                return (
                  <li key={r.id}>
                    <Link to={`/rutas/detalle/${r.id}`} className="flex items-center gap-3 p-3">
                      <span className="w-12 h-12 shrink-0 rounded-xl bg-c2-s2 overflow-hidden">
                        {ruta?.puntos && ruta.puntos.length > 1 && (
                          <TrazadoRuta
                            puntos={aPuntosGps(ruta.puntos)}
                            className="w-full h-full p-1"
                          />
                        )}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-text-primary font-semibold truncate">
                          {r.nombre}
                        </span>
                        <span className="block text-[12.5px] text-c2-muted">
                          {r.veces} {r.veces === 1 ? 'vez' : 'veces'}
                          {ruta ? ` · ${decimal(ruta.distanciaKm)} km` : ''}
                        </span>
                      </span>
                      <span className="material-symbols-outlined text-c2-muted">chevron_right</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-[13px] text-c2-muted">Corre una ruta guardada para verla aquí.</p>
          )}
        </section>
        {aviso && (
          <p role="status" className="text-[12px] text-c2-menta">
            {aviso}
          </p>
        )}
        <p className="text-[12px] text-c2-muted text-center">Solo tú ves tus reportes.</p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-c2-bg via-c2-bg/95 to-transparent pt-6 pb-[calc(env(safe-area-inset-bottom)+16px)] px-5">
        <div className="flex gap-3 max-w-3xl mx-auto">
          <button
            onClick={() => void compartir()}
            className="flex-1 h-14 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-semibold flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined">ios_share</span>
            Compartir
          </button>
          <button
            className="w-14 h-14 rounded-full bg-c2-card border border-white/10 text-[13px] font-bold text-text-primary"
            data-testid="exportar-csv"
            onClick={() => descargar(`${nombre}.csv`, exportarCsv(rep), 'text/csv;charset=utf-8')}
          >
            CSV
          </button>
          <button
            className="w-14 h-14 rounded-full bg-c2-card border border-white/10 text-[13px] font-bold text-text-primary"
            data-testid="exportar-pdf"
            onClick={() => descargar(`${nombre}.pdf`, exportarPdf(rep), 'application/pdf')}
          >
            PDF
          </button>
        </div>
      </div>
    </div>
  )
}
