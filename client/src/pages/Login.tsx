import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { authService } from '../lib/auth'
import { Button } from '@/components/ds'
import type { ActionState } from '@/components/ds'
import { AuthLayout, Divider, Field, GoogleButton } from '@/components/auth/AuthLayout'

export default function Login({ onLogin }: { onLogin: () => void }) {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [state, setState] = useState<ActionState>('idle')
    const [error, setError] = useState('')

    const done = useCallback(() => { onLogin(); navigate('/home') }, [onLogin, navigate])

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setState('loading')
        setError('')
        try {
            const result = await authService.login(email, password)
            if (result.success) {
                setState('success')
                setTimeout(done, 500) // long enough to see the tick
                return
            }
            setError(result.error || result.message || 'Login failed')
        } catch {
            setError('Could not reach the server. Please try again.')
        }
        setState('idle')
    }

    return (
        <AuthLayout
            title="Log in"
            subtitle="Welcome back. Pick up where you left off."
            footer={<>New to SmartStock? <Link to="/signup" className="font-medium text-link hover:underline">Create an account</Link></>}
        >
            <GoogleButton text="signin_with" onSuccess={done} onError={setError} />
            <Divider />
            <form onSubmit={submit} className="space-y-4">
                <Field label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
                <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
                {error && <p className="flex items-start gap-2 text-sm text-loss-600 dark:text-loss-400"><AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />{error}</p>}
                <Button type="submit" variant="primary" size="lg" state={state} successLabel="Logged in" className="w-full">
                    {state === 'loading' ? 'Logging in…' : 'Log in'}
                </Button>
            </form>
        </AuthLayout>
    )
}
