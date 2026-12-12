import { Component, lazy, Suspense, useCallback, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAviso } from '../../../../hooks'
import { Aviso } from '../../../../shared/ui/ui'
import { useIdentidad } from '../../../identidad/api'
import { codigoLocal, urlSeguir, type DatosTarjeta } from '../../domain/qr'
import { regenerarQr } from '../../infrastructure/qrSupabase'
import { canvasTarjeta } from './dibujoTarjeta'
import { EscanerQR } from './EscanerQR'
import { TarjetaQR } from './TarjetaQR'
import { prefiereMenosMovimiento, webglDisponible } from './webgl'
import './tarjetaQR.css'

const Gafete3D = lazy(() => import('./Gafete3D'))

class LimiteGafete extends Component<
  { respaldo: ReactNode; children: ReactNode },
  { fallo: boolean }
> {
  state = { fallo: false }
  static getDerivedStateFromError() {
    return { fallo: true }
  }
  render() {
    return this.state.fallo ? this.props.respaldo : this.props.children
  }
}

/** Gafete colgante en 3D si el equipo puede; si no, la tarjeta en 2D con un balanceo suave. */
export function Gafete({ datos, foto }: { datos: DatosTarjeta; foto?: string | null }) {
  const [tres] = useState(() => webglDisponible() && !prefiereMenosMovimiento())
  const plana = (
    <div className="py-8">
      <TarjetaQR datos={datos} foto={foto} />
    </div>
  )
  if (!tres) return plana
  return (
    <LimiteGafete respaldo={plana}>
      <Suspense fallback={plana}>
        <Gafete3D datos={datos} />
      </Suspense>
    </LimiteGafete>
  )
}

/** Pantalla "Mi QR": gafete con el QR, compartir o descargar la tarjeta y escanear el de otro. */
export function MiQR() {
  const navigate = useNavigate()
  const sesion = useIdentidad((s) => s.sesion)
  const [aviso, mostrarAviso] = useAviso()
  const [codigo, setCodigo] = useState(
    () => sesion?.qrCode ?? codigoLocal(sesion?.username ?? sesion?.email ?? 'corredor')
  )
  const url = urlSeguir(window.location.origin, codigo)
  const datos = useMemo<DatosTarjeta>(
    () => ({
      nombre: sesion?.nombre ?? 'Corredor',
      username: sesion?.username ?? 'corredor',
      frase: sesion?.frase ?? '',
      url,
    }),
    [sesion?.nombre, sesion?.username, sesion?.frase, url]
  )
  const alLeer = useCallback((c: string) => navigate(`/seguir/${c}`), [navigate])

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url)
      mostrarAviso('Enlace copiado')
    } catch {
      mostrarAviso(url)
    }
  }
  const compartir = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Sígueme en Runcity',
          text: datos.frase || 'Corre conmigo',
          url,
        })
        return
      } catch {
        return
      }
    }
    await copiar()
  }
  const descargar = () => {
    const a = document.createElement('a')
    a.download = `runcity-${datos.username}.png`
    a.href = canvasTarjeta(datos, 1000).toDataURL('image/png')
    a.click()
  }
  const regenerar = async () => {
    if (!window.confirm('Tu QR y enlace actuales dejarán de funcionar. ¿Generar uno nuevo?')) return
    try {
      const nuevo = await regenerarQr()
      if (nuevo) setCodigo(nuevo)
      mostrarAviso('Código nuevo listo')
    } catch (e) {
      mostrarAviso(e instanceof Error ? e.message : 'No se pudo generar')
    }
  }

  return (
    <main className="min-h-screen bg-background pb-24 lg:pb-10">
      <header className="sticky top-0 z-20 flex items-center gap-2 px-4 h-14 bg-background/80 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Volver"
          className="w-10 h-10 rounded-full grid place-items-center text-text-primary hover:bg-c2-s2"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-display italic text-[22px] text-text-primary">Mi QR</h1>
      </header>
      <div className="max-w-5xl mx-auto px-4 lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:items-start">
        <section aria-label="Tu gafete" className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-10 h-72 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.35),transparent_70%)] blur-2xl"
          />
          <Gafete datos={datos} foto={sesion?.foto} />
          <p className="text-center text-[12.5px] text-c2-muted -mt-2">
            Arrastra la tarjeta. Quien la escanee podrá seguirte.
          </p>
        </section>
        <div className="space-y-4 mt-5 lg:mt-10">
          <section className="tarjeta-c2 p-4 space-y-3" aria-label="Compartir">
            <p className="text-[12px] text-c2-muted break-all" data-testid="enlace-qr">
              {url}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => void compartir()}
                className="h-11 rounded-xl bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-white font-bold text-[13px]"
              >
                Compartir
              </button>
              <button
                type="button"
                onClick={() => void copiar()}
                className="h-11 rounded-xl border border-c2-linea text-text-primary font-semibold text-[13px]"
              >
                Copiar enlace
              </button>
              <button
                type="button"
                onClick={descargar}
                className="h-11 rounded-xl border border-c2-linea text-text-primary font-semibold text-[13px]"
              >
                Descargar
              </button>
            </div>
            <div className="flex items-center justify-between text-[12.5px]">
              <Link to="/perfil/editar" className="text-c2-violeta font-semibold">
                {datos.frase ? 'Cambiar mi frase' : 'Agregar mi frase'}
              </Link>
              <button
                type="button"
                onClick={() => void regenerar()}
                className="text-c2-muted underline"
              >
                Generar código nuevo
              </button>
            </div>
          </section>
          <EscanerQR alLeer={alLeer} />
        </div>
      </div>
      <Aviso mensaje={aviso} />
    </main>
  )
}
