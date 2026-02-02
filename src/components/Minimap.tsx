import { useEffect, useRef } from 'react'

interface MinimapProps {
    enemies: { id: string, position: [number, number, number] }[]
    size?: number
}

export const Minimap = ({ enemies, size = 150 }: MinimapProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        // Clear
        ctx.clearRect(0, 0, size, size)

        // Background
        ctx.fillStyle = 'rgba(0, 20, 0, 0.7)'
        ctx.beginPath()
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#0f0'
        ctx.lineWidth = 2
        ctx.stroke()

        // Center (Player)
        ctx.fillStyle = '#0f0'
        ctx.beginPath()
        ctx.arc(size / 2, size / 2, 3, 0, Math.PI * 2)
        ctx.fill()

        // Enemies
        // Map world coordinates to minimap
        // Assuming max range of 50 units for radar
        const range = 50
        const scale = (size / 2) / range

        enemies.forEach(enemy => {
            const x = enemy.position[0]
            const z = enemy.position[2]

            // Transform to canvas coordinates
            // World X -> Canvas X
            // World Z -> Canvas Y (since top-down view)
            const mapX = (size / 2) + (x * scale)
            const mapY = (size / 2) + (z * scale)

            ctx.fillStyle = 'red'
            ctx.beginPath()
            ctx.arc(mapX, mapY, 2.5, 0, Math.PI * 2)
            ctx.fill()
        })

    }, [enemies, size])

    return (
        <canvas
            ref={canvasRef}
            width={size}
            height={size}
            className="rounded-full border-2 border-green-500/50 shadow-[0_0_10px_#0f0] bg-black/80"
        />
    )
}
