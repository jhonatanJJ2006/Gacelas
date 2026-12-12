import { useEffect, useRef, useState } from 'react'
import { codigoDesdeTexto } from '../../domain/qr'

interface Detector {
  detect(fuente: HTMLVideoElement): Promise<{ rawValue: string }[]>
}
type ConstructorDetector = new (o: { formats: string[] }) => Detector

/** Lector de QR con la camara (BarcodeDetector del navegador) y entrada manual del codigo o enlace. */
export function EscanerQR({ alLeer }: { alLeer: (codigo: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [camara, setCamara] = useState(false)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)
  const Detector = (globalThis as unknown as { BarcodeDetector?: ConstructorDetector })
    .BarcodeDetector

  useEffect(() => {
    if (!camara || !Detector) return
    let vivo = true
    let flujo: MediaStream | null = null
    const detector = new Detector({ formats: ['qr_code'] })
    void (async () => {
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (!video.current || !vivo) return
        video.current.srcObject = flujo
        await video.current.play()
        while (vivo && video.current) {
          const r = await detector.detect(video.current).catch(() => [])
          const codigo = r.map((x) => codigoDesdeTexto(x.rawValue)).find(Boolean)
          if (codigo) {
            vivo = false
            alLeer(codigo)
            break
          }
          await new Promise((ok) => setTimeout(ok, 250))
        }
      } catch {
        setError('No se pudo abrir la cámara. Escribe el código o pega el enlace.')
        setCamara(false)
      }
    })()
    return () => {
      vivo = false
      flujo?.getTracks().forEach((t) => t.stop())
    }
  }, [camara, Detector, alLeer])

  const enviar = () => {
    const codigo = codigoDesdeTexto(texto)
    if (!codigo) return setError('Ese no es un código o enlace de Runcity')
    setError(null)
    alLeer(codigo)
  }

  return (
    <section className="tarjeta-c2 p-4 space-y-3" aria-label="Escanear QR" data-testid="escaner-qr">
      <h2 className="font-title-md text-title-md text-text-primary">Seguir con un QR</h2>
      {Detector && (
        <>
          {camara ? (
            <div className="relative rounded-xl overflow-hidden bg-black aspect-square max-w-[320px] mx-auto">
              <video ref={video} playsInline muted className="w-full h-full object-cover" />
              <span
                className="absolute inset-8 border-2 border-white/80 rounded-2xl"
                aria-hidden="true"
              />
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => setCamara((v) => !v)}
            className="h-11 w-full rounded-xl bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-white font-bold text-[14px] inline-flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
            {camara ? 'Cerrar cámara' : 'Escanear con la cámara'}
          </button>
        </>
      )}
      <div className="flex gap-2">
        <input
          aria-label="Código o enlace"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && enviar()}
          placeholder="Código o enlace /seguir/..."
          className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-surface-container border border-border-subtle text-text-primary text-[14px]"
        />
        <button
          type="button"
          onClick={enviar}
          className="h-11 px-4 rounded-xl border border-c2-linea text-text-primary font-semibold text-[14px]"
        >
          Abrir
        </button>
      </div>
      {error && (
        <p role="alert" className="text-[13px] text-error">
          {error}
        </p>
      )}
    </section>
  )
}
