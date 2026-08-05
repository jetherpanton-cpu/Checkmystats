import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import '../styles/auth.css'

export default function SignIn() {
  const { session, signIn } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (session) navigate('/app', { replace: true })
  }, [session, navigate])

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!name.trim() && !email.trim()) {
      setError('Enter a name or an email to continue.')
      return
    }
    signIn({ name, email })
    navigate('/app', { replace: true })
  }

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon" />
          <span className="auth-logo-text">CheckMyStats</span>
        </div>

        <p className="auth-intro">
          Your progress is saved in this browser only — no account, no password,
          nothing sent anywhere. Use the same email to pick up where you left off.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label className="auth-label" htmlFor="profile-name">Name</label>
            <input
              id="profile-name"
              className="auth-input"
              type="text"
              placeholder="Ada Lovelace"
              value={name}
              onChange={e => setName(e.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="profile-email">
              Email <span className="auth-optional">(optional)</span>
            </label>
            <input
              id="profile-email"
              className="auth-input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button className="auth-btn-primary" type="submit">
            Start mapping
          </button>
        </form>
      </div>
    </div>
  )
}
