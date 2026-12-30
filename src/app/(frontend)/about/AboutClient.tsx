'use client'

import React, { useEffect, useState } from 'react'

const EXPERTISE_CARDS = [
  { icon: '🌐', title: 'Web & Application Development', desc: 'WordPress, CMS platforms, web technologies, application functionality, plugins and integrations.' },
  { icon: '☁️', title: 'Cloud & Infrastructure', desc: 'Microsoft Azure, Linux environments, cloud hosting, deployment and infrastructure.' },
  { icon: '⚙️', title: 'Software & Platforms', desc: 'Platform architecture, integrations, software lifecycle, testing and release management.' },
  { icon: '📊', title: 'Data & Analytics', desc: 'GA4, Google Search Console, performance analytics and evidence-based insights.' },
  { icon: '🔍', title: 'Search & Information Management', desc: 'Enterprise search, indexing, metadata, information architecture and discovery.' },
  { icon: '🔐', title: 'Cybersecurity & Digital Trust', desc: 'Application security, vulnerability management, access controls and risk mitigation.' },
  { icon: '♿', title: 'Accessibility & User Experience', desc: 'WCAG, inclusive design, usability and responsive digital experiences.' },
  { icon: '🤖', title: 'Artificial Intelligence & Automation', desc: 'Generative AI, LLMs, AI-assisted development, intelligent applications and automation.' },
]

const WHAT_I_DO_CARDS = [
  { icon: '🧭', title: 'IT Project & Technology Leadership', desc: 'Lead complex technology initiatives, coordinate multidisciplinary teams, manage delivery risks, oversee vendors and guide implementation.' },
  { icon: '📐', title: 'Digital Product Leadership', desc: 'Shape product direction, translate user and business needs into requirements, prioritize improvements and guide digital product lifecycles.' },
  { icon: '🚀', title: 'Digital Transformation', desc: 'Modernize digital platforms, improve technology services, explore new capabilities and connect business strategy with technology execution.' },
  { icon: '💡', title: 'Application Development & Innovation', desc: 'Conceptualize, experiment with and build digital applications, websites and tools that address practical challenges and improve access to information.' },
]

function CanadaFlagIcon({ width = 16, height = 11 }: { width?: number; height?: number }) {
  return (
    <svg width={width} height={height} viewBox="0 0 24 15" style={{ borderRadius: '2px', border: '1px solid #475569', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }} aria-label="Canada Flag">
      <rect width="24" height="15" fill="#ffffff" />
      <rect width="6" height="15" fill="#d80621" />
      <rect x="18" width="6" height="15" fill="#d80621" />
      <path d="M12 2.4L13.1 5.2L15.6 4.7L14.5 7.2L16.3 8.5L13.6 9.3L13.9 11.1H12.4V13.2H11.6V11.1H10.1L10.4 9.3L7.7 8.5L9.5 7.2L8.4 4.7L10.9 5.2Z" fill="#d80621" />
    </svg>
  )
}

export default function AboutClient() {
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('light')
  const [lightTint, setLightTint] = useState<string>('#e2e8f0')
  const [darkTint, setDarkTint] = useState<string>('#03050a')
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md')
  const [isMobile, setIsMobile] = useState<boolean>(false)
  const [isTablet, setIsTablet] = useState<boolean>(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false)

  useEffect(() => {
    try {
      const sessTheme = window.sessionStorage.getItem('tnr_session_theme_v1')
      if (sessTheme === 'light' || sessTheme === 'dark') setThemeMode(sessTheme)
      const savedTint = window.sessionStorage.getItem('tnr_light_tint_v1')
      if (savedTint) setLightTint(savedTint)
      const savedDarkTint = window.sessionStorage.getItem('tnr_dark_tint_v1')
      if (savedDarkTint) setDarkTint(savedDarkTint)
      const savedFont = window.localStorage.getItem('tnr_font_scale_v1')
      if (savedFont === 'sm' || savedFont === 'md' || savedFont === 'lg') { setFontScale(savedFont); applyPageZoom(savedFont) }
    } catch {}
    const check = () => { setIsMobile(window.innerWidth <= 820); setIsTablet(window.innerWidth > 820 && window.innerWidth <= 1080) }
    check()
    const onScroll = () => { const y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0; setShowBackToTop(y > (window.innerWidth <= 820 ? 80 : 260)) }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', check)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', check) }
  }, [])

  const applyPageZoom = (sz: 'sm' | 'md' | 'lg') => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.zoom = sz === 'sm' ? '0.92' : sz === 'lg' ? '1.12' : '1'
    }
  }

  const updateA11y = (nextTheme: 'dark' | 'light', nextFont: 'sm' | 'md' | 'lg') => {
    setThemeMode(nextTheme)
    setFontScale(nextFont)
    applyPageZoom(nextFont)
    try {
      window.sessionStorage.setItem('tnr_session_theme_v1', nextTheme)
      window.localStorage.setItem('tnr_font_scale_v1', nextFont)
    } catch {}
  }

  const isLight = themeMode === 'light'
  const ui = {
    pageBg: isLight ? lightTint : darkTint,
    cardBg: isLight ? '#ffffff' : '#070b14',
    innerBg: isLight ? '#f1f5f9' : '#04070d',
    tileBg: isLight ? '#f1f5f9' : '#0d1424',
    border: isLight ? '#94a3b8' : '#1e293b',
    borderStrong: isLight ? '#64748b' : '#334155',
    textMain: isLight ? '#273449' : '#e2e8f0',
    textBody: isLight ? '#273449' : '#e2e8f0',
    textSub: isLight ? '#0f172a' : '#cbd5e1',
    textMuted: isLight ? '#475569' : '#94a3b8',
    accentBlue: isLight ? '#273449' : '#7dd3fc',
  }

  const baseFontPx = fontScale === 'sm' ? '14px' : fontScale === 'lg' ? '17px' : '15.5px'

  return (
    <div style={{ backgroundColor: ui.pageBg, color: ui.textMain, fontFamily: 'var(--font-sans), system-ui, sans-serif', WebkitFontSmoothing: 'antialiased', MozOsxFontSmoothing: 'grayscale', textRendering: 'optimizeLegibility', minHeight: 'auto', width: '100%', maxWidth: '100%', fontSize: '15.5px' }}>
      <style>{`
        @keyframes tnrSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .tnr-logo-spin { transform-box: view-box; transform-origin: 16px 16px; animation: tnrSpin 8s linear infinite; }
      `}</style>

      

      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '36px 20px 64px 20px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <section style={{ backgroundColor: ui.cardBg, border: `1px solid ${ui.border}`, boxShadow: isLight ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none', borderRadius: '14px', padding: '28px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '24px' }}>
          <div style={{ width: '76px', height: '76px', borderRadius: '16px', background: 'linear-gradient(135deg, #0284c7 0%, #0f172a 100%)', border: '2px solid #38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', fontWeight: 800, color: '#ffffff', letterSpacing: '0.03em', flexShrink: 0 }}>
            KM
          </div>
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <div style={{ fontSize: '12px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.08em', marginBottom: '6px' }}>
              KM | KAPIL MEHTA • FOUNDER &amp; TECHNOLOGY LEADER
            </div>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 800, margin: '0 0 8px 0', color: ui.textMain, lineHeight: 1.15 }}>
              Kapil Mehta
            </h1>
            <p style={{ fontSize: '15.5px', fontWeight: 600, color: ui.accentBlue, margin: '0 0 12px 0', lineHeight: 1.5 }}>
              Technology Leadership &middot; Digital Innovation &middot; IT Project &amp; Product Leadership &middot; Application Development
            </p>
            <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.7 }}>
              Technology professional with 20+ years of experience connecting business strategy, technology and innovation. Focused on leading digital transformation, shaping technology solutions and building applications that solve real-world problems.
            </p>
          </div>
        </section>

        <section style={{ backgroundColor: ui.cardBg, border: `1px solid ${ui.border}`, boxShadow: isLight ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none', borderRadius: '14px', padding: '28px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 14px 0', color: ui.textMain }}>Professional Profile</h2>
          <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: '0 0 14px 0', lineHeight: 1.75 }}>
            I am a technology and digital innovation professional with more than 20 years of experience across commercial and public-sector environments. My work combines IT project and product leadership, technology modernization, application development and digital transformation.
          </p>
          <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.75 }}>
            I enjoy exploring technology, solving complex challenges and turning ideas into practical digital solutions. My focus is on connecting business needs with technology, leading initiatives from concept to implementation and creating solutions that deliver meaningful value.
          </p>
        </section>

        <section>
          <div style={{ marginBottom: '16px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.08em' }}>CORE CAPABILITIES</span>
            <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '4px 0 0 0', color: ui.textMain }}>Technology Knowledge &amp; Expertise</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            {EXPERTISE_CARDS.map((card) => (
              <div key={card.title} style={{ backgroundColor: ui.cardBg, border: `1px solid ${ui.border}`, boxShadow: isLight ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '26px', lineHeight: 1 }}>{card.icon}</div>
                <h3 style={{ fontSize: '16.5px', fontWeight: 700, margin: 0, color: ui.textMain }}>{card.title}</h3>
                <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.6 }}>{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div style={{ marginBottom: '16px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.08em' }}>LEADERSHIP &amp; DELIVERY</span>
            <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '4px 0 0 0', color: ui.textMain }}>What I Do</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '18px' }}>
            {WHAT_I_DO_CARDS.map((item) => (
              <div key={item.title} style={{ backgroundColor: ui.cardBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: `4px solid ${ui.accentBlue}`, borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '24px', lineHeight: 1 }}>{item.icon}</span>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: ui.textMain }}>{item.title}</h3>
                </div>
                <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.65 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ backgroundColor: ui.cardBg, border: `1px solid ${ui.border}`, boxShadow: isLight ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none', borderRadius: '14px', padding: '28px' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.08em' }}>ARTIFICIAL INTELLIGENCE &amp; EMERGING TECHNOLOGY</span>
          <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '6px 0 12px 0', color: ui.textMain }}>Exploring the next generation of technology</h2>
          <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: '0 0 14px 0', lineHeight: 1.75 }}>
            I am particularly interested in how AI and emerging technologies are changing software development, digital services and problem-solving.
          </p>
          <p style={{ fontSize: baseFontPx, fontWeight: 700, color: ui.textMain, margin: '0 0 10px 0' }}>My areas of interest include:</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: '20px', color: ui.textSub, fontSize: baseFontPx, lineHeight: 1.85 }}>
            <li>Generative AI and large language models (LLMs).</li>
            <li>AI-assisted software and application development.</li>
            <li>Intelligent agents and workflow automation.</li>
            <li>Retrieval-augmented generation (RAG) and semantic search.</li>
            <li>Natural language processing and knowledge discovery.</li>
            <li>AI-powered applications and digital experiences.</li>
          </ul>
          <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.75 }}>
            My interest goes beyond understanding these technologies. I enjoy exploring how they can be applied to build useful solutions and create meaningful impact.
          </p>
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          <div style={{ backgroundColor: ui.cardBg, border: `1px solid ${ui.border}`, boxShadow: isLight ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none', borderRadius: '14px', padding: '26px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.08em' }}>BUILDING &amp; INDEPENDENT PROJECTS &bull; INDEPENDENT EXPLORATION</span>
            <h2 style={{ fontSize: '21px', fontWeight: 800, margin: 0, color: ui.textMain }}>Ideas into applications. Technology into solutions.</h2>
            <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.7 }}>
              Beyond my professional work, I enjoy independently developing digital concepts, experimenting with emerging technologies and building applications and tools.
            </p>
            <p style={{ fontSize: baseFontPx, fontWeight: 700, color: ui.textMain, margin: '4px 0 0 0' }}>I am particularly interested in projects that:</p>
            <ul style={{ margin: 0, paddingLeft: '20px', color: ui.textSub, fontSize: baseFontPx, lineHeight: 1.8 }}>
              <li>Improve access to information and knowledge.</li>
              <li>Address real-world challenges.</li>
              <li>Make digital services more accessible.</li>
              <li>Use technology and AI to simplify complex tasks.</li>
              <li>Support communities and the public interest.</li>
            </ul>
          </div>

          <div style={{ backgroundColor: ui.cardBg, border: `1px solid ${ui.border}`, boxShadow: isLight ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none', borderRadius: '14px', padding: '26px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.08em' }}>MY PHILOSOPHY</span>
              <h2 style={{ fontSize: '21px', fontWeight: 800, margin: 0, color: ui.textMain }}>Technology should make a difference.</h2>
              <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.75 }}>
                I believe meaningful innovation starts with understanding a problem, recognizing an opportunity and bringing the right people and technology together.
              </p>
              <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.75 }}>
                For me, technology leadership is about curiosity, vision, collaboration and execution. The ultimate goal is not simply to build something new, but to create something useful, accessible and valuable.
              </p>
            </div>
          </div>
        </section>

        <section style={{ backgroundColor: ui.cardBg, border: `1px solid ${ui.border}`, boxShadow: isLight ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none', borderRadius: '14px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <span style={{ fontSize: '12px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.08em' }}>THE INITIATIVE</span>
            <h2 style={{ fontSize: '23px', fontWeight: 800, margin: '6px 0 12px 0', color: ui.textMain }}>
              <CanadaFlagIcon width={24} height={15} /> <span style={{ marginLeft: '6px' }}>About This Website — Why I Built TrueNorthRadar</span>
            </h2>
            <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.75 }}>
              <strong style={{ color: ui.textMain }}>TrueNorthRadar</strong> was created to bridge the gap between technical cyber and network alerts and clear, practical situational awareness for everyday Canadian families, small businesses, and communities. When internet providers experience routing drops, municipal systems face cyber disruptions, or severe events impact regional utilities and supply chains, this platform brings open-source telemetry together in one accessible place.
            </p>
          </div>

          <div style={{ backgroundColor: ui.innerBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: `4px solid ${ui.accentBlue}`, borderRadius: '10px', padding: '18px 20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 8px 0', color: ui.textMain }}>ℹ️ Independence &amp; Disclaimer</h3>
            <p style={{ fontSize: baseFontPx, color: ui.textSub, margin: 0, lineHeight: 1.65 }}>
              TrueNorthRadar is an independent, community-built open-data initiative created by Kapil Mehta. It is not affiliated with, endorsed by, or an official portal of any federal, provincial, or municipal government agency. All telemetry is aggregated from publicly available open-intelligence sources for informational and situational awareness purposes only.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', paddingTop: '4px' }}>
            <a href="/" style={{ padding: '10px 18px', borderRadius: '8px', backgroundColor: (isLight ? '#cbd5e1' : '#0284c7'), color: (isLight ? '#1e293b' : '#f8fafc'), textDecoration: 'none', fontSize: '14px', fontWeight: 700 }}>
              Return to Live Canadian &amp; Global Radar →
            </a>
          </div>
        </section>
      </main>

      

      {showBackToTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title="Back to Top"
          aria-label="Scroll back to top"
          style={{
            position: 'fixed',
            bottom: isMobile ? '16px' : '22px',
            right: isMobile ? '16px' : '22px',
            zIndex: 9999,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: isMobile ? '9px 13px' : '10px 15px',
            borderRadius: '999px',
            background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.94)',
            border: `1px solid ${ui.accentBlue}`,
            color: ui.textMain,
            fontSize: '13.5px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.14)' : '0 6px 20px rgba(0, 0, 0, 0.55)',
          }}
        >
          <span style={{ color: ui.accentBlue, fontSize: '15px', lineHeight: 1 }}>↑</span>
          <span>Top</span>
        </button>
      )}
    </div>
  )
}