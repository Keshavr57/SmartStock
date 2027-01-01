import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { certificateFonts } from './certificate'

/** A flat certificate: pass one of the draw functions from ./certificate. */
export default function Certificate({ draw, label, className }: { draw: (c: HTMLCanvasElement) => void; label: string; className?: string }) {
    const ref = useRef<HTMLCanvasElement>(null)
    useEffect(() => {
        let alive = true
        certificateFonts().then(() => { if (alive && ref.current) draw(ref.current) })
        return () => { alive = false }
    }, [draw])
    return <canvas ref={ref} role="img" aria-label={label} className={cn('block w-full h-auto aspect-[1120/760] rounded-sm', className)} />
}
