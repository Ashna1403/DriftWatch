// hooks/useDriftData.js
// SWR (stale-while-revalidate) — why not useEffect + fetch?
// SWR gives us: caching, dedup, auto-revalidation, loading/error states.
// refreshInterval: poll every 30s — simple and sufficient.
// Production upgrade: replace with WebSocket for push-based updates.

import useSWR from 'swr'

const BASE = '/api/v1'

const fetcher = (url) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return r.json()
  })

export function useModelSummaries() {
  return useSWR(`${BASE}/models/summary`, fetcher, { refreshInterval: 30000 })
}

export function useMetrics(modelId, days = 30) {
  return useSWR(modelId ? `${BASE}/metrics/${modelId}?days=${days}` : null, fetcher, {
    refreshInterval: 30000,
  })
}

export function useDrift(modelId, windowDays = 7) {
  return useSWR(
    modelId ? `${BASE}/drift/${modelId}?window_days=${windowDays}` : null,
    fetcher,
    { refreshInterval: 30000 }
  )
}

export function useDriftHistory(modelId, feature, days = 30) {
  return useSWR(
    modelId && feature
      ? `${BASE}/drift/${modelId}/history?feature=${feature}&days=${days}`
      : null,
    fetcher,
    { refreshInterval: 60000 }
  )
}

export function useAlerts(modelId = null) {
  const url = modelId
    ? `${BASE}/alerts?model_id=${modelId}&limit=20`
    : `${BASE}/alerts?limit=20`
  return useSWR(url, fetcher, { refreshInterval: 15000 })
}

export function useROC(modelId) {
  return useSWR(modelId ? `${BASE}/roc-curve/${modelId}` : null, fetcher)
}
