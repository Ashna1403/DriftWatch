// ModelHealthNodes.jsx — compact health bar per model

const MODELS = [
  { id: 'credit-risk-v2',  health: 94, color: 'linear-gradient(90deg,#10b981,#06b6d4)', status: 'ok'   },
  { id: 'churn-classifier',health: 76, color: 'linear-gradient(90deg,#f59e0b,#ef4444)', status: 'warn' },
  { id: 'fraud-detector',  health: 88, color: 'linear-gradient(90deg,#10b981,#06b6d4)', status: 'ok'   },
  { id: 'recommend-v1',    health: 91, color: 'linear-gradient(90deg,#8b5cf6,#3b82f6)', status: 'ok'   },
]

export default function ModelHealthNodes({ data }) {
  const models = data?.models?.length
    ? data.models.map(m => ({
        id: m.model_id,
        health: m.health_score,
        color: m.health_score > 85 ? 'linear-gradient(90deg,#10b981,#06b6d4)' : 'linear-gradient(90deg,#f59e0b,#ef4444)',
        status: m.health_score > 85 ? 'ok' : 'warn',
      }))
    : MODELS

  return (
    <div className="space-y-3">
      {models.map((m) => (
        <div key={m.id} className="flex items-center gap-3">
          <span className="font-mono text-xs w-24 truncate flex-shrink-0" style={{ color: '#64748b', fontSize: 10 }}>
            {m.id}
          </span>
          <div className="flex-1 h-1.5 rounded-full" style={{ background: 'var(--bg3)' }}>
            <div className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${m.health}%`, background: m.color }} />
          </div>
          <span className="font-mono text-xs w-8 text-right flex-shrink-0"
            style={{ color: m.health > 85 ? '#34d399' : '#fbbf24' }}>
            {m.health}%
          </span>
        </div>
      ))}
    </div>
  )
}
