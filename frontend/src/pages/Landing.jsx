import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

// Particle canvas background
function ParticleCanvas() {
  const ref = useRef()
  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    let W, H, pts = [], raf

    function init() {
      W = c.width = c.offsetWidth
      H = c.height = c.offsetHeight
      const n = Math.floor((W * H) / 13000)
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
        r: Math.random() * 1.4 + .4
      }))
    }

    function draw() {
      ctx.clearRect(0, 0, W, H)
      // grid
      ctx.strokeStyle = 'rgba(59,130,246,0.04)'
      ctx.lineWidth = .5
      for (let x = 0; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
      for (let y = 0; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
      // connections + dots
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y
          const d = Math.hypot(dx, dy)
          if (d < 130) {
            ctx.beginPath()
            ctx.strokeStyle = `rgba(59,130,246,${(1 - d / 130) * .13})`
            ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke()
          }
        }
        const p = pts[i]
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(99,102,241,0.55)'; ctx.fill()
        p.x += p.vx; p.y += p.vy
        if (p.x < 0 || p.x > W) p.vx *= -1
        if (p.y < 0 || p.y > H) p.vy *= -1
      }
      raf = requestAnimationFrame(draw)
    }

    init(); draw()
    window.addEventListener('resize', init)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', init) }
  }, [])

  return <canvas ref={ref} className="absolute inset-0 w-full h-full" />
}

const FEATURES = [
  { icon: '⌁', title: 'KS-Test Drift Detection', desc: 'Non-parametric statistical testing on live feature distributions. Catches distributional shift without assuming Gaussian data.' },
  { icon: '◈', title: 'PSI Monitoring', desc: 'Population Stability Index — the banking-grade standard for measuring how much a distribution has shifted from baseline.' },
  { icon: '◎', title: 'Performance Metrics', desc: 'Real-time accuracy, precision, recall, F1, and ROC-AUC tracking with 30-day history and trend indicators.' },
  { icon: '⚡', title: 'Instant Alerts', desc: 'Threshold-based alerting triggers the moment KS p-value or PSI breach configured limits. No polling delay.' },
  { icon: '⊞', title: 'Feature Heatmaps', desc: 'Per-feature drift severity heatmap across all models. Drill into any feature\'s distribution shift over time.' },
  { icon: '🌐', title: '3D Observability Globe', desc: 'Animated deployment health globe — model nodes, inference volumes, and geographic distribution visualized in 3D.' },
]

const STATS = [
  { val: '4', label: 'Models Tracked' },
  { val: '2', label: 'Drift Methods' },
  { val: '<50ms', label: 'Query Latency' },
  { val: '30d', label: 'History Window' },
]

export default function Landing() {
  const nav = useNavigate()

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden" style={{ background: 'var(--bg)' }}>
      <ParticleCanvas />

      {/* NAV */}
      <nav className="relative z-10 flex items-center justify-between px-10 py-5 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)' }}>DW</div>
          <span className="font-semibold text-sm tracking-tight">DriftWatch</span>
          <span className="text-xs px-2 py-0.5 rounded-full border font-mono" style={{ borderColor: 'var(--border2)', color: 'var(--accent2)' }}>v1.0</span>
        </div>
        <div className="flex items-center gap-8">
          <div className="hidden md:flex gap-7 text-sm" style={{ color: '#94a3b8' }}>
            {['Architecture', 'API Docs', 'GitHub'].map(l => (
              <span key={l} className="cursor-pointer hover:text-white transition-colors">{l}</span>
            ))}
          </div>
          <button onClick={() => nav('/dashboard')}
            className="text-sm font-medium px-4 py-2 rounded-lg transition-all hover:-translate-y-px"
            style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', color: 'var(--accent2)' }}>
            Open Dashboard →
          </button>
        </div>
      </nav>

      {/* HERO */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 pt-24 pb-16 flex-1">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium mb-8 fade-up"
          style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', color: 'var(--accent2)', letterSpacing: '0.07em' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          ML OBSERVABILITY PLATFORM
        </div>

        {/* Headline */}
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-none mb-5 max-w-3xl fade-up" style={{ animationDelay: '80ms' }}>
          Monitor model drift<br />
          <span style={{ background: 'linear-gradient(135deg,#60a5fa,#a78bfa,#34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            before it costs you.
          </span>
        </h1>

        <p className="text-base max-w-xl mb-10 leading-relaxed fade-up" style={{ color: '#94a3b8', animationDelay: '150ms' }}>
          Real-time drift detection using KS-test and PSI. Performance degradation alerts. Interactive monitoring for production ML models. Built to be understood, defended, and shipped.
        </p>

        <div className="flex gap-3 mb-16 fade-up" style={{ animationDelay: '200ms' }}>
          <button onClick={() => nav('/dashboard')}
            className="px-7 py-3 rounded-lg text-sm font-semibold text-white transition-all hover:-translate-y-0.5"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#6366f1)', boxShadow: '0 4px 20px rgba(59,130,246,0.3)' }}>
            Launch Dashboard
          </button>
          <button className="px-7 py-3 rounded-lg text-sm transition-all hover:border-blue-400"
            style={{ border: '1px solid var(--border2)', color: '#e2e8f0' }}>
            View on GitHub ↗
          </button>
        </div>

        {/* Stats strip */}
        <div className="flex rounded-xl overflow-hidden mb-20 fade-up" style={{ border: '1px solid var(--border)', animationDelay: '260ms' }}>
          {STATS.map((s, i) => (
            <div key={i} className="px-8 py-4 text-center" style={{ background: 'var(--bg2)', borderRight: i < STATS.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <div className="text-xl font-bold tracking-tight" style={{ color: 'var(--accent2)' }}>{s.val}</div>
              <div className="text-xs mt-1 uppercase tracking-widest" style={{ color: '#475569' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl w-full">
          {FEATURES.map((f, i) => (
            <div key={i} className="text-left p-5 rounded-xl transition-all hover:-translate-y-0.5 hover:border-blue-500/30 fade-up"
              style={{ background: 'var(--bg2)', border: '1px solid var(--border)', animationDelay: `${300 + i * 60}ms` }}>
              <div className="text-xl mb-3">{f.icon}</div>
              <div className="text-sm font-semibold mb-1.5">{f.title}</div>
              <div className="text-xs leading-relaxed" style={{ color: '#64748b' }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 text-center py-6 text-xs border-t" style={{ borderColor: 'var(--border)', color: '#334155' }}>
        DriftWatch · Built with FastAPI, React, PostgreSQL · ML Internship Project
      </footer>
    </div>
  )
}
