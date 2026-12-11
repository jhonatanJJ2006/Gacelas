import { EstadoVacio } from '../../../shared/ui/Portada'
import { CifraTexto, Confeti } from '../../../shared/ui/Animaciones'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { nuevoRecord } from '../../../shared/kernel/estadisticas'
import { rachaTrasCarrera } from '../../../shared/kernel/rachas'
import {
  fechaPlantillaMs,
  HANDLE_RUNCITY,
  recortarExtremos,
  SITIO,
  type DatosCompartir,
} from '../../../shared/lib/compartir'
import { formatearMs, formatearRitmo, Unidades } from '../../../shared/lib/geo'
import { CompartirDialogo } from '../../../shared/ui/CompartirDialogo'
import { MapaGoogle } from '../../../shared/ui/MapaGoogle'
import { TrazadoRuta } from '../../../shared/ui/TrazadoRuta'
import { useIdentidad } from '../../identidad/api'
import {
  desnivelPositivo,
  ETIQUETAS_RUTA,
  perfilElevacion,
  trazoParaRuta,
  useRutas,
} from '../../rutas/api'
import { descartarCarrera, tracker, useCarrera } from '../application/carreraStore'
import { useActividad } from '../application/estado'
import { carreraATcx, nombreTcx } from '../domain/analisis'
import { carreraAGpx, nombreGpx } from '../domain/gpx'
import { caloriasEstimadas } from '../domain/metricas'
import { ritmoPromedio, tituloPorHora } from '../domain/runTracker'
import { descargarTexto } from './descargar'
import { GraficoElevacion, GraficoRitmo } from './GraficosCarrera'
import { CelebracionRacha } from './Racha'
import { BotonRacha } from './VistaRacha'

export function ResumenPostCarrera() {
  const navigate = useNavigate()
  const e = useCarrera()
  const ajustes = useIdentidad((s) => s.ajustes)
  const guardarCarrera = useActividad((s) => s.guardarCarrera)
  const carreras = useActividad((s) => s.carreras)
  const [racha] = useState(() =>
    rachaTrasCarrera(carreras, { inicioMs: Date.now() }, ajustes.metaSemanal)
  )
  const m = ajustes.unidadesMetricas
  const [compartiendo, setCompartiendo] = useState(false)
  const [datosCompartir, setDatosCompartir] = useState<DatosCompartir | null>(null)
  const abrirCompartir = () => {
    setDatosCompartir({
      tipo: 'carrera',
      titulo: titulo.trim() || tituloPorHora(e.inicioMs),
      // Privacidad: oculta los puntos dentro de 300 m de la salida y llegada.
      puntos: recortarExtremos(e.puntos),
      distanciaKm: e.distanciaKm,
      segundos: e.segundos,
      ritmoSegKm: ritmoPromedio(e),
      desnivelM: e.desnivelM,
      rachaDias: racha.despues.diaria,
      enlace: SITIO,
      fechaMs: fechaPlantillaMs(e.inicioMs, Date.now() - (e.segundos || 0) * 1000),
      recordLabel: record?.etiqueta ?? null,
      handle: sesion?.username?.trim()
        ? `@${sesion.username.trim().replace(/^@+/, '')}`
        : HANDLE_RUNCITY,
    })
    setCompartiendo(true)
  }
  const [titulo, setTitulo] = useState('')
  const [nota, setNota] = useState('')
  const [publica, setPublica] = useState(ajustes.visibilidad !== 'privado')
  const [guardando, setGuardando] = useState(false)
  const sesion = useIdentidad((s) => s.sesion)
  const rutasSociales = useRutas((s) => s.rutasSociales)
  const publicarRuta = useRutas((s) => s.publicarRuta)
  const [comoRuta, setComoRuta] = useState(false)
  const [dificultad, setDificultad] = useState<'Fácil' | 'Moderado' | 'Difícil'>('Moderado')
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [errorRuta, setErrorRuta] = useState<string | null>(null)
  const puedeSerRuta = rutasSociales && !!sesion && e.puntos.length >= 2 && e.distanciaKm >= 0.3
  const saliendo = useRef(false)
  const [record] = useState(() =>
    e.fase === 'terminada'
      ? nuevoRecord(carreras, {
          distanciaKm: e.distanciaKm,
          segundos: e.segundos,
          parciales: e.parciales,
        })
      : null
  )
  const alturas = e.puntos.map((p) => p.altitudM).filter((a): a is number => a != null)

  // Tras guardar o descartar se vuelve a Inicio; al reiniciar la carrera no se pinta el resumen vacio.
  if (saliendo.current) return null
  if (e.fase !== 'terminada')
    return (
      <div
        className="pb-6 px-margin pt-8 flex flex-col items-center gap-4 text-center"
        data-testid="resumen-vacio"
      >
        <h1 className="font-title-md text-title-md text-text-primary">Resumen de Carrera</h1>
        <EstadoVacio
          icono="flag"
          titulo="No hay datos de carrera para guardar"
          texto="Empieza una carrera y, al terminarla, aquí verás tu recorrido, ritmo y récords."
        />
        <Link
          to="/inicio"
          className="forma-boton-c2 bg-primary-600 text-on-primary px-6 h-12 inline-flex items-center font-label-lg"
        >
          Volver al inicio
        </Link>
      </div>
    )

  const guardar = async () => {
    setGuardando(true)
    const carrera = tracker.aCarreraGuardada(titulo, nota, publica)
    await guardarCarrera(carrera)
    if (comoRuta && puedeSerRuta) {
      try {
        const trazo = trazoParaRuta(e.puntos)
        const perfil = await perfilElevacion(trazo).catch(() => [])
        await publicarRuta({
          perfilElevacion: perfil,
          nombre: (titulo.trim() || tituloPorHora(e.inicioMs)).slice(0, 80),
          descripcion: nota.trim(),
          dificultad,
          etiquetas,
          puntos: trazo,
          elevacionM: perfil.length > 1 ? desnivelPositivo(perfil) : e.desnivelM,
          actividadId: carrera.id,
        })
      } catch (err) {
        setErrorRuta(err instanceof Error ? err.message : 'No se pudo publicar la ruta')
        setGuardando(false)
        return
      }
    }
    saliendo.current = true
    navigate('/inicio', { replace: true, state: { aviso: 'Carrera guardada en tu perfil' } })
    tracker.reiniciar()
  }

  const descartar = () => {
    saliendo.current = true
    navigate('/inicio', { replace: true, state: { aviso: 'Carrera descartada' } })
    descartarCarrera()
  }

  return (
    <div className="w-full min-h-screen bg-surface flex flex-col">
      <header className="px-margin py-4">
        <button
          onClick={descartar}
          aria-label="Cerrar sin guardar"
          className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </header>

      <main className="lg:w-full lg:max-w-5xl lg:mx-auto flex-1 px-6 pb-8 overflow-auto">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-primary-600/20 to-surface-container border border-border-subtle p-6 mb-4 text-center">
          <Confeti activo={Boolean(record)} />
          <div className="mov-pop w-20 h-20 rounded-full border-4 border-primary bg-surface-container flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-[40px] text-primary">
              {record ? 'military_tech' : 'check_circle'}
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-text-primary">
            ¡Excelente zancada, gacela!
          </h1>
          <p className="font-body-md text-body-md text-text-secondary">Carrera completada</p>
          {record && (
            <p className="mt-1 text-primary font-semibold" data-testid="nuevo-record">
              Nuevo récord personal en {record.etiqueta}
            </p>
          )}
          <p className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-body-sm text-text-secondary">
            <span className="material-symbols-outlined text-[16px]">location_on</span>
            {new Date(e.inicioMs || Date.now()).toLocaleString('es-EC', {
              weekday: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            • Loja, Ecuador
          </p>
        </section>

        <CelebracionRacha antes={racha.antes} despues={racha.despues} />
        <div className="flex justify-center mb-4">
          <BotonRacha conTexto testId="abrir-racha-resumen" />
        </div>

        <section className="rounded-3xl bg-surface-container border border-border-subtle overflow-hidden mb-4">
          <div className="h-48 relative">
            <MapaGoogle
              puntos={e.puntos}
              className="w-full h-full"
              alternativa={<TrazadoRuta puntos={e.puntos} className="w-full h-full" />}
            />
            {alturas.length > 1 && (
              <span className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/60 text-on-primary text-label-sm">
                {Math.round(Math.min(...alturas))} m - {Math.round(Math.max(...alturas))} m
              </span>
            )}
          </div>
        </section>

        <section className="rounded-3xl bg-surface-container border border-border-subtle p-5 mb-3">
          <div className="text-label-md text-text-secondary uppercase tracking-wider">
            Distancia total
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className="font-metric-huge text-[48px] text-text-primary leading-none"
              data-testid="resumen-distancia"
            >
              <CifraTexto texto={Unidades.texto(e.distanciaKm, m)} />
            </span>
            <span className="text-primary font-semibold">{m ? 'Kilómetros' : 'Millas'}</span>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {(
            [
              [
                'Tiempo',
                formatearMs(e.segundos),
                'Tiempo en movimiento',
                'resumen-tiempo',
                'text-text-primary',
              ],
              [
                'Ritmo medio',
                formatearRitmo(Unidades.ritmo(ritmoPromedio(e), m)),
                Unidades.etiquetaRitmo(m),
                undefined,
                'text-primary',
              ],
              [
                'Desnivel (+)',
                `+${Math.round(e.desnivelM)} m`,
                'Subida acumulada',
                undefined,
                'text-success',
              ],
              [
                'Calorías',
                `${caloriasEstimadas(e.distanciaKm)}`,
                'kcal estimadas',
                undefined,
                'text-text-primary',
              ],
            ] as const
          ).map(([t, v, d, id, c]) => (
            <div
              key={t}
              className="rounded-2xl bg-surface-container border border-border-subtle p-4"
            >
              <div className="text-label-md text-text-secondary uppercase">{t}</div>
              <div className={`font-headline-lg text-headline-lg ${c}`} data-testid={id}>
                {t === 'Calorías' || t === 'Desnivel (+)' ? <CifraTexto texto={v} /> : v}
              </div>
              <div className="text-body-sm text-text-secondary">{d}</div>
            </div>
          ))}
          <div className="col-span-2 rounded-2xl bg-surface-container border border-border-subtle p-4 flex justify-between">
            <span className="text-text-secondary">Parciales</span>
            <span className="text-text-primary font-semibold">{e.parciales.length}</span>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <GraficoRitmo parciales={e.parciales} />
          <GraficoElevacion puntos={e.puntos} />
          {e.puntos.length > 0 && (
            <button
              type="button"
              data-testid="descargar-tcx"
              onClick={() =>
                descargarTexto(
                  nombreTcx(titulo.trim() || tituloPorHora(e.inicioMs), e.inicioMs),
                  carreraATcx({
                    titulo: titulo.trim() || tituloPorHora(e.inicioMs),
                    inicioMs: e.inicioMs,
                    segundos: e.segundos,
                    distanciaKm: e.distanciaKm,
                    puntos: e.puntos,
                  }),
                  'application/vnd.garmin.tcx+xml'
                )
              }
              className="w-full h-12 rounded-xl border border-border-subtle text-text-primary font-semibold"
            >
              Descargar TCX
            </button>
          )}
        </div>

        <div className="space-y-3">
          <input
            type="text"
            aria-label="Título de la carrera"
            value={titulo}
            onChange={(ev) => setTitulo(ev.target.value)}
            placeholder={tituloPorHora(e.inicioMs)}
            className="w-full h-12 px-4 bg-surface-container border border-border-subtle rounded-xl text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-600"
          />
          <textarea
            aria-label="Notas"
            value={nota}
            onChange={(ev) => setNota(ev.target.value)}
            placeholder="¿Cómo te fue?"
            rows={3}
            className="w-full px-4 py-3 bg-surface-container border border-border-subtle rounded-xl text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-600 resize-none"
          />
          <label className="flex items-center justify-between px-4 py-3 bg-surface-container border border-border-subtle rounded-xl cursor-pointer">
            <span className="font-body-md text-body-md text-text-primary">Hacer pública</span>
            <input
              type="checkbox"
              checked={publica}
              onChange={(ev) => setPublica(ev.target.checked)}
              className="w-5 h-5 accent-primary-600"
            />
          </label>
          {puedeSerRuta && (
            <div className="bg-surface-container border border-border-subtle rounded-xl">
              <label className="flex items-center justify-between px-4 py-3 cursor-pointer">
                <span className="font-body-md text-body-md text-text-primary">
                  Publicar también como ruta
                </span>
                <input
                  type="checkbox"
                  checked={comoRuta}
                  data-testid="publicar-ruta"
                  onChange={(ev) => setComoRuta(ev.target.checked)}
                  className="w-5 h-5 accent-primary-600"
                />
              </label>
              {comoRuta && (
                <div className="px-4 pb-4 space-y-3">
                  <p className="text-xs text-text-secondary">
                    Se publica el trazo completo (simplificado). Si sales de casa, mejor no la
                    publiques.
                  </p>
                  <div role="radiogroup" aria-label="Dificultad de la ruta" className="flex gap-2">
                    {(['Fácil', 'Moderado', 'Difícil'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        role="radio"
                        aria-checked={dificultad === d}
                        onClick={() => setDificultad(d)}
                        className={`flex-1 min-h-[40px] rounded-full text-sm font-semibold ${
                          dificultad === d
                            ? 'bg-primary-600 text-on-primary'
                            : 'bg-surface text-text-secondary'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Etiquetas">
                    {Object.entries(ETIQUETAS_RUTA).map(([k, v]) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={etiquetas.includes(k)}
                        onClick={() =>
                          setEtiquetas((x) =>
                            x.includes(k) ? x.filter((y) => y !== k) : [...x, k]
                          )
                        }
                        className={`min-h-[36px] px-3 rounded-full text-sm ${
                          etiquetas.includes(k)
                            ? 'bg-secondary-600 text-on-primary'
                            : 'bg-surface text-text-secondary'
                        }`}
                      >
                        #{v}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {errorRuta && (
            <p role="alert" className="text-sm text-peligro-texto">
              {errorRuta}
            </p>
          )}
        </div>

        <div className="mt-8 space-y-3">
          <button
            onClick={guardar}
            disabled={guardando}
            className="w-full h-14 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-on-primary font-bold text-base rounded-xl flex items-center justify-center gap-2 shadow-[0_8px_20px_-4px_rgba(123,31,162,0.35)] transition disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[20px]">save</span>
            <span>Guardar carrera</span>
          </button>
          {e.puntos.length > 0 && (
            <button
              type="button"
              data-testid="descargar-gpx"
              onClick={() =>
                descargarTexto(
                  nombreGpx(titulo.trim() || tituloPorHora(e.inicioMs)),
                  carreraAGpx({
                    titulo: titulo.trim() || tituloPorHora(e.inicioMs),
                    inicioMs: e.inicioMs,
                    puntos: e.puntos,
                  }),
                  'application/gpx+xml'
                )
              }
              className="w-full h-14 bg-surface-container border border-border-subtle text-text-primary font-bold rounded-xl"
            >
              Descargar GPX
            </button>
          )}
          {e.segundos > 0 && (
            <button
              onClick={abrirCompartir}
              data-testid="compartir-carrera"
              className="w-full h-14 bg-primary-600 text-on-primary font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg"
            >
              <span className="material-symbols-outlined text-[20px]">share</span>
              Compartir historia
            </button>
          )}
          <button
            onClick={descartar}
            className="w-full h-12 bg-transparent hover:bg-surface-container border border-border-subtle text-text-secondary font-medium text-sm rounded-xl flex items-center justify-center transition"
          >
            Descartar
          </button>
        </div>
      </main>
      {compartiendo && datosCompartir && (
        <CompartirDialogo datos={datosCompartir} onCerrar={() => setCompartiendo(false)} />
      )}
    </div>
  )
}
