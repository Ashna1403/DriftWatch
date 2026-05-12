import { useEffect, useRef } from 'react'

export default function ROCCurve({ data }) {
  const ref = useRef()

  useEffect(() => {
    const c = ref.current; if (!c) return
    const ctx = c.getContext('2d')
    c.width = c.offsetWidth * 2; c.height = c.offsetHeight * 2; ctx.scale(2, 2)
    const w = c.offsetWidth, h = c.offsetHeight
    const pad = 28
    ctx.clearRect(0, 0, w, h)

    // Axes
    ctx.strokeStyle = 'rgba(82,162,255,0.15)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(pad, pad); ctx.lineTo(pad, h - pad); ctx.lineTo(w - pad, h - pad); ctx.stroke()

    // Diagonal (random classifier)
    ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(100,116,139,0.3)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(pad, h - pad); ctx.lineTo(w - pad, pad); ctx.stroke(); ctx.setLineDash([])

    // ROC curve
    const pts = data?.points || [
      {fpr:0,tpr:0},{fpr:.02,tpr:.18},{fpr:.05,tpr:.42},{fpr:.09,tpr:.65},
      {fpr:.14,tpr:.80},{fpr:.20,tpr:.88},{fpr:.30,tpr:.93},{fpr:.45,tpr:.96},
      {fpr:.65,tpr:.98},{fpr:.85,tpr:.99},{fpr:1,tpr:1}
    ]
    const auc = data?.auc || 0.961

    const px = (fpr) => pad + fpr * (w - 2 * pad)
    const py = (tpr) => (h - pad) - tpr * (h - 2 * pad)

    const grad = ctx.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, 'rgba(59,130,246,0.25)'); grad.addColorStop(1, 'rgba(139,92,246,0.1)')

    ctx.beginPath()
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(px(p.fpr), py(p.tpr)) : ctx.lineTo(px(p.fpr), py(p.tpr)))
    ctx.lineTo(w - pad, h - pad); ctx.lineTo(pad, h - pad); ctx.closePath()
    ctx.fillStyle = grad; ctx.fill()

    ctx.beginPath()
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(px(p.fpr), py(p.tpr)) : ctx.lineTo(px(p.fpr), py(p.tpr)))
    ctx.strokeStyle = '#6366f1'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke()

    // AUC label
    ctx.fillStyle = 'rgba(139,92,246,0.9)'; ctx.font = '500 10px JetBrains Mono, monospace'
    ctx.fillText(`AUC = ${auc}`, pad + 6, pad + 14)

    // Axis labels
    ctx.fillStyle = '#475569'; ctx.font = '9px JetBrains Mono, monospace'
    ctx.fillText('FPR', w - pad - 16, h - 6)
    ctx.save(); ctx.translate(10, h / 2 + 10); ctx.rotate(-Math.PI / 2)
    ctx.fillText('TPR', 0, 0); ctx.restore()
  }, [data])

  return <canvas ref={ref} className="w-full h-40" />
}
