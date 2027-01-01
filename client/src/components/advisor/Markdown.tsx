import ReactMarkdown from 'react-markdown'
import type { Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

// Chat typography for assistant answers: compact, with real tables (GFM).
const COMPONENTS: Components = {
    p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0 leading-relaxed">{children}</p>,
    h1: ({ children }) => <h3 className="mt-4 mb-2 first:mt-0 text-base font-semibold">{children}</h3>,
    h2: ({ children }) => <h3 className="mt-4 mb-2 first:mt-0 text-base font-semibold">{children}</h3>,
    h3: ({ children }) => <h4 className="mt-4 mb-2 first:mt-0 text-sm font-semibold">{children}</h4>,
    ul: ({ children }) => <ul className="my-2 pl-5 list-disc space-y-1">{children}</ul>,
    ol: ({ children }) => <ol className="my-2 pl-5 list-decimal space-y-1">{children}</ol>,
    strong: ({ children }) => <strong className="font-semibold text-ink-900 dark:text-ink-50">{children}</strong>,
    a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className="text-link underline underline-offset-2">{children}</a>,
    code: ({ children }) => <code className="px-1 py-0.5 rounded bg-ink-100 dark:bg-ink-800 text-[13px]">{children}</code>,
    blockquote: ({ children }) => <blockquote className="my-2 border-l-2 border-ink-300 dark:border-ink-700 pl-4 text-ink-600 dark:text-ink-400">{children}</blockquote>,
    hr: () => <hr className="my-4 border-ink-200 dark:border-ink-800" />,
    table: ({ children }) => (
        <div className="my-4 overflow-x-auto rounded-lg border border-ink-200 dark:border-ink-800">
            <table className="w-full text-[13px] tabular-nums">{children}</table>
        </div>
    ),
    thead: ({ children }) => <thead className="bg-ink-50 dark:bg-ink-800/60">{children}</thead>,
    th: ({ children }) => <th className="px-4 py-2 text-left font-medium text-ink-600 dark:text-ink-300 whitespace-nowrap">{children}</th>,
    td: ({ children }) => <td className="px-4 py-2 border-t border-ink-100 dark:border-ink-800 align-top">{children}</td>
}

// Raw HTML from the model is never rendered (news text could inject markup); <br> inside table cells is
// the one tag models commonly emit, so it is turned into a visible separator instead.
const clean = (text: string) => text.replace(/<br\s*\/?>/gi, ' · ')

export default function Markdown({ children }: { children: string }) {
    return <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>{clean(children)}</ReactMarkdown>
}
