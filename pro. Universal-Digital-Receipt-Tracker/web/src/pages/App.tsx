import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { Link } from 'react-router-dom'
import AnimatedBackground from '../ui/AnimatedBackground'
import Dashboard from '../ui/Dashboard'
import Receipts from '../ui/Receipts'
import Settings from '../ui/Settings'

type Tab = 'dashboard' | 'receipts' | 'settings'

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [me, setMe] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/api/me')
        setMe(data)
      } catch (e) { /* not logged in */ }
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div className="min-h-screen relative">
      <AnimatedBackground />

      <header className="fixed top-0 left-0 right-0 z-20 p-3">
        <div className="glass rounded-2xl px-4 py-3 flex items-center gap-4">
          <div className="font-black tracking-wide text-lg">UDRT</div>
          <nav className="flex gap-2 text-sm">
            <button onClick={()=>setTab('dashboard')} className={`px-3 py-1.5 rounded-lg ${tab==='dashboard'?'bg-white/10':'hover:bg-white/5'}`}>Dashboard</button>
            <button onClick={()=>setTab('receipts')} className={`px-3 py-1.5 rounded-lg ${tab==='receipts'?'bg-white/10':'hover:bg-white/5'}`}>Receipts</button>
            <button onClick={()=>setTab('settings')} className={`px-3 py-1.5 rounded-lg ${tab==='settings'?'bg-white/10':'hover:bg-white/5'}`}>Settings</button>
            <a href="/demo" className="px-3 py-1.5 rounded-lg hover:bg-white/5">Demo</a>
          </nav>
          <div className="ml-auto">
            {me ? (
              <div className="flex items-center gap-3">
                <div className="text-sm opacity-80">{me.email}</div>
              </div>
            ) : (
              <div className="flex gap-2">
                <ConnectGoogle />
                <ConnectOutlook />
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="pt-24 pb-16 relative z-10 container mx-auto px-4">
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'receipts' && <Receipts />}
        {tab === 'settings' && <Settings />}
      </main>

      <footer className="py-6 text-center opacity-70">© {new Date().getFullYear()} Universal Digital Receipt Tracker</footer>
    </div>
  )
}

function ConnectGoogle() {
  async function go() {
    const { data } = await api.get('/auth/google')
    window.location.href = data.url
  }
  return <button onClick={go} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500">Connect Google</button>
}
function ConnectOutlook() {
  async function go() {
    const { data } = await api.get('/auth/outlook')
    window.location.href = data.url
  }
  return <button onClick={go} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500">Connect Outlook</button>
}
