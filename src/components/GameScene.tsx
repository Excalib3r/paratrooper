import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, useTexture, Environment } from '@react-three/drei'
import { useState, useRef, useEffect } from 'react'
import { Vector3, Mesh, RepeatWrapping, BackSide } from 'three'
import { Turret } from './Turret'
import { Projectile, ProjectileProps } from './Projectile'
import { Enemy } from './Enemy'
import { Minimap } from './Minimap'
import { useGameStore } from '../store/gameStore'

// Separate component for Ground to use useTexture hook
const Ground = () => {
    const groundMap = useTexture('/textures/ground_diffuse.png')
    groundMap.wrapS = groundMap.wrapT = RepeatWrapping
    groundMap.repeat.set(10, 10)

    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} receiveShadow>
            <planeGeometry args={[100, 100]} />
            <meshStandardMaterial map={groundMap} color="white" roughness={0.8} metalness={0.2} />
        </mesh>
    )
}

// Enemy State Interface
export interface EnemyState {
    id: string
    position: [number, number, number]
}

const CameraController = () => {
    const { camera } = useThree()
    const angleRef = useRef(0)
    const radius = 20
    const keys = useRef<{ [key: string]: boolean }>({})

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => { keys.current[e.code] = true }
        const onKeyUp = (e: KeyboardEvent) => { keys.current[e.code] = false }
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)
        return () => {
            window.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('keyup', onKeyUp)
        }
    }, [])

    useFrame((state, delta) => {
        const speed = 2.0
        if (keys.current['ArrowLeft'] || keys.current['KeyA']) {
            angleRef.current += speed * delta
        }
        if (keys.current['ArrowRight'] || keys.current['KeyD']) {
            angleRef.current -= speed * delta
        }

        camera.position.x = Math.sin(angleRef.current) * radius
        camera.position.z = Math.cos(angleRef.current) * radius
        camera.lookAt(0, 0, 0)
    })

    return null
}

export const GameScene = () => {
    const [projectiles, setProjectiles] = useState<ProjectileProps[]>([])
    const { score, lives, status, ammoType, setAmmoType, startGame, resetGame, addScore, takeDamage, wave } = useGameStore()

    // Aiming State
    const [aimTarget, setAimTarget] = useState<Vector3 | null>(null)

    // Enemy State (Lifted for Minimap)
    const [enemies, setEnemies] = useState<EnemyState[]>([])

    const handleShoot = (targetPoint: Vector3, controlOffset?: Vector3) => {
        if (status !== 'PLAYING') return

        // Dynamic Muzzle Position Calculation
        const turretPivot = new Vector3(0, 1.5, 0)
        const barrelLength = 3.5
        const direction = new Vector3().subVectors(targetPoint, turretPivot).normalize()
        const startPos = turretPivot.clone().add(direction.multiplyScalar(barrelLength))

        const id = Math.random().toString(36).substr(2, 9)

        let finalControlOffset = controlOffset

        // Ammo Logic
        if (ammoType === 'LEAD_SLUG') {
            if (controlOffset) {
                finalControlOffset = controlOffset.multiplyScalar(0.2)
            }
        } else if (ammoType === 'ETHER_TRACER') {
            if (controlOffset) {
                finalControlOffset = controlOffset.multiplyScalar(1.5)
            }
        }

        const color = ammoType === 'LEAD_SLUG' ? 'yellow' : 'cyan'

        if (finalControlOffset) {
            const midPoint = new Vector3().addVectors(startPos, targetPoint).multiplyScalar(0.5)
            const controlPoint = midPoint.add(finalControlOffset)

            setProjectiles(prev => [...prev, {
                id,
                startPos: startPos.clone(),
                endPos: targetPoint.clone(),
                controlPoint,
                type: 'CURVE',
                color,
                onMiss: (missingId) => setProjectiles(p => p.filter(proj => proj.id !== missingId))
            }])
        } else {
            setProjectiles(prev => [...prev, {
                id,
                startPos: startPos.clone(),
                endPos: targetPoint.clone(),
                type: 'LINEAR',
                color,
                onMiss: (missingId) => setProjectiles(p => p.filter(proj => proj.id !== missingId))
            }])
        }
    }

    // UI Overlay Content
    const renderUI = () => {
        if (status === 'START') {
            return (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50">
                    <div className="text-center">
                        <h1 className="text-6xl font-bold text-white mb-8">Curve Defender</h1>
                        <button
                            onClick={startGame}
                            className="px-8 py-4 bg-green-500 hover:bg-green-400 text-black font-bold text-2xl rounded shadow-lg transition-all transform hover:scale-105"
                        >
                            START GAME
                        </button>
                    </div>
                </div>
            )
        }

        if (status === 'GAME_OVER') {
            return (
                <div className="absolute inset-0 flex items-center justify-center bg-red-900/80 z-50">
                    <div className="text-center">
                        <h1 className="text-6xl font-bold text-white mb-4">GAME OVER</h1>
                        <p className="text-3xl text-yellow-300 mb-8">Final Score: {score}</p>
                        <button
                            onClick={startGame} // Re-using start game logic which resets state
                            className="px-8 py-4 bg-white hover:bg-gray-200 text-red-600 font-bold text-2xl rounded shadow-lg transition-all transform hover:scale-105"
                        >
                            TRY AGAIN
                        </button>
                    </div>
                </div>
            )
        }

        // Playing State UI
        return (
            <div className="absolute top-4 left-4 text-white pointer-events-none select-none z-50">
                <h1 className="text-2xl font-bold mb-2 opacity-50">Curve Defender</h1>
                <p className="text-xl">Score: {score}</p>
                <div className="flex items-center gap-2">
                    <p className="text-xl text-red-400">Lives:</p>
                    <div className="flex gap-1">
                        {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
                            <div key={i} className="w-4 h-4 bg-red-500 rounded-full" />
                        ))}
                    </div>
                </div>
                <p className="text-xl text-yellow-300 mt-1">Wave: {wave}</p>

                <div className="mt-4 pointer-events-auto flex gap-2">
                    <button
                        className={`px-4 py-2 rounded font-bold transition-colors border-2 ${ammoType === 'LEAD_SLUG' ? 'bg-yellow-500 text-black border-yellow-300' : 'bg-transparent border-gray-600 hover:bg-gray-800'}`}
                        onClick={() => setAmmoType('LEAD_SLUG')}
                    >
                        Lead Slug
                    </button>
                    <button
                        className={`px-4 py-2 rounded font-bold transition-colors border-2 ${ammoType === 'ETHER_TRACER' ? 'bg-cyan-500 text-black border-cyan-300' : 'bg-transparent border-gray-600 hover:bg-gray-800'}`}
                        onClick={() => setAmmoType('ETHER_TRACER')}
                    >
                        Ether Tracer
                    </button>
                </div>
                <div className="absolute bottom-4 right-4 pointer-events-none opacity-80 flex flex-col items-end gap-2">
                    <p className="text-gray-400 text-sm">Use Arrow Keys (Left/Right) to Rotate Camera</p>
                    <Minimap enemies={enemies} />
                </div>
            </div>
        )
    }

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <Canvas
                camera={{ position: [0, 5, 20], fov: 60 }}
                shadows
                style={{ width: '100%', height: '100%', background: '#0f172a' }}
            >
                <CameraController />
                <SceneContent
                    onShoot={handleShoot}
                    projectiles={projectiles}
                    setProjectiles={setProjectiles}
                    onAim={(point) => setAimTarget(point)}
                    aimTarget={aimTarget}
                    enemies={enemies}
                    setEnemies={setEnemies}
                />
            </Canvas>
            {renderUI()}
        </div>
    )
}

const SceneContent = ({ onShoot, projectiles, setProjectiles, onAim, aimTarget, enemies, setEnemies }: {
    onShoot: (v: Vector3, offset?: Vector3) => void,
    projectiles: ProjectileProps[],
    setProjectiles: React.Dispatch<React.SetStateAction<ProjectileProps[]>>,
    onAim: (v: Vector3) => void,
    aimTarget: Vector3 | null,
    enemies: EnemyState[],
    setEnemies: React.Dispatch<React.SetStateAction<EnemyState[]>>
}) => {
    const [isDragging, setIsDragging] = useState(false)
    const dragStart = useRef<Vector3 | null>(null)
    const dragCurrent = useRef<Vector3 | null>(null)
    const [dragLine, setDragLine] = useState<{ start: Vector3, end: Vector3 } | null>(null)

    const { addScore, takeDamage, status, wave, nextWave } = useGameStore()
    const lastSpawnTime = useRef(0)

    // Reset enemies on restart
    useEffect(() => {
        if (status === 'START') {
            setEnemies([])
            setProjectiles([])
        }
    }, [status])

    // Registry for Collision
    const registry = useRef<{
        projectiles: { [id: string]: Mesh },
        enemies: { [id: string]: Mesh }
    }>({ projectiles: {}, enemies: {} })

    const registerProjectile = (id: string, mesh: Mesh) => { registry.current.projectiles[id] = mesh }
    const unregisterProjectile = (id: string) => { delete registry.current.projectiles[id] }
    const registerEnemy = (id: string, mesh: Mesh) => { registry.current.enemies[id] = mesh }
    const unregisterEnemy = (id: string) => { delete registry.current.enemies[id] }

    // Spawning Logic
    const enemiesSpawnedInWave = useRef(0)

    // Reset for new game/wave
    useEffect(() => {
        if (status === 'START') {
            enemiesSpawnedInWave.current = 0
        }
    }, [status])

    useFrame(({ clock }) => {
        if (status !== 'PLAYING') return

        const time = clock.getElapsedTime()

        // Difficulty scaling based on wave
        const enemiesPerWave = 5 + (wave * 2)
        const spawnInterval = Math.max(0.5, 2.0 - (wave * 0.2))

        if (time - lastSpawnTime.current > spawnInterval && enemiesSpawnedInWave.current < enemiesPerWave) {
            lastSpawnTime.current = time
            enemiesSpawnedInWave.current += 1

            const id = Math.random().toString(36).substr(2, 9)

            // 360 Degree Spawning based on radius
            const radius = 25
            const angle = Math.random() * Math.PI * 2
            const x = Math.cos(angle) * radius
            const z = Math.sin(angle) * radius
            const y = 20 + Math.random() * 5

            setEnemies(prev => [...prev, { id, position: [x, y, z] }])
        }

        // Check for Wave Clear
        if (enemiesSpawnedInWave.current >= enemiesPerWave && enemies.length === 0) {
            nextWave()
            enemiesSpawnedInWave.current = 0
            addScore(500 * wave) // Wave Clear Bonus
        }

        // Collision Check
        const projIds = Object.keys(registry.current.projectiles)
        const enemyIds = Object.keys(registry.current.enemies)
        const hitEnemies: string[] = []
        const hitProjectiles: string[] = []

        projIds.forEach(pid => {
            const pMesh = registry.current.projectiles[pid]
            if (!pMesh) return

            enemyIds.forEach(eid => {
                if (hitEnemies.includes(eid)) return
                const eMesh = registry.current.enemies[eid]
                if (!eMesh) return
                if (pMesh.position.distanceTo(eMesh.position) < 2) {
                    hitEnemies.push(eid)
                    hitProjectiles.push(pid)
                    addScore(100)
                }
            })
        })

        if (hitEnemies.length > 0) {
            setEnemies(prev => prev.filter(e => !hitEnemies.includes(e.id)))
        }
        if (hitProjectiles.length > 0) {
            setProjectiles(prev => prev.filter(p => !hitProjectiles.includes(p.id)))
        }
    })

    const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
        if (status !== 'PLAYING') return
        e.stopPropagation()
        setIsDragging(true)
        dragStart.current = e.point.clone()
        dragCurrent.current = e.point.clone()
    }

    const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
        // Always track aim point for turret
        onAim(e.point)

        if (!isDragging || !dragStart.current) return
        e.stopPropagation()
        dragCurrent.current = e.point.clone()
        setDragLine({ start: dragStart.current, end: dragCurrent.current })
    }

    const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
        if (!isDragging || !dragStart.current) return
        e.stopPropagation()
        setIsDragging(false)
        setDragLine(null)

        const start = dragStart.current
        const end = e.point.clone()
        const dragVector = end.clone().sub(start)

        if (dragVector.length() < 1) {
            onShoot(start)
        } else {
            const controlOffset = dragVector.multiplyScalar(2)
            onShoot(start, controlOffset)
        }
        dragStart.current = null; dragCurrent.current = null;
    }

    const onEnemyHitBase = (id: string) => {
        takeDamage()
        setEnemies(prev => prev.filter(e => e.id !== id))
    }

    return (
        <>
            <ambientLight intensity={0.2} />
            <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            <Environment preset="city" />
            <color attach="background" args={['#111']} />

            <Ground />

            {/* Interaction Sphere for 360-degree aiming */}
            <mesh
                visible={false}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
            >
                <sphereGeometry args={[50, 16, 16]} />
                <meshBasicMaterial side={BackSide} />
            </mesh>

            <gridHelper args={[100, 100, '#444', '#222']} position={[0, -1.99, 0]} />

            {dragLine && (
                <line>
                    <bufferGeometry attach="geometry">
                        <bufferAttribute
                            attach="attributes-position"
                            count={2}
                            array={new Float32Array([
                                dragLine.start.x, dragLine.start.y, dragLine.start.z,
                                dragLine.end.x, dragLine.end.y, dragLine.end.z
                            ])}
                            itemSize={3}
                        />
                    </bufferGeometry>
                    <lineBasicMaterial attach="material" color="cyan" />
                </line>
            )}

            <Turret position={[0, 0, 0]} targetPoint={aimTarget} />

            {projectiles.map(p => (
                <Projectile
                    key={p.id}
                    {...p}
                    onRegister={(mesh) => registerProjectile(p.id, mesh)}
                    onUnregister={() => unregisterProjectile(p.id)}
                />
            ))}

            {enemies.map(e => (
                <Enemy
                    key={e.id}
                    {...e}
                    onHitBase={onEnemyHitBase}
                    onRegister={(mesh) => registerEnemy(e.id, mesh)}
                    onUnregister={() => unregisterEnemy(e.id)}
                />
            ))}
        </>
    )
}
