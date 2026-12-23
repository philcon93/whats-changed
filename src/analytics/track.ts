import { posthog } from '../config'
import { toPayload, type AnalyticsEvent, type Visit } from './event'

// Kept in memory only, so a reload counts as a new visit and nothing is stored.
const visit: Visit = {
  id: crypto.randomUUID(),
  referrer: document.referrer,
  search: location.search,
}

const optedOut =
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true ||
  navigator.doNotTrack === '1'

export const analyticsOn = posthog !== null && !optedOut

const sentOnce = new Set<string>()

export function track(event: AnalyticsEvent) {
  if (!posthog || !analyticsOn) return
  fetch(`${posthog.host}/i/v0/e/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toPayload(posthog.key, visit, event)),
    credentials: 'omit',
    keepalive: true,
  }).catch(() => {
    // Ad blockers often stop this. It must never affect the page.
  })
}

/** Sends an event at most once per visit. */
export function trackOnce(event: AnalyticsEvent) {
  if (sentOnce.has(event.name)) return
  sentOnce.add(event.name)
  track(event)
}
