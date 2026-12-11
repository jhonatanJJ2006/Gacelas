import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Contador } from '../../../shared/ui/Animaciones'
import { Hoja } from '../../../shared/ui/Hoja'
import { useActividad } from '../application/estado'
import { vistaRacha, type FaseRacha } from '../domain/vistaRacha'
import { useRacha } from './useRacha'
import './vistaRacha.css'

/** Llama SVG con degradado naranja, magenta y violeta; apagada en gris. */
export function Llama({
  fase = 'encendida',
  tam = 24,
  animada = true,
  className = '',
}: {
  fase?: FaseRacha
  tam?: number
  animada?: boolean
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  const colores =
    fase === 'apagada'
      ? ['#9ca3af', '#6b7280', '#4b5563']
      : fase === 'riesgo'
        ? ['#fde68a', '#f59e0b', '#c026d3']
        : ['#fed7aa', '#f97316', '#a855f7']
  return (
    <svg
      viewBox="0 0 64 80"
      width={tam}
      height={(tam * 80) / 64}
      aria-hidden="true"
      className={'llama llama-' + fase + (animada ? ' llama-viva' : '') + ' ' + className}
    >
      <defs>
        <linearGradient id={'lf' + id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={colores[2]} />
          <stop offset="0.55" stopColor={colores[1]} />
          <stop offset="1" stopColor={colores[0]} />
        </linearGradient>
        <linearGradient id={'li' + id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={colores[1]} />
          <stop offset="1" stopColor="#fff7ed" />
        </linearGradient>
      </defs>
      <path
        className="llama-exterior"
        fill={'url(#lf' + id + ')'}
        d="M32 2c4 12 18 20 22 36 5 20-8 40-22 40S5 66 9 46c3-12 11-16 12-28 6 6 7 12 7 16 6-8 5-20 4-32z"
      />
      <path
        className="llama-interior"
        fill={'url(#li' + id + ')'}
        d="M32 38c2 7 11 11 12 21 1 10-5 17-12 17s-13-6-12-15c1-6 5-8 6-14 3 3 4 6 4 8 3-5 3-11 2-17z"
      />
    </svg>
  )
}

/** Vista de racha a pantalla completa: llama grande, dias que cuentan, semana, mensaje e hito. */
export function VistaRacha({ onCerrar }: { onCerrar?: () => void }) {
  const r = useRacha()
  const carreras = useActividad((s) => s.carreras)
  const v = vistaRacha(
    r,
    carreras.map((c) => c.inicioMs)
  )
  return (
    <div className={'racha-escena racha-' + v.fase} data-testid="vista-racha" data-fase={v.fase}>
      <div className="racha-halo" aria-hidden="true" />
      <div className="racha-llama-grande">
        <Llama fase={v.fase} tam={150} />
        <span className="racha-chispa racha-chispa-1" aria-hidden="true" />
        <span className="racha-chispa racha-chispa-2" aria-hidden="true" />
        <span className="racha-chispa racha-chispa-3" aria-hidden="true" />
      </div>
      <div className="racha-numero" aria-live="polite">
        <Contador valor={v.dias} duracion={1100} testId="racha-dias" />
      </div>
      <p className="racha-unidad">{v.dias === 1 ? 'día de racha' : 'días de racha'}</p>
      <p className="racha-titulo">{v.titulo}</p>
      <ol className="racha-semana" aria-label="Días con carrera esta semana">
        {v.semana.map((d, i) => (
          <li
            key={d.letra}
            style={{ animationDelay: 300 + i * 70 + 'ms' }}
            className={
              'racha-dia' +
              (d.corrio ? ' racha-dia-on' : '') +
              (d.hoy ? ' racha-dia-hoy' : '') +
              (d.futuro ? ' racha-dia-futuro' : '')
            }
            aria-label={d.letra + (d.corrio ? ', corriste' : ', sin carrera')}
          >
            <span className="racha-dia-bola">
              {d.corrio ? <Llama tam={16} animada={false} /> : null}
            </span>
            <span className="racha-dia-letra">{d.letra}</span>
          </li>
        ))}
      </ol>
      <p className="racha-mensaje" data-testid="racha-mensaje">
        {v.mensaje}
      </p>
      <div className="racha-hito">
        <div className="racha-hito-fila">
          <span>Próximo hito: {v.hito} días</span>
          <span>{v.faltan === 1 ? 'falta 1' : 'faltan ' + v.faltan}</span>
        </div>
        <div className="racha-hito-barra">
          <span style={{ width: Math.round(v.avanceHito * 100) + '%' }} />
        </div>
      </div>
      <dl className="racha-datos">
        <div>
          <dt>Mejor racha</dt>
          <dd>{r.mejorDiaria} d</dd>
        </div>
        <div>
          <dt>Semanas seguidas</dt>
          <dd>{r.semanal}</dd>
        </div>
        <div>
          <dt>Esta semana</dt>
          <dd>
            {r.carrerasSemana}/{r.metaSemanal}
          </dd>
        </div>
      </dl>
      {v.fase !== 'encendida' && (
        <Link to="/correr" onClick={onCerrar} className="racha-cta">
          {v.fase === 'riesgo' ? 'Salvar mi racha' : 'Empezar a correr'}
        </Link>
      )}
    </div>
  )
}

/** Pastilla con llama y dias; al tocarla abre la vista de racha. */
export function BotonRacha({
  className = '',
  conTexto = false,
  testId = 'abrir-racha',
}: {
  className?: string
  conTexto?: boolean
  testId?: string
}) {
  const [abierta, setAbierta] = useState(false)
  const r = useRacha()
  const carreras = useActividad((s) => s.carreras)
  const fase = vistaRacha(
    r,
    carreras.map((c) => c.inicioMs)
  ).fase
  return (
    <>
      <button
        type="button"
        data-testid={testId}
        onClick={() => setAbierta(true)}
        aria-label={'Racha de ' + r.diaria + (r.diaria === 1 ? ' día' : ' días') + '. Ver racha'}
        className={'boton-racha boton-racha-' + fase + ' ' + className}
      >
        <Llama fase={fase} tam={18} />
        <span className="boton-racha-num">{r.diaria}</span>
        {conTexto && ' '}
        {conTexto && (
          <span className="boton-racha-texto">
            {fase === 'riesgo' ? 'en riesgo' : r.diaria === 1 ? 'día' : 'días'}
          </span>
        )}
      </button>
      <Hoja
        abierta={abierta}
        onCerrar={() => setAbierta(false)}
        titulo="Tu racha"
        ocultarTitulo
        variante="completa"
        testId="modal-racha"
      >
        <VistaRacha onCerrar={() => setAbierta(false)} />
      </Hoja>
    </>
  )
}
