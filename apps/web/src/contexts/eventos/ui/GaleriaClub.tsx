import { useCallback, useEffect, useState } from 'react'
import { destinoEnlace, type ImagenClub } from '../domain/clubes'
import { clubes, urlPublica } from '../infrastructure/clubes'

/** Abre un enlace externo en otra pestaña sin dar acceso a la ventana actual. */
export function abrirEnlace(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

/**
 * Galeria de imagenes del club. Cada imagen con enlace lleva a su destino (pagina, Instagram,
 * etc.) al tocarla y muestra a donde lleva. Quien gestiona el club puede agregar imagenes con
 * su enlace y quitarlas.
 */
export function GaleriaClub({
  clubId,
  gestiono,
  onAviso,
}: {
  clubId: string
  gestiono: boolean
  onAviso: (m: string) => void
}) {
  const [imagenes, setImagenes] = useState<ImagenClub[]>([])
  const [agregando, setAgregando] = useState(false)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [enlace, setEnlace] = useState('')
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const cargar = useCallback(() => void clubes.imagenes(clubId).then(setImagenes), [clubId])
  useEffect(() => cargar(), [cargar])

  const guardar = async () => {
    if (!archivo) return onAviso('Elige una imagen')
    setEnviando(true)
    try {
      await clubes.agregarImagen(clubId, archivo, archivo.name, enlace, texto)
      setArchivo(null)
      setEnlace('')
      setTexto('')
      setAgregando(false)
      onAviso('Imagen agregada')
      cargar()
    } catch (e) {
      onAviso(e instanceof Error ? e.message : 'No se pudo agregar la imagen')
    } finally {
      setEnviando(false)
    }
  }

  if (imagenes.length === 0 && !gestiono) return null
  return (
    <section className="tarjeta-c2 p-4 space-y-3" aria-label="Galería" data-testid="galeria-club">
      <div className="flex items-center justify-between">
        <h2 className="font-title-md text-title-md text-text-primary">Galería</h2>
        {gestiono && (
          <button
            type="button"
            onClick={() => setAgregando((v) => !v)}
            className="h-9 px-3 rounded-full bg-c2-morado/20 text-c2-violeta text-[13px] font-bold inline-flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
            Agregar
          </button>
        )}
      </div>
      {agregando && (
        <div
          className="rounded-xl border border-c2-linea p-3 space-y-2"
          data-testid="form-imagen-club"
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Imagen del club"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
            className="block w-full text-[13px] text-text-secondary"
          />
          <input
            aria-label="Enlace de la imagen"
            placeholder="Enlace al tocar (instagram.com/..., página web)"
            value={enlace}
            onChange={(e) => setEnlace(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-surface-container border border-border-subtle text-text-primary text-[13px]"
          />
          <input
            aria-label="Texto de la imagen"
            placeholder="Texto corto (opcional)"
            maxLength={140}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-surface-container border border-border-subtle text-text-primary text-[13px]"
          />
          <button
            type="button"
            disabled={enviando}
            onClick={() => void guardar()}
            className="h-10 w-full rounded-lg bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-white font-bold text-[13px]"
          >
            {enviando ? 'Subiendo...' : 'Guardar imagen'}
          </button>
        </div>
      )}
      {imagenes.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {imagenes.map((img, i) => {
            const destino = destinoEnlace(img.enlace)
            const src = urlPublica(img.ruta) ?? undefined
            const contenido = (
              <>
                <img
                  src={src}
                  alt={img.texto ?? `Imagen ${i + 1}`}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                {(img.texto || destino) && (
                  <span className="absolute left-2 right-2 bottom-2 text-left">
                    {img.texto && (
                      <span className="block text-[12px] font-semibold text-white truncate">
                        {img.texto}
                      </span>
                    )}
                    {destino && (
                      <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur text-[10.5px] font-bold text-white">
                        <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                        {destino}
                      </span>
                    )}
                  </span>
                )}
              </>
            )
            return (
              <div key={img.id} className={`relative ${i === 0 ? 'col-span-2 row-span-2' : ''}`}>
                {img.enlace ? (
                  <button
                    type="button"
                    onClick={() => abrirEnlace(img.enlace!)}
                    aria-label={`Abrir ${destino ?? 'enlace'}${img.texto ? ': ' + img.texto : ''}`}
                    data-testid="imagen-club-enlace"
                    className="group relative block w-full aspect-square rounded-xl overflow-hidden border border-c2-linea"
                  >
                    {contenido}
                  </button>
                ) : (
                  <div className="group relative w-full aspect-square rounded-xl overflow-hidden border border-c2-linea">
                    {contenido}
                  </div>
                )}
                {gestiono && (
                  <button
                    type="button"
                    aria-label="Quitar imagen"
                    onClick={() =>
                      void clubes
                        .borrarImagen(img.id)
                        .then(cargar)
                        .catch(() => onAviso('No se pudo quitar la imagen'))
                    }
                    className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-black/60 text-white grid place-items-center"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
