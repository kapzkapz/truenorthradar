'use client'

import React from 'react'

export function AdminLogo() {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', padding: '6px 0' }}>
      <svg width="34" height="34" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
        <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
        <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
        <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="22.5" cy="10.5" r="2.2" fill="#ef4444" />
        <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
      </svg>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '24px', fontWeight: 800, letterSpacing: '-0.03em', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <span>TrueNorth</span>
        <span style={{ fontSize: '26px', lineHeight: 1, margin: '0 2px' }} role="img" aria-label="Maple Leaf">&#x1F341;</span>
        <span style={{ color: '#38bdf8' }}>Radar</span>
      </span>
    </div>
  )
}

export function AdminIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2.2" />
      <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3" fill="#38bdf8" />
    </svg>
  )
}