import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

/** Builds a texture from the 512×512 photo, or initials on a gradient when there is none */
function useFaceTexture(photo, name, tint) {
  const [tex, setTex] = useState(null)
  useEffect(() => {
    let alive = true
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const x = c.getContext('2d')
    const finish = () => {
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      if (alive) setTex(t)
    }
    if (photo) {
      const img = new Image()
      img.onload = () => { x.drawImage(img, 0, 0, 512, 512); finish() }
      img.src = photo
    } else {
      const g = x.createLinearGradient(0, 0, 512, 512)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(1, tint)
      x.fillStyle = g
      x.fillRect(0, 0, 512, 512)
      x.fillStyle = '#2a1f66'
      x.font = '800 210px Archivo, system-ui, sans-serif'
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillText((name || '?').trim().slice(0, 1).toUpperCase(), 256, 270)
      finish()
    }
    return () => { alive = false }
  }, [photo, name, tint])
  return tex
}

function Frame({ photo, name, tint, hover }) {
  const g = useRef()
  const tex = useFaceTexture(photo, name, tint)
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: tint, transmission: 1, thickness: 0.6, roughness: 0.05, ior: 1.4, clearcoat: 1,
    iridescence: 0.6, iridescenceIOR: 1.3, transparent: true, envMapIntensity: 1.4,
  }), [tint])
  useFrame((state, dt) => {
    const p = state.pointer
    const k = 1 - Math.pow(0.002, dt)
    const t = state.clock.elapsedTime
    g.current.rotation.y = THREE.MathUtils.lerp(g.current.rotation.y, (hover.current ? p.x * 0.5 : Math.sin(t * 0.6) * 0.22), k)
    g.current.rotation.x = THREE.MathUtils.lerp(g.current.rotation.x, (hover.current ? -p.y * 0.4 : Math.sin(t * 0.45) * 0.08), k)
    g.current.position.y = Math.sin(t * 1.1) * 0.04
  })
  return (
    <group ref={g}>
      <RoundedBox args={[2.3, 2.3, 0.34]} radius={0.28} smoothness={6} material={glass} />
      {tex && (
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[1.86, 1.86]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      )}
      <mesh position={[0, 0, -0.18]}>
        <planeGeometry args={[2.1, 2.1]} />
        <meshBasicMaterial color={tint} />
      </mesh>
    </group>
  )
}

/** A photo in a 3D glass frame that tilts toward the pointer. Wheel/scroll never zooms it. */
export default function FaceFrame3D({ photo, name, tint = '#c9bcff', size = 180 }) {
  const hover = useRef(false)
  return (
    <div className="face3d" style={{ width: size, height: size }} role="img" aria-label={photo ? `${name || 'Profile'} photo in a 3D glass frame` : `${name || 'Profile'} initial in a 3D glass frame`}
      onPointerEnter={() => (hover.current = true)} onPointerLeave={() => (hover.current = false)}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 4.4], fov: 35 }} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 4, 5]} intensity={1.6} />
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={3} position={[0, 3, 3]} scale={[6, 1.5, 1]} />
          <Lightformer form="rect" intensity={2} position={[-4, 0, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} color="#b9a6ff" />
          <Lightformer form="rect" intensity={2} position={[4, 0, 2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} color="#ffc6ad" />
        </Environment>
        <Frame photo={photo} name={name} tint={tint} hover={hover} />
      </Canvas>
    </div>
  )
}
