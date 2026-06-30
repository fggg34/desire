'use client'

import { useEffect, useState } from 'react'
import { Playfair_Display, Poppins } from 'next/font/google'
import './coming-soon.css'

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
})

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-poppins',
})

const LAUNCH_DATE = new Date(2026, 3, 12, 23, 59).getTime()

const HEART_PATH =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'

function pad(n: number) {
  return n.toString().padStart(2, '0')
}

export function ComingSoonPage({ subscribed = false }: { subscribed?: boolean }) {
  const [countdown, setCountdown] = useState({ days: '00', hours: '00', minutes: '00', seconds: '00' })
  const [ended, setEnded] = useState(false)
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [subscribedState, setSubscribedState] = useState(subscribed)

  useEffect(() => {
    const updateTimer = () => {
      const distance = LAUNCH_DATE - Date.now()
      if (distance < 0) {
        setEnded(true)
        return
      }
      setCountdown({
        days: pad(Math.floor(distance / (1000 * 60 * 60 * 24))),
        hours: pad(Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))),
        minutes: pad(Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))),
        seconds: pad(Math.floor((distance % (1000 * 60)) / 1000)),
      })
    }

    updateTimer()
    const id = setInterval(updateTimer, 1000)
    return () => clearInterval(id)
  }, [])

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault()
    if (subscribedState || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'coming-soon' }),
      })
      if (res.ok) {
        setSubscribedState(true)
        setEmail('')
        window.history.replaceState({}, '', '/?status=success')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={`coming-soon ${playfair.variable} ${poppins.variable}`}>
      <svg style={{ width: 0, height: 0, position: 'absolute' }} aria-hidden="true" focusable="false">
        <linearGradient id="flame-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#cc002c" />
          <stop offset="100%" stopColor="#ff4500" />
        </linearGradient>
      </svg>

      <div className="ambient-glow" />

      <div className="hearts-container">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <svg key={n} className={`pulse-heart heart-${n}`} viewBox="0 0 24 24">
            <path d={HEART_PATH} />
          </svg>
        ))}
      </div>

      <main className="container">
        <header className="fade-in delay-1">
          <svg className="passion-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d={HEART_PATH} />
          </svg>
          <h1 className="logo">Desire</h1>
        </header>

        <section className="content fade-in delay-2">
          <h2 className="headline">Something irresistible is coming soon.</h2>
          <p className="subheadline">
            Desire is preparing a new destination for passion, intimacy, and pleasure. Stay tuned.
          </p>
        </section>

        <section className="countdown fade-in delay-3">
          {ended ? (
            <h2 className="countdown-ended">The wait is over.</h2>
          ) : (
            <>
              <div className="time-box">
                <span>{countdown.days}</span>
                <span className="label">Days</span>
              </div>
              <div className="time-box">
                <span>{countdown.hours}</span>
                <span className="label">Hours</span>
              </div>
              <div className="time-box">
                <span>{countdown.minutes}</span>
                <span className="label">Minutes</span>
              </div>
              <div className="time-box">
                <span>{countdown.seconds}</span>
                <span className="label">Seconds</span>
              </div>
            </>
          )}
        </section>

        <section className="newsletter fade-in delay-4">
          <p>Be the first to experience Desire.</p>
          <form className="subscribe-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              name="email"
              placeholder="Enter your email address"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={subscribedState}
            />
            <button
              type="submit"
              disabled={subscribedState || submitting}
              className={subscribedState ? 'subscribed' : undefined}
            >
              {subscribedState ? 'Subscribed!' : submitting ? 'Sending…' : 'Notify Me'}
            </button>
          </form>
        </section>

        <footer className="fade-in delay-5">
          <p>
            For partnerships and inquiries:{' '}
            <a href="mailto:sales@desire.al" className="contact-link">
              sales@desire.al
            </a>
          </p>
          <div className="social-icons">
            <a href="#" aria-label="Instagram">
              <svg viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </a>
            <a href="#" aria-label="X (Twitter)">
              <svg viewBox="0 0 24 24">
                <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
              </svg>
            </a>
          </div>
        </footer>
      </main>
    </div>
  )
}
