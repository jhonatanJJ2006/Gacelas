import { EstadoVacio } from '../../../shared/ui/Portada'
import { CifraTexto, Confeti } from '../../../shared/ui/Animaciones'
import { useEffect, useMemo, useRef, useState } from 'react'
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
import { useIdentidad } from '../../identidad/api'
import {
  desnivelPositivo,
  ETIQUETAS_RUTA,
  fotoPortada,
  perfilElevacion,
  trazoParaRuta,
  useRutas,
} from '../../rutas/api'
import { descartarCarrera, tracker, useCarrera } from '../application/carreraStore'
import { useActividad } from '../application/estado'
import { carreraATcx, nombreTcx } from '../domain/analisis'
import { carreraAGpx, nombreGpx } from '../domain/gpx'
import { caloriasEstimadas } from '../domain/metricas'
import { elevacion, kilometros } from '../domain/resumen'
import { ritmoPromedio, tituloPorHora } from '../domain/runTracker'
import { descargarTexto } from './descargar'
import { CelebracionRacha } from './Racha'
import {
  DetalleKm,
  ElegirSensacion,
  LeyendaRitmo,
  type Logro,
  LogrosHoy,
  MapaResumen,
  PerfilAltura,
  TablaParciales,
} from './ResumenPiezas'
import { BotonRacha } from './VistaRacha'

/** El bucket post-images acepta hasta 5 MB y estos formatos (migracion 018). */
const FOTO_MAX_BYTES = 5 * 1024 * 1024
const FOTO_TIPOS = ['image/jpeg', 'image/png', 'image/webp']

export function ResumenPostCarrera() {
  const navigate = useNavigate()
  const e = useCarrera()
  const ajustes = useIdentidad((s) => s.ajustes)
  const sesion = useIdentidad((s) => s.sesion)
  const guardarCarrera = useActividad((s) => s.guardarCarrera)
  const subirFotoCarrera = useActividad((s) => s.subirFotoCarrera)
  const carreras = useActividad((s) => s.carreras)
  const [racha] = useState(() =>
    rachaTrasCarrera(carreras, { inicioMs: Date.now() }, ajustes.metaSemanal)
  )
  const m = ajustes.unidadesMetricas
  const [compartiendo, setCompartiendo] = useState(false)
  const [datosCompartir, setDatosCompartir] = useState<DatosCompartir | null>(null)
  const [titulo, setTitulo] = useState('')
  const [nota, setNota] = useState('')
  const [publica, setPublica] = useState(ajustes.visibilidad !== 'privado')
  const [vista3d, setVista3d] = useState(false)
  const [sensacion, setSensacion] = useState<number | null>(null)
  const [foto, setFoto] = useState<File | null>(null)
  const [vistaFoto, setVistaFoto] = useState<string | null>(null)
  const [errorFoto, setErrorFoto] = useState<string | null>(null)
  const [kmElegido, setKmElegido] = useState<number | null>(null)
  const [guardando, setGuardando] = useState(false)
  const rutasSociales = useRutas((s) => s.rutasSociales)
  const publicarRuta = useRutas((s) => s.publicarRuta)
  // Al guardar se deja de elegir la ruta activa: se lee una vez para la portada.
  const [rutaSeguida] = useState(() => {
    const { rutaActivaId, rutas } = useRutas.getState()
    return rutaActivaId ? (rutas.find((r) => r.id === rutaActivaId) ?? null) : null
  })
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
  const kms = useMemo(() => kilometros(e.parciales, e.puntos), [e.parciales, e.puntos])
  const relieve = useMemo(() => elevacion(e.puntos), [e.puntos])
  const ritmoMedio = ritmoPromedio(e)
  const kmVisto = kms.find((k) => k.numero === kmElegido) ?? null

  useEffect(() => {
    if (!foto || typeof URL.createObjectURL !== 'function') return
    const url = URL.createObjectURL(foto)
    setVistaFoto(url)
    return () => URL.revokeObjectURL(url)
  }, [foto])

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

  const tituloFinal = titulo.trim() || tituloPorHora(e.inicioMs)

  const abrirCompartir = () => {
    setDatosCompartir({
      tipo: 'carrera',
      titulo: tituloFinal,
      // Privacidad: oculta los puntos dentro de 300 m de la salida y llegada.
      puntos: recortarExtremos(e.puntos),
      distanciaKm: e.distanciaKm,
      segundos: e.segundos,
      ritmoSegKm: ritmoMedio,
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

  const elegirFoto = (archivo: File | null) => {
    setErrorFoto(null)
    if (!archivo) return
    if (!FOTO_TIPOS.includes(archivo.type)) return setErrorFoto('Elige una foto JPG, PNG o WebP.')
    if (archivo.size > FOTO_MAX_BYTES) return setErrorFoto('La foto pesa más de 5 MB.')
    setFoto(archivo)
  }

  const guardar = async () => {
    setGuardando(true)
    const carrera = {
      ...tracker.aCarreraGuardada(titulo, nota, publica),
      ...(sensacion != null ? { sensacion } : {}),
    }
    await guardarCarrera(carrera)
    if (comoRuta && puedeSerRuta) {
      try {
        const trazo = trazoParaRuta(e.puntos)
        const perfil = await perfilElevacion(trazo).catch(() => [])
        await publicarRuta({
          perfilElevacion: perfil,
          nombre: tituloFinal.slice(0, 80),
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
    const fotoSubida = foto ? await subirFotoCarrera(carrera.id, foto) : true
    saliendo.current = true
    navigate('/inicio', {
      replace: true,
      state: {
        aviso: fotoSubida
          ? 'Carrera guardada en tu perfil'
          : 'Carrera guardada. La foto no se pudo subir: necesitas sesión y conexión.',
      },
    })
    tracker.reiniciar()
  }

  const descartar = () => {
    saliendo.current = true
    navigate('/inicio', { replace: true, state: { aviso: 'Carrera descartada' } })
    descartarCarrera()
  }

  const descargarGpx = () =>
    descargarTexto(
      nombreGpx(tituloFinal),
      carreraAGpx({ titulo: tituloFinal, inicioMs: e.inicioMs, puntos: e.puntos }),
      'application/gpx+xml'
    )
  const descargarTcx = () =>
    descargarTexto(
      nombreTcx(tituloFinal, e.inicioMs),
      carreraATcx({
        titulo: tituloFinal,
        inicioMs: e.inicioMs,
        segundos: e.segundos,
        distanciaKm: e.distanciaKm,
        puntos: e.puntos,
      }),
      'application/vnd.garmin.tcx+xml'
    )

  const faltan = racha.despues.metaSemanal - racha.despues.carrerasSemana
  const kcal = caloriasEstimadas(e.distanciaKm, ajustes.pesoKg ?? undefined)
  const logros: Logro[] = [
    ...(record
      ? [
          {
            clave: 'record',
            icono: 'military_tech',
            titulo: `Récord ${record.etiqueta}`,
            cifra: record.segundos != null ? formatearMs(record.segundos) : 'Nuevo',
            detalle: 'Tu mejor marca',
            fondo: 'bg-gradient-to-br from-[#7B21CA] to-[#BE185D]',
          },
        ]
      : []),
    {
      clave: 'racha',
      icono: 'local_fire_department',
      titulo: 'Racha',
      cifra: `${racha.despues.diaria} ${racha.despues.diaria === 1 ? 'día' : 'días'}`,
      detalle: racha.despues.diaria > racha.antes.diaria ? 'Sumaste un día' : 'Sigue así',
      fondo: 'bg-gradient-to-br from-[#F59E0B] to-[#EA580C]',
    },
    {
      clave: 'meta',
      icono: 'flag',
      titulo: 'Meta semanal',
      cifra: `${racha.despues.carrerasSemana}/${racha.despues.metaSemanal}`,
      detalle:
        faltan <= 0
          ? 'Meta cumplida'
          : faltan === 1
            ? 'Te falta 1 carrera'
            : `Te faltan ${faltan} carreras`,
      fondo: 'bg-gradient-to-br from-[#1257A5] to-[#7B21CA]',
      progreso: racha.despues.metaSemanal
        ? racha.despues.carrerasSemana / racha.despues.metaSemanal
        : 0,
    },
    {
      clave: 'energia',
      icono: 'bolt',
      titulo: 'Energía',
      cifra: `${kcal}`,
      detalle: 'kcal estimadas',
      fondo: 'bg-gradient-to-br from-[#09714F] to-[#1257A5]',
    },
  ]
  const portada = rutaSeguida ? fotoPortada(rutaSeguida) : null
  const lugar = sesion?.ubicacion?.trim()
  const metaRecienCumplida =
    racha.despues.carrerasSemana >= racha.despues.metaSemanal &&
    racha.antes.carrerasSemana < racha.despues.metaSemanal

  return (
    <div className="w-full min-h-screen bg-c2-bg flex flex-col">
      <main className="w-full max-w-2xl mx-auto flex-1 pb-36">
        {/* Llegada: el mapa ocupa la pantalla y las cifras van encima. */}
        <section className="relative h-[62vh] min-h-[420px] max-h-[640px] overflow-hidden">
          <div className="absolute inset-0" data-testid="resumen-mapa">
            <MapaResumen puntos={e.puntos} kms={kms} kmElegido={kmElegido} modo3d={vista3d} />
          </div>
          <Confeti activo={Boolean(record)} />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-c2-bg via-c2-bg/85 to-transparent pointer-events-none" />
          <header className="absolute top-0 inset-x-0 px-4 pt-[max(env(safe-area-inset-top),12px)]">
            <div className="flex items-center gap-2">
              <button
                onClick={descartar}
                aria-label="Cerrar sin guardar"
                className="w-[42px] h-[42px] rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
              <button
                type="button"
                onClick={() => setVista3d((v) => !v)}
                aria-pressed={vista3d}
                aria-label={vista3d ? 'Ver el mapa en 2D' : 'Ver el mapa en 3D'}
                className="ml-auto h-[42px] w-[60px] rounded-full bg-black/45 border border-white/15 backdrop-blur text-white text-[13px] font-bold"
              >
                {vista3d ? '2D' : '3D'}
              </button>
              {e.segundos > 0 && (
                <button
                  type="button"
                  onClick={abrirCompartir}
                  aria-label="Compartir carrera"
                  className="w-[42px] h-[42px] rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white"
                >
                  <span className="material-symbols-outlined text-[20px]">ios_share</span>
                </button>
              )}
            </div>
            {e.puntos.length > 1 && (
              <div className="mt-2.5">
                <LeyendaRitmo />
              </div>
            )}
          </header>
          <div className="absolute inset-x-0 bottom-0 px-[18px] pb-2">
            <div className="flex flex-wrap gap-2 mb-2">
              {record && (
                <span
                  className="inline-flex items-center gap-1 h-6 px-[9px] rounded-full bg-amber-400 text-[#3C2400] text-[10.5px] font-bold"
                  data-testid="nuevo-record"
                >
                  <span
                    className="material-symbols-outlined text-[14px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    star
                  </span>
                  Récord en {record.etiqueta}
                </span>
              )}
              {metaRecienCumplida && (
                <span className="inline-flex items-center gap-1 h-6 px-[9px] rounded-full bg-[#0A1E1A]/85 border border-c2-menta/55 text-c2-menta text-[10.5px] font-bold">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    check
                  </span>
                  Objetivo cumplido
                </span>
              )}
            </div>
            <p className="sr-only">Carrera completada</p>
            <h1 className="font-display text-[31px] leading-[1.05] text-text-primary uppercase">
              {tituloFinal}
            </h1>
            <p className="text-[13px] text-text-secondary mt-1">
              {new Date(e.inicioMs || Date.now()).toLocaleString('es-EC', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
              {lugar ? ` · ${lugar}` : ''}
            </p>
            <dl className="mt-5 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <dt className="text-[10.5px] font-bold uppercase tracking-wider text-c2-muted">
                  Distancia
                </dt>
                <dd className="flex items-baseline gap-1.5">
                  <span
                    className="font-metric-huge text-[76px] leading-[0.95] text-text-primary"
                    data-testid="resumen-distancia"
                  >
                    <CifraTexto texto={Unidades.texto(e.distanciaKm, m)} />
                  </span>
                  <span className="text-[15px] font-semibold text-c2-muted">{m ? 'km' : 'mi'}</span>
                </dd>
              </div>
              <div className="shrink-0 w-[130px] space-y-2">
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-wider text-c2-muted">
                    Ritmo
                  </dt>
                  <dd className="flex items-baseline gap-1">
                    <span className="font-display text-[34px] leading-none text-c2-menta">
                      {formatearRitmo(Unidades.ritmo(ritmoMedio, m))}
                    </span>
                    <span className="text-[11.5px] font-semibold text-c2-muted">
                      {Unidades.etiquetaRitmo(m)}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-wider text-c2-muted">
                    Tiempo
                  </dt>
                  <dd
                    className="font-display text-[34px] leading-none text-text-primary"
                    data-testid="resumen-tiempo"
                  >
                    {formatearMs(e.segundos)}
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </section>

        <div className="px-6">
          <CelebracionRacha antes={racha.antes} despues={racha.despues} />
        </div>

        <div className="mt-4">
          <LogrosHoy logros={logros} />
          <div className="flex justify-center mt-3">
            <BotonRacha conTexto testId="abrir-racha-resumen" />
          </div>
        </div>

        <div className="px-6 mt-5 space-y-4">
          {kmVisto && <DetalleKm km={kmVisto} mediaSegKm={ritmoMedio} metricas={m} />}
          <TablaParciales kms={kms} kmElegido={kmElegido} onElegir={setKmElegido} metricas={m} />
          {relieve && (
            <PerfilAltura
              puntos={e.puntos}
              kms={kms}
              resumen={relieve}
              kmElegido={kmElegido}
              onElegir={setKmElegido}
            />
          )}

          {/* Cuentalo: foto, como se sintio, titulo y notas. */}
          <section
            className="rounded-3xl bg-c2-card border border-c2-linea p-4 space-y-4"
            data-testid="resumen-cuentalo"
          >
            <h2 className="font-title-md text-title-md text-text-primary">Cuéntalo</h2>
            <div className={`grid gap-3 ${portada ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {portada && (
                <figure
                  className="relative h-36 rounded-2xl overflow-hidden"
                  data-testid="resumen-ruta-seguida"
                >
                  <img
                    src={portada}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <figcaption className="absolute left-2 bottom-2 right-2 px-2 py-1 rounded-full bg-black/55 backdrop-blur text-white text-[11px] font-semibold truncate">
                    Ruta que seguiste · {rutaSeguida?.nombre}
                  </figcaption>
                </figure>
              )}
              <label
                className="relative h-36 rounded-2xl border-2 border-dashed border-c2-linea bg-c2-s2 flex flex-col items-center justify-center gap-1 cursor-pointer overflow-hidden text-text-secondary hover:text-text-primary"
                data-testid="resumen-foto"
              >
                {vistaFoto ? (
                  <img
                    src={vistaFoto}
                    alt="Foto de la carrera"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[30px]">add_a_photo</span>
                    <span className="text-[13px] font-semibold px-2 truncate max-w-full">
                      {foto ? foto.name : 'Añade una foto'}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept={FOTO_TIPOS.join(',')}
                  aria-label="Foto de la carrera"
                  className="sr-only"
                  onChange={(ev) => elegirFoto(ev.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            {foto && (
              <button
                type="button"
                onClick={() => {
                  setFoto(null)
                  setVistaFoto(null)
                }}
                className="text-[13px] text-text-secondary underline"
              >
                Quitar la foto
              </button>
            )}
            {errorFoto && (
              <p role="alert" className="text-sm text-peligro-texto">
                {errorFoto}
              </p>
            )}
            <ElegirSensacion valor={sensacion} onCambiar={setSensacion} />
            <input
              type="text"
              aria-label="Título de la carrera"
              value={titulo}
              onChange={(ev) => setTitulo(ev.target.value)}
              placeholder={tituloPorHora(e.inicioMs)}
              className="w-full h-12 px-4 bg-c2-s2 border border-c2-linea rounded-xl text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-600"
            />
            <textarea
              aria-label="Notas"
              value={nota}
              onChange={(ev) => setNota(ev.target.value)}
              placeholder="¿Cómo te fue?"
              rows={3}
              className="w-full px-4 py-3 bg-c2-s2 border border-c2-linea rounded-xl text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-600 resize-none"
            />
            <label className="flex items-center justify-between px-4 py-3 bg-c2-s2 rounded-xl cursor-pointer">
              <span>
                <span className="block font-body-md text-body-md text-text-primary">
                  Pública en Comunidad
                </span>
                <span className="block text-[12px] text-text-secondary">
                  Tus amigos la verán en el feed
                </span>
              </span>
              <input
                type="checkbox"
                checked={publica}
                onChange={(ev) => setPublica(ev.target.checked)}
                className="w-5 h-5 accent-primary-600"
              />
            </label>
            {puedeSerRuta && (
              <div className="bg-c2-s2 rounded-xl">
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
                    <div
                      role="radiogroup"
                      aria-label="Dificultad de la ruta"
                      className="flex gap-2"
                    >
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
                              : 'bg-c2-card text-text-secondary'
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
                              : 'bg-c2-card text-text-secondary'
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
            <div className="flex flex-wrap gap-2 pt-1">
              {e.puntos.length > 0 && (
                <>
                  <button
                    type="button"
                    data-testid="descargar-gpx"
                    onClick={descargarGpx}
                    className="h-10 px-4 rounded-full bg-c2-s2 text-text-primary text-[13px] font-semibold inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    GPX
                  </button>
                  <button
                    type="button"
                    data-testid="descargar-tcx"
                    onClick={descargarTcx}
                    className="h-10 px-4 rounded-full bg-c2-s2 text-text-primary text-[13px] font-semibold inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    TCX
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={descartar}
                className="h-10 px-4 rounded-full border border-c2-linea text-text-secondary text-[13px] font-semibold ml-auto"
              >
                Descartar
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Una sola barra para guardar, siempre a mano. */}
      <div
        className="fixed bottom-0 inset-x-0 z-30 bg-c2-bg/90 backdrop-blur border-t border-c2-linea px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        data-testid="barra-guardar"
      >
        <div className="max-w-2xl mx-auto flex gap-3">
          {e.segundos > 0 && (
            <button
              onClick={abrirCompartir}
              data-testid="compartir-carrera"
              aria-label="Compartir historia"
              className="w-[58px] h-[58px] shrink-0 rounded-[20px] bg-[#202638] border border-white/15 text-text-primary flex items-center justify-center"
            >
              <span className="material-symbols-outlined">ios_share</span>
            </button>
          )}
          <button
            onClick={guardar}
            disabled={guardando}
            className="flex-1 h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 active:scale-[0.98] text-white flex items-center justify-center gap-2 text-[17px] font-semibold shadow-[0_8px_22px_rgba(168,85,247,0.45)] transition disabled:opacity-60"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              check
            </span>
            {publica ? 'Guardar y publicar' : 'Guardar carrera'}
          </button>
        </div>
      </div>
      {compartiendo && datosCompartir && (
        <CompartirDialogo datos={datosCompartir} onCerrar={() => setCompartiendo(false)} />
      )}
    </div>
  )
}
