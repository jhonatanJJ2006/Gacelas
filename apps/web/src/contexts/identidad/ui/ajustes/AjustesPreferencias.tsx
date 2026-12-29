import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { traducir } from '../../../../shared/i18n/textos'
import type { ModoTema } from '../../../../shared/kernel/tipos'
import { normalizarTema } from '../../../../shared/lib/tema'
import { BotonTexto, Dialogo, Interruptor } from '../../../../shared/ui/ui'
import { descartarCarrera, useActividad } from '../../../actividad/api'
import { esAdminActual } from '../../../admin/api'
import { useIdentidad } from '../../application/estado'
import { FotoPerfil } from '../perfil/Perfil'
import { FilaAjuste, FilaEnlace, PantallaAjustes, Seccion } from './Comunes'

/** Version de la app: la misma de Android (versionName en apps/android/app/build.gradle.kts). */
import { VERSION_APP } from './version'

export { VERSION_APP }

const OPCIONES_TEMA: { valor: ModoTema; texto: string; icono: string }[] = [
  { valor: 'claro', texto: 'Claro', icono: 'light_mode' },
  { valor: 'oscuro', texto: 'Oscuro', icono: 'dark_mode' },
  { valor: 'sistema', texto: 'Sistema', icono: 'contrast' },
]

/** Selector de tema de tres valores (Claro, Oscuro, Sistema), accesible como grupo de opciones. */
export function SelectorTema({
  valor,
  alCambiar,
  t,
}: {
  valor: ModoTema
  alCambiar: (m: ModoTema) => void
  t: (es: string) => string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={t('Tema')}
      data-testid="selector-tema"
      className="grid w-full grid-cols-3 gap-1 rounded-full border border-white/10 bg-c2-s2 p-1"
    >
      {OPCIONES_TEMA.map((o) => {
        const activo = valor === o.valor
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={activo}
            data-testid={`tema-${o.valor}`}
            onClick={() => alCambiar(o.valor)}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold ${
              activo ? 'bg-white text-c2-bg' : 'text-c2-muted'
            }`}
          >
            <span className="material-symbols-outlined fill text-[17px]" aria-hidden="true">
              {o.icono}
            </span>
            {t(o.texto)}
          </button>
        )
      })}
    </div>
  )
}

/** Dos o mas opciones en una pastilla, como en Android. */
function Segmentado<T extends string | boolean>({
  etiqueta,
  opciones,
  valor,
  alCambiar,
}: {
  etiqueta: string
  opciones: [string, T][]
  valor: T
  alCambiar: (v: T) => void
}) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="flex shrink-0 rounded-full border border-white/10 bg-c2-s2 p-0.5"
    >
      {opciones.map(([texto, v]) => (
        <button
          key={texto}
          type="button"
          aria-pressed={valor === v}
          onClick={() => alCambiar(v)}
          className={`min-w-11 px-3 h-8 rounded-full text-[13px] font-semibold ${valor === v ? 'bg-white text-c2-bg' : 'text-c2-muted'}`}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}

/** Boton redondo de menos o mas. */
function Paso({
  etiqueta,
  icono,
  onClick,
}: {
  etiqueta: string
  icono: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      onClick={onClick}
      className="w-9 h-9 rounded-full bg-c2-s2 flex items-center justify-center text-text-primary"
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {icono}
      </span>
    </button>
  )
}

/** Fila que abre un dialogo. */
function FilaBoton({
  onClick,
  icono,
  tono,
  texto,
  detalle,
}: {
  onClick: () => void
  icono: string
  tono?: Parameters<typeof FilaAjuste>[0]['tono']
  texto: string
  detalle?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="block w-full text-left hover:bg-white/[0.03]"
    >
      <FilaAjuste icono={icono} tono={tono} titulo={texto}>
        <span className="flex items-center gap-1 text-[13px] text-c2-muted shrink-0">
          {detalle}
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            chevron_right
          </span>
        </span>
      </FilaAjuste>
    </button>
  )
}

export function AjustesPreferencias() {
  const navigate = useNavigate()
  const ajustes = useIdentidad((s) => s.ajustes)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const cerrarSesion = useIdentidad((s) => s.cerrarSesion)
  const [dialogo, setDialogo] = useState<'acerca' | 'ayuda' | 'salir' | null>(null)
  const cerrar = () => setDialogo(null)

  const sesion = useIdentidad((s) => s.sesion)
  // Como en Android: la entrada al panel solo aparece con rol admin (verificado por RLS en el servidor).
  const [esAdmin, setEsAdmin] = useState(false)
  useEffect(() => {
    let vivo = true
    void esAdminActual()
      .then((v) => vivo && setEsAdmin(v))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [sesion?.email])
  const carreras = useActividad((s) => s.carreras)
  const km = carreras.reduce((a, c) => a + c.distanciaKm, 0)
  const nombre = sesion?.nombre ?? 'Corredor'
  const m = ajustes.unidadesMetricas
  const ritmo = ajustes.ritmoObjetivoSeg
  const t = (es: string) => traducir(ajustes.idioma, es)

  const notifActivas = [
    ajustes.notifLikes,
    ajustes.notifComentarios,
    ajustes.notifSeguidores,
    ajustes.notifEnVivo,
    ajustes.notifEventos,
    ajustes.notifEmail,
  ]
  const quienVe =
    ajustes.visibilidad === 'privado'
      ? 'Solo tú ves tus carreras'
      : ajustes.visibilidad === 'seguidores'
        ? 'Tus seguidores ven tus carreras'
        : 'Todos ven tus carreras'

  return (
    <PantallaAjustes titulo={t('Ajustes')} volverA="/perfil">
      <Link
        to="/perfil/editar"
        aria-label={`${nombre}, ${t('Editar perfil')}`}
        className="flex items-center gap-3 rounded-[22px] border border-c2-violeta/30 bg-gradient-to-br from-c2-morado/25 to-c2-card p-4"
        data-testid="ajustes-perfil"
      >
        <FotoPerfil foto={sesion?.foto} nombre={nombre} className="w-12 h-12" />
        <div className="flex-1 min-w-0">
          <p className="text-[16px] font-semibold text-text-primary truncate">{nombre}</p>
          <p className="text-[12.5px] text-c2-muted truncate" data-testid="ajustes-km">
            {sesion?.username ? `@${sesion.username} · ` : ''}
            {`${km < 1 ? km.toFixed(2) : km.toFixed(1)} km · ${t('Editar perfil')}`}
          </p>
        </div>
        <span className="material-symbols-outlined text-c2-violeta" aria-hidden="true">
          chevron_right
        </span>
      </Link>

      <Seccion titulo={t('Tu cuenta')}>
        {esAdmin && (
          <FilaEnlace
            to="/admin"
            icono="admin_panel_settings"
            tono="ambar"
            titulo={t('Panel de administración')}
          />
        )}
        <FilaEnlace
          to="/ajustes/privacidad"
          icono="lock"
          tono="menta"
          titulo={t('Privacidad y ubicación')}
          descripcion={`${quienVe}${ajustes.ocultarHogar ? ' · zona oculta' : ''}`}
        />
        <FilaEnlace
          to="/ajustes/notificaciones"
          icono="notifications"
          tono="violeta"
          titulo={t('Notificaciones')}
          descripcion={`${notifActivas.filter(Boolean).length} de ${notifActivas.length} activas`}
        />
      </Seccion>

      <Seccion titulo={t('Al correr')}>
        <FilaAjuste icono="straighten" tono="ambar" titulo={t('Unidades de distancia')}>
          <Segmentado
            etiqueta="Unidades de distancia"
            opciones={[
              ['km', true],
              ['mi', false],
            ]}
            valor={m}
            alCambiar={(v) => void actualizar({ unidadesMetricas: v })}
          />
        </FilaAjuste>
        <FilaAjuste
          icono="motion_photos_paused"
          tono="menta"
          titulo={t('Autopausa')}
          descripcion="Se detiene en semáforos y cruces"
        >
          <Interruptor
            etiqueta="Autopausa"
            activo={ajustes.autopausa}
            onCambiar={(v) => void actualizar({ autopausa: v })}
          />
        </FilaAjuste>
        <FilaAjuste
          icono="record_voice_over"
          tono="violeta"
          titulo={t('Anuncios de voz')}
          descripcion={`Cada 1 ${m ? 'km' : 'mi'}`}
        >
          <Interruptor
            etiqueta="Anuncios de voz"
            activo={ajustes.anunciosVoz}
            onCambiar={(v) => void actualizar({ anunciosVoz: v })}
          />
        </FilaAjuste>
        <FilaAjuste icono="speed" tono="cielo" titulo={t('Ritmo objetivo')}>
          {/* Android Paso: menos / valor / mas en pasos de 15 s (3:00 a 10:00). */}
          <div className="flex items-center gap-1.5" data-testid="paso-ritmo">
            <Paso
              etiqueta="Bajar ritmo objetivo"
              icono="remove"
              onClick={() => void actualizar({ ritmoObjetivoSeg: Math.max(180, ritmo - 15) })}
            />
            <span className="min-w-[64px] text-center text-[13px] font-semibold text-text-primary whitespace-nowrap">
              {`${Math.floor(ritmo / 60)}:${String(ritmo % 60).padStart(2, '0')} /${m ? 'km' : 'mi'}`}
            </span>
            <Paso
              etiqueta="Subir ritmo objetivo"
              icono="add"
              onClick={() => void actualizar({ ritmoObjetivoSeg: Math.min(600, ritmo + 15) })}
            />
          </div>
        </FilaAjuste>
        <FilaAjuste icono="timer" tono="rosa" titulo={t('Cuenta regresiva')}>
          <button
            aria-label="Cuenta regresiva"
            data-testid="cuenta-regresiva"
            onClick={() => {
              const op = [0, 3, 5, 10]
              const i = op.indexOf(ajustes.cuentaRegresivaSeg)
              void actualizar({ cuentaRegresivaSeg: op[(i + 1) % op.length] })
            }}
            className="rounded-full bg-c2-s2 px-3 h-8 text-[13px] font-semibold text-text-primary whitespace-nowrap"
          >
            {ajustes.cuentaRegresivaSeg === 0 ? 'Sin cuenta' : `${ajustes.cuentaRegresivaSeg} seg`}
          </button>
        </FilaAjuste>
      </Seccion>

      <Seccion titulo={t('App')}>
        <div className="px-4 py-3 space-y-3">
          <div className="flex items-center gap-3">
            <span
              className="w-[34px] h-[34px] shrink-0 rounded-[11px] flex items-center justify-center material-symbols-outlined fill text-[19px] bg-indigo-400/15 text-indigo-400"
              aria-hidden="true"
            >
              dark_mode
            </span>
            <div className="text-[15px] font-semibold text-text-primary">{t('Apariencia')}</div>
          </div>
          <SelectorTema
            valor={normalizarTema(ajustes.tema)}
            alCambiar={(tema) => void actualizar({ tema })}
            t={t}
          />
        </div>
        <FilaEnlace
          to="/ajustes/mapas-offline"
          icono="map"
          tono="menta"
          titulo={t('Mapas sin conexión')}
        />
        <FilaEnlace to="/ajustes/brujula" icono="explore" tono="ambar" titulo={t('Brújula')} />
        <FilaAjuste icono="language" tono="cielo" titulo={t('Idioma de la aplicación')}>
          <button
            aria-label="Idioma"
            onClick={() => void actualizar({ idioma: ajustes.idioma === 'en' ? 'es-EC' : 'en' })}
            className="rounded-full bg-c2-s2 px-3 h-8 text-[13px] font-semibold text-text-primary whitespace-nowrap"
          >
            {ajustes.idioma === 'en' ? 'English' : 'Español'}
          </button>
        </FilaAjuste>
      </Seccion>

      <Seccion titulo={t('Constancia')}>
        <FilaAjuste
          icono="local_fire_department"
          tono="ambar"
          titulo={t('Carreras por semana')}
          descripcion={t('Para mantener tu racha')}
        >
          <div
            className="flex items-center gap-2"
            aria-label="Meta semanal de carreras"
            role="group"
          >
            <Paso
              etiqueta="Menos carreras por semana"
              icono="remove"
              onClick={() => void actualizar({ metaSemanal: Math.max(1, ajustes.metaSemanal - 1) })}
            />
            <span className="w-6 text-center font-display text-[24px] text-text-primary">
              {ajustes.metaSemanal}
            </span>
            <Paso
              etiqueta="Más carreras por semana"
              icono="add"
              onClick={() => void actualizar({ metaSemanal: Math.min(7, ajustes.metaSemanal + 1) })}
            />
          </div>
        </FilaAjuste>
      </Seccion>

      <Seccion titulo={t('Ayuda')}>
        <FilaBoton
          onClick={() => setDialogo('ayuda')}
          icono="help"
          tono="violeta"
          texto={t('Ayuda y soporte')}
        />
        <FilaEnlace
          to="/legal/terminos"
          icono="gavel"
          tono="gris"
          titulo={t('Términos y condiciones')}
        />
        <FilaEnlace
          to="/legal/privacidad"
          icono="policy"
          tono="gris"
          titulo={t('Política de privacidad')}
        />
        <FilaBoton
          onClick={() => setDialogo('acerca')}
          icono="info"
          tono="gris"
          texto={t('Acerca de')}
          detalle={`v${VERSION_APP}`}
        />
      </Seccion>

      <button
        onClick={() => setDialogo('salir')}
        className="w-full flex items-center gap-3 rounded-[18px] border border-rose-400/40 bg-rose-400/10 px-4 h-[52px] text-rose-300"
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          logout
        </span>
        <span className="text-[15px] font-semibold">{t('Cerrar sesión')}</span>
      </button>

      <div className="flex items-center gap-3 rounded-[22px] border border-white/10 bg-c2-card p-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 font-display text-[18px] text-white">
          GV
        </span>
        <div>
          <p className="font-display text-[20px] leading-none uppercase text-text-primary">
            Gacelas
          </p>
          <p className="mt-1 text-[12.5px] text-c2-muted" data-testid="version-app">
            Versión {VERSION_APP} · Hecha en Loja para correr Loja
          </p>
        </div>
      </div>

      <Dialogo
        titulo="Gacelas"
        abierto={dialogo === 'acerca'}
        onCerrar={cerrar}
        acciones={<BotonTexto onClick={cerrar}>Cerrar</BotonTexto>}
      >
        <p>
          Versión {VERSION_APP}. Gacelas es la app de running de Loja, Ecuador. Graba tus carreras
          con GPS, descubre rutas y entrena con la comunidad.
        </p>
        <p className="mt-3">
          Datos del clima:{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline">
            Open-Meteo.com
          </a>{' '}
          (CC BY 4.0).
        </p>
      </Dialogo>
      <Dialogo
        titulo="Ayuda y soporte"
        abierto={dialogo === 'ayuda'}
        onCerrar={cerrar}
        acciones={
          <>
            <BotonTexto onClick={cerrar}>Cerrar</BotonTexto>
            <a
              href="mailto:soporte@gacelas.app?subject=Ayuda%20con%20Gacelas"
              className="px-4 h-10 inline-flex items-center rounded-lg text-primary-500 hover:bg-primary-600/10 font-label-lg"
            >
              Escribir a soporte
            </a>
          </>
        }
      >
        <p>
          Para grabar una carrera toca el botón central Correr y permite la ubicación en el
          navegador. Las carreras se guardan en este navegador y aparecen en Perfil e Inicio.
        </p>
      </Dialogo>
      <Dialogo
        titulo={t('¿Cerrar sesión?')}
        abierto={dialogo === 'salir'}
        onCerrar={cerrar}
        acciones={
          <>
            <BotonTexto onClick={cerrar}>{t('Cancelar')}</BotonTexto>
            <BotonTexto
              peligro
              onClick={async () => {
                descartarCarrera()
                await cerrarSesion()
                navigate('/bienvenida', { replace: true })
              }}
            >
              {t('Cerrar sesión')}
            </BotonTexto>
          </>
        }
      >
        <p>Tus carreras siguen guardadas en este navegador.</p>
      </Dialogo>
    </PantallaAjustes>
  )
}
