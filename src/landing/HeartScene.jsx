import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

/* ------------------------------------------------------------ geometry */
function useHeartGeometry() {
  return useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(5, 5)
    s.bezierCurveTo(5, 5, 4, 0, 0, 0)
    s.bezierCurveTo(-6, 0, -6, 7, -6, 7)
    s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19)
    s.bezierCurveTo(12, 15.4, 16, 11, 16, 7)
    s.bezierCurveTo(16, 7, 16, 0, 10, 0)
    s.bezierCurveTo(7, 0, 5, 5, 5, 5)
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 4, bevelEnabled: true, bevelThickness: 2.6, bevelSize: 2.2, bevelSegments: 16, curveSegments: 64,
    })
    g.rotateZ(Math.PI)
    g.center()
    g.scale(0.1, 0.1, 0.1)
    g.computeVertexNormals()
    return g
  }, [])
}

function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,.45)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

/* ------------------------------------------------------------ object */
function HeartDumbbell({ tint = '#c9bcff', glow = '#7b5cff', geo, glowTex, dark }) {
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: tint, transmission: 1, thickness: 1.6, roughness: 0.06, ior: 1.45,
    iridescence: 0.85, iridescenceIOR: 1.3, iridescenceThicknessRange: [120, 480],
    clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: new THREE.Color(tint), attenuationDistance: 2.2,
    specularIntensity: 1, envMapIntensity: 1.4, transparent: true,
  }), [tint])
  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e6e2ff', metalness: 1, roughness: 0.18, envMapIntensity: 1.6 }), [])
  const grip = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2540', metalness: 0.6, roughness: 0.45 }), [])

  const plate = (x, r, w) => (
    <group position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh material={chrome}><cylinderGeometry args={[r, r, w, 48]} /></mesh>
      <mesh material={chrome} position={[0, 0, 0]}><torusGeometry args={[r, 0.035, 12, 48]} /></mesh>
    </group>
  )

  return (
    <group>
      <sprite scale={[5.2, 5.2, 1]} position={[0, 0, -1.6]}>
        <spriteMaterial map={glowTex} color={glow} transparent opacity={dark ? 0.75 : 0.9} depthWrite={false} />
      </sprite>
      <mesh geometry={geo} material={glass} />
      <group rotation={[0.15, 0.35, -0.55]} position={[0, -0.05, 0.25]}>
        <mesh material={chrome} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.065, 0.065, 2.9, 24]} /></mesh>
        <mesh material={grip} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.085, 0.085, 0.9, 24]} /></mesh>
        {plate(-1.05, 0.46, 0.16)}
        {plate(-1.24, 0.36, 0.14)}
        {plate(1.05, 0.46, 0.16)}
        {plate(1.24, 0.36, 0.14)}
        {plate(-1.4, 0.12, 0.12)}
        {plate(1.4, 0.12, 0.12)}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------ scroll choreography */
const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)

function sample(keys) {
  // anchor = viewport centre in document space
  const anchor = window.innerHeight / 2
  const pts = []
  for (const k of keys) {
    const el = document.getElementById(k.id)
    if (!el) continue
    const r = el.getBoundingClientRect()
    pts.push({ k, c: r.top + r.height * (k.at ?? 0.5) })
  }
  if (!pts.length) return null
  if (anchor <= pts[0].c) return pts[0].k
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]
    if (anchor >= a.c && anchor <= b.c) {
      const t = smooth((anchor - a.c) / Math.max(1, b.c - a.c))
      const out = {}
      for (const key of ['x', 'y', 's', 'spread', 'rx', 'ry', 'rz']) out[key] = lerp(a.k[key] ?? 0, b.k[key] ?? 0, t)
      return out
    }
  }
  return pts[pts.length - 1].k
}

function Rig({ keys, zoomRef, dark }) {
  const geo = useHeartGeometry()
  const glowTex = useGlowTexture()
  const group = useRef()
  const a = useRef(), b = useRef(), c = useRef()
  const { viewport, pointer } = useThree()
  const cur = useRef({ x: 0.2, y: 0, s: 1, spread: 0, rx: 0, ry: 0, rz: 0 })

  useFrame((state, dt) => {
    const tgt = sample(keys)
    if (!tgt) return
    const k = 1 - Math.pow(0.0015, dt) // frame-rate independent easing
    for (const key in cur.current) cur.current[key] = lerp(cur.current[key], tgt[key] ?? 0, k)
    const v = cur.current
    const narrow = viewport.width / viewport.height < 0.85
    const unit = Math.min(viewport.width, viewport.height) * (narrow ? 0.2 : 0.26)
    const zoom = zoomRef.current
    const t = reduceMotion ? 0 : state.clock.elapsedTime // respect 'reduce motion'
    const g = group.current
    g.position.set(v.x * viewport.width * (narrow ? 0.45 : 1), (narrow ? v.y * 0.5 + 0.16 : v.y) * viewport.height + Math.sin(t * 0.9) * 0.06 * unit, 0)
    g.scale.setScalar(v.s * unit * zoom)
    g.rotation.set(
      v.rx + pointer.y * -0.25 + Math.sin(t * 0.6) * 0.06,
      v.ry + pointer.x * 0.4 + t * 0.12,
      v.rz + Math.sin(t * 0.5) * 0.05
    )
    // spectrum split: two extra hearts slide out above and below
    const sp = v.spread
    b.current.position.set(0.2 * sp, 2.35 * sp, -0.3 * sp)
    c.current.position.set(0.2 * sp, -2.35 * sp, -0.3 * sp)
    b.current.scale.setScalar(Math.max(0.001, sp * 0.92))
    c.current.scale.setScalar(Math.max(0.001, sp * 0.92))
    b.current.visible = c.current.visible = sp > 0.02
    b.current.rotation.y = c.current.rotation.y = Math.sin(t * 0.8) * 0.4
  })

  return (
    <group ref={group}>
      <group ref={a}><HeartDumbbell geo={geo} glowTex={glowTex} tint="#d8ccff" glow="#7b5cff" dark={dark} /></group>
      <group ref={b}><HeartDumbbell geo={geo} glowTex={glowTex} tint="#c4f5e9" glow="#2fc9b6" dark={dark} /></group>
      <group ref={c}><HeartDumbbell geo={geo} glowTex={glowTex} tint="#ffd9c7" glow="#ff8a5c" dark={dark} /></group>
    </group>
  )
}

export default function HeartScene({ keys, zoomRef, dark }) {
  return (
    <div className="heart-canvas" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 10], fov: 35 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05 }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 6, 5]} intensity={2.2} />
        <directionalLight position={[-5, -2, 3]} intensity={0.8} color="#a996ff" />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[8, 2, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={2.5} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#b9a6ff" />
          <Lightformer form="rect" intensity={2} position={[5, 1, 2]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} color="#8fe8e0" />
          <Lightformer form="ring" intensity={2} position={[0, -3, 3]} scale={3} color="#ffc6ad" />
        </Environment>
        <Rig keys={keys} zoomRef={zoomRef} dark={dark} />
      </Canvas>
    </div>
  )
}
