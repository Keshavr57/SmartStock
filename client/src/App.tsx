import { Suspense, lazy, useState } from "react"
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom"
import AppShell from "@/components/shell/AppShell"
import { authService } from "./lib/auth"
import "./lib/theme"

// Each page loads on demand, so the 3D landing page and the trading charts never weigh each other down.
const Home = lazy(() => import("@/pages/Home"))
const Compare = lazy(() => import("@/pages/Compare"))
const IPOs = lazy(() => import("@/pages/IPOs"))
const Learn = lazy(() => import("@/pages/ComprehensiveLearn"))
const AIAdvisor = lazy(() => import("@/pages/AIAdvisor"))
const News = lazy(() => import("@/pages/News"))
const VirtualTrading = lazy(() => import("@/pages/VirtualTrading"))
const Portfolio = lazy(() => import("@/pages/Portfolio"))
const StockPage = lazy(() => import("@/pages/StockPage"))
const Landing = lazy(() => import("@/pages/Landing"))
const Login = lazy(() => import("@/pages/Login"))
const Signup = lazy(() => import("@/pages/Signup"))

function AppContent() {
    const [isAuthenticated, setIsAuthenticated] = useState(() => authService.isAuthenticated())
    const navigate = useNavigate()

    const handleLogin = () => {
        const ok = authService.isAuthenticated()
        setIsAuthenticated(ok)
        if (ok) navigate('/home')
    }

    const handleLogout = () => {
        authService.logout()
        setIsAuthenticated(false)
        navigate('/')
    }

    if (!isAuthenticated) {
        return (
            <Suspense fallback={null}><Routes>
                <Route path="/login" element={<Login onLogin={handleLogin} />} />
                <Route path="/signup" element={<Signup onLogin={handleLogin} />} />
                <Route path="*" element={<Landing />} />
            </Routes></Suspense>
        )
    }

    return (
        <AppShell onLogout={handleLogout}>
            <Suspense fallback={null}><Routes>
                <Route path="/" element={<Navigate to="/home" replace />} />
                <Route path="/home" element={<Home />} />
                <Route path="/stock/:symbol" element={<StockPage />} />
                <Route path="/virtual-trading" element={<VirtualTrading />} />
                <Route path="/compare" element={<Compare />} />
                <Route path="/ipos" element={<IPOs />} />
                <Route path="/news" element={<News />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/learn" element={<Learn />} />
                <Route path="/ai-advisor" element={<AIAdvisor />} />
                <Route path="/login" element={<Navigate to="/home" replace />} />
                <Route path="/signup" element={<Navigate to="/home" replace />} />
                <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes></Suspense>
        </AppShell>
    )
}

export default function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    )
}
