/**
 * Gafete colgante en 3D: una cinta simulada como cuerda de cuerpos rigidos (Rapier) unidos con
 * juntas de cuerda, una tarjeta colgada de una junta esferica y la cinta dibujada con MeshLine
 * sobre una curva Catmull-Rom que pasa por las juntas. Se puede arrastrar y soltar la tarjeta.
 * Implementacion propia con @react-three/fiber, @react-three/rapier y meshline (MIT), siguiendo
 * la tecnica descrita en el blog de Vercel sobre la tarjeta colgante.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  Canvas,
  extend,
  useFrame,
  useThree,
  type Object3DNode,
  type MaterialNode,
} from '@react-three/fiber'
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useRopeJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from '@react-three/rapier'
import { MeshLineGeometry, MeshLineMaterial } from 'meshline'
import type { DatosTarjeta } from '../../domain/qr'
import { canvasCinta, canvasTarjeta } from './dibujoTarjeta'

extend({ MeshLineGeometry, MeshLineMaterial })

declare module '@react-three/fiber' {
  interface ThreeElements {
    meshLineGeometry: Object3DNode<MeshLineGeometry, typeof MeshLineGeometry>
    meshLineMaterial: MaterialNode<MeshLineMaterial, typeof MeshLineMaterial>
  }
}

const ANCHO = 1.6
const ALTO = 2.25
const GROSOR = 0.03

function useTexturaCanvas(crear: () => HTMLCanvasElement, deps: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(crear())
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, deps)
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

function Cinta({ datos }: { datos: DatosTarjeta }) {
  const banda = useRef<THREE.Mesh<MeshLineGeometry, MeshLineMaterial>>(null)
  const fijo = useRef<RapierRigidBody>(null!)
  const j1 = useRef<RapierRigidBody>(null!)
  const j2 = useRef<RapierRigidBody>(null!)
  const j3 = useRef<RapierRigidBody>(null!)
  const tarjeta = useRef<RapierRigidBody>(null!)
  const suave = useRef<{ a?: THREE.Vector3; b?: THREE.Vector3 }>({})
  const [vec, ang, rot, dir] = useMemo(
    () => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    []
  )
  const { width, height } = useThree((s) => s.size)
  const [curva] = useState(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ])
  )
  const [arrastre, setArrastre] = useState<THREE.Vector3 | null>(null)
  const [encima, setEncima] = useState(false)
  const frente = useTexturaCanvas(
    () => canvasTarjeta(datos, 800),
    [datos.nombre, datos.username, datos.frase, datos.url]
  )
  const cinta = useTexturaCanvas(canvasCinta, [])
  cinta.wrapS = cinta.wrapT = THREE.RepeatWrapping

  const segmento = {
    type: 'dynamic' as const,
    canSleep: true,
    colliders: false as const,
    angularDamping: 2,
    linearDamping: 2,
  }

  useRopeJoint(fijo, j1, [[0, 0, 0], [0, 0, 0], 1])
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 1])
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 1])
  useSphericalJoint(j3, tarjeta, [
    [0, 0, 0],
    [0, ALTO / 2 + 0.3, 0],
  ])

  useEffect(() => {
    if (!encima) return
    document.body.style.cursor = arrastre ? 'grabbing' : 'grab'
    return () => void (document.body.style.cursor = 'auto')
  }, [encima, arrastre])

  useFrame((estado, delta) => {
    if (arrastre && tarjeta.current) {
      vec.set(estado.pointer.x, estado.pointer.y, 0.5).unproject(estado.camera)
      dir.copy(vec).sub(estado.camera.position).normalize()
      vec.add(dir.multiplyScalar(estado.camera.position.length()))
      ;[tarjeta, j1, j2, j3, fijo].forEach((r) => r.current?.wakeUp())
      tarjeta.current.setNextKinematicTranslation({
        x: vec.x - arrastre.x,
        y: vec.y - arrastre.y,
        z: vec.z - arrastre.z,
      })
    }
    if (!fijo.current || !j1.current || !j2.current || !j3.current || !tarjeta.current) return
    // Suaviza las juntas intermedias para que la cinta no tiemble a pocos fps.
    const s = suave.current
    const p1 = j1.current.translation()
    const p2 = j2.current.translation()
    s.a ??= new THREE.Vector3(p1.x, p1.y, p1.z)
    s.b ??= new THREE.Vector3(p2.x, p2.y, p2.z)
    const k = Math.min(1, delta * 18)
    s.a.lerp(p1 as THREE.Vector3, k)
    s.b.lerp(p2 as THREE.Vector3, k)
    curva.points[0].copy(j3.current.translation() as THREE.Vector3)
    curva.points[1].copy(s.b)
    curva.points[2].copy(s.a)
    curva.points[3].copy(fijo.current.translation() as THREE.Vector3)
    banda.current?.geometry.setPoints(curva.getPoints(32))
    // Endereza poco a poco la tarjeta para que vuelva a mirar al frente.
    ang.copy(tarjeta.current.angvel() as THREE.Vector3)
    rot.copy(tarjeta.current.rotation() as unknown as THREE.Vector3)
    tarjeta.current.setAngvel({ x: ang.x, y: ang.y - rot.y * 0.25, z: ang.z }, true)
  })

  return (
    <>
      <group position={[0, 4.2, 0]}>
        <RigidBody ref={fijo} {...segmento} type="fixed" />
        <RigidBody position={[0.5, 0, 0]} ref={j1} {...segmento}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1, 0, 0]} ref={j2} {...segmento}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.5, 0, 0]} ref={j3} {...segmento}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[2, 0, 0]}
          ref={tarjeta}
          {...segmento}
          type={arrastre ? 'kinematicPosition' : 'dynamic'}
        >
          <CuboidCollider args={[ANCHO / 2, ALTO / 2, GROSOR / 2]} />
          <group
            onPointerOver={() => setEncima(true)}
            onPointerOut={() => setEncima(false)}
            onPointerUp={(e) => {
              ;(e.target as Element).releasePointerCapture?.(e.pointerId)
              setArrastre(null)
            }}
            onPointerDown={(e) => {
              ;(e.target as Element).setPointerCapture?.(e.pointerId)
              const t = tarjeta.current.translation()
              setArrastre(new THREE.Vector3().copy(e.point).sub(vec.set(t.x, t.y, t.z)))
            }}
          >
            <mesh>
              <boxGeometry args={[ANCHO, ALTO, GROSOR]} />
              <meshStandardMaterial color="#2b0f4d" roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0, 0, GROSOR / 2 + 0.001]}>
              <planeGeometry args={[ANCHO, ALTO]} />
              <meshPhysicalMaterial
                map={frente}
                roughness={0.35}
                clearcoat={1}
                clearcoatRoughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0, -GROSOR / 2 - 0.001]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[ANCHO, ALTO]} />
              <meshStandardMaterial color="#7B1FA2" roughness={0.5} />
            </mesh>
            {/* Clip metalico */}
            <mesh position={[0, ALTO / 2 + 0.17, 0]}>
              <torusGeometry args={[0.13, 0.035, 12, 32]} />
              <meshStandardMaterial color="#d8d4e0" metalness={1} roughness={0.25} />
            </mesh>
          </group>
        </RigidBody>
      </group>
      <mesh ref={banda}>
        <meshLineGeometry />
        <meshLineMaterial
          color="white"
          depthTest={false}
          resolution={new THREE.Vector2(width, height)}
          useMap={1}
          map={cinta}
          repeat={new THREE.Vector2(-4, 1)}
          lineWidth={1}
        />
      </mesh>
    </>
  )
}

/** Escena del gafete colgante. Cargar con lazy(): Rapier trae su propio WebAssembly. */
export default function Gafete3D({ datos }: { datos: DatosTarjeta }) {
  return (
    <div className="relative w-full h-[520px] lg:h-[600px] touch-none" data-testid="gafete-3d">
      <Canvas
        camera={{ position: [0, 0, 11.5], fov: 25 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={Math.PI * 0.6} />
        <directionalLight position={[3, 5, 6]} intensity={2.2} />
        <pointLight position={[-4, -2, 4]} intensity={30} color="#A855F7" />
        <Physics gravity={[0, -40, 0]} timeStep={1 / 60} interpolate>
          <Cinta datos={datos} />
        </Physics>
      </Canvas>
    </div>
  )
}
