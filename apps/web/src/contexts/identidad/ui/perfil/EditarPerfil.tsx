import { estiloEscalon } from '../../../../shared/lib/movimiento'
import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { leerFoto } from '../../../../shared/lib/fotos'
import { MensajeError } from '../../../../shared/ui/ui'
import { useIdentidad } from '../../application/estado'
import { FotoPerfil } from './Perfil'

const entrada =
  'w-full h-12 px-4 bg-c2-card border border-white/10 rounded-2xl text-text-primary placeholder-c2-muted focus:outline-none focus:ring-2 focus:ring-c2-violeta focus:border-transparent'
const etiqueta = 'block text-[13px] text-c2-muted mb-1.5'
const titulo = 'text-[11px] font-extrabold text-c2-violeta uppercase tracking-[.14em]'
/** Valor guardado y como se muestra (el valor no cambia para no romper perfiles existentes). */
const GENEROS: [string, string][] = [
  ['Femenino', 'Mujer'],
  ['Masculino', 'Hombre'],
  ['Otro', 'Otro'],
  ['Prefiero no decir', 'Prefiero no decir'],
]
const NIVELES = [
  ['principiante', 'Principiante', '0 a 5 km', 1],
  ['intermedio', 'Intermedio', '5 a 15 km', 2],
  ['avanzado', 'Avanzado', '+15 km', 3],
] as const
const USUARIO_VALIDO = /^[a-zA-Z0-9_.]{3,20}$/

/** Tres barras de nivel, como las de señal. */
function Barras({ n, activo }: { n: number; activo: boolean }) {
  return (
    <span className="flex items-end gap-[3px] h-5" aria-hidden>
      {[1, 2, 3].map((b) => (
        <span
          key={b}
          style={{ height: `${b * 33}%` }}
          className={`w-[5px] rounded-sm ${b <= n ? (activo ? 'bg-c2-violeta' : 'bg-c2-violeta/70') : 'bg-white/15'}`}
        />
      ))}
    </span>
  )
}

/** Boton redondo de menos o mas. */
function BotonPaso({
  icono,
  etiqueta,
  onClick,
}: {
  icono: string
  etiqueta: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      onClick={onClick}
      className="w-10 h-10 rounded-full bg-white/[.08] text-text-primary flex items-center justify-center"
    >
      <span className="material-symbols-outlined text-[20px]">{icono}</span>
    </button>
  )
}

export function EditarPerfil() {
  const navigate = useNavigate()
  const sesion = useIdentidad((s) => s.sesion)
  const actualizarPerfil = useIdentidad((s) => s.actualizarPerfil)
  const archivo = useRef<HTMLInputElement>(null)
  const [nombre, setNombre] = useState(sesion?.nombre ?? '')
  const [username, setUsername] = useState(sesion?.username ?? '')
  const [bio, setBio] = useState(sesion?.bio ?? '')
  const [frase, setFrase] = useState(sesion?.frase ?? '')
  const [ubicacion, setUbicacion] = useState(sesion?.ubicacion ?? '')
  const [edad, setEdad] = useState(sesion?.edad ?? '')
  const [genero, setGenero] = useState(sesion?.genero ?? 'Prefiero no decir')
  const [foto, setFoto] = useState<string | null>(sesion?.foto ?? null)
  const [error, setError] = useState<string | null>(null)
  const ajustes = useIdentidad((s) => s.ajustes)
  const actualizarAjustes = useIdentidad((s) => s.actualizarAjustes)
  const [fis, setFis] = useState({
    pesoKg: ajustes.pesoKg?.toString() ?? '',
    alturaCm: ajustes.alturaCm?.toString() ?? '',
  })
  const [nivel, setNivel] = useState(ajustes.nivelDeclarado)
  const [favorita, setFavorita] = useState(ajustes.distanciaFavorita)
  const [metaKm, setMetaKm] = useState(ajustes.metaKmSemana)
  const [dias, setDias] = useState(ajustes.metaSemanal)

  if (!sesion) return <Navigate to="/bienvenida" replace />

  const fallar = (m: string) => {
    setError(m)
    requestAnimationFrame(() =>
      document
        .querySelector('[role="alert"]')
        ?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
    )
  }

  const handleGuardar = async () => {
    if (nombre.trim().length < 2) return fallar('Ingresa tu nombre')
    const usuario = username.trim().replace(/^@/, '')
    if (!USUARIO_VALIDO.test(usuario))
      return fallar('El usuario debe tener de 3 a 20 letras, números, punto o guion bajo')
    try {
      await actualizarPerfil({
        ...sesion,
        nombre: nombre.trim(),
        username: usuario,
        bio,
        frase: frase.trim(),
        ubicacion: ubicacion.trim(),
        edad,
        genero,
        foto,
      })
      const num = (v: string, min: number, max: number) => {
        const n = Number(v)
        return v.trim() && n >= min && n <= max ? Math.round(n) : null
      }
      await actualizarAjustes({
        pesoKg: num(fis.pesoKg, 25, 250),
        alturaCm: num(fis.alturaCm, 100, 230),
        nivelDeclarado: nivel,
        distanciaFavorita: favorita,
        metaKmSemana: metaKm,
        metaSemanal: dias,
      })
    } catch (e) {
      return fallar(e instanceof Error ? e.message : 'No se pudo guardar el perfil')
    }
    navigate('/perfil')
  }

  const elegirFoto = async (f: File | undefined) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return setError('Elige una imagen')
    setFoto(await leerFoto(f))
  }

  const usuarioVista = username.trim().replace(/^@/, '')
  const usuarioOk = USUARIO_VALIDO.test(usuarioVista)

  return (
    <div className="w-full min-h-screen bg-c2-bg flex flex-col">
      <header className="px-margin pt-4 pb-2 flex items-center gap-3 lg:max-w-3xl lg:w-full lg:mx-auto">
        <button
          onClick={() => navigate('/perfil')}
          aria-label="Volver"
          className="w-11 h-11 shrink-0 rounded-full bg-white/[.06] border border-white/10 flex items-center justify-center text-text-primary"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="flex-1 min-w-0 font-display text-[28px] leading-none uppercase text-text-primary">
          Editar perfil
        </h1>
        <button
          onClick={() => void handleGuardar()}
          className="h-10 px-5 rounded-full bg-white text-black font-semibold text-sm"
        >
          Guardar
        </button>
      </header>

      <main className="lg:w-full lg:max-w-3xl lg:mx-auto flex-1 px-margin py-4 space-y-6 pb-24">
        {/* Vista previa en vivo: asi te ven los demas mientras escribes. */}
        <section
          style={estiloEscalon(0)}
          aria-label="Vista previa del perfil"
          data-testid="vista-previa-perfil"
          className="mov-escalon rounded-[24px] p-5 bg-gradient-to-br from-c2-morado/30 to-c2-card border border-c2-violeta/30"
        >
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <FotoPerfil foto={foto} nombre={nombre || sesion.nombre} className="w-24 h-24" />
              <button
                onClick={() => archivo.current?.click()}
                aria-label="Elegir foto"
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-c2-bg border-2 border-c2-violeta flex items-center justify-center text-text-primary"
              >
                <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              </button>
            </div>
            <div className="min-w-0">
              <p className="font-display text-[28px] leading-[1.05] uppercase text-text-primary break-words">
                {nombre.trim() || 'Tu nombre'}
              </p>
              <p className="text-sm text-c2-muted truncate">
                @{usuarioVista || 'usuario'}
                {ubicacion.trim() ? ` · ${ubicacion.trim()}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <p className="flex-1 min-w-0 text-c2-violeta italic truncate">
              {frase.trim() ? `“${frase.trim()}”` : 'Escribe tu frase abajo'}
            </p>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 text-c2-muted shrink-0">
              Así te ven
            </span>
          </div>
          <input
            ref={archivo}
            type="file"
            accept="image/*"
            className="hidden"
            data-testid="input-foto"
            onChange={(e) => void elegirFoto(e.target.files?.[0])}
          />
          <div className="flex gap-4 mt-3 text-sm">
            <button
              onClick={() => archivo.current?.click()}
              className="py-1 text-c2-violeta font-semibold"
            >
              Cambiar foto
            </button>
            {foto && (
              <button
                onClick={() => setFoto(null)}
                className="py-1 text-c2-muted hover:text-c2-peligro"
              >
                Quitar foto
              </button>
            )}
          </div>
        </section>

        <section style={estiloEscalon(1)} className="mov-escalon space-y-4" aria-label="Tú">
          <h2 className={titulo}>Tú</h2>
          <div>
            <label htmlFor="nombre" className={etiqueta}>
              Nombre completo
            </label>
            <input
              id="nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className={entrada}
            />
          </div>
          <div>
            <div className="flex justify-between">
              <label htmlFor="username" className={etiqueta}>
                Usuario
              </label>
              <span
                data-testid="usuario-estado"
                className={`text-xs ${usuarioOk ? 'text-c2-menta' : 'text-peligro-texto'}`}
              >
                {usuarioOk ? 'Formato válido' : '3 a 20 letras, números, punto o _'}
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-c2-muted">@</span>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`${entrada} pl-8`}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ubicacion" className={etiqueta}>
                Ciudad
              </label>
              <input
                id="ubicacion"
                type="text"
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
                className={entrada}
              />
            </div>
            <div>
              <div className="flex justify-between">
                <label htmlFor="frase" className={etiqueta}>
                  Frase
                </label>
                <span className="text-xs text-c2-muted">{frase.length}/120</span>
              </div>
              <input
                id="frase"
                type="text"
                maxLength={120}
                value={frase}
                onChange={(e) => setFrase(e.target.value.slice(0, 120))}
                placeholder="Cada km cuenta"
                className={entrada}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between">
              <label htmlFor="bio" className={etiqueta}>
                Sobre ti
              </label>
              <span className="text-xs text-c2-muted">{bio.length}/150</span>
            </div>
            <textarea
              id="bio"
              rows={3}
              maxLength={150}
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 150))}
              placeholder="Fondos de sábado en Jipiro."
              className={`${entrada} h-auto py-3 resize-none`}
            />
          </div>
        </section>

        <section style={estiloEscalon(2)} className="mov-escalon space-y-3" aria-label="Tu nivel">
          <h2 className={titulo}>Tu nivel</h2>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Nivel de corredor">
            {NIVELES.map(([id, t, d, n]) => (
              <button
                key={id}
                role="radio"
                aria-checked={nivel === id}
                onClick={() => setNivel(id)}
                className={`flex flex-col items-start gap-2 p-3 rounded-[18px] border text-left ${nivel === id ? 'border-c2-violeta bg-c2-morado/25' : 'border-white/10 bg-c2-card'}`}
              >
                <Barras n={n} activo={nivel === id} />
                <span>
                  <span className="block text-text-primary font-semibold text-sm">{t}</span>
                  <span className="block text-xs text-c2-muted">{d}</span>
                </span>
              </button>
            ))}
          </div>
          <h2 className={`${titulo} pt-2`}>Distancia favorita</h2>
          <div className="flex flex-wrap gap-2">
            {(['5K', '10K', '21K', '42K', 'Trail'] as const).map((d) => (
              <button
                key={d}
                aria-pressed={favorita === d}
                onClick={() => setFavorita(d)}
                className="pastilla-c2 justify-center"
              >
                {d}
              </button>
            ))}
          </div>
        </section>

        <section
          style={estiloEscalon(3)}
          className="mov-escalon space-y-3"
          aria-label="Meta semanal"
        >
          <h2 className={titulo}>Meta semanal</h2>
          <div className="flex items-center gap-3 rounded-[20px] bg-c2-card border border-white/10 p-3">
            <BotonPaso
              icono="remove"
              etiqueta="Bajar meta de kilometraje"
              onClick={() => setMetaKm((k) => Math.max(5, k - 5))}
            />
            <p className="flex-1 text-center" data-testid="meta-km">
              <span className="font-display text-[34px] leading-none text-text-primary">
                {metaKm}
              </span>
              <span className="text-sm text-c2-muted"> km por semana</span>
            </p>
            <BotonPaso
              icono="add"
              etiqueta="Subir meta de kilometraje"
              onClick={() => setMetaKm((k) => Math.min(80, k + 5))}
            />
          </div>
          <p className="text-[13px] text-c2-muted">Días que quieres correr cada semana</p>
          <div className="flex justify-between gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button
                key={n}
                aria-pressed={dias === n}
                aria-label={`${n} días por semana`}
                onClick={() => setDias(n)}
                className={`w-10 h-10 rounded-full text-sm font-semibold ${dias === n ? 'bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white' : n < dias ? 'bg-c2-morado/30 text-text-primary' : 'bg-c2-card text-c2-muted'}`}
              >
                {n}
              </button>
            ))}
          </div>
        </section>

        <section
          style={estiloEscalon(4)}
          aria-label="Solo para ti"
          className="mov-escalon rounded-[20px] bg-c2-card border border-white/10 p-4 space-y-4"
        >
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-[11px] bg-amber-400/15 text-amber-300 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[19px]">lock</span>
            </span>
            <div>
              <h2 className="text-text-primary font-semibold">Solo para ti</h2>
              <p className="text-xs text-c2-muted">Calcula calorías y zonas; nadie más lo ve</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ['pesoKg', 'Peso (kg)', '68'],
                ['alturaCm', 'Altura (cm)', '174'],
              ] as const
            ).map(([k, t, ph]) => (
              <label key={k} className="block">
                <span className={etiqueta}>{t}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={t}
                  placeholder={ph}
                  value={fis[k]}
                  onChange={(e) =>
                    setFis({ ...fis, [k]: e.target.value.replace(/[^\d]/g, '').slice(0, 3) })
                  }
                  className={`${entrada} bg-c2-s2`}
                />
              </label>
            ))}
            <label className="block">
              <span className={etiqueta}>Edad</span>
              <input
                id="edad"
                type="number"
                min={5}
                max={120}
                placeholder="25"
                aria-label="Edad"
                value={edad}
                onChange={(e) => setEdad(e.target.value.replace(/\D/g, '').slice(0, 3))}
                className={`${entrada} bg-c2-s2`}
              />
            </label>
          </div>
          <div role="group" aria-label="Género">
            <p className={etiqueta}>Género</p>
            <div className="flex flex-wrap gap-2">
              {GENEROS.map(([valor, texto]) => (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={genero === valor}
                  onClick={() => setGenero(valor)}
                  className="pastilla-c2"
                >
                  {texto}
                </button>
              ))}
            </div>
          </div>
        </section>

        <Link
          to="/perfil/avatar"
          className="flex items-center gap-3 rounded-[20px] p-4 bg-c2-morado/20 border border-c2-violeta/40 text-text-primary font-semibold"
        >
          <span className="material-symbols-outlined text-c2-violeta">view_in_ar</span>
          <span className="flex-1">Personalizar tu corredor 3D</span>
          <span className="material-symbols-outlined text-c2-violeta">chevron_right</span>
        </Link>
        <MensajeError mensaje={error} />
      </main>
    </div>
  )
}
