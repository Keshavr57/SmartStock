import { Component, Suspense, lazy, useCallback, useEffect, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { api } from '@/lib/api'
import { fetchMarketStatus, fetchQuotes, price, signedPct, usePolling } from '@/lib/market'
import type { MarketStatus, Quote } from '@/lib/market'
import { useReducedMotion } from '@/lib/media'
import { cn } from '@/lib/utils'
import { Wordmark } from '@/components/Brand'
import Certificate from '@/components/landing/Certificate'
import { drawShare } from '@/components/landing/certificate'
import { NEWS_MODEL, PAPERS, SNAPSHOT_DATE } from '@/components/landing/snapshot'

const HeroScene = lazy(() => import('@/components/landing/HeroScene'))
const TradingDay = lazy(() => import('@/components/landing/TradingDay'))

const TOOLS = [
    { name: 'Trade', body: 'Candlestick charts with volume, a watchlist that refreshes on its own, and B, S and Enter shortcuts like a broker terminal.' },
    { name: 'Stock pages', body: 'Returns from one month to five years, key ratios, analyst targets, shareholding and recent news for 2,600 companies.' },
    { name: 'IPOs', body: 'Open, upcoming and recent issues from NSE, with price band, lot size and how many times each investor group subscribed.' },
    { name: 'Portfolio', body: 'Holdings by stock or sector, every order you placed, and profit on trades you have closed. Reset to ₹1,00,000 whenever you like.' },
    { name: 'Learn', body: '19 lessons, from what a share is to options, futures and tax, written for Indian markets.' },
    { name: 'FinSage memory', body: 'Tell it your goals once and it remembers. You can read and delete everything it has saved about you.' }
]

const FAQ = [
    { q: 'Is any real money involved?', a: 'No. All cash and trades are virtual. Nothing is ever sent to an exchange or a broker.' },
    { q: 'Where do the prices come from?', a: 'Prices, charts and company figures come from NSE through Yahoo Finance. IPO data comes from NSE, and news from Indian business publications. Quotes can be slightly delayed.' },
    { q: 'Can I trade when the market is closed?', a: 'Yes. Outside NSE hours (9:15 AM to 3:30 PM IST, Monday to Friday) orders fill at the last traded price, so you can practise at any time.' },
    { q: 'Will the AI tell me what to buy?', a: 'It explains and compares, and it can draft an order for you to review. Its answers are educational, not investment advice. Speak to a SEBI-registered adviser before investing real money.' }
]

const cta = 'btn-main inline-flex items-center justify-center h-14 px-8 rounded-lg text-lg'

const drawFront = (c: HTMLCanvasElement) => drawShare(c, PAPERS[0], 'petrol', SNAPSHOT_DATE)
const Still = () => (
    <div className="absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-16">
        <div className="w-[min(88%,40rem)] lg:w-[44%] -rotate-3"><Certificate draw={drawFront} label={`Paper share certificate for ${PAPERS[0].name}`} /></div>
    </div>
)

/** If WebGL or the 3D bundle fails, the page keeps a printed certificate instead. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false }
    static getDerivedStateFromError() { return { failed: true } }
    render() { return this.state.failed ? <Still /> : this.props.children }
}

const hasWebGL = () => {
    try { return Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false }
}

/** Live quotes when the server answers; otherwise the saved close, labelled with its date. */
function Tape() {
    const { data: market } = usePolling<MarketStatus>(fetchMarketStatus, 120000)
    const { data: quotes } = usePolling<Quote[]>(() => fetchQuotes(PAPERS.map(p => `${p.symbol}.NS`)), 60000)
    const live = Boolean(quotes?.some(q => q.price != null))
    return (
        <div className="relative bg-[#08212A] text-ink-50">
            <div className="mx-auto max-w-[1280px] px-4 sm:px-8 h-16 flex items-center gap-8 text-sm">
                <p className="shrink-0 font-medium">
                    {!live ? `NSE close, ${SNAPSHOT_DATE}` : market?.isOpen ? 'NSE, live' : 'NSE, last close'}
                </p>
                <ul className="flex gap-8 overflow-x-auto [scrollbar-width:none] tabular-nums">
                    {PAPERS.map(p => {
                        const q = quotes?.find(x => x.symbol === `${p.symbol}.NS`)
                        const change = q?.price != null ? q.changePercent : (p.price / p.previousClose - 1) * 100
                        return (
                            <li key={p.symbol} className="flex gap-2 whitespace-nowrap">
                                <span className="text-ink-300">{p.symbol}</span>
                                <span>{price(q?.price ?? p.price)}</span>
                                <span className={(change ?? 0) >= 0 ? 'text-gain-400' : 'text-loss-400'}>{signedPct(change)}</span>
                            </li>
                        )
                    })}
                </ul>
            </div>
        </div>
    )
}

interface Score { accuracy: number | null; baseline: number | null }
interface Model { sampleSize: number; sameSession: Score; nextSession: Score }

function Proof() {
    const [model, setModel] = useState<Model>(NEWS_MODEL)
    const [live, setLive] = useState(false)
    useEffect(() => {
        api.get('/news/analytics').then(res => {
            const d = res.data?.data
            if (d?.model?.sameSession?.accuracy == null || d.model.nextSession?.accuracy == null) return
            setModel({ sampleSize: d.sampleSize, sameSession: d.model.sameSession, nextSession: d.model.nextSession })
            setLive(true)
        }).catch(() => { /* keep the dated snapshot */ })
    }, [])
    const rows = [
        { label: 'Same day', ...model.sameSession },
        { label: 'Next day', ...model.nextSession }
    ]
    const nextIsNoise = (model.nextSession.accuracy ?? 0) <= (model.nextSession.baseline ?? 0) + 2
    return (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-8 py-24 md:py-32 grid lg:grid-cols-2 gap-16">
            <div>
                <h2 className="text-title font-semibold max-w-lg">We mark our own homework</h2>
                <p className="mt-6 text-lg leading-7 max-w-lg text-ink-600 dark:text-ink-300">
                    We saved {model.sampleSize.toLocaleString('en-IN')} headlines and checked what each stock really did afterwards. Our tags do better than a
                    plain guess on the same day. {nextIsNoise
                        ? 'For the next day they are no better than a guess, so we never present them as a prediction.'
                        : 'The next day is much harder, so we never present them as a prediction.'}
                </p>
                <p className="mt-6 text-sm text-ink-500">{live ? 'Live figures from the SmartStock backtest.' : `Figures as of ${SNAPSHOT_DATE}.`}</p>
            </div>
            <dl className="space-y-12">
                {rows.map(r => (
                    <div key={r.label}>
                        <dt className="flex items-baseline justify-between gap-4">
                            <span className="text-lg">{r.label}</span>
                            <span className="font-display font-bold text-6xl leading-none tracking-tight">{r.accuracy}%</span>
                        </dt>
                        <dd className="mt-4">
                            <div className="relative h-6 bg-ink-200 dark:bg-ink-800">
                                <div className="absolute inset-y-0 left-0 bg-[#0E606E] dark:bg-haldi" style={{ width: `${r.accuracy}%` }} />
                                <div className="absolute -inset-y-2 w-1 -ml-0.5 bg-haldi dark:bg-white ring-2 ring-ink-50 dark:ring-ink-950" style={{ left: `${r.baseline}%` }} />
                            </div>
                            <p className="mt-4 text-sm text-ink-500">Direction called right. The marker at {r.baseline}% is what a plain guess would score.</p>
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    )
}

export default function Landing() {
    const still = useReducedMotion()
    const [webgl] = useState(hasWebGL)
    const [scrolled, setScrolled] = useState(false)
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24)
        onScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [])
    const jump = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
        const target = document.querySelector(e.currentTarget.getAttribute('href')!)
        if (!target) return
        e.preventDefault()
        target.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
    }, [still])

    const navLink = 'underline-offset-8 decoration-2 decoration-haldi hover:underline'

    return (
        <div className="min-h-screen">
            <header className={cn('fixed top-0 inset-x-0 z-50 transition-colors duration-300', scrolled ? 'bg-white text-[#08212A] shadow-[0_1px_0_0_#D2DDDC]' : 'text-[#08212A]')}>
                <div className="mx-auto max-w-[1280px] px-4 sm:px-8 h-16 flex items-center gap-8">
                    <Link to="/" aria-label="SmartStock home"><Wordmark /></Link>
                    <nav className="hidden lg:flex items-center gap-8 ml-8">
                        <a href="#day" onClick={jump} className={navLink}>A trading day</a>
                        <a href="#tools" onClick={jump} className={navLink}>What you get</a>
                        <a href="#faq" onClick={jump} className={navLink}>Questions</a>
                    </nav>
                    <div className="ml-auto flex items-center gap-4 sm:gap-6 whitespace-nowrap">
                        <Link to="/login" className={navLink}>Log in</Link>
                        <Link to="/signup" className="btn-main hidden sm:inline-flex items-center h-10 px-4 rounded-lg">Open an account</Link>
                    </div>
                </div>
            </header>

            <main>
                <section className="relative bg-[#DCE7E8] text-[#08212A] overflow-hidden lg:h-[calc(100svh-4rem)] lg:min-h-[640px]">
                    <div className="relative h-[44svh] min-h-[300px] mt-16 lg:mt-0 lg:absolute lg:inset-0 lg:h-auto">
                        {webgl ? <SceneBoundary><Suspense fallback={null}><HeroScene still={still} /></Suspense></SceneBoundary> : <Still />}
                    </div>
                    <div className="relative pointer-events-none mx-auto max-w-[1280px] px-4 sm:px-8 pb-16 lg:pb-16 lg:pt-16 h-full flex flex-col justify-center lg:justify-end">
                        <h1 className="text-headline wide font-bold max-w-[7.5em]">Trade on paper first</h1>
                        <p className="mt-8 text-lg sm:text-xl leading-7 sm:leading-8 max-w-[27rem]">
                            Get ₹1,00,000 in virtual cash, buy real NSE stocks at real prices, and make your first mistakes for free.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-6 pointer-events-auto w-fit">
                            <Link to="/signup" className={cta}>Open a free account</Link>
                        </div>
                    </div>
                </section>
                <Tape />

                <Suspense fallback={<div id="day" className="h-screen bg-[#DCE7E8]" />}><TradingDay /></Suspense>

                <Proof />

                <section id="tools" className="bg-white dark:bg-ink-900 scroll-mt-16">
                    <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-24 md:py-32">
                        <h2 className="text-title font-semibold max-w-2xl">What you get with an account</h2>
                        <dl className="mt-16 border-t-2 border-ink-950 dark:border-ink-50">
                            {TOOLS.map(t => (
                                <div key={t.name} className="grid md:grid-cols-[1fr_1.6fr] gap-2 md:gap-16 py-8 border-b border-ink-200 dark:border-ink-800">
                                    <dt className="font-display font-semibold text-3xl leading-8 tracking-tight">{t.name}</dt>
                                    <dd className="text-lg leading-7 max-w-2xl text-ink-600 dark:text-ink-300">{t.body}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                <section id="faq" className="mx-auto max-w-[1280px] px-4 sm:px-8 py-24 md:py-32 grid lg:grid-cols-[1fr_1.6fr] gap-12 lg:gap-16 scroll-mt-16">
                    <h2 className="text-title font-semibold">Questions</h2>
                    <div>
                        {FAQ.map(f => (
                            <details key={f.q} className="group border-b border-ink-300 dark:border-ink-800">
                                <summary className="flex items-center justify-between gap-4 py-6 cursor-pointer list-none text-xl font-medium [&::-webkit-details-marker]:hidden hover:text-link">
                                    {f.q}
                                    <Plus className="w-6 h-6 shrink-0 transition-transform duration-200 group-open:rotate-45" />
                                </summary>
                                <p className="pb-8 text-lg leading-7 max-w-2xl text-ink-600 dark:text-ink-300">{f.a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <section className="bg-haldi text-[#08212A]">
                    <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-24 md:py-32">
                        <h2 className="text-headline wide font-bold max-w-[9em]">Lose money here, not there</h2>
                        <Link to="/signup" className="press mt-12 inline-flex items-center h-14 px-8 rounded-lg text-lg font-semibold bg-[#08212A] text-white hover:bg-[#1B3E48]">Open a free account</Link>
                    </div>
                </section>
            </main>

            <footer className="bg-[#08212A] text-ink-200">
                <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-12 flex flex-wrap items-center justify-between gap-6 text-sm">
                    <Wordmark className="text-white" />
                    <p className="max-w-lg">An educational paper-trading project. Not investment advice, and not linked to any exchange or the companies shown. Market data may be delayed.</p>
                </div>
            </footer>
        </div>
    )
}
