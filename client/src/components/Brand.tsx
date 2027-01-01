import { cn } from '@/lib/utils'

// A perforated revenue stamp with a rising price bar: paper plus market.
const TEETH = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    return [16 + Math.cos(a) * 14, 16 + Math.sin(a) * 14]
})

export function Mark({ className = 'w-8 h-8' }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 32" className={cn('shrink-0', className)} aria-hidden="true">
            <g fill="rgb(var(--haldi))">
                <circle cx="16" cy="16" r="13.5" />
                {TEETH.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" />)}
            </g>
            <g fill="#08212A">
                <rect x="8.5" y="17" width="4" height="6" />
                <rect x="14" y="13" width="4" height="10" />
                <rect x="19.5" y="8.5" width="4" height="14.5" />
            </g>
        </svg>
    )
}

export function Wordmark({ className }: { className?: string }) {
    return (
        <span className={cn('inline-flex items-center gap-2 min-w-0', className)}>
            <Mark />
            <span className="font-display wide font-bold text-xl leading-none tracking-tight pt-0.5">SmartStock</span>
        </span>
    )
}
