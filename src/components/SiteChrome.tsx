'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BrandWordmark } from './BrandWordmark'

export function SiteChrome({ children, activeHref, maxWidth = '1240px' }: { children?: React.ReactNode; activeHref?: string; maxWidth?: string }) {
  const pathname = activeHref || usePathname() || '/'
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [footerHoverIdx, setFooterHoverIdx] = useState(0)

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem('tnr_session_theme_v1')
      if (saved === 'light' || saved === 'dark') setThemeMode(saved)
    } catch {}
  }, [])

  const toggleTheme = (next: 'light' | 'dark') => {
    setThemeMode(next)
    try {
      window.sessionStorage.setItem('tnr_session_theme_v1', next)
    } catch {}
  }

  const isLight = themeMode === 'light'
  const ui = {
    pageBg: isLight ? '#e8eef5' : '#050811',
    textMain: isLight ? '#1e293b' : '#f1f5f9',
    textSub: isLight ? '#334155' : '#cbd5e1',
    textMuted: isLight ? '#475569' : '#94a3b8',
    border: isLight ? 'rgba(148,163,184,0.45)' : '#1e293b',
    borderStrong: isLight ? 'rgba(100,116,139,0.55)' : '#334155',
    accentBlue: isLight ? '#273449' : '#7dd3fc',
  }

  const navLinks = [
    { href: '/', label: 'Live Radar' },
    { href: '/guide', label: 'Score Guide' },
    { href: '/checklist', label: 'Checklist' },
    { href: '/sources', label: 'Sources' },
    { href: '/about', label: 'About' },
  ]

  const allDrawerLinks = [
    ...navLinks,
    { href: '/contact', label: 'Contact Us' },
  ]

  const footerLinks = [
    { href: '/', label: 'Live Radar' },
    { href: '/sources', label: 'Sources' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact Us' },
  ]

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: ui.pageBg, color: ui.textMain, overflowX: 'hidden', width: '100%' }}>
      <style>{`
        .tnr-sc-pill { backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); box-shadow: inset 0 1.5px 0 rgba(255,255,255,0.95), 0 3px 0 rgba(148,163,184,0.32), 0 8px 18px rgba(15,23,42,0.08); transition: transform 0.45s cubic-bezier(0.16,1,0.3,1), box-shadow 0.4s ease, border-color 0.3s ease; }
        .tnr-sc-pill:active { transform: translateY(2px) scale(0.96); transition-duration: 0.09s; }
        .tnr-sc-mob-only { display: none; }
        @media (max-width: 1024px) {
          .tnr-sc-desk-only { display: none !important; }
          .tnr-sc-mob-only { display: inline-flex !important; }
          .tnr-sc-main { padding: 14px !important; }
          .tnr-sc-foot-wrap { flex-direction: column !important; align-items: stretch !important; gap: 12px !important; }
        }
      `}</style>

      <header style={{ position: 'relative', zIndex: 160, width: '100%', background: isLight ? 'linear-gradient(180deg, rgba(255,255,255,0.97) 0%, rgba(224,242,254,0.82) 55%, rgba(241,245,249,0.95) 100%)' : 'linear-gradient(180deg, rgba(17,25,46,0.96) 0%, rgba(9,14,28,0.94) 100%)', backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)', borderBottom: `1.5px solid ${isLight ? 'rgba(186,230,253,0.95)' : ui.border}`, boxShadow: isLight ? '0 10px 28px rgba(15,23,42,0.08)' : '0 12px 30px rgba(0,0,0,0.5)', padding: '11px 16px' }}>
        <div style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', position: 'relative' }}>
          <Link href="/" style={{ textDecoration: 'none', color: ui.textMain, minWidth: 0 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', transform: 'scale(0.9)', transformOrigin: 'left center' }}><BrandWordmark accentColor={ui.accentBlue} subColor={ui.textMuted} compact /></span>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary Navigation" className="tnr-sc-desk-only" style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            {navLinks.map((nav) => {
              const active = pathname === nav.href
              return (
                <Link
                  key={nav.href}
                  href={nav.href}
                  className="tnr-sc-pill"
                  style={{
                    padding: '7px 15px',
                    borderRadius: '999px',
                    border: `1.5px solid ${active ? '#0284c7' : ui.border}`,
                    background: active ? 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)' : (isLight ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : 'rgba(30,41,59,0.85)'),
                    color: active ? '#ffffff' : ui.textMain,
                    fontSize: '13.5px',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  {nav.label}
                </Link>
              )
            })}
            <button
              type="button"
              className="tnr-sc-pill"
              onClick={() => setSettingsOpen((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 15px',
                borderRadius: '999px',
                border: `1.5px solid ${settingsOpen ? '#0284c7' : ui.border}`,
                background: isLight ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : 'rgba(30,41,59,0.85)',
                color: ui.textMain,
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>Settings</span>
            </button>
          </nav>

          {/* Mobile & iPad Top-Right Gear + 3-Line Menu Pill */}
          <div className="tnr-sc-mob-only" style={{ alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              className="tnr-sc-pill"
              aria-label="Settings"
              onClick={() => { setMenuOpen(false); setSettingsOpen((v) => !v) }}
              style={{ width: '38px', height: '38px', borderRadius: '999px', border: '1.5px solid rgba(2,132,199,0.52)', background: isLight ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : 'rgba(30,41,59,0.9)', color: isLight ? '#0369a1' : ui.textMain, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            </button>
            <button
              type="button"
              className="tnr-sc-pill"
              aria-label="Menu"
              onClick={() => { setSettingsOpen(false); setMenuOpen((v) => !v) }}
              style={{ minHeight: '38px', padding: '7px 12px', borderRadius: '999px', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', color: '#ffffff', fontSize: '14.5px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '7px', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              <span>{menuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>

          {/* Settings Sheet */}
          <div aria-hidden={!settingsOpen} style={{ position: 'fixed', left: '14px', right: '14px', top: '72px', maxWidth: '420px', margin: '0 auto', padding: '16px', borderRadius: '22px', background: isLight ? 'linear-gradient(160deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.96) 100%)' : 'rgba(15,23,42,0.98)', backdropFilter: 'blur(24px)', border: '1.5px solid rgba(56,189,248,0.65)', boxShadow: '0 24px 54px rgba(15,23,42,0.28), inset 0 1.5px 0 #ffffff', zIndex: 220, opacity: settingsOpen ? 1 : 0, transform: settingsOpen ? 'translateY(0px) scale(1)' : 'translateY(-12px) scale(0.96)', pointerEvents: settingsOpen ? 'auto' : 'none', transition: 'opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1), transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 800, color: isLight ? '#0369a1' : '#7dd3fc' }}>THEME MODE</span>
            <button type="button" onClick={() => toggleTheme(isLight ? 'dark' : 'light')} style={{ position: 'relative', display: 'inline-grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', width: '144px', height: '38px', padding: '3px', borderRadius: '999px', border: '1.5px solid #0284c7', background: isLight ? '#e0f2fe' : '#0f172a', cursor: 'pointer' }}>
              <span aria-hidden="true" style={{ position: 'absolute', top: '3px', bottom: '3px', left: '3px', width: 'calc(50% - 3px)', borderRadius: '999px', background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)', transform: isLight ? 'translateX(0%)' : 'translateX(100%)', transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }} />
              <span style={{ position: 'relative', zIndex: 1, fontSize: '12.5px', fontWeight: 800, color: isLight ? '#ffffff' : '#94a3b8', textAlign: 'center' }}>Light</span>
              <span style={{ position: 'relative', zIndex: 1, fontSize: '12.5px', fontWeight: 800, color: !isLight ? '#ffffff' : '#0369a1', textAlign: 'center' }}>Dark</span>
            </button>
          </div>

          {/* 2-Column 3D Frosted Glass Navigation Sheet */}
          <div aria-hidden={!menuOpen} style={{ position: 'fixed', left: '14px', right: '14px', top: '72px', maxWidth: '460px', margin: '0 auto', padding: '14px', borderRadius: '22px', background: isLight ? 'linear-gradient(160deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.96) 100%)' : 'rgba(15,23,42,0.98)', backdropFilter: 'blur(24px)', border: '1.5px solid rgba(56,189,248,0.65)', boxShadow: '0 24px 54px rgba(15,23,42,0.28), inset 0 1.5px 0 #ffffff', zIndex: 225, opacity: menuOpen ? 1 : 0, transform: menuOpen ? 'translateY(0px) scale(1)' : 'translateY(-12px) scale(0.96)', pointerEvents: menuOpen ? 'auto' : 'none', transition: 'opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1), transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px' }}>
              {allDrawerLinks.map((item) => {
                const active = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="tnr-sc-pill"
                    style={{
                      padding: '12px 10px',
                      borderRadius: '15px',
                      textAlign: 'center',
                      textDecoration: 'none',
                      fontSize: '14.5px',
                      fontWeight: 600,
                      border: `1.5px solid ${active ? '#0284c7' : 'rgba(56,189,248,0.48)'}`,
                      background: active ? 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)' : (isLight ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : '#1e293b'),
                      color: active ? '#ffffff' : (isLight ? '#0369a1' : '#f1f5f9'),
                    }}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </header>

      <main className="tnr-sc-main" style={{ flex: 1, width: '100%', maxWidth, margin: '0 auto', padding: '20px 24px', boxSizing: 'border-box' }}>
        {children}
      </main>

      <footer style={{ width: '100%', boxSizing: 'border-box', borderTop: `1px solid ${ui.border}`, background: isLight ? 'linear-gradient(180deg, rgba(255,255,255,0.94) 0%, #eef2f6 100%)' : 'linear-gradient(180deg, rgba(12,18,34,0.94) 0%, #050811 100%)', padding: '20px 16px', fontSize: '13.5px', color: ui.textMuted }}>
        <div className="tnr-sc-foot-wrap" style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <Link href="/" style={{ textDecoration: 'none', color: ui.textMain }}><span style={{ display: 'inline-flex', alignItems: 'center', transform: 'scale(0.9)', transformOrigin: 'left center' }}><BrandWordmark accentColor={ui.accentBlue} subColor={ui.textMuted} compact /></span></Link>
            <span style={{ color: ui.textMuted, fontSize: '13px' }}>2026 TrueNorthRadar — Real-Time Infrastructure &amp; Public Safety Telemetry.</span>
          </div>
          <nav aria-label="Footer Navigation" onMouseLeave={() => setFooterHoverIdx(0)} style={{ position: 'relative', overflow: 'hidden', boxSizing: 'border-box', display: 'grid', width: 'min(100%, 440px)', gridTemplateColumns: 'repeat(4, 1fr)', alignItems: 'center', padding: '4px', borderRadius: '999px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.84) 50%, rgba(241,245,249,0.95) 100%)' : 'rgba(15, 23, 42, 0.88)', border: `1.5px solid ${isLight ? 'rgba(56,189,248,0.55)' : ui.borderStrong}`, boxShadow: isLight ? '0 10px 26px rgba(2,132,199,0.16), inset 0 2px 1px rgba(255,255,255,0.98)' : '0 10px 26px rgba(0,0,0,0.45)' }}>
            <div aria-hidden="true" style={{ position: 'absolute', top: '4px', bottom: '4px', left: '4px', width: 'calc((100% - 8px) / 4)', borderRadius: '999px', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', transform: `translateX(${Math.min(footerHoverIdx || Math.max(0, footerLinks.findIndex((f) => f.href === pathname)), 3) * 100}%)`, transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)', pointerEvents: 'none', zIndex: 0 }} />
            {footerLinks.map((item, idx) => {
              const activeIdx = Math.max(0, footerLinks.findIndex((f) => f.href === pathname)); const highlighted = (footerHoverIdx || activeIdx) === idx
              return (
                <Link key={item.href} href={item.href} onMouseEnter={() => setFooterHoverIdx(idx)} style={{ position: 'relative', zIndex: 1, padding: '7px 2px', borderRadius: '999px', color: highlighted ? '#ffffff' : ui.textSub, fontSize: '11px', fontWeight: 700, textAlign: 'center', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </footer>
    </div>
  )
}

export default SiteChrome