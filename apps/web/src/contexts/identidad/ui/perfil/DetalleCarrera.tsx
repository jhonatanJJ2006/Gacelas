import { estiloEscalon } from '../../../../shared/lib/movimiento'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { nuevoRecord } from '../../../../shared/kernel/estadisticas'
import {
  fechaPlantillaMs,
  HANDLE_RUNCITY,
  recortarExtremos,
  SITIO,
  type DatosCompartir,
} from '../../../../shared/lib/compartir'
import { formatearMs, formatearRitmo, Unidades } from '../../../../shared/lib/geo'
import { CifraTexto } from '../../../../shared/ui/Animaciones'
import { CompartirDialogo } from '../../../../shared/ui/CompartirDialogo'
import { BotonTexto, Dialogo } from '../../../../shared/ui/ui'
import {
  DetalleKm,
  elevacion,
  kilometros,
  LeyendaRitmo,
  MapaResumen,
  PerfilAltura,
  TablaParciales,
} from '../../../actividad'
import { carreraATcx, descargarTexto, nombreTcx, useActividad } from '../../../actividad/api'
import { useIdentidad } from '../../application/estado'
import { ComparativaCarrera } from './ComparativaCarrera'

/** Detalle de una carrera guardada con el mismo diseño que el Resumen de llegada (igual en Android). */
export function DetalleCarrera() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const todas = useActividad((s) => s.carreras)
  const c = todas.find((x) => x.id === id)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const sesion = useIdentidad((s) => s.sesion)
  const eliminar = useActividad((s) => s.eliminarCarrera)
  const [confirmar, setConfirmar] = useState(false)
  const [menu, setMenu] = useState(false)
  const [vista3d, setVista3d] = useState(false)
  const [kmElegido, setKmElegido] = useState<number | null>(null)
  const [compartiendo, setCompartiendo] = useState(false)
  const kms = useMemo(() => (c ? kilometros(c.parciales, c.puntos) : []), [c])
  const relieve = useMemo(() => (c ? elevacion(c.puntos) : null), [c])
  // Marca de ese dia: se compara con las carreras anteriores a esta.
  const record = useMemo(
    () =>
      c
        ? nuevoRecord(
            todas.filter((x) => x.inicioMs < c.inicioMs),
            c
          )
        : null,
    [c, todas]
  )

  if (!c)
    return (
      <div className="contenedor-escritorio px-margin pt-space-md" data-testid="detalle-carrera">
        <button
          onClick={() => navigate(-1)}
          aria-label="Atrás"
          className="w-11 h-11 rounded-full bg-white/[.06] border border-white/10 flex items-center justify-center text-text-primary"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <p className="mt-4 text-text-secondary">Esta carrera ya no está.</p>
      </div>
    )

  const ritmo = c.distanciaKm > 0.01 ? Math.floor(c.segundos / c.distanciaKm) : null
  const kmVisto = kms.find((k) => k.numero === kmElegido) ?? null
  const lugar = sesion?.ubicacion?.trim()
  const datos: DatosCompartir = {
    tipo: 'carrera',
    titulo: c.titulo,
    // Privacidad: oculta los puntos dentro de 300 m de la salida y llegada.
    puntos: recortarExtremos(c.puntos),
    distanciaKm: c.distanciaKm,
    segundos: c.segundos,
    ritmoSegKm: ritmo,
    desnivelM: c.desnivelM,
    enlace: SITIO,
    fechaMs: fechaPlantillaMs(c.inicioMs, c.inicioMs),
    recordLabel: record?.etiqueta ?? null,
    handle: sesion?.username?.trim()
      ? `@${sesion.username.trim().replace(/^@+/, '')}`
      : HANDLE_RUNCITY,
  }
  const vidrio =
    'w-[42px] h-[42px] rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white'

  return (
    <div className="w-full min-h-screen bg-c2-bg" data-testid="detalle-carrera">
      <main className="w-full max-w-2xl mx-auto pb-36">
        <section
          style={estiloEscalon(0)}
          className="mov-escalon relative h-[58vh] min-h-[400px] max-h-[620px] overflow-hidden"
        >
          <div className="absolute inset-0" data-testid="detalle-carrera-mapa">
            <MapaResumen puntos={c.puntos} kms={kms} kmElegido={kmElegido} modo3d={vista3d} />
          </div>
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-c2-bg via-c2-bg/85 to-transparent pointer-events-none" />
          <header className="absolute top-0 inset-x-0 px-4 pt-[max(env(safe-area-inset-top),12px)]">
            <div className="flex items-center gap-2">
              <button onClick={() => navigate(-1)} aria-label="Atrás" className={vidrio}>
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
              {c.puntos.length > 1 && (
                <button
                  type="button"
                  onClick={() => setVista3d((v) => !v)}
                  aria-pressed={vista3d}
                  aria-label={vista3d ? 'Ver el mapa en 2D' : 'Ver el mapa en 3D'}
                  className="ml-auto h-[42px] w-[60px] rounded-full bg-black/45 border border-white/15 backdrop-blur text-white text-[13px] font-bold"
                >
                  {vista3d ? '2D' : '3D'}
                </button>
              )}
            </div>
            {c.puntos.length > 1 && (
              <div className="mt-2.5">
                <LeyendaRitmo />
              </div>
            )}
          </header>
          <div className="absolute inset-x-0 bottom-0 px-[18px] pb-2">
            {record && (
              <span
                className="inline-flex items-center gap-1 h-6 px-[9px] mb-2 rounded-full bg-amber-400 text-[#3C2400] text-[10.5px] font-bold"
                data-testid="record-carrera"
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
            <h1 className="font-display text-[31px] leading-[1.05] text-text-primary uppercase break-words">
              {c.titulo}
            </h1>
            <p className="text-[13px] text-text-secondary mt-1">
              {new Date(c.inicioMs).toLocaleString('es-EC', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
              {lugar ? ` · ${lugar}` : ''}
            </p>
            <dl
              className="mt-5 flex items-start justify-between gap-4"
              data-testid="detalle-carrera-cifras"
            >
              <div className="min-w-0">
                <dt className="text-[10.5px] font-bold uppercase tracking-wider text-c2-muted">
                  Distancia
                </dt>
                <dd className="flex items-baseline gap-1.5">
                  <span className="font-metric-huge text-[72px] leading-[0.95] text-text-primary">
                    <CifraTexto texto={Unidades.texto(c.distanciaKm, m)} />
                  </span>
                  <span className="text-[15px] font-semibold text-c2-muted">
                    {Unidades.etiquetaDistancia(m)}
                  </span>
                </dd>
              </div>
              <div className="shrink-0 w-[130px] space-y-2">
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-wider text-c2-muted">
                    Ritmo
                  </dt>
                  <dd className="flex items-baseline gap-1">
                    <span className="font-display text-[34px] leading-none text-c2-menta">
                      {formatearRitmo(Unidades.ritmo(ritmo, m))}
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
                  <dd className="font-display text-[34px] leading-none text-text-primary">
                    {formatearMs(c.segundos)}
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </section>

        <div className="px-6 mt-4 space-y-4">
          <ComparativaCarrera carrera={c} todas={todas} />
          {kmVisto && <DetalleKm km={kmVisto} mediaSegKm={ritmo} metricas={m} />}
          <TablaParciales kms={kms} kmElegido={kmElegido} onElegir={setKmElegido} metricas={m} />
          {relieve && (
            <PerfilAltura
              puntos={c.puntos}
              kms={kms}
              resumen={relieve}
              kmElegido={kmElegido}
              onElegir={setKmElegido}
            />
          )}
          {kms.length === 0 && c.parciales.length > 0 && (
            <section
              style={estiloEscalon(1)}
              className="mov-escalon rounded-3xl bg-c2-card border border-c2-linea p-4"
            >
              <h2 className="font-title-md text-title-md text-text-primary mb-2">Vueltas</h2>
              <ul>
                {c.parciales.map((p) => (
                  <li key={`${p.manual}-${p.numero}`} className="flex justify-between py-1">
                    <span className="text-text-secondary">
                      {p.manual ? `Vuelta ${p.numero}` : `Km ${p.numero}`}
                    </span>
                    <span className="font-label-md text-text-primary">
                      {formatearMs(p.segundos)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {c.nota.trim() && (
            <p className="p-4 rounded-3xl bg-c2-card border border-c2-linea text-text-primary">
              {c.nota}
            </p>
          )}
          <p className="text-[12.5px] text-c2-muted flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]" aria-hidden>
              {c.publica ? 'public' : 'lock'}
            </span>
            {c.publica ? 'Pública' : 'Privada'}
          </p>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-c2-bg via-c2-bg/95 to-transparent pt-6 pb-[calc(env(safe-area-inset-bottom)+16px)] px-5">
        <div className="relative flex gap-3 max-w-2xl mx-auto">
          <button
            onClick={() => navigate(`/perfil/comparar?a=${encodeURIComponent(c.id)}`)}
            data-testid="comparar-carrera"
            className="flex-1 h-14 rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white text-[17px] font-semibold flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined">bar_chart</span>
            Comparar
          </button>
          <button
            onClick={() => setCompartiendo(true)}
            aria-label="Compartir carrera"
            className="w-14 h-14 rounded-full bg-c2-card border border-white/10 flex items-center justify-center text-text-primary"
          >
            <span className="material-symbols-outlined">ios_share</span>
          </button>
          <button
            onClick={() => setMenu((v) => !v)}
            aria-label="Más opciones"
            aria-expanded={menu}
            className="w-14 h-14 rounded-full bg-c2-card border border-white/10 flex items-center justify-center text-text-primary"
          >
            <span className="material-symbols-outlined">more_horiz</span>
          </button>
          {menu && (
            <div
              role="menu"
              className="absolute right-0 bottom-16 rounded-2xl bg-c2-s2 border border-white/10 shadow-xl py-1 min-w-[200px]"
            >
              {c.puntos.length > 0 && (
                <button
                  role="menuitem"
                  data-testid="descargar-tcx"
                  onClick={() => {
                    setMenu(false)
                    descargarTexto(
                      nombreTcx(c.titulo, c.inicioMs),
                      carreraATcx(c),
                      'application/vnd.garmin.tcx+xml'
                    )
                  }}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-text-primary"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  Descargar TCX
                </button>
              )}
              <button
                role="menuitem"
                onClick={() => {
                  setMenu(false)
                  setConfirmar(true)
                }}
                className="w-full flex items-center gap-2 px-4 py-3 text-sm text-peligro-texto"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
                Eliminar carrera
              </button>
            </div>
          )}
        </div>
      </div>
      {compartiendo && <CompartirDialogo datos={datos} onCerrar={() => setCompartiendo(false)} />}
      <Dialogo
        titulo="¿Eliminar esta carrera?"
        abierto={confirmar}
        onCerrar={() => setConfirmar(false)}
        acciones={
          <>
            <BotonTexto onClick={() => setConfirmar(false)}>Cancelar</BotonTexto>
            <BotonTexto
              onClick={() => {
                setConfirmar(false)
                void eliminar(c.id).then(() => navigate('/perfil'))
              }}
            >
              Eliminar
            </BotonTexto>
          </>
        }
      >
        <p className="text-text-secondary">
          Se quita de tu historial y de tu cuenta. No se puede deshacer.
        </p>
      </Dialogo>
    </div>
  )
}
