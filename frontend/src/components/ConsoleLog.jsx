import { useState, useEffect, useRef } from 'react'

const LOG_POOL = [
  { msg: '[GET]  /api/v1/metrics/drift → 200  14ms',      color: '#475569' },
  { msg: '[POST] /api/v1/ingest → 200  8ms  (n=512)',     color: '#475569' },
  { msg: '[GET]  /api/v1/models/summary → 200  6ms',      color: '#475569' },
  { msg: '[ALERT] KS(income_log)=0.114 > warn threshold', color: '#fbbf24' },
  { msg: '[GET]  /api/v1/roc-curve/credit-risk-v2 → 200', color: '#475569' },
  { msg: '[INFO] Batch drift check: 5 features scanned',  color: '#60a5fa' },
  { msg: '[GET]  /api/v1/metrics/credit-risk-v2 → 200',   color: '#475569' },
  { msg: '[WARN] PSI(payment_hist)=0.241 — DRIFT',        color: '#f87171' },
  { msg: '[GET]  /api/v1/alerts?limit=20 → 200  5ms',     color: '#475569' },
  { msg: '[INFO] Model health computed: 94.2%',           color: '#60a5fa' },
  { msg: '[POST] /api/v1/alerts/resolve → 200',           color: '#475569' },
  { msg: '[INFO] PSI check complete. 1 drift, 1 warn',    color: '#60a5fa' },
]

export default function ConsoleLog() {
  const [lines, setLines] = useState([])
  const ref = useRef()

  useEffect(() => {
    let i = 0
    function add() {
      const entry = LOG_POOL[i % LOG_POOL.length]
      i++
      const ts = new Date().toLocaleTimeString('en-US', { hour12: false })
      setLines(prev => [...prev.slice(-8), { ...entry, ts }])
      setTimeout(add, 1400 + Math.random() * 1200)
    }
    const t = setTimeout(add, 300)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [lines])

  return (
    <div ref={ref} className="overflow-hidden h-28 font-mono text-xs leading-relaxed" style={{ color: '#475569' }}>
      {lines.map((l, i) => (
        <div key={i} className="flex gap-2" style={{ color: l.color }}>
          <span style={{ color: '#334155', flexShrink: 0 }}>{l.ts}</span>
          <span>{l.msg}</span>
        </div>
      ))}
      <span className="inline-block w-1.5 h-3 align-middle animate-pulse" style={{ background: '#3b82f6', marginLeft: 2 }} />
    </div>
  )
}
