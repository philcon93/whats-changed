/** Optional services. Each one stays off until its value is set in `.env.local`. */
const env = import.meta.env

export const posthog = env.VITE_POSTHOG_KEY
  ? {
      key: env.VITE_POSTHOG_KEY as string,
      host: (env.VITE_POSTHOG_HOST as string) || 'https://eu.i.posthog.com',
    }
  : null

/** The sign-up page hosted by the newsletter provider. */
export const newsletterUrl = (env.VITE_NEWSLETTER_URL as string) || null
