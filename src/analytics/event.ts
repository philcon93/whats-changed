/**
 * Every event the site can send. Income, scripts, concession card status and
 * results must never be added here: the page promises they stay in the browser.
 */
export type AnalyticsEvent =
  | { name: 'page_opened' }
  | { name: 'calculation_completed' }
  | { name: 'source_opened'; source: string }
  | { name: 'share_clicked' }
  | { name: 'newsletter_clicked' }
  | { name: 'knew_before_answered'; answer: 'yes' | 'some' | 'no' }

export type Visit = { id: string; referrer: string; search: string }

/** The site someone came from, without the page or search they were on. */
export function cameFrom({ referrer, search }: Pick<Visit, 'referrer' | 'search'>): string {
  const tag = new URLSearchParams(search).get('utm_source')
  if (tag && /^[\w.-]{1,40}$/.test(tag)) return tag.toLowerCase()
  try {
    return new URL(referrer).hostname.replace(/^www\./, '')
  } catch {
    return 'direct'
  }
}

/** The exact body sent to PostHog. */
export function toPayload(key: string, visit: Visit, event: AnalyticsEvent) {
  const { name, ...properties } = event
  return {
    api_key: key,
    event: name,
    distinct_id: visit.id,
    properties: {
      ...properties,
      came_from: cameFrom(visit),
      // Anonymous: no profile and no location lookup.
      $process_person_profile: false,
      $geoip_disable: true,
    },
  }
}
