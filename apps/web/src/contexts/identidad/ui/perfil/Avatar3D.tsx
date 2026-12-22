import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ConfigAvatar } from '../../../../shared/kernel/tipos'
import { Interruptor } from '../../../../shared/ui/ui'
import { useIdentidad } from '../../application/estado'
import { EsqueletoEscena3D } from '../../../../shared/ui/Esqueletos'

const Runner3D = lazy(() =>
  import('../../../../shared/ui/Runner3D').then((m) => ({ default: m.Runner3D }))
)

const EQUIPACIONES = ['bg-primary-600', 'bg-secondary-600', 'bg-danger', 'bg-tertiary']
const NOMBRES_EQUIPACION = ['Naranja', 'Verde', 'Rojo', 'Celeste']
const TONOS = ['#f5d0b5', '#e0ac85', '#c68863', '#8d5a3b', '#5c3a24']
const SHORTS: [string, string][] = [
  ['#111827', 'Negro'],
  ['#7b1fa2', 'Morado'],
  ['#1e3a8a', 'Azul'],
  ['#e5e7eb', 'Blanco'],
]
const ESTILOS = [
  { id: 'Dinámico', icono: 'directions_run', animacion: 'Run' },
  { id: 'Relajado', icono: 'self_improvement', animacion: 'Idle' },
  { id: 'Veloz', icono: 'bolt', animacion: 'Jog' },
] as const

type Pestana = 'Cuerpo' | 'Pelo' | 'Ropa' | 'Extras'
const PESTANAS: Pestana[] = ['Cuerpo', 'Pelo', 'Ropa', 'Extras']
const COLOR_EQUIPACION = ['#f97316', '#10b981', '#ef4444', '#7dd3fc']
const titulo = 'text-[11px] font-extrabold text-c2-violeta uppercase tracking-[.14em]'
const chip = 'pastilla-c2 justify-center'
const circulo = (activo: boolean) =>
  `w-11 h-11 rounded-full border-[3px] transition-transform ${activo ? 'border-white scale-105' : 'border-transparent'}`

export function Avatar3D() {
  const navigate = useNavigate()
  const guardado = useIdentidad((s) => s.ajustes.avatar)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const [avatar, setAvatar] = useState<ConfigAvatar>(guardado)
  const [pestana, setPestana] = useState<Pestana>('Ropa')
  const cambiar = (c: Partial<ConfigAvatar>) => setAvatar((a) => ({ ...a, ...c }))
  const animacion = ESTILOS.find((e) => e.id === avatar.estilo)?.animacion ?? 'Idle'

  const guardar = async () => {
    await actualizar({ avatar })
    navigate('/perfil')
  }

  return (
    <div className="w-full min-h-screen bg-c2-bg flex flex-col">
      <header className="px-margin pt-4 pb-2 flex items-center gap-3 lg:max-w-6xl lg:w-full lg:mx-auto">
        <button
          onClick={() => navigate('/perfil')}
          aria-label="Volver"
          className="w-11 h-11 shrink-0 rounded-full bg-white/[.06] border border-white/10 flex items-center justify-center text-text-primary"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="flex-1 min-w-0 font-display text-[28px] leading-none uppercase text-text-primary">
          Tu corredor
        </h1>
        <button
          onClick={() => void guardar()}
          className="h-10 px-5 rounded-full bg-white text-black font-semibold text-sm"
        >
          Guardar
        </button>
      </header>

      <main className="lg:w-full lg:max-w-6xl lg:mx-auto flex-1 flex flex-col lg:flex-row lg:gap-8 lg:p-8 lg:items-start">
        <div className="relative h-[420px] short:h-[340px] lg:flex-none lg:w-3/5 lg:h-[640px] lg:rounded-3xl lg:overflow-hidden bg-[radial-gradient(circle_at_50%_45%,rgba(168,85,247,.35),transparent_60%)]">
          <Suspense fallback={<EsqueletoEscena3D texto="Cargando avatar 3D" />}>
            <Runner3D
              animation={animacion}
              autoRotate
              cameraPosition={[0, 1.2, 5.1]}
              target={[0, 0.8, 0]}
            />
          </Suspense>
          <p className="absolute bottom-3 inset-x-0 text-center text-xs text-c2-muted">
            Arrastra para girarlo
          </p>
        </div>

        <section
          aria-label="Opciones del corredor"
          className="flex-1 -mt-4 lg:mt-0 rounded-t-[28px] lg:rounded-[28px] bg-c2-card border-t border-white/10 lg:border px-margin pt-3 pb-24 lg:p-6 space-y-5"
        >
          <div className="mx-auto w-10 h-1 rounded-full bg-white/20 lg:hidden" aria-hidden />
          <div
            role="tablist"
            aria-label="Partes del corredor"
            className="flex gap-2 overflow-x-auto"
          >
            {PESTANAS.map((p) => (
              <button
                key={p}
                role="tab"
                aria-selected={pestana === p}
                onClick={() => setPestana(p)}
                className={`h-10 px-4 rounded-full text-sm font-semibold shrink-0 ${pestana === p ? 'bg-white text-black' : 'bg-c2-s2 text-c2-muted'}`}
              >
                {p}
              </button>
            ))}
          </div>

          <div role="tabpanel" aria-label={pestana} className="space-y-5">
            {pestana === 'Cuerpo' && (
              <>
                <div className="space-y-3">
                  <h2 className={titulo}>Complexión</h2>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['hombre', 'Hombre'],
                        ['mujer', 'Mujer'],
                      ] as const
                    ).map(([c, t]) => (
                      <button
                        key={c}
                        aria-pressed={(avatar.complexion ?? 'hombre') === c}
                        onClick={() => cambiar({ complexion: c })}
                        className={chip}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <h2 className={titulo}>Tono de piel</h2>
                  <div className="flex gap-3">
                    {TONOS.map((t, i) => (
                      <button
                        key={t}
                        aria-label={`Tono de piel ${i + 1}`}
                        aria-pressed={(avatar.tonoPiel ?? 1) === i}
                        onClick={() => cambiar({ tonoPiel: i })}
                        style={{ background: t }}
                        className={circulo((avatar.tonoPiel ?? 1) === i)}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {pestana === 'Pelo' && (
              <div className="space-y-3">
                <h2 className={titulo}>Peinado</h2>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['corto', 'Corto runner'],
                      ['coleta', 'Coleta'],
                      ['rapado', 'Rapado'],
                    ] as const
                  ).map(([id, t]) => (
                    <button
                      key={id}
                      aria-pressed={(avatar.peinado ?? 'corto') === id}
                      onClick={() => cambiar({ peinado: id })}
                      className={chip}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {pestana === 'Ropa' && (
              <>
                <div className="space-y-3">
                  <h2 className={titulo}>Camiseta</h2>
                  <div className="flex gap-3">
                    {EQUIPACIONES.map((_, i) => (
                      <button
                        key={NOMBRES_EQUIPACION[i]}
                        onClick={() => cambiar({ equipacion: i })}
                        aria-label={`Equipación ${NOMBRES_EQUIPACION[i]}`}
                        aria-pressed={avatar.equipacion === i}
                        style={{ background: COLOR_EQUIPACION[i] }}
                        className={circulo(avatar.equipacion === i)}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <h2 className={titulo}>Shorts</h2>
                  <div className="flex gap-3">
                    {SHORTS.map(([c, n], i) => (
                      <button
                        key={n}
                        aria-label={`Shorts ${n}`}
                        aria-pressed={(avatar.colorShorts ?? 0) === i}
                        onClick={() => cambiar({ colorShorts: i })}
                        style={{ background: c }}
                        className={circulo((avatar.colorShorts ?? 0) === i)}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <h2 className={titulo}>Estilo al correr</h2>
                  <div className="flex flex-wrap gap-2">
                    {ESTILOS.map((e) => (
                      <button
                        key={e.id}
                        onClick={() => cambiar({ estilo: e.id })}
                        aria-pressed={avatar.estilo === e.id}
                        className={chip}
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden>
                          {e.icono}
                        </span>
                        {e.id}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {pestana === 'Extras' && (
              <div className="rounded-[20px] bg-c2-s2/60 divide-y divide-white/[.06]">
                {(
                  [
                    ['lentes', 'visibility', 'Lentes deportivos'],
                    ['reloj', 'watch', 'Reloj GPS'],
                    ['audifonos', 'headphones', 'Audífonos'],
                  ] as const
                ).map(([clave, icono, etiqueta]) => (
                  <div key={clave} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-[11px] bg-c2-violeta/15 text-c2-violeta flex items-center justify-center">
                        <span className="material-symbols-outlined text-[19px]">{icono}</span>
                      </span>
                      <span className="text-text-primary font-medium">{etiqueta}</span>
                    </div>
                    <Interruptor
                      etiqueta={etiqueta}
                      activo={avatar[clave]}
                      onCambiar={(v) => cambiar({ [clave]: v })}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="text-center text-xs text-c2-muted">
            Se ve en tu Inicio y en tu tarjeta para compartir
          </p>
        </section>
      </main>
    </div>
  )
}
