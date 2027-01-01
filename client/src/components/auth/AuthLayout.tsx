import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Wordmark } from '@/components/Brand'
import Certificate from '@/components/landing/Certificate'
import { drawOpening } from '@/components/landing/certificate'
import { authService } from '@/lib/auth'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
    || document.querySelector('meta[name="google-signin-client_id"]')?.getAttribute('content')
    || ''

interface GoogleCredentialResponse { credential: string }
interface GoogleIdApi {
    initialize: (config: { client_id: string; callback: (r: GoogleCredentialResponse) => void; ux_mode?: string }) => void
    renderButton: (el: HTMLElement, options: Record<string, unknown>) => void
}
declare global {
    interface Window { google?: { accounts: { id: GoogleIdApi } } }
}

let gsiScript: Promise<void> | null = null
function loadGoogleScript() {
    gsiScript ??= new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('Google sign-in failed to load'))
        document.head.appendChild(script)
    })
    return gsiScript
}

/** Google's own rendered "Sign in with Google" button (more reliable than the One Tap prompt). */
export function GoogleButton({ text, onSuccess, onError }: { text: 'signin_with' | 'signup_with'; onSuccess: () => void; onError: (msg: string) => void }) {
    const ref = useRef<HTMLDivElement>(null)
    const [unavailable, setUnavailable] = useState(!GOOGLE_CLIENT_ID)

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) return
        let cancelled = false
        loadGoogleScript().then(() => {
            if (cancelled || !ref.current || !window.google) return
            window.google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: async ({ credential }) => {
                    const result = await authService.googleLogin(credential)
                    if (result.success) onSuccess()
                    else onError(result.error || result.message || 'Google sign-in failed')
                }
            })
            window.google.accounts.id.renderButton(ref.current, {
                theme: document.documentElement.classList.contains('dark') ? 'filled_black' : 'outline',
                size: 'large', text, shape: 'rectangular', width: ref.current.offsetWidth || 360, logo_alignment: 'center'
            })
        }).catch(() => { if (!cancelled) setUnavailable(true) })
        return () => { cancelled = true }
    }, [text, onSuccess, onError])

    if (unavailable) return null
    return <div ref={ref} className="w-full flex justify-center min-h-[44px]" />
}

export function AuthLayout({ title, subtitle, holder = '', children, footer }: { title: string; subtitle: string; holder?: string; children: ReactNode; footer: ReactNode }) {
    const draw = useCallback((c: HTMLCanvasElement) => drawOpening(c, holder), [holder])
    return (
        <div className="min-h-screen grid lg:grid-cols-[1.15fr_1fr] bg-white dark:bg-ink-950">
            <aside className="hidden lg:flex flex-col justify-between p-12 bg-[#0B3540] text-white">
                <Link to="/" aria-label="SmartStock home"><Wordmark /></Link>
                <div className="w-full max-w-2xl mx-auto -rotate-2 shadow-[0_32px_64px_-24px_rgba(0,0,0,.6)]">
                    <Certificate draw={draw} label="Account opened with ₹1,00,000 of virtual cash" />
                </div>
                <p className="text-sm text-ink-200">Paper trading only. No real money is involved.</p>
            </aside>

            <main className="flex items-center justify-center p-6">
                <div className="w-full max-w-sm">
                    <Link to="/" aria-label="SmartStock home" className="lg:hidden inline-block mb-12"><Wordmark /></Link>
                    <h1 className="text-5xl leading-none font-semibold tracking-tight">{title}</h1>
                    <p className="mt-4 text-ink-500">{subtitle}</p>
                    <div className="mt-8">{children}</div>
                    <p className="mt-8 text-sm text-ink-500">{footer}</p>
                </div>
            </main>
        </div>
    )
}

export function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
    return (
        <label className="block">
            <span className="text-sm font-medium text-ink-700 dark:text-ink-300">{label}</span>
            <input
                {...props}
                className="mt-2 w-full h-12 px-4 rounded-lg border border-ink-300 dark:border-ink-700 bg-white dark:bg-ink-900 text-base placeholder:text-ink-400 focus:outline-none focus:border-mark focus:ring-2 focus:ring-mark/20"
            />
        </label>
    )
}

export function Divider() {
    return (
        <div className="flex items-center gap-4 my-6 text-xs text-ink-400">
            <span className="flex-1 h-px bg-ink-200 dark:bg-ink-800" /> or <span className="flex-1 h-px bg-ink-200 dark:bg-ink-800" />
        </div>
    )
}
