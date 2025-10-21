import { useEffect, useState } from 'react'
import { api } from '../api'
import { motion } from 'framer-motion'

export default function Receipts() {
  const [receipts, setReceipts] = useState<any[]>([])

  useEffect(() => {
    async function load() {
      const { data } = await api.get('/api/receipts')
      setReceipts(data.receipts)
    }
    load()
  }, [])

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {receipts.map((r)=> <ReceiptCard key={r.id} r={r} />)}
      {receipts.length===0 && <div className="opacity-75">No receipts yet. Connect an account and run a scan.</div>}
    </div>
  )
}

function ReceiptCard({ r }: { r: any }) {
  return (
    <motion.div
      whileHover={{ rotateX: -4, rotateY: 4, scale: 1.02 }}
      className="card-tilt glass rounded-3xl p-5"
    >
      <div className="text-sm opacity-60">{new Date(r.receivedAt || r.createdAt).toLocaleString()}</div>
      <div className="mt-1 text-xl font-bold">{r.merchant || 'Unknown Merchant'}</div>
      <div className="text-sm opacity-70">{r.category || 'Other'}</div>
      <div className="mt-4 text-3xl font-black">${Number(r.total || 0).toFixed(2)}</div>

      <div className="mt-4 paper rounded-xl p-4">
        <div className="font-mono text-xs leading-6 text-black/80">
          {(r.rawText || '').slice(0, 200)}{(r.rawText||'').length>200?'…':''}
        </div>
      </div>
    </motion.div>
  )
}
