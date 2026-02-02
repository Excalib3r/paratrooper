import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Mesh, Vector3 } from 'three'
import { useTexture } from '@react-three/drei'

interface EnemyProps {
    id: string
    position: [number, number, number]
    onHitBase: (id: string) => void
    onRegister?: (mesh: Mesh) => void
    onUnregister?: () => void
}

export const Enemy = ({ id, position, onHitBase, onRegister, onUnregister }: EnemyProps) => {
    const meshRef = useRef<Mesh>(null)
    const speed = 2.0
    const offset = useRef(Math.random() * 100)

    const [armorMap, parachuteMap] = useTexture([
        '/textures/enemy_diffuse.png',
        '/textures/parachute_diffuse.png'
    ])

    useEffect(() => {
        if (meshRef.current && onRegister) {
            onRegister(meshRef.current)
        }
        return () => {
            if (onUnregister) onUnregister()
        }
    }, [])

    useFrame((state, delta) => {
        if (!meshRef.current) return

        // Wobble Animation
        const time = state.clock.getElapsedTime()
        meshRef.current.rotation.z = Math.sin(time * 5 + offset.current) * 0.1
        meshRef.current.rotation.x = Math.cos(time * 3 + offset.current) * 0.1

        // Move towards center (0,0,0) in XZ
        const position = meshRef.current.position
        const target = new Vector3(0, 0, 0)
        const direction = new Vector3().subVectors(target, position).normalize()

        // Move in towards center
        position.x += direction.x * speed * delta * 0.5 // XZ speed
        position.z += direction.z * speed * delta * 0.5

        // Descend
        position.y -= speed * delta

        if (position.y <= 0) {
            onHitBase(id)
        }
    })

    return (
        <mesh ref={meshRef} position={position} name={`enemy-${id}`}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial map={armorMap} color="white" />
            <mesh position={[0, 1, 0]}>
                <coneGeometry args={[1, 1, 32]} />
                <meshStandardMaterial map={parachuteMap} color="white" />
            </mesh>
        </mesh>
    )
}
