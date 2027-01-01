import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { authService } from '../lib/auth'
import { Button } from '@/components/ds'
import type { ActionState } from '@/components/ds'
import { AuthLayout, Divider, Field, GoogleButton } from '@/components/auth/AuthLayout'

export default function Signup({ onLogin }: { onLogin: () => void }) {
    const navigate = useNavigate()
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [state, setState] = useState<ActionState>('idle')
    const [error, setError] = useState('')

    const done = useCallback(() => { onLogin(); navigate('/home') }, [onLogin, navigate])

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        if (password.length < 6) {
            setError('Password must be at least 6 characters')
            return
        }
        setState('loading')
        setError('')
        try {
            const result = await authService.register(name, email, password)
            if (result.success) {
                setState('success')
                setTimeout(done, 500) // long enough to see the tick
                return
            }
            setError(result.error || result.message || 'Registration failed')
        } catch {
            setError('Could not reach the server. Please try again.')
        }
        setState('idle')
    }

    return (
        <AuthLayout
            title="Open your account"
            holder={name}
            subtitle="Free, with ₹1,00,000 of virtual cash to start."
            footer={<>Already have an account? <Link to="/login" className="font-medium text-link hover:underline">Log in</Link></>}
        >
            <GoogleButton text="signup_with" onSuccess={done} onError={setError} />
            <Divider />
            <form onSubmit={submit} className="space-y-4">
                <Field label="Full name" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
                <Field label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
                <Field label="Password" type="password" autoComplete="new-password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" />
                {error && <p className="flex items-start gap-2 text-sm text-loss-600 dark:text-loss-400"><AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />{error}</p>}
                <Button type="submit" variant="primary" size="lg" state={state} successLabel="Account created" className="w-full">
                    {state === 'loading' ? 'Creating account…' : 'Create account'}
                </Button>
                <p className="text-xs text-ink-500 text-center">Paper trading for learning. No real money is ever involved.</p>
            </form>
        </AuthLayout>
    )
}
