import { useState } from 'react'
import { Link } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react'
import { api } from '@/lib/api'
import { rupees, ticker } from '@/lib/market'
import type { OrderDraft } from '@/lib/advisor'

// The agent can only propose; the order is placed here, by the user, against the trading API.
export default function OrderDraftCard({ draft }: { draft: OrderDraft }) {
    const [state, setState] = useState<'idle' | 'placing' | 'filled' | 'dismissed' | 'error'>('idle')
    const [result, setResult] = useState('')
    const buy = draft.side === 'BUY'

    const confirm = async () => {
        setState('placing')
        try {
            const res = await api.post('/trading/order', { symbol: draft.symbol, side: draft.side, quantity: draft.quantity, orderType: 'MARKET' })
            const tx = res.data.data.transaction
            setResult(`${buy ? 'Bought' : 'Sold'} ${tx.quantity} ${ticker(tx.symbol)} at ${rupees(tx.price)} · total ${rupees(Math.abs(tx.netAmount))}`)
            setState('filled')
        } catch (error) {
            setResult((isAxiosError(error) && error.response?.data?.message) || 'Order failed')
            setState('error')
        }
    }

    if (state === 'dismissed') {
        return <p className="text-xs text-ink-500 mt-4">Order draft dismissed.</p>
    }

    return (
        <div className="mt-4 rounded-xl border border-ink-200 dark:border-ink-800 bg-white dark:bg-ink-900 overflow-hidden max-w-md">
            <div className="flex items-center justify-between px-4 py-2 border-b border-ink-100 dark:border-ink-800">
                <span className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${buy ? 'bg-gain-50 text-gain-700 dark:bg-gain-500/10 dark:text-gain-400' : 'bg-loss-50 text-loss-700 dark:bg-loss-500/10 dark:text-loss-400'}`}>{draft.side}</span>
                    {draft.quantity} × {ticker(draft.symbol)}
                </span>
                <span className="text-xs text-ink-500 flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Needs your confirmation</span>
            </div>
            <dl className="px-4 py-4 grid grid-cols-2 gap-y-2 text-sm tabular-nums">
                <dt className="text-ink-500">Est. price</dt><dd className="text-right">{rupees(draft.estimated_price)}</dd>
                <dt className="text-ink-500">Order value</dt><dd className="text-right">{rupees(draft.estimated_value)}</dd>
                <dt className="text-ink-500">Charges (0.1%)</dt><dd className="text-right">{rupees(draft.estimated_charges)}</dd>
                <dt className="font-medium">{buy ? 'You pay' : 'You receive'}</dt><dd className="text-right font-semibold">{rupees(draft.estimated_total)}</dd>
                <dt className="text-ink-500 text-xs">{buy ? 'Cash available' : 'Shares held'}</dt>
                <dd className="text-right text-xs text-ink-500">{buy ? rupees(draft.cash_available) : draft.shares_held}</dd>
                {draft.cash_after_order != null && <>
                    <dt className="text-ink-500 text-xs">Cash after order</dt>
                    <dd className="text-right text-xs text-ink-500">{rupees(draft.cash_after_order)}</dd>
                </>}
            </dl>
            {draft.warnings.length > 0 && (
                <ul className="px-4 pb-4 space-y-1">
                    {draft.warnings.map(w => (
                        <li key={w} className="flex items-start gap-2 text-xs text-warn-700 dark:text-warn-400"><AlertTriangle className="w-3.5 h-3.5 mt-px shrink-0" />{w}</li>
                    ))}
                </ul>
            )}
            <div className="px-4 py-4 bg-ink-50 dark:bg-ink-950/40 border-t border-ink-100 dark:border-ink-800">
                {state === 'filled' ? (
                    <p className="flex items-start gap-2 text-sm text-gain-700 dark:text-gain-400">
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{result}. <Link to="/portfolio" className="underline">View portfolio</Link></span>
                    </p>
                ) : (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={confirm}
                            disabled={!draft.executable || state === 'placing'}
                            className={`h-8 px-4 rounded-lg text-xs font-semibold text-white disabled:opacity-40 ${buy ? 'bg-gain-600 hover:bg-gain-700' : 'bg-loss-600 hover:bg-loss-700'}`}
                        >
                            {state === 'placing' ? 'Placing…' : `Confirm ${buy ? 'buy' : 'sell'}`}
                        </button>
                        <button onClick={() => setState('dismissed')} className="h-8 px-4 rounded-lg text-xs font-medium text-ink-600 dark:text-ink-400 hover:bg-ink-200/60 dark:hover:bg-ink-800">Dismiss</button>
                        <Link to={`/virtual-trading?symbol=${draft.symbol}&side=${draft.side}`} className="ml-auto text-xs text-ink-500 hover:text-ink-800 dark:hover:text-ink-200">Open in Trade</Link>
                    </div>
                )}
                {state === 'error' && <p className="mt-2 text-xs text-loss-600 dark:text-loss-400">{result}</p>}
                <p className="mt-2 text-xs text-ink-400">Paper trade with virtual money. The final price is the live price when you confirm.</p>
            </div>
        </div>
    )
}
