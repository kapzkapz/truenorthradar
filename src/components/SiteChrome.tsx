'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BrandWordmark } from './BrandWordmark'

const NAV_ITEMS = [
  { href: '/', label: 'Live Radar' },
  { href: '/guide', label: 'Score Guide' },
  { href: '/checklist', label: 'Checklist' },
  { href: '/sources', label: 'Sources' },
  { href: '/about', label: 'About' },
]

function triggerPageFade(targetHref: string, currentHref: string) {
  if (typeof document === 'undefined' || targetHref === currentHref) return
  document.documentElement.classList.add('tnr-page-leaving')
  window.setTimeout(() => document.documentElement.classList.remove('tnr-page-leaving'), 1600)
}

export function SiteHeader({ activeHref }: { activeHref?: string }) {
  const pathname = usePathname()
  const current = activeHref || pathname || '/'
  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((i) => i.href === current))
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const targetIdx = hoverIdx !== null ? hoverIdx : activeIdx

  return (
    <header style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 80, width: '100%', boxSizing: 'border-box', background: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(241,245,249,0.92) 100%)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', borderBottom: '1px solid rgba(203,213,225,0.85)', boxShadow: '0 8px 24px rgba(15,23,42,0.06)', padding: '10px 16px', fontFamily: 'var(--font-cyber), "Rambla", sans-serif' }}>
      <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <Link href="/" onClick={() => triggerPageFade('/', current)} style={{ textDecoration: 'none', color: '#0f172a' }}>
          <BrandWordmark accentColor="#0284c7" subColor="#475569" />
        </Link>
        <nav aria-label="Primary Navigation" onMouseLeave={() => setHoverIdx(null)} style={{ position: 'relative', display: 'inline-grid', gridTemplateColumns: 'repeat(5, minmax(98px, 1fr))', maxWidth: '100%', boxSizing: 'border-box', alignItems: 'center', padding: '5px', borderRadius: '999px', background: 'linear-gradient(155deg, rgba(255,255,255,0.94) 0%, rgba(224,242,254,0.78) 50%, rgba(241,245,249,0.92) 100%)', border: '1.5px solid rgba(125,211,252,0.85)', boxShadow: '0 8px 22px rgba(2,132,199,0.14), inset 0 1.5px 0 rgba(255,255,255,0.98)' }}>
          <div aria-hidden="true" style={{ position: 'absolute', top: '5px', bottom: '5px', left: '5px', width: 'calc((100% - 10px) / 5)', borderRadius: '999px', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', boxShadow: '0 6px 16px rgba(2,132,199,0.38), inset 0 1.5px 1px rgba(255,255,255,0.45)', transform: `translateX(${targetIdx * 100}%)`, transition: 'transform 0.58s cubic-bezier(0.22, 1, 0.36, 1)', pointerEvents: 'none', zIndex: 0 }} />
          {NAV_ITEMS.map((item, idx) => {
            const lit = targetIdx === idx
            return (
              <Link key={item.href} href={item.href} onMouseEnter={() => setHoverIdx(idx)} onClick={() => triggerPageFade(item.href, current)} style={{ position: 'relative', zIndex: 1, padding: '8px 16px', borderRadius: '999px', color: lit ? '#ffffff' : '#334155', fontSize: '14px', fontWeight: 700, textAlign: 'center', textDecoration: 'none', transition: 'color 0.38s ease', whiteSpace: 'nowrap' }}>{item.label}</Link>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter({ activeHref }: { activeHref?: string }) {
  const pathname = usePathname()
  const current = activeHref || pathname || '/'
  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((i) => i.href === current))
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const targetIdx = hoverIdx !== null ? hoverIdx : activeIdx

  return (
    <footer style={{ position: 'relative', width: '100%', boxSizing: 'border-box', borderTop: '1px solid #cbd5e1', background: 'linear-gradient(180deg, rgba(255,255,255,0.94) 0%, #eef2f6 100%)', padding: '20px 24px', fontSize: '13.5px', color: '#475569', fontFamily: 'var(--font-cyber), "Rambla", sans-serif' }}>
      <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <Link href="/" onClick={() => triggerPageFade('/', current)} style={{ textDecoration: 'none', color: '#0f172a' }}>
            <BrandWordmark accentColor="#0284c7" subColor="#475569" compact />
          </Link>
          <span style={{ color: '#475569', fontSize: '13px' }}>2026 TrueNorthRadar — Real-Time Infrastructure &amp; Public Safety Telemetry.</span>
        </div>
        <nav aria-label="Footer Navigation" onMouseLeave={() => setHoverIdx(null)} style={{ position: 'relative', marginLeft: 'auto', display: 'inline-grid', gridTemplateColumns: 'repeat(4, minmax(96px, 1fr))', alignItems: 'center', padding: '5px', borderRadius: '999px', background: 'linear-gradient(155deg, rgba(255,255,255,0.94) 0%, rgba(224,242,254,0.78) 50%, rgba(241,245,249,0.92) 100%)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: '1.5px solid rgba(125,211,252,0.85)', boxShadow: '0 10px 26px rgba(2,132,199,0.16), 0 3px 0 rgba(148,163,184,0.28), inset 0 2px 1px rgba(255,255,255,0.98)' }}>
          {targetIdx >= 0 && (
            <div aria-hidden="true" style={{ position: 'absolute', top: '5px', bottom: '5px', left: '5px', width: 'calc((100% - 10px) / 4)', borderRadius: '999px', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', boxShadow: '0 6px 16px rgba(2,132,199,0.38), inset 0 1.5px 1px rgba(255,255,255,0.45)', transform: `translateX(${targetIdx * 100}%)`, transition: 'transform 0.58s cubic-bezier(0.22, 1, 0.36, 1)', pointerEvents: 'none', zIndex: 0 }} />
          )}
          {[{ href: '/', label: 'Live Radar' }, { href: '/sources', label: 'Sources' }, { href: '/about', label: 'About' }, { href: '/contact', label: 'Contact Us' }].map((item, idx) => {
            const lit = targetIdx === idx
            return (
              <Link key={item.href} href={item.href} onMouseEnter={() => setHoverIdx(idx)} onClick={() => triggerPageFade(item.href, current)} style={{ position: 'relative', zIndex: 1, padding: '7px 14px', borderRadius: '999px', color: lit ? '#ffffff' : '#334155', fontSize: '13.5px', fontWeight: 700, textAlign: 'center', textDecoration: 'none', transition: 'color 0.38s ease', whiteSpace: 'nowrap' }}>{item.label}</Link>
            )
          })}
        </nav>
      </div>
    </footer>
  )
}

export function SiteChrome({
  children,
  activeHref,
  maxWidth = '1120px',
}: {
  children: React.ReactNode
  activeHref?: string
  maxWidth?: string
}) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'radial-gradient(circle at 18% 12%, rgba(56,189,248,0.12) 0%, transparent 45%), radial-gradient(circle at 84% 22%, rgba(14,165,233,0.09) 0%, transparent 48%), linear-gradient(180deg, #f4f7fb 0%, #e9eef5 100%)', color: '#0f172a', fontFamily: 'var(--font-cyber), "Rambla", sans-serif' }}>
      <SiteHeader activeHref={activeHref} />
      <main style={{ flex: 1, width: '100%', maxWidth, margin: '0 auto', padding: '94px 20px 44px' }}>
        {children}
      </main>
      <SiteFooter activeHref={activeHref} />
    </div>
  )
}

export default SiteChrome
