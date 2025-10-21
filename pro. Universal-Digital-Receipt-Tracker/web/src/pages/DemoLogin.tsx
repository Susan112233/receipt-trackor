import { api, setAuth } from '../api'
import { useNavigate } from 'react-router-dom'

export default function DemoLogin() {
  const nav = useNavigate();
  async function go() {
    const { data } = await api.post('/api/demo');
    setAuth(data.token);
    nav('/');
  }
  return (
    <div className="min-h-screen grid place-items-center">
      <div className="glass p-10 rounded-2xl max-w-md w-full text-center">
        <h1 className="text-3xl font-bold mb-4">Demo Mode</h1>
        <p className="opacity-80 mb-6">Load a demo token and explore the dashboard with seeded data.</p>
        <button onClick={go} className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition">Start Demo</button>
      </div>
    </div>
  )
}
