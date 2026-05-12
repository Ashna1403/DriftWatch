import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

function buildSynthetic() {
  const prec = [.935,.930,.928,.931,.925,.920,.923,.928,.921,.918,.922,.926,.930,.927,.923,.920,.916,.918,.923,.925,.922,.919,.923,.926,.928,.925,.921,.924,.927,.923]
  const rec  = [.918,.915,.920,.916,.912,.908,.911,.916,.910,.907,.910,.914,.918,.915,.911,.908,.904,.906,.910,.912,.909,.906,.910,.913,.915,.912,.909,.911,.914,.911]
  return prec.map((p, i) => ({
    day: `D${i + 1}`,
    precision: +p.toFixed(3),
    recall:    +rec[i].toFixed(3),
    f1:        +(2 * p * rec[i] / (p + rec[i])).toFixed(3),
  }))
}

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="p-2.5 rounded-lg text-xs" style={{ background: '#0d1625', border: '1px solid var(--border2)' }}>
      <div className="font-mono mb-1" style={{ color: '#64748b' }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: p.color }} />
          <span style={{ color: '#94a3b8' }}>{p.name}:</span>
          <span className="font-mono font-semibold" style={{ color: p.color }}>{p.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function PrecisionRecallChart({ data }) {
  const chartData = data?.history?.length ? data.history : buildSynthetic()

  return (
    <ResponsiveContainer width="100%" height={100}>
      <LineChart data={chartData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(82,162,255,0.05)" />
        <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} interval={6} />
        <YAxis domain={[0.88, 0.95]} tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
        <Tooltip content={<Tip />} />
        <Legend wrapperStyle={{ fontSize: 10, color: '#64748b', fontFamily: 'JetBrains Mono' }} />
        <Line type="monotone" dataKey="precision" stroke="#60a5fa" strokeWidth={1.5} dot={false} name="Precision" />
        <Line type="monotone" dataKey="recall"    stroke="#34d399" strokeWidth={1.5} dot={false} name="Recall" />
        <Line type="monotone" dataKey="f1"        stroke="#a78bfa" strokeWidth={1.5} dot={false} name="F1" />
      </LineChart>
    </ResponsiveContainer>
  )
}
