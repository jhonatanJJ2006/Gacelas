import { useState } from 'react'
import { useRumboSensor } from '../../../../shared/lib/rumbo'
import { ModalC2 } from '../../../../shared/ui/modales'
import { URL_ANDROID } from '../../../../shared/lib/enlaces'
import { PantallaAjustes } from './Comunes'

const PUNTOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
export const puntoCardinal = (g: number) =>
  PUNTOS[Math.floor((((g % 360) + 360) % 360) / 45 + 0.5) % 8]

/** Brujula C2: igual que BrujulaScreen de Android. */
export function Brujula() {
  const rumbo = useRumboSensor(true)
  const [calibrando, setCalibrando] = useState(false)
  const r = rumbo == null ? null : Math.round(rumbo)
  return (
    <PantallaAjustes titulo="Brújula" volverA="/ajustes">
      <div
        className="mx-auto w-full max-w-[320px] aspect-square relative"
        data-testid="rosa-brujula"
      >
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full transition-transform duration-300"
          style={{ transform: `rotate(${-(rumbo ?? 0)}deg)` }}
          aria-hidden="true"
        >
          <circle
            cx="100"
            cy="100"
            r="98"
            fill="rgb(var(--c-c2-card))"
            stroke="rgb(var(--c-c2-linea))"
            strokeWidth="2"
          />
          {Array.from({ length: 72 }, (_, k) => {
            const largo = k % 18 === 0 ? 12 : k % 2 === 0 ? 7 : 4
            return (
              <line
                key={k}
                x1="100"
                y1="6"
                x2="100"
                y2={6 + largo}
                stroke={k % 18 === 0 ? 'rgb(var(--c-c2-violeta))' : 'rgb(var(--c-c2-muted) / 0.6)'}
                strokeWidth="1.5"
                transform={`rotate(${k * 5} 100 100)`}
              />
            )
          })}
          <text
            x="100"
            y="34"
            textAnchor="middle"
            fill="rgb(var(--c-c2-violeta))"
            fontWeight="900"
            fontSize="16"
          >
            N
          </text>
        </svg>
        <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <polygon points="100,50 110,100 90,100" fill="rgb(var(--c-c2-violeta))" />
          <polygon points="100,150 110,100 90,100" fill="rgb(var(--c-c2-s2))" />
          <circle cx="100" cy="100" r="4" fill="rgb(var(--c-text-primary))" />
        </svg>
      </div>
      <div className="text-center">
        <p
          data-testid="rumbo"
          className="font-display italic text-[40px] leading-none text-c2-violeta"
        >
          {r == null ? 'Sin sensor' : `${r}° ${puntoCardinal(r)}`}
        </p>
        <p className="text-sm text-c2-muted mt-1">
          {r == null ? 'Este dispositivo no tiene brújula' : 'Rumbo respecto al norte verdadero'}
        </p>
      </div>
      <div className="tarjeta-c2 grid grid-cols-3 gap-3 p-4">
        {[
          [r == null ? '--' : `${r}°`, 'Rumbo', 'text-c2-violeta'],
          [r == null ? '--' : puntoCardinal(r), 'Dirección', 'text-c2-menta'],
          [r == null ? '--' : 'Buena', 'Calibración', 'text-text-primary'],
        ].map(([v, e, c]) => (
          <div key={e}>
            <span className="rotulo-c2">{e}</span>
            <span className={`font-display italic text-[20px] ${c}`}>{v}</span>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setCalibrando(true)} className="w-full boton-c2">
        Calibrar brújula
      </button>
      <ModalC2
        abierto={calibrando}
        icono="explore"
        titulo="Calibrar brújula"
        texto="Mueve el teléfono dibujando un ocho en el aire tres veces, lejos de objetos metálicos."
        primario="Listo"
        onPrimario={() => setCalibrando(false)}
        onCerrar={() => setCalibrando(false)}
      />
    </PantallaAjustes>
  )
}

/** Rutas de ejemplo dentro de la zona de Loja para el dibujo (coordenadas libres 0-100). */
const TRAZOS_ZONA = [
  'M66 22 l7 -2 l4 5 l-2 6 l-7 1 l-3 -5 z',
  'M18 46 l4 -4 l-1 -4 l4 -3 l1 -4 l4 -3',
  'M24 80 l5 -3 l4 2 l4 -3 l4 2 l5 -3',
]

/**
 * Mapas offline en la web: el navegador no guarda mapas para usar sin conexión, así que explica que
 * la descarga vive en la app de Android, cómo hacerla y ofrece bajar la app (igual que la maqueta).
 */
export function MapasOffline() {
  return (
    <PantallaAjustes titulo="Mapas offline" volverA="/ajustes">
      <div
        className="relative h-[220px] rounded-[22px] overflow-hidden mapa-c2 border border-c2-linea"
        data-testid="zona-offline"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
        >
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} stroke="rgb(255 255 255 / 0.06)" strokeWidth="0.4">
              <line x1={i * 12.5} y1="0" x2={i * 12.5 - 4} y2="100" />
              <line x1="0" y1={i * 12.5} x2="100" y2={i * 12.5 + 3} />
            </g>
          ))}
          <rect
            x="12"
            y="10"
            width="76"
            height="80"
            fill="rgb(168 85 247 / 0.06)"
            stroke="#c084fc"
            strokeWidth="0.8"
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
          {TRAZOS_ZONA.map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke="#a855f7"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <span className="absolute top-3 left-3 h-6 px-2.5 rounded-full bg-black/60 border border-white/20 text-[11px] font-semibold text-white flex items-center">
          Zona de Loja
        </span>
      </div>
      <div>
        <h2 className="font-display italic uppercase text-[30px] leading-none text-text-primary">
          Sin señal, en Android
        </h2>
        <p className="mt-2 text-sm text-c2-muted">
          El navegador no guarda mapas para usar sin conexión. La app de Android sí.
        </p>
      </div>
      <ol
        className="rounded-[20px] bg-c2-card border border-c2-linea p-4 space-y-3"
        data-testid="pasos-offline"
      >
        {[
          'Instala Gacelas en tu Android',
          'Abre Ajustes y luego Mapas offline',
          'Descarga Loja antes de salir',
        ].map((t, i) => (
          <li
            key={t}
            className="flex items-center gap-3 text-[14px] font-semibold text-text-primary"
          >
            <span className="w-7 h-7 shrink-0 rounded-full bg-c2-violeta/20 text-c2-violeta text-[13px] font-bold flex items-center justify-center">
              {i + 1}
            </span>
            {t}
          </li>
        ))}
      </ol>
      <p className="rounded-[18px] border border-c2-cielo/40 bg-c2-cielo/5 px-4 py-3 text-[13px] text-text-primary">
        <span className="block text-[12px] font-bold text-c2-cielo">En la web</span>
        El mapa carga en vivo mientras tengas datos.
      </p>
      <a
        href={URL_ANDROID}
        target="_blank"
        rel="noreferrer"
        data-testid="descargar-app-android"
        className="h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white flex items-center justify-center gap-2 text-[16px] font-semibold shadow-[0_8px_22px_rgba(168,85,247,0.45)]"
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          download
        </span>
        Descargar la app de Android
      </a>
    </PantallaAjustes>
  )
}
