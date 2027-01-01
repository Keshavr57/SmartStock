import { useState, useEffect, useMemo } from "react"
import { Page, PageHeader } from '@/components/ds'
import { getTrendingNews, getNewsAnalytics } from "../lib/api"
import { ExternalLink, Clock, Newspaper, RefreshCw, Search, FlaskConical, ChevronDown, ChevronUp } from "lucide-react"

interface HistoryStats {
    basis: 'event' | 'sentiment'
    n: number
    meanAr1: number
    meanArNext: number | null
    meanCar3: number
    meanAbsAr1: number
    tStat: number | null
    hitRate: number | null
    upShare: number
}

interface NewsItem {
    id: string
    title: string
    summary: string
    link: string
    source: string
    publishedAt: string
    symbols: string[]
    scope: 'company' | 'market'
    sentiment: 'positive' | 'negative' | 'neutral'
    sentimentScore: number
    confidence: number
    event: { type: string; label: string; direction: number; macro: boolean } | null
    evidence: { term: string; weight: number }[]
    impact: { level: 'high' | 'medium' | 'low'; expectedMovePercent: number; history: HistoryStats | null }
    reaction: { ar1: number; car3: number; reactionDate: string } | null
}

interface Accuracy { evaluated: number; accuracy: number | null; baseline: number | null }
interface Analytics {
    sampleSize: number
    model: { sameSession: Accuracy; nextSession: Accuracy } | null
    events: ({ type: string; label: string; n: number; meanAr1: number; meanArNext: number | null; meanCar3: number; tStat: number | null; hitRate: number | null })[]
    methodology: string
}

const SENTIMENT_STYLE = {
    positive: 'bg-gain-500 text-white',
    negative: 'bg-loss-500 text-white',
    neutral: 'bg-ink-200 text-ink-600 dark:bg-ink-700 dark:text-ink-300'
}
const IMPACT_STYLE = {
    high: 'bg-ink-900 text-white dark:bg-ink-50 dark:text-ink-950',
    medium: 'bg-haldi-soft text-ink-900 dark:text-ink-50',
    low: 'bg-ink-100 text-ink-500 dark:bg-ink-700 dark:text-ink-400'
}
const signed = (n: number | null | undefined, digits = 2) => (n == null ? '—' : `${n >= 0 ? '+' : ''}${n.toFixed(digits)}%`)
const tone = (n: number | null | undefined) => (n == null ? '' : n >= 0 ? 'text-gain-600 dark:text-gain-400' : 'text-loss-600 dark:text-loss-400')

const timeAgo = (iso: string) => {
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
    if (mins < 60) return `${Math.max(mins, 1)}m ago`
    if (mins < 24 * 60) return `${Math.round(mins / 60)}h ago`
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function HistoryLine({ history, event }: { history: HistoryStats | null; event: NewsItem['event'] }) {
    if (!history) {
        return <p className="text-xs font-medium text-ink-400">Not enough similar past news yet to measure an effect.</p>
    }
    const what = history.basis === 'event' && event ? `"${event.label}" news` : 'news with this tone'
    const significant = history.tStat != null && Math.abs(history.tStat) >= 2
    return (
        <div className="text-xs leading-relaxed text-ink-500 dark:text-ink-400">
            <span className="font-semibold text-ink-700 dark:text-ink-200">Past effect of {what}</span> (n={history.n}
            {significant ? ', statistically significant' : ', not significant'}):{' '}
            same day <span className={`font-semibold ${tone(history.meanAr1)}`}>{signed(history.meanAr1)}</span> vs NIFTY
            {history.meanArNext != null && <>, next day <span className={`font-semibold ${tone(history.meanArNext)}`}>{signed(history.meanArNext)}</span></>}
            {history.hitRate != null && <> · moved in the tagged direction {history.hitRate.toFixed(0)}% of the time</>}
        </div>
    )
}

function ModelPanel({ analytics }: { analytics: Analytics }) {
    const [open, setOpen] = useState(false)
    const same = analytics.model?.sameSession
    const next = analytics.model?.nextSession
    return (
        <div className="bg-white dark:bg-ink-900 rounded-xl border border-ink-200 dark:border-ink-800 p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                    <FlaskConical className="w-6 h-6 text-link shrink-0 mt-1" />
                    <div>
                        <h2 className="font-semibold text-ink-800 dark:text-white">How accurate are these tags?</h2>
                        <p className="text-xs font-medium text-ink-500 max-w-xl mt-1">
                            Every headline is stored and its real price reaction measured afterwards (stock return minus NIFTY 50 return).
                            Backtested on {analytics.sampleSize.toLocaleString('en-IN')} headlines.
                        </p>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4 shrink-0">
                    <div className="bg-gain-50 dark:bg-gain-900/10 rounded-xl px-4 py-4">
                        <p className="text-xs font-medium text-ink-500">Tag vs same-day move</p>
                        <p className="text-2xl font-semibold text-gain-600 dark:text-gain-400">{same?.accuracy != null ? `${same.accuracy}%` : '—'}</p>
                        <p className="text-xs font-medium text-ink-400">baseline {same?.baseline ?? '—'}% · n={same?.evaluated ?? 0}</p>
                    </div>
                    <div className="bg-ink-50 dark:bg-ink-900/40 rounded-xl px-4 py-4">
                        <p className="text-xs font-medium text-ink-500">Predicts next day</p>
                        <p className="text-2xl font-semibold text-ink-700 dark:text-ink-200">{next?.accuracy != null ? `${next.accuracy}%` : '—'}</p>
                        <p className="text-xs font-medium text-ink-400">baseline {next?.baseline ?? '—'}% · n={next?.evaluated ?? 0}</p>
                    </div>
                </div>
            </div>
            <p className="text-xs font-medium text-ink-500 mt-4">
                Reading this honestly: the tags describe how the market reacts to a headline well, but they do not give an edge
                for the following day; news is largely priced in within the same session, consistent with efficient markets.
            </p>
            <button onClick={() => setOpen(!open)} className="mt-4 text-xs font-semibold text-link flex items-center gap-1">
                {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />} Event-type study
            </button>
            {open && (
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="text-left text-xs text-ink-400">
                                <th className="py-2 pr-4">Event type</th><th className="py-2 pr-4 text-right">Headlines</th>
                                <th className="py-2 pr-4 text-right">Same day</th><th className="py-2 pr-4 text-right">Next day</th>
                                <th className="py-2 pr-4 text-right">3 days</th><th className="py-2 pr-4 text-right">t-stat</th>
                                <th className="py-2 text-right">Hit rate</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-ink-100 dark:divide-ink-700">
                            {analytics.events.filter(e => e.n >= 5).map(e => (
                                <tr key={e.type} className="font-medium text-ink-700 dark:text-ink-200">
                                    <td className="py-2 pr-4">{e.label}</td>
                                    <td className="py-2 pr-4 text-right">{e.n}</td>
                                    <td className={`py-2 pr-4 text-right ${tone(e.meanAr1)}`}>{signed(e.meanAr1)}</td>
                                    <td className={`py-2 pr-4 text-right ${tone(e.meanArNext)}`}>{signed(e.meanArNext)}</td>
                                    <td className={`py-2 pr-4 text-right ${tone(e.meanCar3)}`}>{signed(e.meanCar3)}</td>
                                    <td className={`py-2 pr-4 text-right ${e.tStat != null && Math.abs(e.tStat) >= 2 ? 'text-link' : 'text-ink-400'}`}>{e.tStat?.toFixed(2) ?? '—'}</td>
                                    <td className="py-2 text-right">{e.hitRate != null ? `${e.hitRate.toFixed(0)}%` : '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <p className="text-xs text-ink-400 mt-4">{analytics.methodology} |t| ≥ 2 (highlighted) means the average move is unlikely to be chance.</p>
                </div>
            )}
        </div>
    )
}

export default function News() {
    const [news, setNews] = useState<NewsItem[]>([])
    const [analytics, setAnalytics] = useState<Analytics | null>(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [sentimentFilter, setSentimentFilter] = useState<'all' | NewsItem['sentiment']>('all')
    const [impactFilter, setImpactFilter] = useState<'all' | NewsItem['impact']['level']>('all')
    const [searchQuery, setSearchQuery] = useState('')

    const load = async () => {
        setError(null)
        try {
            const [newsRes, analyticsRes] = await Promise.allSettled([getTrendingNews(), getNewsAnalytics()])
            if (newsRes.status === 'fulfilled' && newsRes.value.status === 'success') setNews(newsRes.value.data)
            else setError('News feeds are temporarily unavailable.')
            if (analyticsRes.status === 'fulfilled' && analyticsRes.value.status === 'success') setAnalytics(analyticsRes.value.data)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { load() }, [])

    const handleRefresh = async () => {
        setRefreshing(true)
        await load()
        setRefreshing(false)
    }

    const filtered = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        return news.filter(item =>
            (sentimentFilter === 'all' || item.sentiment === sentimentFilter) &&
            (impactFilter === 'all' || item.impact.level === impactFilter) &&
            (!q || item.title.toLowerCase().includes(q) || item.source.toLowerCase().includes(q) ||
                item.symbols.some(s => s.toLowerCase().includes(q)))
        )
    }, [news, sentimentFilter, impactFilter, searchQuery])

    const chip = (active: boolean) =>
        `px-4 py-2 rounded-xl text-xs font-medium transition-all ${active ? 'bg-haldi text-ink-950' : 'bg-white dark:bg-ink-900 border border-ink-200 dark:border-ink-700 text-ink-500 hover:border-haldi/50'}`

    return (
        <Page>
            <PageHeader title="News" description="Indian market headlines tagged for sentiment and event type, with how similar news has moved prices before." />
            <div className="space-y-4">

                {analytics && analytics.sampleSize > 0 && <ModelPanel analytics={analytics} />}

                <div className="bg-white dark:bg-ink-900 rounded-xl border border-ink-200 dark:border-ink-800 p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="relative flex-1 w-full max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-400" />
                        <input
                            type="text"
                            placeholder="Search headline, source or ticker…"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-ink-50 dark:bg-ink-900 border border-ink-200 dark:border-ink-700 text-ink-800 dark:text-white pl-12 pr-4 py-4 rounded-xl focus:outline-none focus:border-mark font-medium"
                        />
                    </div>
                    <button onClick={handleRefresh} disabled={refreshing}
                        className="bg-ink-100 dark:bg-ink-700 text-ink-700 dark:text-ink-300 px-6 py-4 rounded-xl font-medium text-sm border border-ink-200 dark:border-ink-600 hover:border-mark hover:text-link flex items-center gap-2 w-full md:w-auto justify-center disabled:opacity-50">
                        <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                </div>

                <div className="flex flex-wrap gap-2">
                    {(['all', 'positive', 'negative', 'neutral'] as const).map(s => (
                        <button key={s} onClick={() => setSentimentFilter(s)} className={chip(sentimentFilter === s)}>{s === 'all' ? 'All tones' : s}</button>
                    ))}
                    <span className="w-px bg-ink-200 dark:bg-ink-700 mx-1" />
                    {(['all', 'high', 'medium', 'low'] as const).map(i => (
                        <button key={i} onClick={() => setImpactFilter(i)} className={chip(impactFilter === i)}>{i === 'all' ? 'Any impact' : `${i} impact`}</button>
                    ))}
                </div>

                {loading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="bg-white dark:bg-ink-900 rounded-xl p-6 border border-ink-200 dark:border-ink-800 animate-pulse">
                                <div className="h-4 bg-ink-200 dark:bg-ink-700 rounded w-1/3 mb-4" />
                                <div className="h-6 bg-ink-200 dark:bg-ink-700 rounded mb-4" />
                                <div className="h-16 bg-ink-100 dark:bg-ink-900 rounded mt-6" />
                            </div>
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-16 bg-white dark:bg-ink-900 border border-dashed border-ink-200 dark:border-ink-700 rounded-xl flex flex-col items-center text-center">
                        <Newspaper className="h-14 w-14 text-ink-300 mb-4" />
                        <h3 className="text-lg font-semibold text-ink-800 dark:text-white">{error || 'No news matches these filters'}</h3>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filtered.map(item => (
                            <article key={item.id} className="bg-white dark:bg-ink-900 rounded-xl p-6 border border-ink-200 dark:border-ink-800 transition-all flex flex-col">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-medium bg-ink-100 dark:bg-ink-700 text-ink-600 dark:text-ink-300 px-4 py-1 rounded-full truncate max-w-[60%]">{item.source}</span>
                                    <span className="text-xs font-medium text-ink-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {timeAgo(item.publishedAt)}</span>
                                </div>

                                <div className="flex gap-2 mb-4 flex-wrap items-center">
                                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${SENTIMENT_STYLE[item.sentiment]}`}>
                                        {item.sentiment} {item.sentimentScore >= 0 ? '+' : ''}{item.sentimentScore.toFixed(2)}
                                    </span>
                                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${IMPACT_STYLE[item.impact.level]}`}>
                                        {item.impact.level} impact · ~{item.impact.expectedMovePercent.toFixed(1)}%
                                    </span>
                                    {item.event && (
                                        <span className="px-2 py-1 rounded-lg text-xs font-medium bg-warn-50 text-warn-700 dark:bg-warn-900/20 dark:text-warn-300">
                                            {item.event.label}
                                        </span>
                                    )}
                                </div>

                                <h3 className="text-base font-semibold text-ink-800 dark:text-white mb-4 leading-snug">{item.title}</h3>

                                <div className="flex flex-wrap gap-2 mb-4">
                                    {item.symbols.length > 0
                                        ? item.symbols.map(s => <span key={s} className="text-xs font-medium px-2 py-0.5 rounded bg-haldi-soft text-link">{s.replace('.NS', '')}</span>)
                                        : <span className="text-xs font-medium px-2 py-0.5 rounded bg-ink-100 dark:bg-ink-700 text-ink-500">Market-wide</span>}
                                    <span className="text-xs font-medium text-ink-400 ml-auto">confidence {(item.confidence * 100).toFixed(0)}%</span>
                                </div>

                                {item.evidence.length > 0 && (
                                    <p className="text-xs text-ink-400 mb-4">
                                        Signals: {item.evidence.slice(0, 5).map((e, i) => (
                                            <span key={i} className={e.weight >= 0 ? 'text-gain-600 dark:text-gain-400' : 'text-loss-600 dark:text-loss-400'}>{i > 0 && ', '}{e.term}</span>
                                        ))}
                                    </p>
                                )}

                                <div className="bg-ink-50 dark:bg-ink-900/50 rounded-xl p-4 mb-4">
                                    <HistoryLine history={item.impact.history} event={item.event} />
                                    {item.reaction && (
                                        <p className="text-xs font-medium mt-2 text-ink-600 dark:text-ink-300">
                                            Actual reaction ({item.reaction.reactionDate}): <span className={tone(item.reaction.ar1)}>{signed(item.reaction.ar1)}</span> that day,{' '}
                                            <span className={tone(item.reaction.car3)}>{signed(item.reaction.car3)}</span> over 3 days vs NIFTY
                                        </p>
                                    )}
                                </div>

                                <a href={item.link} target="_blank" rel="noopener noreferrer"
                                    className="mt-auto pt-4 border-t border-ink-200 dark:border-ink-800 flex items-center justify-between text-xs font-semibold text-link">
                                    Read article <ExternalLink className="w-4 h-4" />
                                </a>
                            </article>
                        ))}
                    </div>
                )}

                <p className="text-xs text-ink-400 font-medium">
                    Headlines from Economic Times, Mint, Business Standard, Bloomberg and Google News. Tags are produced by SmartStock's
                    finance-lexicon + event model; past effects are measured, not predicted. Educational use only.
                </p>
            </div>
        </Page>
    )
}
