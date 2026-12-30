'use client'

import React, { useState } from 'react'

export function ContactForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    setErrorMsg('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      })
      const data = await res.json()
      if (!res.ok || !data?.ok) {
        setStatus('error')
        setErrorMsg(data?.error || 'Could not send feedback right now.')
        return
      }
      setStatus('sent')
      setName('')
      setEmail('')
      setMessage('')
    } catch {
      setStatus('error')
      setErrorMsg('Network error. Please try again.')
    }
  }

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '11px 14px',
    borderRadius: '14px',
    border: '1.5px solid rgba(148, 163, 184, 0.5)',
    background: 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(241,245,249,0.82) 100%)',
    boxShadow: 'inset 0 2px 5px rgba(15, 23, 42, 0.05), 0 1px 0 rgba(255,255,255,0.96)',
    color: '#0f172a',
    fontFamily: 'var(--font-cyber), "Rambla", sans-serif',
    fontSize: '14.5px',
    outline: 'none',
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#334155' }}>Name</span>
          <input type="text" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" style={fieldStyle} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#334155' }}>Email</span>
          <input type="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={fieldStyle} />
        </label>
      </div>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ fontSize: '12.5px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#334155' }}>Inbox / Message</span>
        <textarea required rows={4} maxLength={3000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your feedback, data source tip, or regional suggestion..." style={{ ...fieldStyle, resize: 'vertical', minHeight: '115px' }} />
      </label>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', paddingTop: '4px' }}>
        <span style={{ fontSize: '12.5px', color: '#475569' }}>Zero storage — your email is never saved to any database.</span>
        <button type="submit" disabled={status === 'sending'} style={{ padding: '10px 24px', borderRadius: '999px', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', boxShadow: '0 8px 20px rgba(2,132,199,0.36), 0 3px 0 rgba(3,105,161,0.45), inset 0 2px 1px rgba(255,255,255,0.68)', color: '#ffffff', fontFamily: 'var(--font-cyber), "Rambla", sans-serif', fontSize: '14px', fontWeight: 700, cursor: status === 'sending' ? 'wait' : 'pointer' }}>
          {status === 'sending' ? 'Sending...' : 'Send Feedback'}
        </button>
      </div>
      {status === 'sent' && (
        <div role="status" style={{ padding: '12px 16px', borderRadius: '14px', background: 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(209,250,229,0.92) 100%)', border: '1.5px solid #10b981', color: '#065f46', fontSize: '14px', fontWeight: 700 }}>
          Thank you! Your feedback has been delivered directly to TrueNorthRadar.
        </div>
      )}
      {status === 'error' && (
        <div role="alert" style={{ padding: '12px 16px', borderRadius: '14px', background: 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(254,226,226,0.92) 100%)', border: '1.5px solid #ef4444', color: '#991b1b', fontSize: '14px', fontWeight: 700 }}>
          {errorMsg}
        </div>
      )}
    </form>
  )
}
