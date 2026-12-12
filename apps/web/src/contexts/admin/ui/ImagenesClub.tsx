import { useRef, useState, type ChangeEvent } from 'react'
import { errorEnlace } from './crud'
import { Boton, Icono, useCarga } from './kit'
import { errorPortada, type FuenteAdmin, type ImagenClub } from './fuente'

/*
 * Galeria del club dentro de su formulario: cada imagen puede llevar un enlace (web, Instagram)
 * al que van los corredores al tocarla en la app. Los cambios se guardan al momento.
 */
export function ImagenesClub({ f, clubId }: { f: FuenteAdmin; clubId: string }) {
  const imgs = useCarga(() => f.imagenesClub(clubId), [f, clubId])
  const [error, setError] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [enlaces, setEnlaces] = useState<Record<string, string>>({})
  const archivo = useRef<HTMLInputElement>(null)
  const lista = imgs.datos ?? []

  const hacer = async (paso: () => Promise<void>) => {
    setOcupado(true)
    setError(null)
    try {
      await paso()
      imgs.recargar()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setOcupado(false)
    }
  }

  const elegir = (e: ChangeEvent<HTMLInputElement>) => {
    const a = e.target.files?.[0]
    e.target.value = ''
    if (!a) return
    const motivo = errorPortada(a)
    if (motivo) return setError(motivo)
    void hacer(async () => {
      const path = await f.subirImagenClub(clubId, a)
      await f.guardarImagenClub({ club_id: clubId, path, position: lista.length })
    })
  }

  const guardarEnlace = (img: ImagenClub) => {
    const valor = (enlaces[img.id] ?? img.link_url ?? '').trim()
    const motivo = errorEnlace(valor)
    if (motivo) return setError(motivo)
    if (valor === (img.link_url ?? '')) return
    void hacer(() => f.guardarImagenClub({ ...img, link_url: valor || null }))
  }

  return (
    <fieldset className="adm-galeria" data-testid="imagenes-club">
      <legend className="adm-lbl">Imágenes con enlace</legend>
      {lista.length === 0 && !imgs.error && (
        <p className="adm-t3 adm-form-nota">
          Sin imágenes. Agrega fotos del club; cada una puede abrir su web o Instagram.
        </p>
      )}
      <ul className="adm-galeria-lista">
        {lista.map((img, i) => (
          <li key={img.id} className="adm-galeria-item" data-testid={`imagen-club-${img.id}`}>
            <img src={img.url} alt={img.caption ?? `Imagen ${i + 1} del club`} loading="lazy" />
            <div className="adm-galeria-campos">
              <label className="adm-lbl" htmlFor={`enlace-${img.id}`}>
                Enlace al tocarla
              </label>
              <input
                id={`enlace-${img.id}`}
                type="url"
                inputMode="url"
                className="adm-input"
                placeholder="https://instagram.com/club"
                value={enlaces[img.id] ?? img.link_url ?? ''}
                onChange={(e) => setEnlaces((m) => ({ ...m, [img.id]: e.target.value }))}
                onBlur={() => guardarEnlace(img)}
              />
            </div>
            <button
              type="button"
              className="adm-galeria-quitar"
              aria-label={`Quitar imagen ${i + 1}`}
              disabled={ocupado}
              onClick={() => void hacer(() => f.borrarImagenClub(img.id))}
            >
              <Icono nombre="delete" tam={18} />
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={archivo}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={elegir}
        data-testid="subir-imagen-club"
      />
      <Boton chico onClick={() => archivo.current?.click()} deshabilitado={ocupado}>
        {ocupado ? 'Guardando...' : 'Agregar imagen'}
      </Boton>
      {(error || imgs.error) && (
        <p role="alert" className="adm-campo-error">
          {error ?? imgs.error}
        </p>
      )}
    </fieldset>
  )
}
