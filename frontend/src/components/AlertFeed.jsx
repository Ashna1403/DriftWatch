// AlertFeed.jsx

const SEVERITY_STYLES = {
  critical: { bg: 'rgba(239,68,68,0.12)',  icon: '!', color: '#f87171' },
  warn:     { bg: 'rgba(245,158,11,0.12)', icon: '⚠', color: '#fbbf24' },
  info:     { bg: 'rgba(59,130,246,0.12)', icon: 'i', color: '#60a5fa' },
}

// Resolved = green check
function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = (Date.now() - new Date(dateStr)) / 1000
  if (diff < 60) return `${Math.floor(diff)}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

const SYNTHETIC_ALERTS = [
  { id: 1, severity: 'warn',     model_id: 'credit-risk-v2',   feature_name: 'income_log',   message: 'PSI=0.114 above warn threshold (0.10). Monitor distribution.', created_at: new Date(Date.now() - 120000).toISOString(), resolved_at: null },
  { id: 2, severity: 'critical', model_id: 'churn-classifier', feature_name: 'payment_hist', message: 'PSI=0.241 and KS p=0.002. Significant drift detected — retrain advised.', created_at: new Date(Date.now() - 1100000).toISOString(), resolved_at: null },
  { id: 3, severity: 'info',     model_id: 'fraud-detector',   feature_name: null,           message: 'PSI recovered below threshold after data pipeline fix.', created_at: new Date(Date.now() - 7200000).toISOString(), resolved_at: new Date().toISOString() },
  { id: 4, severity: 'info',     model_id: 'recommend-v1',     feature_name: null,           message: 'Scheduled drift check completed. All features stable.', created_at: new Date(Date.now() - 21600000).toISOString(), resolved_at: new Date().toISOString() },
]

export default function AlertFeed({ data }) {
  const alerts = data?.alerts?.length ? data.alerts : SYNTHETIC_ALERTS

  return (
    <div className="space-y-0">
      {alerts.map((a) => {
        const resolved = !!a.resolved_at
        const s = resolved
          ? { bg: 'rgba(16,185,129,0.1)', icon: '✓', color: '#34d399' }
          : SEVERITY_STYLES[a.severity] || SEVERITY_STYLES.info

        return (
          <div key={a.id} className="flex gap-3 py-3 transition-colors hover:bg-white/[0.015]"
            style={{ borderBottom: '1px solid rgba(82,162,255,0.05)' }}>
            <div className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
              style={{ background: s.bg, color: s.color }}>{s.icon}</div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium mb-0.5 leading-snug" style={{ color: '#cbd5e1' }}>
                {a.feature_name && (
                  <span className="font-mono mr-1" style={{ color: '#93c5fd' }}>{a.feature_name}</span>
                )}
                {a.message}
              </div>
              <div className="flex items-center gap-2 text-xs" style={{ color: '#475569' }}>
                <span className="font-mono">{a.model_id}</span>
                <span>·</span>
                <span>{timeAgo(a.created_at)}</span>
                {resolved && <span className="text-xs" style={{ color: '#34d399' }}>resolved</span>}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
