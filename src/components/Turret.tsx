import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Mesh, Vector3 } from 'three'
import { useTexture } from '@react-three/drei'

interface TurretProps {
    position?: [number, number, number]
    targetPoint?: Vector3 | null
}

export const Turret = ({ position = [0, 0, 0], targetPoint }: TurretProps) => {
    const turretRef = useRef<Mesh>(null)
    const [baseMap, barrelMap] = useTexture([
        '/textures/turret_base.png',
        '/textures/turret_barrel.png'
    ])

    useFrame(() => {
        if (turretRef.current && targetPoint) {
            turretRef.current.lookAt(targetPoint)
        }
    })

    return (
        <group position={position}>
            {/* Base */}
            <mesh position={[0, 0.5, 0]}>
                <cylinderGeometry args={[1, 1.5, 1, 32]} />
                <meshStandardMaterial map={baseMap} color="white" />
            </mesh>

            {/* Barrel (Rotatable part) */}
            <mesh ref={turretRef} position={[0, 1.5, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.5]}>
                    <cylinderGeometry args={[0.2, 0.2, 3]} />
                    <meshStandardMaterial map={barrelMap} color="white" />
                </mesh>
            </mesh>
        </group>
    )
}
