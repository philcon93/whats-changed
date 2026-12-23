import { useState } from 'react'
import { analyticsOn, track, trackOnce } from './analytics/track'
import { newsletterUrl } from './config'

const answers = [
  { id: 'yes', label: 'Yes, all of it' },
  { id: 'some', label: 'Some of it' },
  { id: 'no', label: 'No' },
] as const

/** Only shown when the answer can be recorded. */
function KnewBefore() {
  const [answered, setAnswered] = useState(false)
  if (!analyticsOn) return null
  return (
    <div className="question" role="group" aria-labelledby="knew-heading">
      <h2 id="knew-heading">Did you know about these changes before today?</h2>
      <div aria-live="polite">
        {answered ? (
          <p>Thanks. Your answer was sent anonymously, without your income or results.</p>
        ) : (
          <div className="buttons">
            {answers.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  trackOnce({ name: 'knew_before_answered', answer: id })
                  setAnswered(true)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Share() {
  const [message, setMessage] = useState('')

  async function share() {
    track({ name: 'share_clicked' })
    // Built from scratch so the link never carries anything about this visit.
    const url = `${location.origin}${location.pathname}?utm_source=share`
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'What’s changed for me?',
          text: 'See how changes to tax and medicine prices affect you.',
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
        setMessage('Link copied.')
      }
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      if ((error as Error).name === 'AbortError') return
      setMessage(`Copy this link to share it: ${url}`)
    }
  }

  return (
    <div>
      <h2>Know someone this affects?</h2>
      <p>The link doesn’t include your answers or results.</p>
      <button type="button" className="primary" onClick={share}>
        Share the calculator
      </button>
      <p aria-live="polite">{message}</p>
    </div>
  )
}

function Newsletter() {
  if (!newsletterUrl) return null
  return (
    <div>
      <h2>Hear when something changes</h2>
      <p>Get an email when a policy changes what you pay. Unsubscribe whenever you like.</p>
      <a
        className="primary"
        href={newsletterUrl}
        target="_blank"
        rel="noreferrer"
        onClick={() => track({ name: 'newsletter_clicked' })}
      >
        Sign up for emails
      </a>
    </div>
  )
}

export function Engage() {
  return (
    <section className="engage" aria-label="Respond and share">
      <KnewBefore />
      <div className="pair">
        <Share />
        <Newsletter />
      </div>
    </section>
  )
}

export function About() {
  return (
    <section aria-labelledby="about-heading">
      <h2 id="about-heading">Who made this</h2>
      <p>
        I am not affiliated with, paid for or approved by the Labor Party. Losses are shown the same way as gains, and you can{' '}
        <a href="https://github.com/philcon93/whats-changed" target="_blank" rel="noreferrer">
          check the code and figures
        </a>
        .
      </p>
      <h3>Your privacy</h3>
      <p>
        Your income, scripts, concession card status and results never leave your browser.{' '}
        {analyticsOn
          ? 'The site uses PostHog to count anonymous actions: visits, completed calculations, sources opened, shares, newsletter clicks and answers to the question above. It also records which site you came from. It sets no cookies, and it turns off if your browser asks sites not to track you.'
          : 'This site is not collecting any analytics from you.'}
      </p>
    </section>
  )
}
