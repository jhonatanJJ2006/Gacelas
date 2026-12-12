import type { DatosTarjeta } from '../../domain/qr'
import { CodigoQR } from './CodigoQR'

/** Tarjeta del corredor en 2D (sin WebGL, con movimiento reducido o mientras carga el gafete 3D). */
export function TarjetaQR({ datos, foto }: { datos: DatosTarjeta; foto?: string | null }) {
  return (
    <article
      data-testid="tarjeta-qr"
      aria-label={`Tarjeta de ${datos.nombre}`}
      className="tq-tarjeta relative mx-auto w-[300px] max-w-full aspect-[1.6/2.25] rounded-[22px] overflow-hidden p-5 flex flex-col items-center text-center"
    >
      <span className="tq-ranura" aria-hidden="true" />
      <div className="w-full flex items-center justify-between mt-3 text-[11px] font-extrabold tracking-[0.18em]">
        <span className="text-[#E9D5FF]">RUNCITY</span>
        <span className="text-[#E9D5FF]/60">CORREDOR</span>
      </div>
      <div className="mt-3 p-2 rounded-2xl bg-white shadow-[0_0_28px_rgba(168,85,247,0.55)] w-[66%]">
        <CodigoQR texto={datos.url} className="block w-full h-auto" />
      </div>
      <div className="mt-3 flex items-center gap-2 max-w-full">
        {foto && (
          <img
            src={foto}
            alt=""
            className="w-7 h-7 rounded-full object-cover border border-white/40"
          />
        )}
        <p className="text-white font-extrabold text-[20px] leading-tight truncate">
          {datos.nombre}
        </p>
      </div>
      <p className="text-[#C084FC] text-[13px] font-semibold">@{datos.username}</p>
      {datos.frase && (
        <p
          className="mt-1.5 text-white/85 italic text-[13px] leading-snug line-clamp-3"
          data-testid="frase-tarjeta"
        >
          “{datos.frase}”
        </p>
      )}
      <p className="mt-auto text-[10px] text-[#E9D5FF]/55 font-semibold">Escanéame para seguirme</p>
    </article>
  )
}
