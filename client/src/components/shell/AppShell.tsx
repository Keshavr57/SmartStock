import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Search, Moon, Sun, LogOut, PanelLeftClose, PanelLeftOpen, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTheme } from '@/lib/theme'
import { fetchAccount, fetchMarketStatus, fetchQuotes, price, rupees, signedPct, trendClass, usePolling } from '@/lib/market'
import type { AccountSummary, MarketStatus, Quote } from '@/lib/market'
import { NAV_GROUPS } from './nav'
import CommandPalette from './CommandPalette'
import { Mark, Wordmark } from '@/components/Brand'

const COLLAPSE_KEY = 'smartstock-sidebar-collapsed'
const TICKER = [
    { symbol: '^NSEI', label: 'NIFTY 50' },
    { symbol: '^NSEBANK', label: 'BANK NIFTY' },
    { symbol: '^BSESN', label: 'SENSEX' }
]

interface ShellUser { name?: string; email?: string; avatar?: string }

function readUser(): ShellUser | null {
    try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
}

function Logo({ compact }: { compact?: boolean }) {
    return <NavLink to="/home" aria-label="SmartStock dashboard" className="min-w-0">{compact ? <Mark /> : <Wordmark />}</NavLink>
}

function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
    return (
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
            {NAV_GROUPS.map(group => (
                <div key={group.label}>
                    {!collapsed && <p className="px-4 mb-1 text-xs font-medium text-ink-400">{group.label}</p>}
                    <ul className="space-y-0.5">
                        {group.items.map(item => (
                            <li key={item.to}>
                                <NavLink
                                    to={item.to}
                                    onClick={onNavigate}
                                    title={collapsed ? item.label : undefined}
                                    className={({ isActive }) => cn(
                                        'flex items-center gap-4 rounded-lg text-sm font-medium transition-colors',
                                        collapsed ? 'justify-center h-10' : 'px-4 h-9',
                                        isActive
                                            ? 'bg-haldi-soft text-link'
                                            : 'text-ink-600 dark:text-ink-400 hover:bg-ink-100 hover:text-ink-900 dark:hover:bg-ink-800 dark:hover:text-ink-100'
                                    )}
                                >
                                    <item.icon className="w-[18px] h-[18px] shrink-0" />
                                    {!collapsed && item.label}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </nav>
    )
}

function UserFooter({ collapsed, onLogout }: { collapsed: boolean; onLogout: () => void }) {
    const user = readUser()
    const initials = (user?.name || 'U').split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()
    return (
        <div className={cn('border-t border-ink-200 dark:border-ink-800 p-2', collapsed ? 'space-y-1' : 'flex items-center gap-2')}>
            <div className={cn('flex items-center gap-2 min-w-0', collapsed ? 'justify-center py-1' : 'flex-1 px-2 py-2')}>
                {user?.avatar
                    ? <img src={user.avatar} alt="" className="w-8 h-8 rounded-full shrink-0" />
                    : <span className="w-8 h-8 rounded-full bg-ink-200 dark:bg-ink-700 text-xs font-semibold text-ink-700 dark:text-ink-200 flex items-center justify-center shrink-0">{initials}</span>}
                {!collapsed && (
                    <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink-900 dark:text-ink-100 truncate">{user?.name || 'Trader'}</span>
                        <span className="block text-xs text-ink-500 truncate">{user?.email}</span>
                    </span>
                )}
            </div>
            <button
                onClick={onLogout}
                title="Log out"
                className={cn('rounded-lg text-ink-500 hover:text-loss-600 hover:bg-loss-50 dark:hover:bg-loss-500/10 flex items-center justify-center', collapsed ? 'w-full h-9' : 'w-8 h-8 shrink-0')}
            >
                <LogOut className="w-4 h-4" />
            </button>
        </div>
    )
}

function MarketTicker() {
    const { data: market } = usePolling<MarketStatus>(fetchMarketStatus, 60000)
    const { data: quotes } = usePolling<Quote[]>(() => fetchQuotes(TICKER.map(t => t.symbol)), market?.isOpen ? 20000 : 120000, [market?.isOpen])
    return (
        <div className="hidden lg:flex items-center gap-6 text-xs tabular-nums min-w-0">
            <span className="flex items-center gap-2 whitespace-nowrap" title={market?.status}>
                <span className={cn('w-1.5 h-1.5 rounded-full', market?.isOpen ? 'bg-gain-500 animate-pulse' : 'bg-ink-400')} />
                <span className="text-ink-500">{market ? (market.isOpen ? 'Market open' : market.status.replace('Market Closed', 'Closed')) : '…'}</span>
            </span>
            {TICKER.map((t, i) => {
                const q = quotes?.find(x => x.symbol === t.symbol)
                return (
                    <span key={t.symbol} className={cn('hidden items-baseline gap-2 whitespace-nowrap', i < 2 ? 'xl:flex' : '2xl:flex')}>
                        <span className="text-ink-500">{t.label}</span>
                        <span className="font-medium text-ink-900 dark:text-ink-100">{price(q?.price)}</span>
                        <span className={trendClass(q?.changePercent)}>{signedPct(q?.changePercent)}</span>
                    </span>
                )
            })}
        </div>
    )
}

function CashChip() {
    const { data } = usePolling<AccountSummary>(fetchAccount, 60000)
    return (
        <NavLink to="/portfolio" title="Available cash" className="hidden sm:flex shrink-0 items-center gap-2 px-4 h-8 rounded-lg bg-ink-100 dark:bg-ink-800 text-xs tabular-nums whitespace-nowrap hover:bg-ink-200 dark:hover:bg-ink-700">
            <span className="text-ink-500">Cash</span>
            <span className="font-semibold text-ink-900 dark:text-ink-100">{rupees(data?.availableBalance)}</span>
        </NavLink>
    )
}

export default function AppShell({ children, onLogout }: { children: ReactNode; onLogout: () => void }) {
    const { isDark, toggle } = useTheme()
    const location = useLocation()
    const [collapsed, setCollapsed] = useState(() => {
        try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false }
    })
    const [mobileOpen, setMobileOpen] = useState(false)
    const [paletteOpen, setPaletteOpen] = useState(false)

    useEffect(() => {
        try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0') } catch { /* ignore */ }
    }, [collapsed])

    // ⌘K / Ctrl+K opens search from anywhere.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault()
                setPaletteOpen(o => !o)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    // Scroll to top on navigation, like a normal page load.
    useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])

    const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform)

    return (
        <div className="min-h-screen bg-ink-50 dark:bg-ink-950 text-ink-900 dark:text-ink-100">
            {/* Desktop sidebar */}
            <aside className={cn(
                'hidden md:flex fixed inset-y-0 left-0 z-40 flex-col bg-white dark:bg-ink-900 border-r border-ink-200 dark:border-ink-800 transition-[width] duration-200',
                collapsed ? 'w-16' : 'w-60'
            )}>
                <div className={cn('h-14 flex items-center border-b border-ink-200 dark:border-ink-800', collapsed ? 'justify-center' : 'px-4 justify-between')}>
                    <Logo compact={collapsed} />
                    {!collapsed && (
                        <button onClick={() => setCollapsed(true)} title="Collapse sidebar" className="p-2 rounded-md text-ink-400 hover:text-ink-700 hover:bg-ink-100 dark:hover:bg-ink-800">
                            <PanelLeftClose className="w-4 h-4" />
                        </button>
                    )}
                </div>
                {collapsed && (
                    <button onClick={() => setCollapsed(false)} title="Expand sidebar" className="mx-auto mt-2 p-2 rounded-md text-ink-400 hover:text-ink-700 hover:bg-ink-100 dark:hover:bg-ink-800">
                        <PanelLeftOpen className="w-4 h-4" />
                    </button>
                )}
                <NavList collapsed={collapsed} />
                <UserFooter collapsed={collapsed} onLogout={onLogout} />
            </aside>

            {/* Mobile drawer */}
            {mobileOpen && (
                <div className="md:hidden fixed inset-0 z-50">
                    <div className="absolute inset-0 bg-ink-950/40" onClick={() => setMobileOpen(false)} />
                    <aside className="absolute inset-y-0 left-0 w-64 flex flex-col bg-white dark:bg-ink-900 border-r border-ink-200 dark:border-ink-800">
                        <div className="h-14 flex items-center justify-between px-4 border-b border-ink-200 dark:border-ink-800">
                            <Logo />
                            <button onClick={() => setMobileOpen(false)} className="p-2 rounded-md text-ink-500"><X className="w-4 h-4" /></button>
                        </div>
                        <NavList collapsed={false} onNavigate={() => setMobileOpen(false)} />
                        <UserFooter collapsed={false} onLogout={onLogout} />
                    </aside>
                </div>
            )}

            <div className={cn('transition-[padding] duration-200', collapsed ? 'md:pl-16' : 'md:pl-60')}>
                {/* Top bar */}
                <header className="sticky top-0 z-30 h-14 flex items-center gap-4 px-4 md:px-6 bg-white/90 dark:bg-ink-900/90 backdrop-blur border-b border-ink-200 dark:border-ink-800">
                    <button onClick={() => setMobileOpen(true)} className="md:hidden p-2 -ml-1 rounded-md text-ink-600 dark:text-ink-300" aria-label="Open menu">
                        <Menu className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setPaletteOpen(true)}
                        className="flex items-center gap-2 h-9 w-full max-w-sm px-4 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm text-ink-500 hover:bg-ink-200/70 dark:hover:bg-ink-700/70 transition-colors"
                    >
                        <Search className="w-4 h-4" />
                        <span className="flex-1 text-left truncate">Search stocks, pages…</span>
                        <kbd className="hidden sm:inline text-xs font-medium text-ink-400 border border-ink-300 dark:border-ink-600 rounded px-2 py-0.5">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
                    </button>
                    <div className="flex-1 flex justify-center min-w-0"><MarketTicker /></div>
                    <CashChip />
                    <button onClick={toggle} title={isDark ? 'Light mode' : 'Dark mode'} className="p-2 rounded-lg text-ink-500 hover:text-ink-900 hover:bg-ink-100 dark:hover:bg-ink-800 dark:hover:text-ink-100">
                        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </button>
                </header>

                <main className="pb-24 md:pb-0">{children}</main>
            </div>

            {/* Mobile bottom navigation */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 grid grid-cols-5 bg-white dark:bg-ink-900 border-t border-ink-200 dark:border-ink-800">
                {[NAV_GROUPS[0].items[0], NAV_GROUPS[0].items[1], NAV_GROUPS[1].items[0], NAV_GROUPS[0].items[4], NAV_GROUPS[2].items[1]].map(item => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) => cn('flex flex-col items-center justify-center gap-1 text-xs font-medium', isActive ? 'text-link' : 'text-ink-500')}
                    >
                        <item.icon className="w-5 h-5" />
                        {item.label}
                    </NavLink>
                ))}
            </nav>

            {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
        </div>
    )
}
