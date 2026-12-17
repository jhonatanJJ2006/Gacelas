import { LOGO_ALTO, LOGO_ANCHO, TRAZO_SIMBOLO, TRAZOS_LETRAS } from './trazosMarca'

/**
 * Logotipo RUNCITY (docs/MARCA.md): la R es la cabeza de la gacela. `alto` incluye los cuernos; las
 * letras miden unos dos tercios. La R sigue el violeta del tema y las letras el color del texto; `sobreOscuro` los fija para fondos oscuros en los dos modos.
 */
export function LogotipoRuncity({
  alto = 40,
  sobreOscuro = false,
}: {
  alto?: number
  sobreOscuro?: boolean
}) {
  return (
    <svg
      viewBox={`0 0 ${LOGO_ANCHO} ${LOGO_ALTO}`}
      width={(alto * LOGO_ANCHO) / LOGO_ALTO}
      height={alto}
      role="img"
      aria-label="Runcity"
      className={`block shrink-0 ${sobreOscuro ? 'text-white' : 'text-text-primary'}`}
    >
      <path
        className={sobreOscuro ? 'fill-[#C084FC]' : 'fill-c2-violeta'}
        fillRule="evenodd"
        d={TRAZO_SIMBOLO}
      />
      {TRAZOS_LETRAS.map((d) => (
        <path key={d} fill="currentColor" d={d} />
      ))}
    </svg>
  )
}

export function LogoGacelas({
  tam = 48,
  subtitulo = 'LOJA, ECUADOR',
  grande = false,
}: {
  tam?: number
  subtitulo?: string | null
  grande?: boolean
}) {
  return (
    <div className="flex flex-col" data-testid="logo-gacelas">
      <LogotipoRuncity alto={tam} />
      {subtitulo && (
        <span
          className={`mt-1 font-semibold text-c2-violeta tracking-widest ${grande ? 'text-xs' : 'text-[10px] leading-3'}`}
        >
          {subtitulo}
        </span>
      )}
    </div>
  )
}
