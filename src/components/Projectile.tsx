import { useRef, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Mesh, Vector3, QuadraticBezierCurve3 } from 'three'

export type ProjectileType = 'LINEAR' | 'CURVE'

export interface ProjectileProps {
    id: string
    startPos: Vector3
    controlPoint?: Vector3 // For Curve
    endPos: Vector3
    type: ProjectileType
    color?: string
    onHit?: (id: string) => void
    onMiss?: (id: string) => void
}

// Separate props for the component vs the state object
interface ProjectileComponentProps extends ProjectileProps {
    onRegister?: (mesh: Mesh) => void
    onUnregister?: () => void
}

export const Projectile = ({ id, startPos, controlPoint, endPos, type, color = 'yellow', onMiss, onRegister, onUnregister }: ProjectileComponentProps) => {
    const meshRef = useRef<Mesh>(null)
    const [t, setT] = useState(0)
    const speed = 1.5

    const curve = useRef<QuadraticBezierCurve3 | null>(null)

    if (!curve.current && type === 'CURVE' && controlPoint) {
        curve.current = new QuadraticBezierCurve3(startPos, controlPoint, endPos)
    }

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

        if (type === 'LINEAR') {
            const newT = t + delta * speed / 2 // Slower for gameplay
            if (newT >= 1) {
                onMiss?.(id)
                return
            }
            setT(newT)
            meshRef.current.position.lerpVectors(startPos, endPos, newT)
        } else if (type === 'CURVE' && curve.current) {
            const newT = t + delta * speed / 2
            if (newT >= 1) {
                onMiss?.(id)
                return
            }
            setT(newT)
            const pos = curve.current.getPoint(newT)
            meshRef.current.position.copy(pos)
        }
    })

    return (
        <mesh ref={meshRef} position={startPos}>
            <sphereGeometry args={[0.2]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
        </mesh>
    )
}
