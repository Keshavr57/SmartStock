// SmartStock design system: the small set of primitives every page is built from.
// Neutrals are ink (petrol), the accent is haldi, and gain/loss colours are reserved for money.
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { signedPct, signedRupees, trendClass } from '@/lib/market'

export function Panel({ children, className, as: Tag = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' | 'aside' }) {
    return (
        <Tag className={cn('bg-white dark:bg-ink-900 border border-ink-200 dark:border-ink-800 rounded-xl', className)}>
            {children}
        </Tag>
    )
}

export function PanelHeader({ title, subtitle, action, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
    return (
        <div className={cn('flex items-start justify-between gap-4 px-4 pt-4 pb-4', className)}>
            <div className="min-w-0">
                <h2 className="text-lg leading-6 font-semibold text-ink-950 dark:text-ink-50">{title}</h2>
                {subtitle && <p className="text-xs text-ink-500 mt-0.5">{subtitle}</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    )
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div className="min-w-0">
                <h1 className="text-[2rem] leading-none font-semibold tracking-tight text-ink-950 dark:text-ink-50">{title}</h1>
                {description && <p className="text-sm text-ink-500 mt-2 max-w-2xl">{description}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
    )
}

/** Page container: consistent width and padding across the app. */
export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
    return <div className={cn('mx-auto w-full px-4 md:px-6 py-6 md:py-6', wide ? 'max-w-[1800px]' : 'max-w-[1440px]')}>{children}</div>
}

export function Delta({ value, kind = 'pct', className }: { value: number | null | undefined; kind?: 'pct' | 'rupees'; className?: string }) {
    return (
        <span className={cn('tabular-nums', trendClass(value), className)}>
            {kind === 'pct' ? signedPct(value) : signedRupees(value)}
        </span>
    )
}

export function DeltaPill({ value, className }: { value: number | null | undefined; className?: string }) {
    const tone = value == null || value === 0
        ? 'bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-400'
        : value > 0
            ? 'bg-gain-50 text-gain-700 dark:bg-gain-500/10 dark:text-gain-400'
            : 'bg-loss-50 text-loss-700 dark:bg-loss-500/10 dark:text-loss-400'
    return <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium tabular-nums', tone, className)}>{signedPct(value)}</span>
}

export function Stat({ label, value, sub, className }: { label: ReactNode; value: ReactNode; sub?: ReactNode; className?: string }) {
    return (
        <div className={cn('min-w-0', className)}>
            <p className="text-xs text-ink-500">{label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink-900 dark:text-ink-50 truncate">{value}</p>
            {sub && <p className="mt-0.5 text-xs text-ink-500 tabular-nums">{sub}</p>}
        </div>
    )
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'up' | 'down' | 'warn'; className?: string }) {
    const tones = {
        neutral: 'bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-400',
        brand: 'bg-haldi-soft text-link',
        up: 'bg-gain-50 text-gain-700 dark:bg-gain-500/10 dark:text-gain-400',
        down: 'bg-loss-50 text-loss-700 dark:bg-loss-500/10 dark:text-loss-400',
        warn: 'bg-warn-50 text-warn-700 dark:bg-warn-500/10 dark:text-warn-400'
    }
    return <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium', tones[tone], className)}>{children}</span>
}

export function Segmented<T extends string>({ options, value, onChange, className }: {
    options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string
}) {
    return (
        <div className={cn('inline-flex p-0.5 rounded-lg bg-ink-100 dark:bg-ink-800', className)}>
            {options.map(o => (
                <button
                    key={o.value}
                    onClick={() => onChange(o.value)}
                    className={cn('px-2 py-1 text-xs font-medium rounded-md transition-colors',
                        value === o.value
                            ? 'bg-white dark:bg-ink-950 text-ink-900 dark:text-ink-100'
                            : 'text-ink-500 hover:text-ink-800 dark:hover:text-ink-200')}
                >
                    {o.label}
                </button>
            ))}
        </div>
    )
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: {
    tabs: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string
}) {
    return (
        <div className={cn('flex gap-1 border-b border-ink-200 dark:border-ink-800 overflow-x-auto', className)}>
            {tabs.map(t => (
                <button
                    key={t.value}
                    onClick={() => onChange(t.value)}
                    className={cn('px-4 py-2 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors',
                        value === t.value
                            ? 'border-mark text-ink-900 dark:text-ink-100'
                            : 'border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-ink-200')}
                >
                    {t.label}
                </button>
            ))}
        </div>
    )
}

export type ActionState = 'idle' | 'loading' | 'success'

/** A tick that draws itself. Shown only after an action has really succeeded. */
export function DoneTick({ className = 'w-4 h-4' }: { className?: string }) {
    return (
        <svg viewBox="0 0 16 16" className={cn('done-tick', className)} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 8.5 6.5 12 13 4.5" />
        </svg>
    )
}

/** Every button has a hover, a press and, when it does something, a loading and a success state. */
export function Button({ children, variant = 'secondary', size = 'md', state = 'idle', successLabel = 'Done', className, disabled, ...props }:
    ButtonHTMLAttributes<HTMLButtonElement> & {
        variant?: 'primary' | 'secondary' | 'ghost' | 'buy' | 'sell'; size?: 'sm' | 'md' | 'lg'; state?: ActionState; successLabel?: ReactNode
    }) {
    const variants = {
        primary: 'btn-main',
        secondary: 'press bg-white dark:bg-ink-900 border border-ink-300 dark:border-ink-700 text-ink-900 dark:text-ink-100 hover:border-ink-950 dark:hover:border-ink-300',
        ghost: 'press text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-800',
        buy: 'press bg-gain-600 hover:bg-gain-700 text-white shadow-[0_2px_0_0_#064A33]',
        sell: 'press bg-loss-600 hover:bg-loss-700 text-white shadow-[0_2px_0_0_#771E18]'
    }
    const sizes = { sm: 'h-8 px-4 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-base' }
    return (
        <button
            className={cn('inline-flex items-center justify-center gap-2 rounded-lg font-medium disabled:cursor-not-allowed', state === 'idle' && 'disabled:opacity-50', variants[variant], sizes[size], className)}
            disabled={disabled || state === 'loading'}
            aria-busy={state === 'loading'}
            {...props}
        >
            {state === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
            {state === 'success' ? <><DoneTick /> {successLabel}</> : children}
        </button>
    )
}

export function Skeleton({ className }: { className?: string }) {
    return <div className={cn('animate-pulse rounded-md bg-ink-100 dark:bg-ink-800', className)} />
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode }) {
    return (
        <div className="flex flex-col items-center text-center px-6 py-12">
            {icon && <div className="mb-4 text-ink-400">{icon}</div>}
            <p className="text-sm font-medium text-ink-800 dark:text-ink-200">{title}</p>
            {description && <p className="text-sm text-ink-500 mt-1 max-w-sm">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    )
}

/** Minimal SVG sparkline: colour follows the direction of the series. */
export function Sparkline({ values, width = 96, height = 28, className }: { values: number[]; width?: number; height?: number; className?: string }) {
    if (values.length < 2) return <div style={{ width, height }} className={className} />
    const min = Math.min(...values)
    const max = Math.max(...values)
    const span = max - min || 1
    const step = width / (values.length - 1)
    const points = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 2 - ((v - min) / span) * (height - 4)).toFixed(1)}`)
    const up = values[values.length - 1] >= values[0]
    const stroke = up ? '#149E6B' : '#DD4A3F'
    return (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true">
            <polyline points={points.join(' ')} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
    )
}

/** Table cell class helpers shared by every data table. */
export const tableHead = 'px-4 py-2 text-xs font-medium text-ink-500 text-right first:text-left whitespace-nowrap'
export const tableCell = 'px-4 py-2 text-sm text-right first:text-left whitespace-nowrap tabular-nums'
