import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, Legend
} from 'recharts'

// Generate 30-day synthetic drift data for demo
// In production: fetched from /api/v1/drift/{model_id}/history
function syntheticDriftHistory() {
  const base = [
    .018,.020,.019,.022,.025,.023,.028,.026,.031,.029,
    .027,.030,.033,.035,.032,.029,.028,.031,.034,.037,
    .035,.038,.036,.031,.029,.028,.030,.031,.033,.031
  ]
  return base.map((ks, i) => ({
    day: `D${i + 1}`,
    ks_statistic: ks,
    psi_score: parseFloat((ks * 2.8 + Math.random() * 0.01).toFixed(4)),
  }))
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="p-3 rounded-lg text-xs" style={{ background: '#0d1625', border: '1px solid rgba(82,162,255,0.2)' }}>
      <div className="font-mono mb-1" style={{ color: '#94a3b8' }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span style={{ color: '#cbd5e1' }}>{p.name}:</span>
          <span className="font-mono font-semibold" style={{ color: p.color }}>{p.value?.toFixed(4)}</span>
        </div>
      ))}
    </div>
  )
}

export default function DriftChart({ data, modelId }) {
  const chartData = data?.history?.length ? data.history : syntheticDriftHistory()

  return (
    <div>
      <ResponsiveContainer width="100%" height={170}>
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="ksGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="psiGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(82,162,255,0.06)" />
          <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} interval={4} />
          <YAxis tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0.05} stroke="rgba(245,158,11,0.5)" strokeDasharray="4 4"
            label={{ value: 'KS threshold', position: 'right', fill: '#f59e0b', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
          <Area type="monotone" dataKey="ks_statistic" name="KS Stat"
            stroke="#3b82f6" strokeWidth={2} fill="url(#ksGrad)" dot={false} activeDot={{ r: 4, fill: '#3b82f6' }} />
          <Area type="monotone" dataKey="psi_score" name="PSI"
            stroke="#8b5cf6" strokeWidth={1.5} fill="url(#psiGrad)" dot={false} activeDot={{ r: 4, fill: '#8b5cf6' }} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#64748b', fontFamily: 'JetBrains Mono' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
