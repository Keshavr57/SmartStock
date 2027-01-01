import type { Paper } from './snapshot'

// Draws a paper-trading "share certificate" on a 2D canvas. The same drawing is used as the texture of
// the 3D cards, as the still image when WebGL is unavailable, and on the sign-up page.
export const CERT_W = 1120
export const CERT_H = 760

export type Stock = 'petrol' | 'haldi' | 'paper'
const INKS: Record<Stock, { bg: string; fg: string; fine: string; line: string }> = {
    petrol: { bg: '#0B3B47', fg: '#F2F6F5', fine: 'rgba(200,232,234,.30)', line: '#FFC61A' },
    haldi: { bg: '#FFC61A', fg: '#08212A', fine: 'rgba(8,33,42,.24)', line: '#08212A' },
    paper: { bg: '#F7FAF9', fg: '#08212A', fine: 'rgba(14,96,110,.34)', line: '#0E606E' }
}

const display = (weight: number, px: number) => `${weight} ${px}px "Anek Latin Variable", sans-serif`
const body = (weight: number, px: number) => `${weight} ${px}px "IBM Plex Sans Variable", sans-serif`

export const certificateFonts = () =>
    Promise.all([display(700, 80), display(500, 40), body(500, 30)].map(f => document.fonts.load(f, 'A₹'))).catch(() => [])

// Guilloche: interlaced sine waves, the engraving used on certificates and banknotes.
function border(ctx: CanvasRenderingContext2D, color: string) {
    const inset = 44
    const amp = 17
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    for (let k = 0; k < 6; k++) {
        const phase = (k / 6) * Math.PI * 2
        for (const side of [0, 1, 2, 3]) {
            const horizontal = side % 2 === 0
            const length = (horizontal ? CERT_W : CERT_H) - inset * 2
            const waves = horizontal ? 22 : 15
            ctx.beginPath()
            for (let i = 0; i <= 420; i++) {
                const t = i / 420
                const along = inset + t * length
                const off = Math.sin(t * Math.PI * 2 * waves + phase) * amp * (0.65 + 0.35 * Math.cos(t * Math.PI * 2 * waves / 2))
                const edge = side === 0 ? inset : side === 2 ? CERT_H - inset : side === 1 ? CERT_W - inset : inset
                const x = horizontal ? along : edge + off
                const y = horizontal ? edge + off : along
                if (i) ctx.lineTo(x, y)
                else ctx.moveTo(x, y)
            }
            ctx.stroke()
        }
    }
}

function rosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, petals: number, color: string) {
    ctx.strokeStyle = color
    ctx.lineWidth = 1.2
    for (let k = 0; k < 9; k++) {
        ctx.beginPath()
        for (let i = 0; i <= 360; i++) {
            const a = (i / 360) * Math.PI * 2
            const rad = r * (0.62 + 0.34 * Math.sin(a * petals + (k / 9) * Math.PI * 2) * Math.cos((k / 9) * Math.PI))
            const x = cx + Math.cos(a) * rad
            const y = cy + Math.sin(a) * rad
            if (i) ctx.lineTo(x, y)
            else ctx.moveTo(x, y)
        }
        ctx.stroke()
    }
}

function paperBase(ctx: CanvasRenderingContext2D, stock: Stock) {
    const ink = INKS[stock]
    ctx.fillStyle = ink.bg
    ctx.fillRect(0, 0, CERT_W, CERT_H)
    border(ctx, ink.fine)
    for (const [x, y] of [[44, 44], [CERT_W - 44, 44], [44, CERT_H - 44], [CERT_W - 44, CERT_H - 44]]) {
        ctx.fillStyle = ink.bg
        ctx.beginPath(); ctx.arc(x, y, 33, 0, 7); ctx.fill()
        rosette(ctx, x, y, 34, 8, ink.fine)
    }
    ctx.textBaseline = 'alphabetic'
    return ink
}

function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, max: number) {
    let px = size
    do { ctx.font = display(weight, px) } while (ctx.measureText(text).width > max && (px -= 4) > 24)
}

export function drawShare(canvas: HTMLCanvasElement, paper: Paper, stock: Stock, date: string) {
    canvas.width = CERT_W
    canvas.height = CERT_H
    const ctx = canvas.getContext('2d')!
    const ink = paperBase(ctx, stock)
    const left = 108
    const right = CERT_W - 108
    rosette(ctx, right - 84, 196, 112, 12, ink.fine)

    ctx.fillStyle = ink.fg
    ctx.textAlign = 'left'
    fit(ctx, paper.symbol, 700, 136, 640)
    ctx.fillText(paper.symbol, left - 4, 208)
    ctx.font = display(500, 42)
    ctx.fillText(paper.name, left, 262)

    // Twelve months of real weekly closes, printed across the middle.
    const min = Math.min(...paper.weekly)
    const max = Math.max(...paper.weekly)
    const top = 318, bottom = 520
    const pt = (v: number, i: number): [number, number] =>
        [left + (i / (paper.weekly.length - 1)) * (right - left), bottom - ((v - min) / (max - min)) * (bottom - top)]
    ctx.strokeStyle = ink.fine
    ctx.lineWidth = 2
    for (let i = 0; i < paper.weekly.length; i++) {
        const [x, y] = pt(paper.weekly[i], i)
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, bottom + 16); ctx.stroke()
    }
    ctx.strokeStyle = ink.line
    ctx.lineWidth = 8
    ctx.lineJoin = 'round'
    ctx.beginPath()
    paper.weekly.forEach((v, i) => { const [x, y] = pt(v, i); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
    ctx.stroke()

    ctx.fillStyle = ink.fg
    ctx.font = display(700, 72)
    ctx.fillText(`₹${paper.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, left, 640)
    ctx.textAlign = 'right'
    ctx.font = body(500, 27)
    ctx.fillText(`NSE close, ${date}`, right, 604)
    ctx.fillText('Paper share, for practice only', right, 640)
}

/** The certificate on the log in and sign up pages. */
export function drawOpening(canvas: HTMLCanvasElement, holder: string) {
    canvas.width = CERT_W
    canvas.height = CERT_H
    const ctx = canvas.getContext('2d')!
    const ink = paperBase(ctx, 'haldi')
    rosette(ctx, CERT_W / 2, CERT_H / 2, 250, 16, 'rgba(8,33,42,.13)')
    ctx.fillStyle = ink.fg
    ctx.textAlign = 'center'
    ctx.font = body(500, 32)
    ctx.fillText('This account is opened with', CERT_W / 2, 210)
    ctx.font = display(700, 176)
    ctx.fillText('₹1,00,000', CERT_W / 2, 386)
    ctx.font = body(500, 32)
    ctx.fillText('of virtual cash, for', CERT_W / 2, 458)
    const name = holder.trim() || 'you'
    fit(ctx, name, 600, 84, 760)
    ctx.fillText(name, CERT_W / 2, 560)
    ctx.fillRect(CERT_W / 2 - 300, 586, 600, 3)
    ctx.font = body(500, 27)
    ctx.fillText('Paper trading only. It has no cash value.', CERT_W / 2, 640)
}
