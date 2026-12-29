import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { formatearHms, formatearRitmo, Unidades } from '../../../shared/lib/geo'
import { claveMapas } from '../../../shared/lib/mapas'
import { MapaGoogle } from '../../../shared/ui/MapaGoogle'
import { pedirPermisoBrujula, usePermisoBrujula } from '../../../shared/lib/rumbo'
import { BotonReportarMapa, BotonVolverMapa } from '../../../shared/ui/BotonesMapa'
import { BotonRedondoMapa } from '../../../shared/ui/carrera/BannerGiro'
import { ChipHoja, DatoHoja, HojaCarrera } from '../../../shared/ui/carrera/HojaCarrera'
import { ModalC2, ResumenModal } from '../../../shared/ui/modales'
import { CifraRodante } from '../../../shared/ui/CifraRodante'
import { useMantener } from '../../../shared/ui/useMantener'
import { TrazadoRuta } from '../../../shared/ui/TrazadoRuta'
import { BotonTexto, Dialogo } from '../../../shared/ui/ui'
import { useIdentidad } from '../../identidad/api'
import { historial, registrarConsentimiento, vigente } from '../../legal/api'
import { AlertaZona, BotonSOS, HojaReportarIncidente, useSos } from '../../seguridad'
import {
  dejarDeCompartir,
  empezarACompartir,
  enviarPosicion,
  puedeCompartir,
  useCompartirEnVivo,
} from '../api'
import {
  descartarCarrera,
  finalizarCarrera,
  tracker,
  useCarrera,
} from '../application/carreraStore'
import { caloriasEstimadas } from '../domain/metricas'
import { estaActiva, ritmoPromedio } from '../domain/runTracker'
import { ObjetivoEnCarrera } from './ObjetivoEnCarrera'

export function CarreraEnCurso() {
  const navigate = useNavigate()
  const e = useCarrera()
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const [descartar, setDescartar] = useState(false)
  const saliendo = useRef(false)
  const [modalFin, setModalFin] = useState(false)
  const [modalPausa, setModalPausa] = useState(false)
  const [gpsAvisado, setGpsAvisado] = useState(false)
  const [vista3d, setVista3d] = useState(true)
  const [recentrar, setRecentrar] = useState(0)
  const [reportando, setReportando] = useState(false)
  const [hojaAbierta, setHojaAbierta] = useState(false)
  // Mantener Terminar 1,2 s termina y guarda sin el aviso (el toque corto sigue abriendolo).
  const terminarRef = useRef<() => void>(() => undefined)
  const mantenerFin = useMantener(() => terminarRef.current())
  const permisoBrujula = usePermisoBrujula()
  const sesion = useIdentidad((s) => s.sesion)
  const vivo = useCompartirEnVivo()
  const compartiendo = vivo.sesionId !== null
  // Compartir en vivo sin boton en el mapa: se pregunta una vez y queda en Ajustes (user_settings.prefs).
  const decisionVivo = useIdentidad((s) => s.ajustes.compartirEnVivo)
  const actualizarAjustes = useIdentidad((s) => s.actualizarAjustes)
  const puedeVivo = !!sesion && puedeCompartir()
  // Sin decision en Ajustes (otro dispositivo o datos borrados): se usa la ya dada en consents.
  useEffect(() => {
    if (!puedeVivo || decisionVivo != null) return
    const previa = vigente(historial(), 'ubicacion_visible')
    if (previa) void actualizarAjustes({ compartirEnVivo: previa.otorgado })
  }, [puedeVivo, decisionVivo, actualizarAjustes])
  const responderVivo = (v: boolean) => {
    void actualizarAjustes({ compartirEnVivo: v })
    void registrarConsentimiento('ubicacion_visible', v)
  }
  useEffect(() => {
    if (!puedeVivo) return
    if (decisionVivo === true && !compartiendo) void empezarACompartir()
    if (decisionVivo === false && compartiendo) void dejarDeCompartir()
  }, [puedeVivo, decisionVivo, compartiendo])
  const ultimo = e.puntos.at(-1)
  const ultimoGps = ultimo ? { lat: ultimo.lat, lng: ultimo.lng } : null
  useEffect(() => {
    if (compartiendo && e.fase === 'corriendo')
      void enviarPosicion(ultimo, e.distanciaKm, e.segundos)
  }, [compartiendo, e.fase, ultimo, e.distanciaKm, e.segundos])

  const voz = useIdentidad((s) => s.ajustes.anunciosVoz)
  const alertasZona = useIdentidad((s) => s.ajustes.alertasZona !== false)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const [bloqueo, setBloqueo] = useState(false)
  const altitud = (() => {
    const a = [...e.puntos].reverse().find((p) => p.altitudM != null)?.altitudM
    return a == null ? null : Math.round(a)
  })()
  const autopausa = useIdentidad((s) => s.ajustes.autopausa)
  const tramo = Math.floor(m ? e.distanciaKm : e.distanciaKm / 1.609)
  useEffect(() => {
    if (!voz || tramo < 1 || typeof speechSynthesis === 'undefined') return
    const u = new SpeechSynthesisUtterance(
      `${tramo} ${m ? 'kilómetros' : 'millas'}. Tiempo ${formatearHms(e.segundos)}.`
    )
    u.lang = 'es-EC'
    speechSynthesis.speak(u)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tramo, voz])
  // Autopausa: sin puntos GPS nuevos durante 15 s mientras corre, la carrera se pausa.
  const [autoPausada, setAutoPausada] = useState(false)
  useEffect(() => {
    if (e.fase === 'corriendo') setAutoPausada(false)
    if (!autopausa || e.fase !== 'corriendo') return
    const t = setTimeout(() => {
      setAutoPausada(true)
      tracker.alternarPausa()
    }, 15_000)
    return () => clearTimeout(t)
  }, [autopausa, e.fase, e.puntos.length])

  // Al descartar se navega a Inicio antes de reiniciar el tracker: no se redirige a Correr.
  if (saliendo.current) return null
  if (!estaActiva(e))
    return <Navigate to={e.fase === 'terminada' ? '/correr/resumen' : '/correr'} replace />

  const pausada = e.fase === 'pausada'
  const terminar = () => {
    void dejarDeCompartir()
    void useSos.getState().terminar()
    finalizarCarrera()
    navigate('/correr/resumen')
  }
  terminarRef.current = terminar

  const precision = e.ultimaPrecisionM ?? null
  const gpsDebil = precision != null && precision > 50 && !pausada
  const resumen = (
    <ResumenModal
      datos={[
        [`${Unidades.texto(e.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}`, 'Distancia'],
        [formatearHms(e.segundos), 'Tiempo'],
        [formatearRitmo(Unidades.ritmo(ritmoPromedio(e), m)), 'Ritmo'],
      ]}
    />
  )
  const modales = (
    <>
      <AlertaZona posicion={ultimoGps} activa={alertasZona && e.fase === 'corriendo'} />
      <ModalC2
        abierto={modalFin}
        icono="flag"
        titulo="¿Terminar carrera?"
        texto="Se guardará tu recorrido y verás el resumen."
        primario="Terminar y guardar"
        onPrimario={() => {
          setModalFin(false)
          terminar()
        }}
        onCerrar={() => setModalFin(false)}
        secundario="Seguir corriendo"
      >
        {resumen}
      </ModalC2>
      <ModalC2
        abierto={modalPausa && pausada && !modalFin}
        icono="pause"
        titulo="Carrera en pausa"
        texto="El cronómetro está detenido. Reanuda cuando estés listo."
        primario="Reanudar"
        onPrimario={() => {
          setModalPausa(false)
          tracker.alternarPausa()
        }}
        onCerrar={() => setModalPausa(false)}
        secundario="Terminar"
        onSecundario={() => {
          setModalPausa(false)
          setModalFin(true)
        }}
      >
        {resumen}
      </ModalC2>
      <ModalC2
        abierto={gpsDebil && !gpsAvisado && !modalFin}
        icono="gps_off"
        titulo="GPS sin señal"
        texto={`La precisión es baja (±${Math.round(precision ?? 0)} m). Sal a un lugar abierto, lejos de edificios altos.`}
        primario="Entendido"
        onPrimario={() => setGpsAvisado(true)}
        onCerrar={() => setGpsAvisado(true)}
      />
      <ModalC2
        abierto={
          puedeVivo &&
          decisionVivo == null &&
          !vigente(historial(), 'ubicacion_visible') &&
          !modalFin
        }
        icono="sensors"
        titulo="¿Compartir tu carrera en vivo?"
        texto="Tus seguidores podrán ver tu posición mientras corres. La zona de tu casa siempre se oculta. Puedes cambiarlo cuando quieras en Configuración > Privacidad."
        primario="Sí, compartir"
        onPrimario={() => responderVivo(true)}
        onCerrar={() => responderVivo(false)}
        secundario="No, gracias"
      />
    </>
  )
  const dialogo = (
    <Dialogo
      titulo="¿Descartar la carrera?"
      abierto={descartar}
      onCerrar={() => setDescartar(false)}
      acciones={
        <>
          <BotonTexto onClick={() => setDescartar(false)}>Seguir corriendo</BotonTexto>
          <BotonTexto
            peligro
            onClick={() => {
              void dejarDeCompartir()
              void useSos.getState().terminar()
              saliendo.current = true
              navigate('/inicio', { replace: true, state: { aviso: 'Carrera descartada' } })
              descartarCarrera()
            }}
          >
            Descartar
          </BotonTexto>
        </>
      }
    >
      <p>
        Se perderán el tiempo y la distancia de esta carrera. Para guardarla, toca el botón de
        detener.
      </p>
    </Dialogo>
  )
  const barra = (
    <div className="absolute top-[max(env(safe-area-inset-top),16px)] inset-x-4 z-20 flex justify-between items-center gap-2">
      {/* Volver no detiene la carrera: sigue grabando y se retoma desde Correr. */}
      <BotonVolverMapa onVolver={() => navigate('/inicio')} />
      <div className="flex gap-2">
        <button
          onClick={() => navigate('/correr/cronometro')}
          aria-label="Abrir cronómetro"
          title="Abrir cronómetro"
          className="h-10 px-3 rounded-full bg-c2-card/95 border border-c2-linea backdrop-blur-md flex items-center gap-1 text-text-primary text-[12px] font-bold uppercase shadow-lg"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            timer
          </span>
          Crono
        </button>
        <button
          onClick={() => setDescartar(true)}
          aria-label="Salir de la carrera"
          title="Salir y descartar la carrera"
          className="h-10 px-3 rounded-full bg-c2-card/95 border border-c2-linea backdrop-blur-md flex items-center gap-1 text-text-primary text-[12px] font-bold uppercase shadow-lg"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
          Salir
        </button>
      </div>
    </div>
  )

  const botonReportar = (
    <BotonReportarMapa
      onClick={() => setReportando(true)}
      className="absolute right-3 top-3 z-10"
    />
  )
  const hojaReportar = (
    <HojaReportarIncidente
      abierta={reportando}
      ubicacion={ultimo ? { lat: ultimo.lat, lng: ultimo.lng } : null}
      onCerrar={() => setReportando(false)}
    />
  )

  if (claveMapas()) {
    const precision = e.ultimaPrecisionM
    const gps =
      precision == null
        ? 'buscando'
        : precision <= 10
          ? 'fuerte'
          : precision <= 25
            ? 'media'
            : 'debil'
    const parciales = e.parciales.filter((x) => !x.manual)
    const ultimos = parciales.slice(-5)
    const mejor = parciales.reduce<(typeof parciales)[number] | null>(
      (a, x) => (a == null || x.segundos < a.segundos ? x : a),
      null
    )
    const ultimoParcial = parciales[parciales.length - 1]
    const maxSeg = Math.max(1, ...ultimos.map((x) => x.segundos))
    const minSeg = Math.min(...ultimos.map((x) => x.segundos), maxSeg)
    const segundosKmActual = e.segundos - parciales.reduce((suma, x) => suma + x.segundos, 0)
    const tiempoCorto =
      e.segundos < 3600 ? formatearHms(e.segundos).slice(3) : formatearHms(e.segundos)
    return (
      <div className="fixed inset-0 bg-c2-bg z-40 overflow-hidden" data-testid="carrera-mapa">
        <h1 className="sr-only">Carrera en curso</h1>
        <MapaGoogle
          puntos={e.puntos}
          posicion={e.posicion}
          seguir
          modo3d={vista3d}
          adelanteM={-140}
          ritmoSegKm={e.ritmoActualSegKm}
          className="absolute inset-0"
          alternativa={null}
          controles={false}
          recentrar={recentrar}
        />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-c2-bg/85 to-transparent pointer-events-none" />
        <div className="absolute top-[max(env(safe-area-inset-top),12px)] inset-x-3 z-20 flex gap-2.5 items-center">
          <BotonVolverMapa onVolver={() => navigate('/inicio')} />
          <span
            className="h-[26px] px-2.5 flex items-center gap-1.5 rounded-full bg-c2-card/95 border border-text-primary/10 text-text-primary text-[11px] font-bold backdrop-blur-md"
            data-testid="chip-gps"
            data-senal={gps}
          >
            <span
              className={`w-2 h-2 rounded-full ${pausada ? 'bg-amber-400' : gps === 'fuerte' ? 'bg-c2-menta' : gps === 'media' ? 'bg-amber-400' : gps === 'debil' ? 'bg-c2-peligro' : 'bg-c2-muted animate-pulse'}`}
            />
            {[
              pausada ? (autoPausada ? 'Autopausa' : 'En pausa') : null,
              precision == null ? 'Buscando GPS' : `GPS ±${Math.round(precision)} m`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        <ObjetivoEnCarrera
          segundos={e.segundos}
          distanciaKm={e.distanciaKm}
          className="absolute left-3 top-[calc(max(env(safe-area-inset-top),12px)+56px)] z-20 max-w-[60%]"
        />
        <div
          className="absolute right-3 top-[calc(max(env(safe-area-inset-top),12px)+56px)] z-20 flex flex-col gap-2 items-center"
          data-testid="controles-carrera"
        >
          <BotonRedondoMapa
            texto={vista3d ? '3D' : 'N'}
            descripcion={vista3d ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'}
            onClick={() => {
              void pedirPermisoBrujula()
              setVista3d(!vista3d)
              setRecentrar((n) => n + 1)
            }}
            activo={vista3d}
            testId="vista-3d"
          />
          <span className="-mt-1 text-[9px] font-bold text-c2-muted" aria-hidden="true">
            {vista3d ? '3D' : '2D'}
          </span>
          {permisoBrujula === 'sin-pedir' && (
            <BotonRedondoMapa
              icono="explore"
              descripcion="Activar la brújula para ver hacia dónde miras"
              onClick={() => void pedirPermisoBrujula()}
              testId="activar-brujula"
            />
          )}
        </div>
        <HojaCarrera
          distancia={Unidades.texto(e.distanciaKm, m)}
          unidad={m ? 'km' : 'mi'}
          ritmo={formatearRitmo(Unidades.ritmo(e.ritmoActualSegKm, m))}
          tiempo={tiempoCorto}
          pausada={pausada}
          expandida={hojaAbierta}
          onExpandir={setHojaAbierta}
          onBloquear={() => setBloqueo(true)}
          onPausa={() => tracker.alternarPausa()}
          onTerminar={() => setModalFin(true)}
          onTerminarYa={terminar}
          sobreHoja={<BotonSOS posicion={ultimoGps} />}
        >
          <div className="grid grid-cols-3 gap-2">
            <DatoHoja
              etiqueta="Promedio"
              valor={
                <span data-testid="chip-promedio">
                  {formatearRitmo(Unidades.ritmo(ritmoPromedio(e), m))}
                </span>
              }
              unidad="/km"
            />
            <DatoHoja
              etiqueta="Desnivel"
              valor={`+${Math.round(e.desnivelM)}`}
              unidad="m"
              color="text-c2-cielo"
            />
            <DatoHoja
              etiqueta={`Km ${parciales.length + 1}`}
              valor={formatearRitmo(Math.max(0, segundosKmActual))}
              unidad="parcial"
            />
          </div>
          <div className="mt-3 h-[52px] rounded-[14px] bg-text-primary/5 border border-text-primary/10 px-3 flex items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-c2-muted">
              Parciales
            </span>
            <div className="flex items-end gap-2 h-7" data-testid="barras-parciales">
              {[...ultimos.slice(-2), null].map((p, i) => {
                const alto = p
                  ? 45 + (55 * (maxSeg - p.segundos)) / Math.max(1, maxSeg - minSeg || 1)
                  : 35
                return (
                  <span
                    key={i}
                    className={`w-[22px] rounded-[3px] ${p ? 'bg-c2-violeta/90' : 'bg-c2-menta'}`}
                    style={{ height: `${Math.min(100, alto)}%` }}
                  />
                )
              })}
            </div>
            <div className="ml-auto text-right text-[11px] leading-tight">
              {ultimoParcial ? (
                <>
                  <div className="font-semibold text-text-primary">
                    Km {ultimoParcial.numero} {formatearRitmo(ultimoParcial.segundos)}
                  </div>
                  <div className="font-bold text-c2-menta">
                    Mejor {formatearRitmo(mejor?.segundos ?? null)}
                  </div>
                </>
              ) : (
                <div className="font-semibold text-c2-muted">Sin parciales aún</div>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <ChipHoja
              etiqueta={voz ? 'Voz sí' : 'Voz no'}
              descripcion={voz ? 'Silenciar avisos de voz' : 'Activar avisos de voz por kilómetro'}
              onClick={() => void actualizar({ anunciosVoz: !voz })}
              activo={voz}
              testId="boton-voz"
            />
            <ChipHoja
              etiqueta="Crono"
              descripcion="Abrir cronómetro"
              onClick={() => navigate('/correr/cronometro')}
            />
            <ChipHoja
              etiqueta="Vista 3D"
              descripcion={vista3d ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'}
              onClick={() => setVista3d(!vista3d)}
            />
            <ChipHoja
              etiqueta="Reportar"
              descripcion="Reportar incidente"
              onClick={() => setReportando(true)}
              peligro
            />
          </div>
          <button
            type="button"
            onClick={() => setDescartar(true)}
            aria-label="Salir de la carrera"
            className="mt-3 text-[12px] font-semibold text-c2-muted underline underline-offset-2"
          >
            Descartar esta carrera
          </button>
        </HojaCarrera>
        {bloqueo && (
          <div
            className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center pb-16"
            data-testid="bloqueo-toque"
          >
            <button
              onClick={() => setBloqueo(false)}
              className="h-12 px-6 rounded-full bg-c2-card text-text-primary flex items-center gap-2"
            >
              <span className="material-symbols-outlined">lock_open</span>Desbloquear
            </button>
          </div>
        )}
        {hojaReportar}
        {dialogo}
        {modales}
      </div>
    )
  }

  return (
    <div className="w-full min-h-screen bg-surface flex flex-col">
      <div className="relative flex-1 bg-surface-container-low">
        <h1 className="sr-only">Carrera en curso</h1>
        <div className="absolute inset-0 bg-gradient-to-b from-surface-container-low via-surface to-surface"></div>

        {barra}
        {hojaReportar}

        <div className="relative z-10 flex flex-col gap-3 px-4 pt-20 pb-6 max-w-md mx-auto w-full">
          <div className="flex items-center justify-between rounded-2xl bg-surface-container/70 border border-border-subtle px-4 py-3">
            <div>
              <span className="font-label-lg text-label-lg text-primary uppercase tracking-wider flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${pausada ? 'bg-text-secondary' : 'bg-secondary animate-pulse'}`}
                ></span>
                {pausada ? (autoPausada ? 'Autopausa' : 'En pausa') : 'En curso'}
              </span>
              {altitud != null && (
                <span className="text-body-sm text-text-secondary" data-testid="altitud">
                  {altitud.toLocaleString('es-EC')} msnm
                </span>
              )}
            </div>
            {e.ultimaPrecisionM != null && (
              <span className="text-label-md text-secondary flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px]">satellite_alt</span>
                GPS ±{Math.round(e.ultimaPrecisionM)} m
              </span>
            )}
          </div>

          <ObjetivoEnCarrera segundos={e.segundos} distanciaKm={e.distanciaKm} />

          <div className="rounded-3xl bg-c2-card border border-c2-linea p-6 text-center">
            <div className="text-label-md text-text-secondary uppercase tracking-widest mb-1">
              Distancia recorrida
            </div>
            <div
              className="font-metric-huge text-metric-huge text-primary leading-none"
              data-testid="distancia"
            >
              <CifraRodante texto={Unidades.texto(e.distanciaKm, m)} />
            </div>
            <div className="font-headline-sm text-headline-sm text-text-secondary uppercase tracking-wider">
              {m ? 'Kilómetros' : 'Millas'}
            </div>
            <span className="inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full bg-success/15 text-success text-label-md">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>+
              {Math.round(e.desnivelM)} m desnivel positivo
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Metrica
              titulo="Ritmo actual"
              detalle={`min ${Unidades.etiquetaRitmo(m)}`}
              testid="ritmo"
            >
              {formatearRitmo(Unidades.ritmo(e.ritmoActualSegKm, m))}
            </Metrica>
            <Metrica titulo="Tiempo" detalle="transcurrido" testid="tiempo">
              {formatearHms(e.segundos)}
            </Metrica>
            {/* Sin sensor de pulso conectado: el bloque queda oculto hasta tener una fuente real. */}
            <div hidden data-testid="pulsaciones" aria-hidden="true">
              <Metrica titulo="Pulsaciones" detalle="bpm">
                --
              </Metrica>
            </div>
            <Metrica titulo="Ritmo promedio" detalle={`min ${Unidades.etiquetaRitmo(m)}`}>
              {formatearRitmo(Unidades.ritmo(ritmoPromedio(e), m))}
            </Metrica>
            <Metrica titulo="Calorías" detalle="kcal estimadas">
              {caloriasEstimadas(e.distanciaKm)}
            </Metrica>
          </div>

          <div className="relative w-full h-44 rounded-2xl bg-surface-container/40 border border-border-subtle p-2">
            <MapaGoogle
              puntos={e.puntos}
              seguir
              className="w-full h-full"
              alternativa={<TrazadoRuta puntos={e.puntos} className="w-full h-full" />}
            />
            {botonReportar}
            <BotonSOS posicion={ultimoGps} className="absolute right-3 bottom-3 z-10" />
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setBloqueo(true)}
              className="h-10 px-4 rounded-full bg-surface-container text-text-secondary flex items-center gap-2 text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]">lock</span>Bloquear toque
            </button>
            <button
              onClick={() => void actualizar({ anunciosVoz: !voz })}
              aria-pressed={voz}
              className={`h-10 px-4 rounded-full flex items-center gap-2 text-label-md ${voz ? 'bg-primary-600/15 text-primary' : 'bg-surface-container text-text-secondary'}`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {voz ? 'volume_up' : 'volume_off'}
              </span>
              Voz cada 1 {m ? 'km' : 'mi'}
            </button>
          </div>

          <div className="grid grid-cols-[1fr_1.4fr] gap-3">
            <div className="text-center">
              <button
                onClick={() => setModalFin(true)}
                {...mantenerFin.props}
                aria-label="Terminar carrera"
                title="Mantén presionado para terminar y guardar"
                className="relative overflow-hidden w-full h-16 rounded-2xl bg-danger/15 border border-danger/40 text-danger flex items-center justify-center gap-2 font-semibold select-none [-webkit-touch-callout:none]"
              >
                <span ref={mantenerFin.relleno} className="mantener-relleno" aria-hidden="true" />
                <span className="relative material-symbols-outlined">stop_circle</span>
                <span className="relative">Terminar</span>
              </button>
            </div>
            <div className="text-center">
              <button
                onClick={() => {
                  if (!pausada) setModalPausa(true)
                  tracker.alternarPausa()
                }}
                aria-label={pausada ? 'Reanudar' : 'Pausar'}
                className="w-full h-16 rounded-2xl bg-primary-600 text-on-primary flex items-center justify-center gap-2 text-title-md font-bold shadow-lg"
              >
                <span className="material-symbols-outlined text-[28px]">
                  {pausada ? 'play_arrow' : 'pause'}
                </span>
                {pausada ? 'Reanudar' : 'Pausar'}
              </button>
              {autopausa && (
                <span className="text-body-sm text-text-secondary">Auto-pausa activa</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {bloqueo && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center pb-16"
          data-testid="bloqueo-toque"
        >
          <button
            onClick={() => setBloqueo(false)}
            className="h-12 px-6 rounded-full bg-surface-container text-text-primary flex items-center gap-2"
          >
            <span className="material-symbols-outlined">lock_open</span>Desbloquear
          </button>
        </div>
      )}
      {dialogo}
      {modales}
    </div>
  )
}

function Metrica({
  titulo,
  detalle,
  testid,
  children,
}: {
  titulo: string
  detalle: string
  testid?: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl bg-c2-card border border-c2-linea p-4">
      <div className="text-label-md text-text-secondary uppercase">{titulo}</div>
      <div
        className="font-headline-lg text-headline-lg text-text-primary leading-tight tabular-nums"
        data-testid={testid}
      >
        {children}
      </div>
      <div className="text-body-sm text-text-secondary">{detalle}</div>
    </div>
  )
}
