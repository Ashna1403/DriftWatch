import { useEffect, useRef } from 'react'

function Sparkline({ data, color }) {
  const ref = useRef()
  useEffect(() => {
    const c = ref.current; if (!c) return
    const ctx = c.getContext('2d')
    c.width = c.offsetWidth * 2; c.height = c.offsetHeight * 2; ctx.scale(2, 2)
    const w = c.offsetWidth, h = c.offsetHeight
    const min = Math.min(...data), max = Math.max(...data), range = max - min || 1
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, color + '44'); grad.addColorStop(1, color + '00')
    ctx.beginPath()
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * w
      const y = h - ((v - min) / range) * (h - 4) - 2
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    })
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath()
    ctx.fillStyle = grad; ctx.fill()
    ctx.beginPath()
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * w
      const y = h - ((v - min) / range) * (h - 4) - 2
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    })
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke()
  }, [data, color])
  return <canvas ref={ref} className="w-full h-7 mt-2" />
}

const ACCENT_MAP = {
  blue:   { bar: 'linear-gradient(90deg,#3b82f6,#6366f1)', color: '#60a5fa' },
  green:  { bar: 'linear-gradient(90deg,#10b981,#06b6d4)', color: '#34d399' },
  amber:  { bar: 'linear-gradient(90deg,#f59e0b,#ef4444)', color: '#fbbf24' },
  purple: { bar: 'linear-gradient(90deg,#8b5cf6,#ec4899)', color: '#a78bfa' },
}

export default function MetricCard({ label, value, delta, deltaDir, subtitle, sparkData, accent = 'blue' }) {
  const { bar, color } = ACCENT_MAP[accent]
  const isUp = deltaDir === 'up'

  return (
    <div className="relative rounded-xl p-4 overflow-hidden transition-all hover:-translate-y-0.5 cursor-default"
      style={{ background: 'var(--bg2)', border: '1px solid var(--border)' }}>
      {/* Top accent bar */}
      <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-xl" style={{ background: bar }} />

      <div className="text-xs uppercase tracking-widest mb-2" style={{ color: '#475569', letterSpacing: '0.07em' }}>{label}</div>
      <div className="text-3xl font-bold tracking-tight mb-1" style={{ color }}>{value}</div>

      {delta && (
        <div className="flex items-center gap-1 text-xs">
          <span style={{ color: isUp ? '#10b981' : '#ef4444' }}>{isUp ? '↑' : '↓'} {delta}</span>
          {subtitle && <span style={{ color: '#475569' }}>{subtitle}</span>}
        </div>
      )}

      {sparkData && <Sparkline data={sparkData} color={color} />}
    </div>
  )
}
