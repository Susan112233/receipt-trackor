import { Canvas } from '@react-three/fiber'
import { Float, Stars } from '@react-three/drei'
import { Suspense } from 'react'
import { motion } from 'framer-motion'

function Blob() {
  return (
    <Float floatIntensity={2} rotationIntensity={1}>
      <mesh>
        <icosahedronGeometry args={[2, 2]} />
        <meshStandardMaterial metalness={1} roughness={0.2} envMapIntensity={1} color="#66ccff" />
      </mesh>
    </Float>
  )
}

export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10">
      <Canvas camera={{ position: [0,0,8], fov: 60 }}>
        <ambientLight intensity={0.4} />
        <pointLight position={[10,10,10]} />
        <Suspense fallback={null}>
          <Stars radius={50} depth={20} count={3000} factor={4} fade />
          <Blob />
        </Suspense>
      </Canvas>
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
        style={{ background: "radial-gradient(60% 60% at 50% 30%, rgba(0, 153, 255, 0.15) 0%, rgba(0,0,0,0) 60%)" }}
      />
    </div>
  )
}
