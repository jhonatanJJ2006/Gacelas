import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Confeti } from '../../../../shared/ui/Animaciones'
import { useIdentidad } from '../../../identidad/api'
import { urlSeguir, type PerfilQR } from '../../domain/qr'
import { perfilPorQr, seguirPorQr } from '../../infrastructure/qrSupabase'
import { TarjetaQR } from './TarjetaQR'
import './tarjetaQR.css'

type Estado = 'cargando' | 'listo' | 'no-existe' | 'error'

/** /seguir/:codigo: muestra la tarjeta del corredor del QR y permite seguirlo con un toque. */
export function SeguirQR() {
  const { codigo = '' } = useParams()
  const navigate = useNavigate()
  const sesion = useIdentidad((s) => s.sesion)
  const [estado, setEstado] = useState<Estado>('cargando')
  const [perfil, setPerfil] = useState<PerfilQR | null>(null)
  const [siguiendo, setSiguiendo] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const propio = Boolean(sesion?.qrCode && sesion.qrCode === codigo)

  useEffect(() => {
    let vivo = true
    setEstado('cargando')
    perfilPorQr(codigo)
      .then((p) => {
        if (!vivo) return
        setPerfil(p)
        setEstado(p ? 'listo' : 'no-existe')
      })
      .catch(() => vivo && setEstado('error'))
    return () => {
      vivo = false
    }
  }, [codigo])

  const seguir = async () => {
    setEnviando(true)
    setError(null)
    try {
      await seguirPorQr(codigo)
      setSiguiendo(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo seguir')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="min-h-screen bg-background pb-24 lg:pb-10">
      <header className="flex items-center gap-2 px-4 h-14">
        <button
          type="button"
          onClick={() => navigate('/comunidad')}
          aria-label="Volver"
          className="w-10 h-10 rounded-full grid place-items-center text-text-primary hover:bg-c2-s2"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-display italic text-[22px] text-text-primary">Seguir corredor</h1>
      </header>
      <div className="max-w-md mx-auto px-4 space-y-5">
        {estado === 'cargando' && (
          <div className="mx-auto w-[300px] aspect-[1.6/2.25] rounded-[22px] bg-c2-s2 animate-pulse" />
        )}
        {estado === 'no-existe' && (
          <p className="tarjeta-c2 p-5 text-center text-text-secondary" role="alert">
            Este código ya no existe. Pídele a tu amigo que te muestre su QR de nuevo.
          </p>
        )}
        {estado === 'error' && (
          <p className="tarjeta-c2 p-5 text-center text-text-secondary" role="alert">
            No se pudo leer el código. Revisa tu conexión e intenta otra vez.
          </p>
        )}
        {estado === 'listo' && perfil && (
          <>
            <div className="pt-4">
              <TarjetaQR
                datos={{
                  nombre: perfil.nombre,
                  username: perfil.username,
                  frase: perfil.frase,
                  url: urlSeguir(window.location.origin, codigo),
                }}
                foto={perfil.foto}
              />
            </div>
            {perfil.ubicacion && (
              <p className="text-center text-[13px] text-c2-muted">{perfil.ubicacion}</p>
            )}
            {propio ? (
              <p className="text-center text-text-secondary">Esta es tu tarjeta.</p>
            ) : siguiendo ? (
              <div className="relative text-center space-y-3">
                <Confeti activo />
                <p className="text-text-primary font-semibold" data-testid="siguiendo-qr">
                  Ahora sigues a {perfil.nombre}
                </p>
                <Link to="/comunidad" className="text-c2-violeta font-semibold">
                  Ver su actividad en Comunidad
                </Link>
              </div>
            ) : (
              <button
                type="button"
                disabled={enviando}
                onClick={() => void seguir()}
                className="h-12 w-full rounded-xl bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-white font-bold text-[15px] shadow-[0_10px_30px_-10px_rgba(168,85,247,0.8)]"
              >
                {enviando ? 'Siguiendo...' : `Seguir a ${perfil.nombre}`}
              </button>
            )}
            {error && (
              <p role="alert" className="text-center text-[13px] text-error">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  )
}
