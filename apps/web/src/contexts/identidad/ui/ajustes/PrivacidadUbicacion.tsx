import { useEffect, useState } from 'react'
import type { Visibilidad } from '../../../../shared/kernel/tipos'
import { Interruptor } from '../../../../shared/ui/ui'
import { useActividad } from '../../../actividad/api'
import { SeccionConsentimientos } from '../../../legal'
import { historial, registrarConsentimiento } from '../../../legal/api'
import { useIdentidad } from '../../application/estado'
import { FilaC2, GrupoC2, IconoAjuste, PantallaAjustes } from './Comunes'
import { ContactosEmergencia } from './ContactosEmergencia'

const OPCIONES: {
  id: Visibilidad
  icono: string
  titulo: string
  corto: string
  descripcion: string
}[] = [
  {
    id: 'publico',
    icono: 'public',
    titulo: 'Todos',
    corto: 'Cualquier corredor',
    descripcion: 'Cualquiera puede ver tu perfil y actividades públicas',
  },
  {
    id: 'seguidores',
    icono: 'group',
    titulo: 'Seguidores',
    corto: 'Solo los que aceptaste',
    descripcion: 'Solo seguidores aceptados pueden ver tus actividades',
  },
  {
    id: 'privado',
    icono: 'lock',
    titulo: 'Solo yo',
    corto: 'Nadie más',
    descripcion: 'Solo tú puedes ver tus actividades',
  },
]

export function PrivacidadUbicacion() {
  const ajustes = useIdentidad((s) => s.ajustes)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const [radio, setRadio] = useState(ajustes.radioHogarM)
  useEffect(() => setRadio(ajustes.radioHogarM), [ajustes.radioHogarM])
  const guardarRadio = () => void actualizar({ radioHogarM: radio })
  const carreras = useActividad((s) => s.carreras)
  const descargar = () => {
    const blob = new Blob([JSON.stringify({ carreras, consentimientos: historial() }, null, 2)], {
      type: 'application/json',
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'gacelas-mis-datos.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <PantallaAjustes titulo="Privacidad" volverA="/ajustes">
      <section aria-label="Quién ve tus carreras">
        <h2 className="mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-c2-violeta">
          ¿Quién ve tus carreras?
        </h2>
        <div
          role="radiogroup"
          aria-label="Visibilidad del perfil"
          className="grid grid-cols-3 gap-2"
        >
          {OPCIONES.map((o) => {
            const activo = ajustes.visibilidad === o.id
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={activo}
                title={o.descripcion}
                onClick={() => void actualizar({ visibilidad: o.id })}
                className={`relative flex min-w-0 flex-col items-start gap-1 rounded-[18px] border p-3 text-left transition-colors ${
                  activo
                    ? 'border-c2-violeta bg-c2-violeta/15'
                    : 'border-white/10 bg-c2-card hover:bg-white/[0.04]'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${activo ? 'text-c2-violeta' : 'text-c2-muted'}`}
                  aria-hidden="true"
                >
                  {o.icono}
                </span>
                <span className="mt-1 text-[14px] font-semibold text-text-primary">{o.titulo}</span>
                <span className="text-[11.5px] leading-tight text-c2-muted">{o.corto}</span>
                {activo && (
                  <span
                    className="material-symbols-outlined fill absolute right-2.5 top-2.5 text-[18px] text-c2-violeta"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <p className="mt-2 px-1 text-[12.5px] text-c2-muted">
          {OPCIONES.find((o) => o.id === ajustes.visibilidad)?.descripcion}
        </p>
      </section>

      <section aria-label="Zona oculta">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-c2-violeta">
            Zona oculta
          </h2>
          <span className="text-[12px] text-c2-muted">Tu casa no se ve</span>
        </div>
        <div className="rounded-[20px] border border-white/10 bg-c2-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <IconoAjuste icono="home_pin" tono="violeta" />
              <span className="text-[15px] font-semibold text-text-primary">
                Ocultar el inicio y el final
              </span>
            </div>
            <Interruptor
              etiqueta="Ocultar ubicación de casa"
              activo={ajustes.ocultarHogar}
              onCambiar={(v) => void actualizar({ ocultarHogar: v })}
            />
          </div>
          <div
            className="relative mt-3 h-[150px] overflow-hidden rounded-[16px] bg-[#131926]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 310 150" className="absolute inset-0 w-full h-full">
              {[20, 60, 100, 140].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="310"
                  y2={y - 30}
                  stroke="rgb(var(--c-c2-linea))"
                  strokeWidth="5"
                />
              ))}
              {[40, 120, 200, 270].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="0"
                  x2={x + 30}
                  y2="150"
                  stroke="rgb(var(--c-c2-linea))"
                  strokeWidth="4"
                />
              ))}
              {ajustes.ocultarHogar && (
                <circle
                  cx="90"
                  cy="75"
                  r={Math.max(22, Math.min(60, radio / 18))}
                  fill="rgb(var(--c-c2-morado))"
                  opacity="0.28"
                  stroke="rgb(var(--c-c2-violeta))"
                  strokeWidth="2"
                />
              )}
              <path
                d="M90 75 C 110 70, 130 60, 150 64 S 190 80, 210 66 S 250 40, 280 30"
                fill="none"
                stroke="rgb(var(--c-c2-menta))"
                strokeWidth="4"
                strokeLinecap="round"
                opacity={ajustes.ocultarHogar ? 1 : 0.9}
              />
              <circle cx="90" cy="75" r="6" fill="white" />
            </svg>
            {ajustes.ocultarHogar && (
              <span className="absolute right-3 bottom-3 text-[11.5px] font-medium text-white">
                Tu carrera aparece desde fuera del círculo
              </span>
            )}
          </div>
          <p className="mt-3 text-[12.5px] text-c2-muted">
            {ajustes.ocultarHogar
              ? 'Ocultamos el inicio y fin de tus carreras dentro de este radio.'
              : 'Activa la zona oculta para no revelar dónde vives en tus recorridos.'}
          </p>
          {ajustes.ocultarHogar && (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap gap-2" aria-label="Radios sugeridos">
                {[200, 500, 1000].map((r) => {
                  const activo = ajustes.radioHogarM === r
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={activo}
                      onClick={() => void actualizar({ radioHogarM: r })}
                      className={`h-8 rounded-full border px-3.5 text-[13px] font-semibold ${
                        activo
                          ? 'border-c2-violeta bg-c2-violeta/20 text-text-primary'
                          : 'border-white/10 bg-c2-s2 text-c2-muted'
                      }`}
                    >
                      {r >= 1000 ? `${r / 1000} km` : `${r} m`}
                    </button>
                  )
                })}
              </div>
              <div className="flex justify-between">
                <label htmlFor="radio-hogar" className="text-[13px] text-c2-muted">
                  Radio de protección
                </label>
                <span
                  className="text-[13px] font-bold text-c2-violeta"
                  data-testid="radio-hogar-valor"
                >
                  {radio}m
                </span>
              </div>
              <input
                id="radio-hogar"
                type="range"
                min={100}
                max={1000}
                step={50}
                value={radio}
                onChange={(e) => setRadio(Number(e.target.value))}
                onPointerUp={guardarRadio}
                onKeyUp={guardarRadio}
                onBlur={guardarRadio}
                className="h-8 w-full accent-c2-morado"
              />
            </div>
          )}
        </div>
      </section>

      <GrupoC2 titulo="Al correr">
        <FilaC2
          icono="sensors"
          tono="rosa"
          titulo="Compartir en vivo al correr"
          descripcion="Tus seguidores ven tu posición mientras corres (la zona de casa se oculta)"
          activo={ajustes.compartirEnVivo === true}
          onCambiar={(v) => {
            void actualizar({ compartirEnVivo: v })
            void registrarConsentimiento('ubicacion_visible', v)
          }}
        />
        <FilaC2
          icono="my_location"
          tono="menta"
          titulo="Ubicación precisa"
          descripcion="GPS de alta precisión durante las carreras"
          activo={ajustes.ubicacionPrecisa}
          onCambiar={(v) => void actualizar({ ubicacionPrecisa: v })}
        />
        <FilaC2
          icono="leaderboard"
          tono="ambar"
          titulo="Aparecer en rankings"
          descripcion="Top semanal de distancia y altimetría de Loja"
          activo={ajustes.aparecerRankings}
          onCambiar={(v) => void actualizar({ aparecerRankings: v })}
        />
        <FilaC2
          icono="favorite"
          tono="violeta"
          titulo="Ocultar datos biométricos"
          descripcion="Pulsaciones y cadencia fuera de los resúmenes públicos"
          activo={ajustes.ocultarBiometricos}
          onCambiar={(v) => void actualizar({ ocultarBiometricos: v })}
        />
        <FilaC2
          icono="warning"
          tono="ambar"
          titulo="Alertas de zona"
          descripcion="Vibra y avisa al acercarte a menos de 200 m de un reporte de inseguridad reciente"
          activo={ajustes.alertasZona !== false}
          onCambiar={(v) => void actualizar({ alertasZona: v })}
        />
      </GrupoC2>

      <ContactosEmergencia />
      <SeccionConsentimientos />
      <GrupoC2 titulo="Tus datos">
        <button
          onClick={descargar}
          className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.03]"
        >
          <IconoAjuste icono="download" tono="violeta" />
          <span className="flex-1">
            <span className="block text-[15px] font-bold text-text-primary">
              Descargar mis datos y rutas
            </span>
            <span className="block text-[13px] text-c2-muted">
              Archivo JSON con carreras y consentimientos
            </span>
          </span>
          <span className="material-symbols-outlined text-c2-muted">chevron_right</span>
        </button>
      </GrupoC2>
    </PantallaAjustes>
  )
}
