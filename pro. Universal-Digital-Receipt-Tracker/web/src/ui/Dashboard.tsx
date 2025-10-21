import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { Line, Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, LineElement, CategoryScale, LinearScale, PointElement, ArcElement, Tooltip, Legend } from 'chart.js'
ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, ArcElement, Tooltip, Legend)

export default function Dashboard() {
  const [summary, setSummary] = useState<any>(null)
  const [range, setRange] = useState<{from?: string, to?: string}>({})

  useEffect(() => {
    async function load() {
      const qp = new URLSearchParams()
      if (range.from) qp.append('from', range.from)
      if (range.to) qp.append('to', range.to)
      const { data } = await api.get('/api/reports/summary?'+qp.toString())
      setSummary(data)
    }
    load()
  }, [JSON.stringify(range)])

  if (!summary) return <div className="text-white/80">Loading…</div>

  const months = Object.keys(summary.byMonth).sort()
  const amounts = months.map((m:string)=>summary.byMonth[m])

  const catLabels = Object.keys(summary.byCat)
  const catVals = catLabels.map((k:string)=>summary.byCat[k])

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="glass rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-2">Spending Over Time</h2>
        <Line data={{
          labels: months,
          datasets: [{ label: 'Total', data: amounts }]
        }} options={{ responsive:true, plugins:{ legend:{display:false} } }} />
      </div>
      <div className="glass rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-2">By Category</h2>
        <Doughnut data={{
          labels: catLabels,
          datasets: [{ data: catVals }]
        }} options={{ responsive:true }} />
      </div>
      <div className="glass rounded-3xl p-6 col-span-2 grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Receipts" value={String(summary.count)} />
        <Stat label="Total Spend" value={`$${summary.total.toFixed(2)}`} />
        <DatePicker label="From" value={range.from} onChange={(v)=>setRange(r=>({...r, from:v}))} />
        <DatePicker label="To" value={range.to} onChange={(v)=>setRange(r=>({...r, to:v}))} />
      </div>
    </div>
  )
}

function Stat({label, value}:{label:string, value:string}){
  return (
    <div className="gradient-border rounded-2xl p-4 text-center">
      <div className="text-sm opacity-60">{label}</div>
      <div className="text-2xl font-black mt-1">{value}</div>
    </div>
  )
}

function DatePicker({label, value, onChange}:{label:string, value?:string, onChange:(v:string)=>void}){
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm opacity-60">{label}</span>
      <input type="date" value={value||''} onChange={e=>onChange(e.target.value)} className="bg-white/10 rounded-xl px-3 py-2 outline-none"/>
    </label>
  )
}
