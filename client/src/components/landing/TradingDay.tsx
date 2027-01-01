import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Button } from '@/components/ds'
import type { ActionState } from '@/components/ds'
import { price, rupees, signedPct, signedRupees } from '@/lib/market'
import { useMedia } from '@/lib/media'
import { cn } from '@/lib/utils'
import { COMPARE, DAY, NEWS_EVENTS, SNAPSHOT_DATE } from './snapshot'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// One real session, 1 Jan 2027, told through the five things you do in the app. On desktop the section
// is pinned and scrolling moves the clock, the price line and the light. Elsewhere it is a plain list.
const OPEN = 9 * 60 + 15
const CLOSE = 15 * 60 + 30
const FEE = 0.001
const CASH = 100000
const NOON = DAY.closes[(12 * 60 - OPEN) / 5]
const LAST = DAY.closes[DAY.closes.length - 1]

const clock = (m: number) => {
    const h = Math.floor(m / 60)
    return `${((h + 11) % 12) + 1}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

// Where each beat sits on the clock, and the colour of the light at that hour.
const BEATS = [
    { at: 9 * 60, sky: '#DCE7E8', title: 'Read the news before the bell', body: 'Every headline is tagged good, bad or neutral. Then we show how far similar news really moved the stock on the same day, compared with NIFTY.' },
    { at: 10 * 60 + 30, sky: '#EEF3EE', title: 'Put three companies side by side', body: 'Price, profit, debt, ownership and returns for any of 2,600 NSE stocks, with around 50 measures in Compare.' },
    { at: 12 * 60, sky: '#FFF1C4', title: 'Place the order, on paper', body: 'You see the charge and the full cost before you buy. Try it here: this ticket works.' },
    { at: 15 * 60 + 30, sky: '#FFC61A', title: 'The bell rings. See how you did', body: 'Profit and loss updates as the price moves: for the day, for each stock, and for trades you have closed.' },
    { at: 20 * 60, sky: '#0B3540', title: 'Ask why, in Hinglish', body: 'FinSage reads your practice account and live NSE data, then explains. It can draft an order for you, but only you can place it.' }
]

interface Trade { qty: number; setQty: (n: number) => void; state: ActionState; place: () => void }

function Sheet({ children, note, className }: { children: ReactNode; note: string; className?: string }) {
    return (
        <div className={cn('w-full max-w-xl bg-white text-ink-950 rounded-lg p-6 md:p-8 shadow-[0_24px_48px_-24px_rgba(8,33,42,.45)]', className)}>
            {children}
            <p className="mt-6 text-xs text-[#4D6469]">{note}</p>
        </div>
    )
}

function NewsSheet() {
    return (
        <Sheet note={`Average same-day move against NIFTY 50, from SmartStock's own record of past headlines, ${SNAPSHOT_DATE}.`}>
            <h4 className="font-display font-semibold text-2xl leading-7">When this kind of news came out</h4>
            <ul className="mt-6 space-y-4">
                {NEWS_EVENTS.map(e => (
                    <li key={e.label} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
                        <span>{e.label} <span className="text-sm text-[#4D6469]">{e.n} headlines</span></span>
                        <span className={cn('font-medium tabular-nums', e.move > 0 ? 'text-gain-600' : 'text-loss-600')}>{signedPct(e.move)}</span>
                        <span className="col-span-2 relative h-2 bg-[#E6EDEC]">
                            <span className={cn('absolute inset-y-0', e.move > 0 ? 'left-1/3 bg-gain-500' : 'right-2/3 bg-loss-500')} style={{ width: `${Math.abs(e.move) * 62}%` }} />
                        </span>
                    </li>
                ))}
            </ul>
        </Sheet>
    )
}

function CompareSheet() {
    const rows: [string, (c: typeof COMPARE[number]) => string, boolean?][] = [
        ['P/E ratio', c => c.pe.toFixed(1)],
        ['Return on equity', c => `${c.roe.toFixed(1)}%`],
        ['Net margin', c => `${c.margin.toFixed(1)}%`],
        ['Last 12 months', c => signedPct(c.year), true]
    ]
    return (
        <Sheet note={`Figures as of ${SNAPSHOT_DATE}, from Yahoo Finance.`}>
            <table className="w-full tabular-nums">
                <thead><tr className="align-bottom">
                    <th className="sr-only">Measure</th>
                    {COMPARE.map(c => <th key={c.symbol} scope="col" className="pb-4 pl-2 text-right font-display font-semibold text-sm sm:text-xl">{c.symbol}</th>)}
                </tr></thead>
                <tbody>
                    {rows.map(([label, get, signed]) => (
                        <tr key={label} className="border-t border-[#D2DDDC]">
                            <th scope="row" className="py-4 pr-2 text-left font-normal text-sm text-[#4D6469]">{label}</th>
                            {COMPARE.map(c => <td key={c.symbol} className={cn('py-4 pl-2 text-right text-sm sm:text-base font-medium', signed && (c.year > 0 ? 'text-gain-600' : 'text-loss-600'))}>{get(c)}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </Sheet>
    )
}

function OrderSheet({ qty, setQty, state, place }: Trade) {
    const value = qty * NOON
    const max = Math.floor(CASH / (NOON * (1 + FEE)))
    const step = 'press w-12 h-12 grid place-items-center hover:bg-[#E6EDEC] disabled:opacity-40'
    return (
        <Sheet note={`A demo on this page, at Titan's price at 12:00 PM on ${SNAPSHOT_DATE}. Nothing is saved.`}>
            <div className="flex items-baseline justify-between gap-4">
                <h4 className="font-display font-semibold text-2xl leading-7">Buy {DAY.symbol}</h4>
                <span className="font-display font-semibold text-2xl tabular-nums">{rupees(NOON)}</span>
            </div>
            <div className="mt-6 flex items-center justify-between gap-4">
                <span id="demo-qty">Shares</span>
                <div className="flex items-center border border-[#B0C1C1] rounded-lg overflow-hidden" role="group" aria-labelledby="demo-qty">
                    <button className={step} onClick={() => setQty(qty - 1)} disabled={qty <= 1} aria-label="One share fewer"><Minus className="w-4 h-4" /></button>
                    <output className="w-12 text-center font-semibold tabular-nums">{qty}</output>
                    <button className={step} onClick={() => setQty(qty + 1)} disabled={qty >= max} aria-label="One share more"><Plus className="w-4 h-4" /></button>
                </div>
            </div>
            <dl className="mt-6 pt-4 border-t border-[#D2DDDC] space-y-2 tabular-nums">
                <div className="flex justify-between"><dt>Order value</dt><dd>{rupees(value)}</dd></div>
                <div className="flex justify-between"><dt>Charges (0.1%)</dt><dd>{rupees(value * FEE)}</dd></div>
                <div className="flex justify-between font-semibold"><dt>You pay</dt><dd>{rupees(value * (1 + FEE))}</dd></div>
            </dl>
            <Button variant="buy" size="lg" state={state} successLabel={`Bought ${qty} on paper`} onClick={place} className="mt-6 w-full">
                Buy {qty} {DAY.symbol}
            </Button>
        </Sheet>
    )
}

function ResultSheet({ qty }: { qty: number }) {
    const pnl = (LAST - NOON) * qty
    return (
        <Sheet note={`If you bought at 12:00 PM and held to the close on ${SNAPSHOT_DATE}. Change the quantity one step back.`}>
            <p>{qty} {DAY.symbol}, bought at {price(NOON)}</p>
            <p className={cn('mt-4 font-display font-bold text-6xl sm:text-7xl leading-none tracking-tight', pnl >= 0 ? 'text-gain-600' : 'text-loss-600')}>{signedRupees(pnl)}</p>
            <dl className="mt-8 pt-4 border-t border-[#D2DDDC] space-y-2 tabular-nums">
                <div className="flex justify-between"><dt>Closing price</dt><dd>{rupees(LAST)}</dd></div>
                <div className="flex justify-between"><dt>Change on this trade</dt><dd className={pnl >= 0 ? 'text-gain-600' : 'text-loss-600'}>{signedPct((LAST / NOON - 1) * 100)}</dd></div>
                <div className="flex justify-between font-semibold"><dt>Account value</dt><dd>{rupees(CASH + pnl - NOON * qty * FEE)}</dd></div>
            </dl>
        </Sheet>
    )
}

function ChatSheet() {
    return (
        <Sheet note="Example conversation. FinSage also replies in English and Hindi.">
            <div className="space-y-6 text-lg leading-7">
                <p className="ml-auto w-fit max-w-[85%] bg-[#E6EDEC] rounded-lg px-4 py-2">Mera portfolio risky hai kya?</p>
                <p className="border-l-4 border-haldi pl-4">
                    Thoda. Aapke paas abhi sirf ek hi stock hai, Titan. Agar jewellery sector gira, toh aapki poori holding saath mein giregi.
                </p>
                <p className="border-l-4 border-haldi pl-4">
                    Do-teen alag sectors jodne se risk baant sakte ho. Chaho toh main compare karke dikhaun?
                </p>
            </div>
        </Sheet>
    )
}

const exhibits = (trade: Trade) => [<NewsSheet key="n" />, <CompareSheet key="c" />, <OrderSheet key="o" {...trade} />, <ResultSheet key="r" qty={trade.qty} />, <ChatSheet key="a" />]

// ---- price line ----
const W = 1000
const H = 200
const lo = Math.min(...DAY.closes, DAY.previousClose)
const hi = Math.max(...DAY.closes)
const point = (v: number, i: number): [number, number] => [(i / (DAY.closes.length - 1)) * W, H - 12 - ((v - lo) / (hi - lo)) * (H - 24)]
const LINE = DAY.closes.map((v, i) => { const [x, y] = point(v, i); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}` }).join('')

function DayLine({ className, faint }: { className?: string; faint?: boolean }) {
    return (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className} role="img" aria-label={`Titan's price on ${SNAPSHOT_DATE}: opened near ${price(DAY.closes[0])}, closed at ${price(LAST)}`}>
            <path d={LINE} fill="none" stroke="currentColor" strokeWidth={faint ? 2 : 4} opacity={faint ? 0.25 : 1} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
    )
}

function Pinned({ trade }: { trade: Trade }) {
    const root = useRef<HTMLElement>(null)
    const [beat, setBeat] = useState(0)
    const beatRef = useRef(0)
    const mix = useMemo(() => gsap.utils.interpolate(BEATS.map(b => b.sky)), [])

    useGSAP(() => {
        const el = root.current!
        const q = gsap.utils.selector(el)
        const [time] = q('[data-clock]'), [dot] = q('[data-dot]'), [tag] = q('[data-tag]')
        const [drawn] = q('[data-drawn]')
        const steps = BEATS.length - 1

        const render = (p: number) => {
            // Hold on each beat, then move on: time eases between stops instead of sliding past them.
            const raw = p * steps
            const i = Math.min(steps - 1, Math.floor(raw))
            const held = gsap.utils.clamp(0, 1, (raw - i - 0.3) / 0.4)
            const t = i + held * held * (3 - 2 * held)
            const minute = BEATS[i].at + (BEATS[i + 1].at - BEATS[i].at) * (t - i)
            const session = gsap.utils.clamp(0, 1, (minute - OPEN) / (CLOSE - OPEN))
            const at = session * (DAY.closes.length - 1)
            const k = Math.min(DAY.closes.length - 2, Math.floor(at))
            const value = DAY.closes[k] + (DAY.closes[k + 1] - DAY.closes[k]) * (at - k)
            const [x, y] = point(value, at)

            time.textContent = clock(Math.round(minute / 5) * 5)
            drawn.style.clipPath = `inset(-8px ${(1 - session) * 100}% -8px 0)`
            gsap.set(dot, { left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` })
            tag.textContent = minute < OPEN ? 'Market opens at 9:15' : price(DAY.closes[Math.round(at)])
            gsap.set(tag, { xPercent: session > 0.85 ? -100 : session < 0.1 ? 0 : -50 })
            el.style.backgroundColor = mix(t / steps)
            const next = Math.round(t)
            if (next !== beatRef.current) { beatRef.current = next; setBeat(next) }
        }
        render(0)
        ScrollTrigger.create({
            trigger: el, start: 'top top', end: () => `+=${window.innerHeight * 4}`, pin: true, scrub: true, anticipatePin: 1,
            onUpdate: s => render(s.progress), onRefresh: s => render(s.progress)
        })
        // Fonts change the page height above this section.
        document.fonts.ready.then(() => ScrollTrigger.refresh())
    }, { scope: root })

    const night = beat === BEATS.length - 1
    return (
        <section id="day" ref={root} className={cn('h-screen overflow-hidden flex flex-col transition-colors duration-300', night ? 'text-ink-50' : 'text-[#08212A]')}>
            <div className="flex-1 min-h-0 mx-auto w-full max-w-[1280px] px-8 pt-24 grid grid-cols-[1fr_1.1fr] gap-16 items-center">
                <div>
                    <p data-clock className="font-display wide font-bold text-[clamp(4rem,8vw,7.5rem)] leading-none tracking-tight tabular-nums whitespace-nowrap" />
                    <div className="relative mt-8 h-64">
                        {BEATS.map((b, i) => (
                            <div key={b.title} aria-hidden={i !== beat} className={cn('absolute inset-0 transition-all duration-300', i === beat ? 'opacity-100' : 'opacity-0 pointer-events-none', i < beat && '-translate-y-4', i > beat && 'translate-y-4')}>
                                <h3 className="text-4xl leading-10 font-semibold tracking-tight max-w-md">{b.title}</h3>
                                <p className="mt-4 text-lg leading-7 max-w-md">{b.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="relative h-full">
                    {exhibits(trade).map((e, i) => (
                        <div key={i} inert={i !== beat} className={cn('absolute inset-0 flex items-center justify-end transition-all duration-300 ease-out', i === beat ? 'opacity-100' : 'opacity-0', i < beat && '-translate-y-8', i > beat && 'translate-y-8')}>{e}</div>
                    ))}
                </div>
            </div>
            <div className="mx-auto w-full max-w-[1280px] px-8 pb-8">
                <div className="relative h-[16vh]">
                    <DayLine faint className="w-full h-full" />
                    <div data-drawn className="absolute inset-0"><DayLine className="w-full h-full" /></div>
                    <span data-dot className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-current ring-4 ring-haldi">
                        <span data-tag className="absolute bottom-6 left-2 whitespace-nowrap bg-[#08212A] text-white text-sm font-medium tabular-nums rounded px-2 py-1" />
                    </span>
                </div>
                <div className="mt-2 flex justify-between text-sm"><span>9:15 AM</span><span>{DAY.name} on {SNAPSHOT_DATE}, every 5 minutes</span><span>3:30 PM</span></div>
            </div>
        </section>
    )
}

function Stacked({ trade }: { trade: Trade }) {
    const sheets = exhibits(trade)
    return (
        <section id="day">
            {BEATS.map((b, i) => (
                <div key={b.title} style={{ backgroundColor: b.sky }} className={cn('px-4 sm:px-8 py-16', i === BEATS.length - 1 ? 'text-ink-50' : 'text-[#08212A]')}>
                    <div className="mx-auto max-w-xl">
                        <p className="font-display wide font-bold text-5xl leading-none tracking-tight">{clock(b.at)}</p>
                        <h3 className="mt-6 text-3xl leading-8 font-semibold tracking-tight">{b.title}</h3>
                        <p className="mt-4 mb-8 text-lg leading-7">{b.body}</p>
                        {sheets[i]}
                        {i === 3 && <DayLine className="mt-8 w-full h-24" />}
                    </div>
                </div>
            ))}
        </section>
    )
}

export default function TradingDay() {
    const pinned = useMedia('(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)')
    const [qty, setQuantity] = useState(10)
    const [state, setState] = useState<ActionState>('idle')
    const trade: Trade = {
        qty, state,
        setQty: n => { setQuantity(n); setState('idle') },
        place: () => {
            if (state !== 'idle') return
            setState('success')
            setTimeout(() => setState('idle'), 2400)
        }
    }
    return pinned ? <Pinned trade={trade} /> : <Stacked trade={trade} />
}
