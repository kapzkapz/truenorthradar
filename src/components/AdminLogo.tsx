'use client'

import React from 'react'

export function AdminLogo() {
  return (
    <a
      href="/"
      title="Return to TrueNorthRadar Live Map"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        padding: '16px 28px',
        backgroundColor: '#090d16',
        backgroundImage: 'linear-gradient(135deg, #090d16 0%, #0f172a 100%)',
        border: '1px solid #1e293b',
        borderRadius: '12px',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
        textDecoration: 'none',
        cursor: 'pointer',
      }}
    >
      <svg width="46" height="46" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="14.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
        <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
        <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
        <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="22.5" cy="10.5" r="2.3" fill="#ef4444" />
        <circle cx="16" cy="16" r="2.6" fill="#38bdf8" />
      </svg>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '3px',
          fontSize: '32px',
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          lineHeight: 1,
        }}
      >
        <span style={{ color: '#ffffff' }}>TrueNorth</span>
        <span style={{ fontSize: '34px', lineHeight: 1, margin: '0 2px' }} role="img" aria-label="Maple Leaf">&#x1F341;</span>
        <span style={{ color: '#38bdf8' }}>Radar</span>
      </span>
    </a>
  )
}

export function AdminIcon() {
  return (
    <a
      href="/"
      title="Return to TrueNorthRadar Live Map"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '32px',
        height: '32px',
        backgroundColor: '#090d16',
        border: '1px solid #1e293b',
        borderRadius: '8px',
        textDecoration: 'none',
      }}
    >
      <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="14.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
        <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="16" cy="16" r="3" fill="#38bdf8" />
      </svg>
    </a>
  )
}