import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom'
import type { ReactNode } from 'react'
import { forzarMovimientoReducido } from '../shared/lib/movimiento'

const mockUseGLTF = Object.assign(
  vi.fn(() => ({
    scene: {
      clone: vi.fn(() => ({})),
    },
    animations: [],
  })),
  { preload: vi.fn() }
)

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: { children: ReactNode }) => {
    return <div data-testid="three-canvas">{children}</div>
  },
}))

vi.mock('@react-three/drei', () => ({
  useGLTF: mockUseGLTF,
  useAnimations: vi.fn(() => ({
    actions: {},
  })),
  OrbitControls: () => null,
}))

vi.mock('three/examples/jsm/utils/SkeletonUtils.js', () => ({
  clone: vi.fn((o: unknown) => o),
}))

vi.mock('three', () => ({
  Group: class {},
}))

// Las pruebas corren con "reducir movimiento": las cifras muestran el valor final al instante.
forzarMovimientoReducido(true)

afterEach(() => {
  cleanup()
  forzarMovimientoReducido(true)
})

// jsdom no implementa canvas: sin contexto, la app usa el modo sin WebGL.
HTMLCanvasElement.prototype.getContext = vi.fn(
  () => null
) as unknown as HTMLCanvasElement['getContext']

// jsdom 31.3 empezó a traer window.matchMedia, que nunca coincide con ninguna
// consulta, y la interfaz pasaba a creer que la ventana es de teléfono. Las pruebas
// se escribieron para jsdom sin matchMedia: se quita aquí y las pruebas que
// necesitan un ancho concreto lo simulan con vi.stubGlobal('matchMedia', ...).
delete (window as { matchMedia?: unknown }).matchMedia
