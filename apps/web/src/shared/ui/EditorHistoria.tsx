import { useEffect, useRef, useState } from 'react'
import { compartirNativo, type DatosCompartir } from '../lib/compartir'
import {
  ALTO_HISTORIA,
  ANCHO_HISTORIA,
  capaEnPunto,
  capaSticker,
  capaTexto,
  COLORES_TEXTO,
  dibujarHistoria,
  ESTILOS_TEXTO,
  FILTROS,
  FONDOS,
  transformar,
  type Capa,
  type EstadoHistoria,
  type TipoSticker,
} from '../lib/historia'

const STICKERS: { id: TipoSticker; etiqueta: string }[] = [
  { id: 'distancia', etiqueta: 'Distancia' },
  { id: 'ritmo', etiqueta: 'Ritmo' },
  { id: 'tiempo', etiqueta: 'Tiempo' },
  { id: 'desnivel', etiqueta: 'Desnivel' },
  { id: 'traza', etiqueta: 'Traza' },
  { id: 'marca', etiqueta: 'Runcity' },
]

const chip = (activo: boolean) =>
  `h-9 px-3 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${activo ? 'bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-white' : 'bg-surface-container text-text-secondary'}`

interface Puntero {
  x: number
  y: number
}

/**
 * Editor estilo historias de Instagram: foto o fondo, filtros, texto con estilos y colores, y
 * stickers con los datos de la carrera. Las capas se arrastran con un dedo, se escalan y giran
 * pellizcando con dos (o con la rueda del raton) y se exportan en 1080x1920.
 */
export function EditorHistoria({ datos }: { datos: DatosCompartir }) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const [foto, setFoto] = useState<HTMLImageElement | null>(null)
  const [estado, setEstado] = useState<EstadoHistoria>(() => {
    const t = capaTexto(datos.titulo, 'titular')
    t.y = 0.2
    return {
      fondo: 'pulso',
      filtro: 'normal',
      capas: [
        t,
        { ...capaSticker('traza'), y: 0.48 },
        { ...capaSticker('distancia'), y: 0.74, x: 0.5 },
      ],
      seleccion: null,
    }
  })
  const [aviso, setAviso] = useState<string | null>(null)
  const punteros = useRef(new Map<number, Puntero>())
  const gesto = useRef<{ id: string; ini: Capa; a: Puntero; b?: Puntero } | null>(null)
  const sel = estado.capas.find((c) => c.id === estado.seleccion) ?? null

  useEffect(() => {
    const ctx = lienzo.current?.getContext('2d')
    if (ctx) dibujarHistoria(ctx, estado, foto, datos)
  }, [estado, foto, datos])

  const actualizar = (id: string, f: (c: Capa) => Capa) =>
    setEstado((e) => ({ ...e, capas: e.capas.map((c) => (c.id === id ? f(c) : c)) }))
  const agregar = (c: Capa) => setEstado((e) => ({ ...e, capas: [...e.capas, c], seleccion: c.id }))
  const quitar = () =>
    sel &&
    setEstado((e) => ({ ...e, capas: e.capas.filter((c) => c.id !== sel.id), seleccion: null }))
  const alFrente = () =>
    sel && setEstado((e) => ({ ...e, capas: [...e.capas.filter((c) => c.id !== sel.id), sel] }))

  const aLienzo = (e: { clientX: number; clientY: number }) => {
    const r = lienzo.current!.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) / r.width) * ANCHO_HISTORIA,
      y: ((e.clientY - r.top) / r.height) * ALTO_HISTORIA,
    }
  }

  const bajar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = aLienzo(e)
    punteros.current.set(e.pointerId, p)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const lista = [...punteros.current.values()]
    if (lista.length === 1) {
      const ctx = lienzo.current!.getContext('2d')
      const c = ctx ? capaEnPunto(ctx, estado.capas, p.x, p.y, datos) : null
      setEstado((s) => ({ ...s, seleccion: c?.id ?? null }))
      gesto.current = c ? { id: c.id, ini: c, a: p } : null
    } else if (lista.length === 2 && (gesto.current || sel)) {
      const id = gesto.current?.id ?? sel!.id
      const ini = estado.capas.find((c) => c.id === id)!
      gesto.current = { id, ini, a: lista[0]!, b: lista[1]! }
    }
  }
  const mover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!punteros.current.has(e.pointerId)) return
    punteros.current.set(e.pointerId, aLienzo(e))
    const g = gesto.current
    if (!g) return
    const lista = [...punteros.current.values()]
    if (g.b && lista.length >= 2) {
      const [p, q] = lista as [Puntero, Puntero]
      const d0 = Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y) || 1
      const d1 = Math.hypot(q.x - p.x, q.y - p.y)
      const a0 = Math.atan2(g.b.y - g.a.y, g.b.x - g.a.x)
      const a1 = Math.atan2(q.y - p.y, q.x - p.x)
      const m0 = { x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 }
      const m1 = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
      actualizar(g.id, () =>
        transformar(g.ini, {
          factor: d1 / d0,
          giro: a1 - a0,
          dx: (m1.x - m0.x) / ANCHO_HISTORIA,
          dy: (m1.y - m0.y) / ALTO_HISTORIA,
        })
      )
    } else if (!g.b) {
      const p = lista[0]!
      actualizar(g.id, () =>
        transformar(g.ini, {
          dx: (p.x - g.a.x) / ANCHO_HISTORIA,
          dy: (p.y - g.a.y) / ALTO_HISTORIA,
        })
      )
    }
  }
  const subir = (e: React.PointerEvent<HTMLCanvasElement>) => {
    punteros.current.delete(e.pointerId)
    const resto = [...punteros.current.values()]
    if (resto.length === 1 && gesto.current) {
      const actual = estado.capas.find((c) => c.id === gesto.current!.id)
      gesto.current = actual ? { id: actual.id, ini: actual, a: resto[0]! } : null
    } else if (resto.length === 0) gesto.current = null
  }
  const rueda = (e: React.WheelEvent) => {
    if (!sel) return
    actualizar(sel.id, (c) =>
      transformar(
        c,
        e.shiftKey ? { giro: e.deltaY * 0.002 } : { factor: Math.exp(-e.deltaY * 0.0015) }
      )
    )
  }

  const cargarFoto = (f?: File) => {
    if (!f) return
    const img = new Image()
    img.onload = () => setFoto(img)
    img.src = URL.createObjectURL(f)
  }

  const exportar = (): Promise<Blob | null> => {
    const c = document.createElement('canvas')
    c.width = ANCHO_HISTORIA
    c.height = ALTO_HISTORIA
    const ctx = c.getContext('2d')
    if (!ctx) return Promise.resolve(null)
    dibujarHistoria(ctx, estado, foto, datos, false)
    return new Promise((ok) => c.toBlob(ok, 'image/png'))
  }
  const descargar = async () => {
    const b = await exportar()
    if (!b) return setAviso('No se pudo crear la imagen')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(b)
    a.download = 'runcity-historia.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    setAviso('Historia guardada')
  }
  const compartir = async () => {
    const b = await exportar()
    if (!b) return setAviso('No se pudo crear la imagen')
    if (!(await compartirNativo(datos, b))) {
      await descargar()
      setAviso('Tu navegador no comparte imágenes: la guardamos para que la subas.')
    }
  }

  return (
    <div className="space-y-3" data-testid="editor-historia">
      <div className="relative mx-auto w-full max-w-[300px]">
        <canvas
          ref={lienzo}
          width={ANCHO_HISTORIA}
          height={ALTO_HISTORIA}
          aria-label="Lienzo de la historia"
          onPointerDown={bajar}
          onPointerMove={mover}
          onPointerUp={subir}
          onPointerCancel={subir}
          onWheel={rueda}
          className="block w-full aspect-[9/16] rounded-2xl bg-black touch-none select-none shadow-[0_20px_50px_-20px_rgba(123,31,162,0.8)]"
        />
        <p className="mt-1 text-center text-[11.5px] text-text-secondary">
          Arrastra con un dedo, pellizca con dos para escalar y girar.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Fondo">
        <label className={`${chip(Boolean(foto))} inline-flex items-center gap-1 cursor-pointer`}>
          <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
          {foto ? 'Cambiar foto' : 'Tu foto'}
          <input
            type="file"
            accept="image/*"
            aria-label="Foto de fondo"
            className="sr-only"
            onChange={(e) => cargarFoto(e.target.files?.[0])}
          />
        </label>
        {FONDOS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={!foto && estado.fondo === f.id}
            onClick={() => {
              setFoto(null)
              setEstado((s) => ({ ...s, fondo: f.id }))
            }}
            className={chip(!foto && estado.fondo === f.id)}
          >
            {f.etiqueta}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Filtros">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={estado.filtro === f.id}
            onClick={() => setEstado((s) => ({ ...s, filtro: f.id }))}
            className={chip(estado.filtro === f.id)}
          >
            {f.etiqueta}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Agregar">
        <button type="button" onClick={() => agregar(capaTexto())} className={chip(false)}>
          + Texto
        </button>
        {STICKERS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => agregar(capaSticker(s.id))}
            className={chip(false)}
          >
            + {s.etiqueta}
          </button>
        ))}
      </div>

      {sel && (
        <div
          className="rounded-xl border border-c2-linea p-3 space-y-2"
          aria-label="Capa seleccionada"
          role="group"
        >
          {sel.tipo === 'texto' && (
            <>
              <textarea
                aria-label="Texto de la capa"
                rows={2}
                maxLength={120}
                value={sel.texto}
                onChange={(e) => actualizar(sel.id, (c) => ({ ...c, texto: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-surface-container border border-border-subtle text-text-primary text-[14px] resize-none"
              />
              <div
                className="flex gap-2 overflow-x-auto no-scrollbar"
                role="group"
                aria-label="Estilo de texto"
              >
                {ESTILOS_TEXTO.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={sel.estilo === s.id}
                    onClick={() => actualizar(sel.id, (c) => ({ ...c, estilo: s.id }))}
                    className={chip(sel.estilo === s.id)}
                  >
                    {s.etiqueta}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="flex items-center gap-2">
            {COLORES_TEXTO.map((col) => (
              <button
                key={col}
                type="button"
                aria-label={`Color ${col}`}
                aria-pressed={sel.color === col}
                onClick={() => actualizar(sel.id, (c) => ({ ...c, color: col }))}
                className={`w-7 h-7 rounded-full border-2 ${sel.color === col ? 'border-white scale-110' : 'border-white/20'}`}
                style={{ background: col }}
              />
            ))}
            <span className="flex-1" />
            <button
              type="button"
              onClick={alFrente}
              aria-label="Traer al frente"
              className="w-9 h-9 rounded-full bg-surface-container text-text-primary grid place-items-center"
            >
              <span className="material-symbols-outlined text-[18px]">flip_to_front</span>
            </button>
            <button
              type="button"
              onClick={quitar}
              aria-label="Quitar capa"
              className="w-9 h-9 rounded-full bg-surface-container text-error grid place-items-center"
            >
              <span className="material-symbols-outlined text-[18px]">delete</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={() => void compartir()}
          className="h-12 rounded-xl bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 shadow-[0_10px_30px_-10px_rgba(168,85,247,0.8)]"
        >
          <span className="material-symbols-outlined">ios_share</span>Compartir historia
        </button>
        <button
          type="button"
          onClick={() => void descargar()}
          aria-label="Descargar historia"
          className="h-12 px-4 rounded-xl border border-c2-linea text-text-primary font-semibold inline-flex items-center gap-1"
        >
          <span className="material-symbols-outlined">download</span>Guardar
        </button>
      </div>
      {aviso && (
        <p role="status" className="text-sm text-text-secondary text-center">
          {aviso}
        </p>
      )}
    </div>
  )
}
