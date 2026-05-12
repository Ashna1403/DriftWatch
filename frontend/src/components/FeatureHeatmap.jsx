// FeatureHeatmap.jsx — Per-feature PSI + KS drift table
// Sorted by severity: drift → warn → ok

const STATUS_STYLES = {
  drift: { bg: 'rgba(239,68,68,0.1)',  text: '#f87171', label: 'DRIFT' },
  warn:  { bg: 'rgba(245,158,11,0.1)', text: '#fbbf24', label: 'WARN'  },
  ok:    { bg: 'rgba(16,185,129,0.1)', text: '#34d399', label: 'OK'    },
}

function PSIBar({ value }) {
  // 0.2 = max for display purposes
  const pct = Math.min(100, (value / 0.25) * 100)
  const color = value > 0.2 ? '#ef4444' : value > 0.1 ? '#f59e0b' : '#10b981'
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-xs w-10" style={{ color: '#94a3b8' }}>{value.toFixed(3)}</span>
      <div className="h-1.5 w-16 rounded-full" style={{ background: 'var(--bg3)' }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

// Synthetic feature drift data — replaced by live API data in production
const SYNTHETIC = [
  { feature: 'age_bucket',   psi_score: 0.031, ks_pvalue: 0.82, ks_statistic: 0.041, status: 'ok',    baseline_mean: 42.1, current_mean: 42.8 },
  { feature: 'income_log',   psi_score: 0.114, ks_pvalue: 0.031,ks_statistic: 0.091, status: 'warn',  baseline_mean: 10.8, current_mean: 10.5 },
  { feature: 'credit_util',  psi_score: 0.009, ks_pvalue: 0.94, ks_statistic: 0.018, status: 'ok',    baseline_mean: 0.31, current_mean: 0.30 },
  { feature: 'payment_hist', psi_score: 0.241, ks_pvalue: 0.002,ks_statistic: 0.174, status: 'drift', baseline_mean: 0.92, current_mean: 0.79 },
  { feature: 'debt_ratio',   psi_score: 0.057, ks_pvalue: 0.61, ks_statistic: 0.044, status: 'ok',    baseline_mean: 0.28, current_mean: 0.29 },
]

export default function FeatureHeatmap({ data }) {
  const rows = data?.results?.length ? data.results : SYNTHETIC

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr style={{ color: '#475569' }}>
            {['Feature', 'PSI Score', 'KS p-value', 'Mean Δ', 'Status'].map(h => (
              <th key={h} className="text-left pb-3 pt-1 font-medium uppercase tracking-wider" style={{ fontSize: 10, letterSpacing: '0.07em', borderBottom: '1px solid var(--border)' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const s = STATUS_STYLES[r.status] || STATUS_STYLES.ok
            const meanDelta = ((r.current_mean - r.baseline_mean) / r.baseline_mean * 100).toFixed(1)
            const isNeg = parseFloat(meanDelta) < 0
            return (
              <tr key={i} className="transition-colors hover:bg-white/[0.02]" style={{ borderBottom: '1px solid rgba(82,162,255,0.04)' }}>
                <td className="py-2.5 pr-3">
                  <span className="font-mono" style={{ color: '#93c5fd', fontSize: 11 }}>{r.feature}</span>
                </td>
                <td className="py-2.5 pr-3"><PSIBar value={r.psi_score} /></td>
                <td className="py-2.5 pr-3">
                  <span className="font-mono" style={{ color: r.ks_pvalue < 0.05 ? '#f87171' : r.ks_pvalue < 0.1 ? '#fbbf24' : '#64748b' }}>
                    {r.ks_pvalue.toFixed(3)}
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <span className="font-mono" style={{ color: isNeg ? '#f87171' : '#34d399' }}>
                    {isNeg ? '' : '+'}{meanDelta}%
                  </span>
                </td>
                <td className="py-2.5">
                  <span className="px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wider"
                    style={{ background: s.bg, color: s.text, fontSize: 10 }}>{s.label}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
