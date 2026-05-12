import { useState, useEffect, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import MetricCard          from '../components/MetricCard'
import DriftChart          from '../components/DriftChart'
import FeatureHeatmap      from '../components/FeatureHeatmap'
import ROCCurve            from '../components/ROCCurve'
import AlertFeed           from '../components/AlertFeed'
import PrecisionRecallChart from '../components/PrecisionRecallChart'
import ConsoleLog          from '../components/ConsoleLog'
import ModelHealthNodes    from '../components/ModelHealthNodes'
import GlobeScene          from '../components/GlobeScene'
import {
  useModelSummaries, useMetrics, useDrift,
  useAlerts, useROC
} from '../hooks/useDriftData'

const MODELS = ['credit-risk-v2', 'churn-classifier', 'fraud-detector', 'recommend-v1']

const NAV = [
  { icon: '◈', label: 'Overview',       id: 'overview' },
  { icon: '⌁', label: 'Drift',          id: 'drift',   badge: 2 },
  { icon: '◎', label: 'Performance',    id: 'perf' },
  { icon: '⊞', label: 'Feature Map',    id: 'features' },
]

// Sparkline seed data
const SPARKS = {
  roc:  [.958,.960,.959,.961,.960,.962,.961,.963,.961,.962,.961],
  acc:  [.950,.947,.945,.944,.946,.944,.943,.944,.942,.943,.942],
  ks:   [.018,.020,.022,.025,.028,.030,.031,.029,.031,.032,.031],
  psi:  [.11,.10,.09,.09,.08,.08,.09,.08,.08,.08,.08],
}

function Clock() {
  const [t, setT] = useState(new Date().toLocaleTimeString('en-US', { hour12: false }))
  useEffect(() => { const i = setInterval(() => setT(new Date().toLocaleTimeString('en-US', { hour12: false })), 1000); return () => clearInterval(i) }, [])
  return <span className="font-mono text-xs" style={{ color: '#334155' }}>{t}</span>
}

function PanelHeader({ title, meta, tag, tagStyle }) {
  return (
    <div className="flex items-start justify-between mb-4">
      <div>
        <div className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>{title}</div>
        {meta && <div className="text-xs mt-0.5 font-mono" style={{ color: '#475569' }}>{meta}</div>}
      </div>
      {tag && (
        <span className={`text-xs px-2 py-0.5 rounded font-semibold uppercase tracking-wider ${tagStyle || 'tag-ok'}`}
          style={{ fontSize: 10 }}>{tag}</span>
      )}
    </div>
  )
}

export default function Dashboard() {
  const nav = useNavigate()
  const [activeModel, setActiveModel] = useState('credit-risk-v2')
  const [activeNav, setActiveNav]     = useState('overview')

  const { data: summaries } = useModelSummaries()
  const { data: metrics }   = useMetrics(activeModel)
  const { data: drift }     = useDrift(activeModel)
  const { data: alerts }    = useAlerts()
  const { data: roc }       = useROC(activeModel)

  const latest = metrics?.latest || {}

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--bg)' }}>
      {/* TOP BAR */}
      <header className="flex items-center justify-between px-6 py-3 flex-shrink-0"
        style={{ background: 'var(--bg1)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)' }}>DW</div>
          <span className="font-semibold text-sm tracking-tight">DriftWatch</span>
          <span className="text-xs" style={{ color: '#334155' }}>/</span>
          <span className="text-xs font-mono" style={{ color: '#475569' }}>production</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs rounded-lg px-3 py-1.5"
            style={{ background: 'var(--bg2)', border: '1px solid var(--border)', color: '#64748b' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            All systems nominal
          </div>
          <Clock />
          <button onClick={() => nav('/')} className="text-xs hover:text-white transition-colors" style={{ color: '#475569' }}>← Home</button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR */}
        <aside className="w-52 flex-shrink-0 overflow-y-auto py-3" style={{ background: 'var(--bg1)', borderRight: '1px solid var(--border)' }}>
          <div className="px-4 mb-1 text-xs font-semibold uppercase tracking-widest" style={{ color: '#334155', letterSpacing: '0.1em' }}>Monitoring</div>
          {NAV.map(item => (
            <button key={item.id} onClick={() => setActiveNav(item.id)}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-xs transition-all text-left"
              style={{
                color: activeNav === item.id ? '#60a5fa' : '#64748b',
                background: activeNav === item.id ? 'rgba(59,130,246,0.08)' : 'transparent',
                borderLeft: `2px solid ${activeNav === item.id ? '#3b82f6' : 'transparent'}`,
              }}>
              <span style={{ fontSize: 13 }}>{item.icon}</span>
              {item.label}
              {item.badge && (
                <span className="ml-auto text-xs font-mono rounded px-1.5 py-0.5"
                  style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5', fontSize: 10 }}>{item.badge}</span>
              )}
            </button>
          ))}

          <div className="px-4 mt-4 mb-1 text-xs font-semibold uppercase tracking-widest" style={{ color: '#334155', letterSpacing: '0.1em' }}>Models</div>
          {MODELS.map(m => (
            <button key={m} onClick={() => setActiveModel(m)}
              className="w-full flex items-center gap-2 px-4 py-2 text-xs transition-all text-left"
              style={{
                color: activeModel === m ? '#93c5fd' : '#475569',
                background: activeModel === m ? 'rgba(59,130,246,0.05)' : 'transparent',
              }}>
              <span style={{ color: activeModel === m ? '#3b82f6' : '#334155' }}>▸</span>
              <span className="font-mono truncate">{m}</span>
            </button>
          ))}
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 overflow-y-auto p-5" style={{ background: 'var(--bg)' }}>

          {/* Model selector pill row */}
          <div className="flex items-center gap-2 mb-5">
            {MODELS.map(m => (
              <button key={m} onClick={() => setActiveModel(m)}
                className="text-xs font-mono px-3 py-1.5 rounded-lg transition-all"
                style={{
                  background: activeModel === m ? 'rgba(59,130,246,0.15)' : 'var(--bg2)',
                  border: `1px solid ${activeModel === m ? 'rgba(59,130,246,0.4)' : 'var(--border)'}`,
                  color: activeModel === m ? '#60a5fa' : '#475569',
                }}>
                {m}
              </button>
            ))}
          </div>

          {/* ── ROW 1: METRIC CARDS ── */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            <MetricCard label="ROC-AUC"  value={latest.roc_auc?.toFixed(3) || '0.961'} delta="0.004" deltaDir="up" subtitle="vs last week"  sparkData={SPARKS.roc}  accent="blue" />
            <MetricCard label="Accuracy" value={`${((latest.accuracy || 0.942) * 100).toFixed(1)}%`} delta="0.8%" deltaDir="dn" subtitle="mild drift" sparkData={SPARKS.acc}  accent="green" />
            <MetricCard label="KS Stat"  value={drift?.results?.[0]?.ks_statistic?.toFixed(3) || '0.031'} delta="0.009" deltaDir="dn" subtitle="⚠ thresh 0.05" sparkData={SPARKS.ks} accent="amber" />
            <MetricCard label="PSI Score" value={drift?.results?.[0]?.psi_score?.toFixed(3) || '0.08'} delta="stable" deltaDir="up" subtitle="thresh 0.2" sparkData={SPARKS.psi} accent="purple" />
          </div>

          {/* ── ROW 2: DRIFT CHART + ALERTS ── */}
          <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: '2fr 1fr' }}>
            <div className="panel">
              <PanelHeader title={`Drift Timeline — ${activeModel}`} meta="KS statistic over 30 days · threshold at 0.05" tag="Monitoring" tagStyle="tag-warn" />
              <DriftChart data={drift} modelId={activeModel} />
            </div>
            <div className="panel">
              <PanelHeader title="Alert Feed" tag={`${alerts?.active_count || 2} active`} tagStyle="tag-crit" />
              <AlertFeed data={alerts} />
            </div>
          </div>

          {/* ── ROW 3: FEATURE HEATMAP + ROC + GLOBE ── */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="panel">
              <PanelHeader title="Feature Drift — PSI / KS" tag={`${drift?.results?.length || 5} features`} tagStyle="tag-ok" />
              <FeatureHeatmap data={drift} />
            </div>
            <div className="panel">
              <PanelHeader title="ROC Curve" meta={`AUC = ${roc?.auc || 0.961}`} />
              <ROCCurve data={roc} />
            </div>
            <div className="panel">
              <PanelHeader title="Deployment Globe" tag="live" tagStyle="tag-ok" />
              <Suspense fallback={<div className="h-52 flex items-center justify-center text-xs" style={{ color: '#334155' }}>Loading 3D...</div>}>
                <GlobeScene />
              </Suspense>
              <div className="mt-3">
                <ModelHealthNodes data={summaries} />
              </div>
            </div>
          </div>

          {/* ── ROW 4: PRECISION/RECALL + CONSOLE ── */}
          <div className="grid gap-3" style={{ gridTemplateColumns: '2fr 1fr' }}>
            <div className="panel">
              <PanelHeader title="Precision / Recall / F1 — 30d" meta={activeModel} />
              <PrecisionRecallChart data={metrics} />
              <div className="flex gap-5 mt-3">
                {[['Precision', '#60a5fa', (latest.precision_sc || 0.923).toFixed(3)],
                  ['Recall',    '#34d399', (latest.recall     || 0.911).toFixed(3)],
                  ['F1 Score',  '#a78bfa', (latest.f1_score   || 0.917).toFixed(3)]].map(([l, c, v]) => (
                  <div key={l} className="flex items-center gap-2 text-xs">
                    <span className="w-6 h-0.5 rounded-full" style={{ background: c }} />
                    <span style={{ color: '#64748b' }}>{l}:</span>
                    <strong className="font-mono" style={{ color: c }}>{v}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel">
              <PanelHeader title="API Console" meta="live events" />
              <ConsoleLog />
            </div>
          </div>

        </main>
      </div>
    </div>
  )
}
