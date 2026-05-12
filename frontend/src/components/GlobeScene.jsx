import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Sphere, Line } from '@react-three/drei'
import * as THREE from 'three'

// Convert lat/lon to 3D sphere coordinates
function latLonToVec3(lat, lon, r = 1) {
  const phi   = (90 - lat)  * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
     r * Math.cos(phi),
     r * Math.sin(phi) * Math.sin(theta)
  )
}

// Model deployment nodes on the globe
const NODES = [
  { lat: 37.7, lon: -122.4, label: 'US-W',  color: '#10b981', health: 0.94, model: 'credit-risk-v2' },
  { lat: 40.7, lon:  -74.0, label: 'US-E',  color: '#3b82f6', health: 0.88, model: 'fraud-detector' },
  { lat: 51.5, lon:    0.1, label: 'EU-W',  color: '#8b5cf6', health: 0.76, model: 'churn-classifier' },
  { lat: 35.7, lon:  139.7, label: 'APAC',  color: '#10b981', health: 0.91, model: 'recommend-v1' },
  { lat: -33.8,lon:  151.2, label: 'AU',    color: '#06b6d4', health: 0.89, model: 'fraud-detector' },
]

function GlobeWireframe() {
  const ref = useRef()
  useFrame((_, delta) => { ref.current.rotation.y += delta * 0.08 })

  const lineSegments = useMemo(() => {
    const lines = []
    // Latitude lines
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts = []
      for (let lon = -180; lon <= 180; lon += 5)
        pts.push(latLonToVec3(lat, lon, 1.01))
      lines.push(pts)
    }
    // Longitude lines
    for (let lon = 0; lon < 360; lon += 45) {
      const pts = []
      for (let lat = -90; lat <= 90; lat += 5)
        pts.push(latLonToVec3(lat, lon, 1.01))
      lines.push(pts)
    }
    return lines
  }, [])

  return (
    <group ref={ref}>
      {/* Globe sphere */}
      <Sphere args={[1, 48, 48]}>
        <meshStandardMaterial
          color="#0a1628"
          transparent
          opacity={0.85}
          wireframe={false}
        />
      </Sphere>

      {/* Wireframe grid lines */}
      {lineSegments.map((pts, i) => (
        <Line key={i} points={pts} color="#1e3a5f" lineWidth={0.4} transparent opacity={0.5} />
      ))}

      {/* Deployment nodes */}
      {NODES.map((node, i) => {
        const pos = latLonToVec3(node.lat, node.lon, 1.06)
        return (
          <group key={i} position={pos}>
            {/* Outer glow ring */}
            <mesh>
              <sphereGeometry args={[0.045, 12, 12]} />
              <meshStandardMaterial color={node.color} transparent opacity={0.25} />
            </mesh>
            {/* Core dot */}
            <mesh>
              <sphereGeometry args={[0.022, 12, 12]} />
              <meshStandardMaterial color={node.color} emissive={node.color} emissiveIntensity={0.8} />
            </mesh>
            {/* Connection line to center */}
            <Line points={[new THREE.Vector3(0,0,0), new THREE.Vector3(...pos.clone().negate().toArray()).normalize().multiplyScalar(1.06)]}
              color={node.color} lineWidth={0.3} transparent opacity={0.2} />
          </group>
        )
      })}
    </group>
  )
}

export default function GlobeScene() {
  return (
    <div className="w-full h-52">
      <Canvas camera={{ position: [0, 0, 2.8], fov: 45 }}>
        <ambientLight intensity={0.4} />
        <pointLight position={[5, 5, 5]} intensity={1} color="#3b82f6" />
        <pointLight position={[-5, -5, -5]} intensity={0.5} color="#8b5cf6" />
        <GlobeWireframe />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
      </Canvas>
    </div>
  )
}
