import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { diaSemana, records, resumenSemana } from '../../../../shared/kernel/estadisticas'
import { progresoNivel } from '../../../../shared/kernel/nivel'
import type { CarreraGuardada, Perfil } from '../../../../shared/kernel/tipos'
import { formatearHms, formatearMs, Unidades } from '../../../../shared/lib/geo'
import { Contador } from '../../../../shared/ui/Animaciones'
import { Anillo, proyectar, simplificar } from '../../../../shared/ui/Visual'
import { useRacha } from '../../../actividad'
import { carrerasDeLaZona, numeroNivel } from './perfilVista'

/*
 * Parte de arriba del Perfil (igual en web movil, escritorio y Android): portada con el mapa de
 * tus calles, foto con anillo de nivel, nombre grande, meta de la semana y récords en carrusel.
 */

const fechaCorta = (ms: number) =>
  new Date(ms).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }).replace(/\./g, '')

/** Todas tus carreras de la zona dibujadas juntas, como un mapa de calles corridas. */
function PortadaCalles({ carreras }: { carreras: CarreraGuardada[] }) {
  const trazos = useMemo(() => {
    const zona = carrerasDeLaZona(carreras).map((c) => simplificar(c.puntos, 60))
    const todos = proyectar(zona.flat(), 400, 220, 18)
    let i = 0
    return zona.map((t) =>
      t
        .map(() => todos[i++]!)
        .map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(' ')
    )
  }, [carreras])
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[210px] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_0%,rgba(123,31,162,0.45),rgba(5,8,15,0)_70%)]" />
      <div className="absolute inset-0 opacity-[0.12] bg-[linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] bg-[size:28px_28px]" />
      {trazos.length > 0 && (
        <svg
          viewBox="0 0 400 220"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          <defs>
            <filter id="brillo-calles" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="2.5" />
            </filter>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {trazos.map((d, i) => (
              <path
                key={`b${i}`}
                d={d}
                stroke="#A855F7"
                strokeWidth={5}
                opacity={0.35}
                filter="url(#brillo-calles)"
              />
            ))}
            {trazos.map((d, i) => (
              <path key={i} d={d} stroke="#E9D5FF" strokeWidth={1.6} opacity={0.75} />
            ))}
          </g>
        </svg>
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,0)_35%,rgb(var(--c-c2-card))_100%)]" />
    </div>
  )
}

const botonVidrio =
  'h-10 w-10 rounded-full grid place-items-center bg-black/45 border border-white/15 text-white backdrop-blur-sm hover:border-c2-violeta'

/** Foto con el anillo de avance al siguiente nivel y la insignia "Nv 2". */
function FotoConNivel({
  foto,
  nombre,
  pct,
  numero,
}: {
  foto: string | null | undefined
  nombre: string
  pct: number
  numero: number
}) {
  const t = 112
  const g = 5
  const r = (t - g) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: t, height: t }}>
      <svg width={t} height={t} viewBox={`0 0 ${t} ${t}`} aria-hidden="true">
        <defs>
          <linearGradient id="anillo-nivel" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#7B1FA2" />
            <stop offset="1" stopColor="#E879F9" />
          </linearGradient>
        </defs>
        <circle
          cx={t / 2}
          cy={t / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={g}
        />
        <circle
          cx={t / 2}
          cy={t / 2}
          r={r}
          fill="none"
          stroke="url(#anillo-nivel)"
          strokeWidth={g}
          strokeLinecap="round"
          strokeDasharray={`${(Math.max(2, pct) / 100) * c} ${c}`}
          transform={`rotate(-90 ${t / 2} ${t / 2})`}
        />
      </svg>
      <span className="absolute inset-[10px] rounded-full overflow-hidden">
        {foto ? (
          <img src={foto} alt="Foto de perfil" className="w-full h-full object-cover" />
        ) : (
          <span
            aria-label="Foto de perfil"
            className="w-full h-full grid place-items-center bg-gradient-to-br from-primary-600 to-primary-400 text-on-primary text-3xl font-bold"
          >
            {nombre.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
      <span className="absolute -bottom-1 right-1 px-2 py-0.5 rounded-full bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] border-2 border-c2-card text-white text-[11px] font-bold">
        Nv {numero}
      </span>
    </div>
  )
}

export function CabeceraPerfil({
  sesion,
  nombre,
  username,
  carreras,
  seguidores,
  siguiendo,
  m,
}: {
  sesion: Perfil | null
  nombre: string
  username: string
  carreras: CarreraGuardada[]
  seguidores: number
  siguiendo: number
  m: boolean
}) {
  const totalKm = carreras.reduce((s, c) => s + c.distanciaKm, 0)
  const nivel = progresoNivel(totalKm)
  const u = Unidades.etiquetaDistancia(m)
  return (
    <section
      aria-label="Tu perfil"
      className="panel-c2 relative overflow-hidden border border-c2-linea bg-c2-card"
    >
      <PortadaCalles carreras={carreras} />
      <div className="relative flex items-start justify-between gap-2 p-4">
        <span className="h-7 px-2.5 rounded-full bg-black/45 border border-white/15 text-white text-[11.5px] font-semibold flex items-center backdrop-blur-sm">
          Tus calles · {carreras.length} {carreras.length === 1 ? 'carrera' : 'carreras'}
        </span>
        <div className="flex gap-2">
          <Link to="/mi-qr" aria-label="Mi QR" data-testid="enlace-mi-qr" className={botonVidrio}>
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
              qr_code_2
            </span>
          </Link>
          <Link to="/ajustes" aria-label="Configuración" className={botonVidrio}>
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
              settings
            </span>
          </Link>
        </div>
      </div>
      <div className="relative px-5 pb-5 pt-12 lg:pt-16">
        <div className="flex items-end justify-between gap-3">
          <FotoConNivel
            foto={sesion?.foto}
            nombre={nombre}
            pct={nivel.pct}
            numero={numeroNivel(totalKm)}
          />
          <div className="flex gap-2 pb-1">
            <Link
              to="/perfil/editar"
              aria-label="Editar perfil"
              className="h-10 px-4 rounded-full flex items-center gap-1.5 bg-black/40 border border-white/15 text-text-primary text-[13px] font-semibold backdrop-blur-sm hover:border-c2-violeta"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                edit
              </span>
              Editar
            </Link>
            <Link to="/perfil/avatar" aria-label="Editar avatar 3D" className={botonVidrio}>
              <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
                deployed_code
              </span>
            </Link>
          </div>
        </div>
        <h1 className="mt-4 font-display uppercase text-[40px] lg:text-[48px] leading-[0.95] text-text-primary tracking-[0.01em] break-words">
          {nombre}
        </h1>
        <p className="mt-1 text-[13px] text-c2-muted truncate">
          {[`@${username}`, sesion?.ubicacion].filter(Boolean).join(' · ')}
        </p>
        {sesion?.frase && (
          <p
            className="mt-2 text-[15px] font-semibold text-text-primary line-clamp-2"
            data-testid="frase-perfil"
          >
            “{sesion.frase}”
          </p>
        )}
        {sesion?.bio && (
          <p className="mt-1 text-[12.5px] text-c2-muted line-clamp-2">{sesion.bio}</p>
        )}
        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            className="text-[11.5px] font-semibold px-2.5 py-1 rounded-full bg-c2-morado/25 border border-c2-violeta/40 text-c2-violeta"
            data-testid="nivel-perfil"
          >
            {nivel.nivel}
          </span>
          <span className="text-[11.5px] text-c2-muted">
            {nivel.siguiente
              ? `${Unidades.texto(nivel.faltanKm, m, 0)} ${u} para ${nivel.siguiente.replace('Gacela ', '')}`
              : 'Nivel máximo'}
          </span>
        </div>
        <div
          className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"
          role="progressbar"
          aria-label="Progreso al siguiente nivel"
          aria-valuenow={Math.round(nivel.pct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#7B1FA2,#E879F9)]"
            style={{ width: `${nivel.pct}%` }}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-c2-muted">
          {[
            ['carreras', carreras.length, 'total-carreras'],
            ['seguidores', seguidores, 'total-seguidores'],
            ['siguiendo', siguiendo, 'total-siguiendo'],
          ].map(([t, v, id]) => (
            <span key={t} className="flex items-baseline gap-1.5">
              <span className="cifra-c2 text-[20px] text-text-primary" data-testid={id}>
                <Contador valor={Number(v)} />
              </span>
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Meta de km de la semana en un anillo, los dias que corriste y tu racha. */
export function SemanaPerfil({
  carreras,
  metaKm,
  m,
  className = '',
}: {
  carreras: CarreraGuardada[]
  metaKm: number
  m: boolean
  className?: string
}) {
  const ahora = Date.now()
  const s = resumenSemana(carreras, ahora)
  const r = useRacha()
  const hoy = diaSemana(ahora)
  const faltan = Math.max(0, metaKm - s.km)
  const u = Unidades.etiquetaDistancia(m)
  return (
    <section
      aria-label="Esta semana"
      data-testid="semana-perfil"
      className={`panel-c2 border border-c2-linea bg-c2-card p-4 flex items-center gap-4 ${className}`}
    >
      <Anillo
        pct={(s.km / metaKm) * 100}
        tamano={96}
        grosor={8}
        color="#C084FC"
        texto={
          <span className="flex flex-col items-center leading-none">
            <span className="cifra-c2 text-[22px] text-text-primary">
              {Unidades.texto(s.km, m, 1)}
            </span>
            <span className="text-[10px] text-c2-muted mt-1">
              de {Unidades.texto(metaKm, m, 0)} {u}
            </span>
          </span>
        }
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="rotulo-c2">Esta semana</p>
            <p className="text-[16px] font-semibold text-text-primary mt-0.5">
              {faltan > 0
                ? `Te faltan ${Unidades.texto(faltan, m, 1)} ${u}`
                : '¡Cumpliste tu meta!'}
            </p>
          </div>
          {r.diaria > 0 && (
            <span
              className="flex items-center gap-0.5 text-alerta cifra-c2 text-[18px]"
              aria-label={`Racha de ${r.diaria} días`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
                local_fire_department
              </span>
              {r.diaria}
            </span>
          )}
        </div>
        <ol className="mt-2 grid grid-cols-7 gap-1 max-w-[260px]" aria-label="Días que corriste">
          {DIAS.map((d, i) => {
            const corrio = s.diasCorridos.has(i)
            return (
              <li key={d} className="flex flex-col items-center gap-1">
                <span
                  className={`w-7 h-7 rounded-full grid place-items-center border-2 ${
                    corrio
                      ? 'bg-c2-violeta border-c2-violeta text-white'
                      : i === hoy
                        ? 'border-text-primary'
                        : 'border-c2-linea'
                  }`}
                  role="img"
                  aria-label={corrio ? `${d}: corriste` : d}
                >
                  {corrio && (
                    <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                      check
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-c2-muted">{d}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

const ESTILOS_RECORD = [
  'bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.08)_0_2px,transparent_2px_9px),linear-gradient(135deg,#7B1FA2,#C026D3)] border-white/10 text-white',
  'bg-[linear-gradient(160deg,rgba(16,185,129,0.22),rgba(16,185,129,0.06))] border-c2-menta/40',
  'bg-[linear-gradient(160deg,rgba(245,158,11,0.28),rgba(245,158,11,0.06))] border-alerta/40',
  'bg-[linear-gradient(160deg,rgba(56,189,248,0.22),rgba(56,189,248,0.05))] border-c2-cielo/40',
]
const ROTULO_RECORD = ['text-white/80', 'text-c2-menta', 'text-alerta', 'text-c2-cielo']

/** Récords en tarjetas grandes que se deslizan de lado (las distancias sin marca van al final). */
export function RecordsCarrusel({
  carreras,
  m,
  className = '',
}: {
  carreras: CarreraGuardada[]
  m: boolean
  className?: string
}) {
  const recs = useMemo(() => records(carreras), [carreras])
  const larga = carreras.reduce<CarreraGuardada | null>(
    (b, c) => (!b || c.distanciaKm > b.distanciaKm ? c : b),
    null
  )
  const subida = carreras.reduce<CarreraGuardada | null>(
    (b, c) => (!b || c.desnivelM > b.desnivelM ? c : b),
    null
  )
  const tarjetas: { e: string; v: string; n: string; vacia?: boolean }[] = [
    ...recs
      .filter((r) => r.segundos != null)
      .map((r) => ({
        e: `Mejor ${r.etiqueta}`,
        v: r.segundos! >= 3600 ? formatearHms(r.segundos!) : formatearMs(r.segundos!),
        n: 'Mejor tiempo',
      })),
    ...(larga
      ? [
          {
            e: 'Más larga',
            v: `${Unidades.texto(larga.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)}`,
            n: fechaCorta(larga.inicioMs),
          },
        ]
      : []),
    ...(subida && subida.desnivelM > 0
      ? [{ e: 'Mayor subida', v: `+${subida.desnivelM} m`, n: fechaCorta(subida.inicioMs) }]
      : []),
    ...recs
      .filter((r) => r.segundos == null)
      .map((r) => ({
        e: r.etiqueta,
        v: 'Sin marca',
        n: `Corre ${r.etiqueta} para estrenarla`,
        vacia: true,
      })),
  ]
  return (
    <section
      aria-labelledby="titulo-records"
      data-testid="panel-records"
      className={`min-w-0 ${className}`}
    >
      <h2 id="titulo-records" className="titulo-panel mb-3 px-1">
        Tus récords
      </h2>
      <ul
        data-testid="records"
        className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-4 px-4 lg:mx-0 lg:px-0"
      >
        {tarjetas.map((t, i) => (
          <li
            key={t.e}
            className={`snap-start shrink-0 w-[170px] h-[116px] rounded-2xl border p-4 flex flex-col justify-between ${
              t.vacia
                ? 'border-dashed border-c2-linea bg-c2-card'
                : ESTILOS_RECORD[i % ESTILOS_RECORD.length]
            }`}
          >
            <span
              className={`text-[10.5px] font-bold uppercase tracking-[0.1em] ${t.vacia ? 'text-c2-muted' : ROTULO_RECORD[i % ROTULO_RECORD.length]}`}
            >
              {t.e}
            </span>
            <span
              className={`cifra-c2 leading-none ${t.vacia ? 'text-[20px] text-c2-muted' : i % ESTILOS_RECORD.length === 0 ? 'text-[32px] text-white' : 'text-[32px] text-text-primary'}`}
            >
              {t.v}
            </span>
            <span
              className={`text-[11px] truncate ${!t.vacia && i % ESTILOS_RECORD.length === 0 ? 'text-white/75' : 'text-c2-muted'}`}
            >
              {t.n}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
