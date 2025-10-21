import { useEffect, useState } from 'react'
import { api } from '../api'

export default function Settings() {
  const [user, setUser] = useState<any>(null)
  const [freq, setFreq] = useState('weekly')
  const [imap, setImap] = useState({host:'', username:'', password:''})

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/api/settings')
        setUser(data.user)
        setFreq(data.user.scanFrequency || 'weekly')
      } catch {}
    }
    load()
  }, [])

  async function save() {
    await api.post('/api/settings/frequency', { frequency: freq })
    alert('Saved')
  }
  async function addImap() {
    await api.post('/api/settings/imap', imap)
    alert('IMAP account added. Trigger a manual scan.')
  }
  async function scanNow() {
    await api.post('/api/scan/now')
    alert('Scan triggered. Refresh dashboard in a moment.')
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="glass rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-4">Scan Schedule</h2>
        <select value={freq} onChange={e=>setFreq(e.target.value)} className="bg-white/10 rounded-xl px-3 py-2">
          <option>daily</option>
          <option>weekly</option>
          <option>monthly</option>
          <option>quarterly</option>
          <option>yearly</option>
        </select>
        <button onClick={save} className="ml-3 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20">Save</button>
        <button onClick={scanNow} className="ml-3 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500">Scan Now</button>
      </div>

      <div className="glass rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-2">Connect IMAP</h2>
        <p className="opacity-80 mb-4 text-sm">Use this for iCloud Mail or providers without a dedicated OAuth connector.</p>
        <div className="grid gap-3">
          <input placeholder="IMAP Host (e.g. imap.mail.me.com)" value={imap.host} onChange={e=>setImap({...imap, host: e.target.value})} className="bg-white/10 rounded-xl px-3 py-2" />
          <input placeholder="Username (email)" value={imap.username} onChange={e=>setImap({...imap, username: e.target.value})} className="bg-white/10 rounded-xl px-3 py-2" />
          <input placeholder="App-specific Password" value={imap.password} onChange={e=>setImap({...imap, password: e.target.value})} className="bg-white/10 rounded-xl px-3 py-2" />
          <button onClick={addImap} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500">Add IMAP</button>
        </div>
      </div>

      <div className="glass rounded-3xl p-6 md:col-span-2">
        <h2 className="text-xl font-bold mb-2">Connected Accounts</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {user?.accounts?.map((a:any)=> (
            <div key={a.id} className="gradient-border rounded-2xl p-4">
              <div className="text-sm opacity-60">{a.type.toUpperCase()}</div>
              <div className="font-bold">{a.emailAddress}</div>
              <div className="text-xs opacity-70">Last scanned: {a.lastScannedAt ? new Date(a.lastScannedAt).toLocaleString() : '—'}</div>
            </div>
          ))}
          {!user?.accounts?.length && <div className="opacity-70">No accounts yet. Use the header buttons to connect Google or Outlook, or add IMAP here.</div>}
        </div>
      </div>
    </div>
  )
}
