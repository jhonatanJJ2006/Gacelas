import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Evento } from '../../../mocks/data'
import { calendarioMes, TIPOS_EVENTO, type TipoEvento } from '../api'
import { COLOR_TIPO, PuntoTipo, tipoDe } from './piezasEvento'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const TIPOS = Object.keys(TIPOS_EVENTO) as TipoEvento[]

/** Primer dia del mes, desde hoy, que tiene eventos (para abrir el calendario con algo a la vista). */
function primerDiaConEventos(eventos: Evento[], anio: number, mes: number) {
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const del = eventos
    .filter((e) => e.inicioMs != null && e.inicioMs >= hoy.getTime())
    .map((e) => new Date(e.inicioMs!))
    .filter((f) => f.getFullYear() === anio && f.getMonth() === mes)
    .sort((a, b) => a.getTime() - b.getTime())[0]
  return del ? del.toDateString() : null
}

export function CalendarioEventos({
  eventos,
  inscritos,
  renderEvento,
}: {
  eventos: Evento[]
  inscritos: string[]
  /** Como dibujar cada evento del dia elegido; sin ella, un enlace sencillo. */
  renderEvento?: (e: Evento) => ReactNode
}) {
  const hoy = new Date()
  const [mes, setMes] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() })
  const [dia, setDia] = useState<string | null>(() =>
    primerDiaConEventos(eventos, hoy.getFullYear(), hoy.getMonth())
  )
  const semanas = calendarioMes(mes.anio, mes.mes, eventos)
  const mover = (d: number) => {
    const f = new Date(mes.anio, mes.mes + d, 1)
    setMes({ anio: f.getFullYear(), mes: f.getMonth() })
    setDia(primerDiaConEventos(eventos, f.getFullYear(), f.getMonth()))
  }
  const nombreMes = new Date(mes.anio, mes.mes, 1).toLocaleDateString('es-EC', { month: 'long' })
  const titulo = `${nombreMes.charAt(0).toUpperCase()}${nombreMes.slice(1)} ${mes.anio}`
  const delDia = semanas.flat().find((d) => d.fecha.toDateString() === dia)
  const nombreDia = delDia
    ? delDia.fecha.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric' })
    : ''
  return (
    <section aria-label="Calendario de eventos" data-testid="calendario">
      <div className="panel-c2 bg-c2-card border border-c2-linea p-4 rounded-[20px]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[17px] font-bold text-text-primary">{titulo}</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => mover(-1)}
              aria-label="Mes anterior"
              className="w-9 h-9 rounded-full hover:bg-c2-s2 text-text-primary flex items-center justify-center"
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
            <button
              onClick={() => mover(1)}
              aria-label="Mes siguiente"
              className="w-9 h-9 rounded-full hover:bg-c2-s2 text-text-primary flex items-center justify-center"
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        </div>
        <div
          className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-c2-muted mb-1"
          aria-hidden="true"
        >
          {DIAS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {semanas.flat().map((d) => {
            const esHoy = d.fecha.toDateString() === hoy.toDateString()
            const mio = d.eventos.some((e) => inscritos.includes(e.id))
            const elegido = dia === d.fecha.toDateString()
            const tipos = TIPOS.filter((t) => d.eventos.some((e) => tipoDe(e) === t))
            return (
              <button
                key={d.fecha.toISOString()}
                onClick={() => setDia(d.fecha.toDateString())}
                disabled={!d.eventos.length}
                aria-pressed={elegido}
                aria-label={`${d.fecha.toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })}: ${d.eventos.length} eventos`}
                className={`aspect-square min-h-[38px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[14px] tabular-nums transition-colors ${
                  d.delMes ? '' : 'opacity-35'
                } ${
                  elegido
                    ? 'bg-c2-morado text-white font-bold'
                    : mio
                      ? 'border border-c2-menta text-text-primary font-bold'
                      : esHoy
                        ? 'border border-c2-morado/70 text-text-primary'
                        : d.eventos.length
                          ? 'text-text-primary font-bold hover:bg-c2-s2'
                          : 'text-c2-muted'
                }`}
              >
                {d.fecha.getDate()}
                <span className="flex gap-0.5 h-1.5" aria-hidden="true">
                  {tipos.map((t) => (
                    <span
                      key={t}
                      className={`w-1.5 h-1.5 rounded-full ${elegido ? 'bg-white' : COLOR_TIPO[t]}`}
                    />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-c2-muted">
          {TIPOS.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <PuntoTipo tipo={t} className="!w-1.5 !h-1.5" />
              {TIPOS_EVENTO[t]}
            </span>
          ))}
        </div>
      </div>
      {delDia && delDia.eventos.length > 0 && (
        <div className="mt-4">
          <div className="flex items-baseline justify-between mb-2.5">
            <h3 className="text-[17px] font-bold text-text-primary">
              {nombreDia.charAt(0).toUpperCase() + nombreDia.slice(1)}
            </h3>
            <span className="text-[12px] text-c2-muted">
              {delDia.eventos.length === 1 ? '1 evento' : `${delDia.eventos.length} eventos`}
            </span>
          </div>
          {renderEvento ? (
            <div className="flex flex-col gap-2.5">{delDia.eventos.map(renderEvento)}</div>
          ) : (
            <ul className="space-y-2">
              {delDia.eventos.map((e) => (
                <li key={e.id}>
                  <Link
                    to={`/comunidad/eventos/${e.id}`}
                    className="flex items-start gap-2.5 rounded-xl bg-c2-card border border-c2-linea p-3 hover:border-c2-morado"
                  >
                    <PuntoTipo tipo={tipoDe(e)} className="mt-1.5" />
                    <span className="min-w-0">
                      <span className="block font-semibold text-text-primary">{e.titulo}</span>
                      <span className="block text-[12.5px] text-c2-muted">
                        {e.hora} · {e.ubicacion}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
