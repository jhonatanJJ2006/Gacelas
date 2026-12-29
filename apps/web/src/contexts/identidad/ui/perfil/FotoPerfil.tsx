/** Foto de perfil o, sin foto, la inicial del nombre (barra superior, perfil y ajustes). */
export function FotoPerfil({
  foto,
  nombre,
  className = 'w-20 h-20',
}: {
  foto: string | null | undefined
  nombre: string
  className?: string
}) {
  if (foto)
    return (
      <img
        src={foto}
        alt="Foto de perfil"
        className={`${className} rounded-full object-cover border-2 border-primary-600`}
      />
    )
  return (
    <div
      className={`${className} rounded-full bg-gradient-to-br from-primary-600 to-primary-400 border-2 border-primary-600 flex items-center justify-center text-on-primary text-2xl font-bold`}
      aria-label="Foto de perfil"
    >
      {nombre.charAt(0).toUpperCase()}
    </div>
  )
}
