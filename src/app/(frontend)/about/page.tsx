export const metadata = {
  title: 'About TrueNorthRadar | Real-Time Civic & Infrastructure Telemetry',
  description: 'Learn how TrueNorthRadar aggregates verified provincial, federal, and international infrastructure alerts into a calm, citizen-first stability index.',
  keywords: ['about TrueNorthRadar', 'civic infrastructure radar', 'Canada emergency telemetry', 'public safety dashboard'],
}
import React from 'react'
import Link from 'next/link'
import SiteChrome from '@/components/SiteChrome'


export default function AboutWebsitePage() {
  const pillars = [
    {
      num: '01',
      title: 'Real-Time Regional Awareness',
      desc: 'Aggregates official federal, provincial, and national advisories across all 13 Canadian provinces/territories and 12 major global economies into a single 0–100 stability score.',
    },
    {
      num: '02',
      title: 'Four Critical Everyday Sectors',
      desc: 'Tracks Telecom & Cybersecurity, Supply Chain & Transit, Power / Water / Severe Weather, and Public Health & Recalls—ensuring urgent local alerts are never hidden.',
    },
    {
      num: '03',
      title: 'Plain-Language Citizen Readiness',
      desc: 'Translates dense technical bulletins (such as BGP routing drops, zero-day advisories, and Environment Canada warnings) into plain English alongside an interactive 72-hour checklist.',
    },
    {
      num: '04',
      title: 'Offline Resilience & Accessibility',
      desc: 'Caches verified regional telemetry locally in your browser with keyboard-accessible controls, adjustable text scaling, and light/dark modes for reliable access during grid disruptions.',
    },
    {
      num: '05',
      title: 'Verified Official & Open-Data Feeds',
      desc: 'Sources live advisories directly from CCCS, Environment & Climate Change Canada, Health Canada, CFIA, CISA, NCSC, USGS, and trusted public-interest monitoring networks.',
    },
    {
      num: '06',
      title: 'Zero-Tracking Privacy & Clarity',
      desc: 'Designed as a fast, distraction-free public utility with no intrusive ad trackers, no paywalls, and transparent 0–100 scoring rules anyone can inspect.',
    },
  ]

  const glass3dCardStyle: React.CSSProperties = {
    background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.96) 0%, rgba(241, 245, 249, 0.88) 100%)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1px solid rgba(203, 213, 225, 0.85)',
    borderRadius: '16px',
    padding: '22px',
    boxShadow: '0 12px 28px rgba(15, 23, 42, 0.06), 0 3px 0 rgba(148, 163, 184, 0.25), inset 0 1.5px 0 rgba(255, 255, 255, 0.95)',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  }

  return (
    <SiteChrome>
      <style>{`/* tnr-subpage-mobile-fix */ .tnr-mob-nav-details { display: none; } @media (max-width: 1024px) { html, body { overflow-x: hidden !important; max-width: 100vw !important; } header { position: relative !important; top: auto !important; z-index: 160 !important; padding: 11px 14px !important; overflow: visible !important; } header, main, section, article, footer { max-width: 100% !important; box-sizing: border-box !important; } header > div { display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; gap: 8px !important; } header > div > a { min-width: 0 !important; flex-shrink: 1 !important; } header > div > nav { display: none !important; } .tnr-mob-nav-details { display: inline-flex !important; align-items: center !important; position: relative; flex-shrink: 0; } .tnr-mob-nav-details summary { list-style: none; display: inline-flex; align-items: center; gap: 7px; padding: 8px 15px; border-radius: 999px; border: 1.5px solid #0284c7; background: linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%); box-shadow: 0 8px 20px rgba(2,132,199,0.34), inset 0 1.5px 0 rgba(255,255,255,0.68); color: #ffffff; font-size: 14.5px; font-weight: 800; cursor: pointer; white-space: nowrap; } .tnr-mob-nav-details summary::-webkit-details-marker { display: none; } .tnr-mob-nav-sheet { position: fixed; left: 14px; right: 14px; top: 70px; max-width: 460px; margin: 0 auto; padding: 14px; border-radius: 22px; background: linear-gradient(160deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.96) 100%); backdrop-filter: blur(24px); border: 1.5px solid rgba(56,189,248,0.65); box-shadow: 0 24px 54px rgba(15,23,42,0.28), inset 0 1.5px 0 #ffffff; display: grid; grid-template-columns: 1fr 1fr; gap: 9px; z-index: 210; } .tnr-mob-nav-sheet a { padding: 12px 10px; border-radius: 15px; text-align: center; text-decoration: none; font-size: 15px; font-weight: 800; border: 1.5px solid rgba(56,189,248,0.48); background: linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%); color: #0369a1; box-shadow: 0 6px 14px rgba(2,132,199,0.14), inset 0 1.5px 0 #ffffff; } footer > div { flex-direction: column !important; align-items: stretch !important; gap: 12px !important; } footer nav { position: relative !important; overflow: hidden !important; box-sizing: border-box !important; display: grid !important; grid-template-columns: repeat(4, 1fr) !important; width: 100% !important; padding: 4px !important; border-radius: 999px !important; } footer nav > div[aria-hidden="true"] { top: 4px !important; bottom: 4px !important; left: 4px !important; width: calc((100% - 8px) / 4) !important; } footer nav a { padding: 7px 2px !important; font-size: 11.5px !important; text-align: center !important; white-space: nowrap !important; } main { padding: 14px !important; } } } 
        .tnr-about-glass-card {
          transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.36s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.32s ease;
        }
        .tnr-about-glass-card:hover {
          transform: translateY(-3px);
          border-color: rgba(2, 132, 199, 0.55) !important;
          box-shadow: 0 18px 36px rgba(2, 132, 199, 0.14), 0 4px 0 rgba(2, 132, 199, 0.22), inset 0 1.5px 0 rgba(255, 255, 255, 1) !important;
        }
      `}</style>
      <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '32px 20px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {/* Hero 3D Glassy-Glossy Overview Card */}
        <section style={{ ...glass3dCardStyle, borderTop: '4px solid #0284c7', padding: '26px 26px' }}>
          <span style={{ alignSelf: 'flex-start', display: 'inline-block', padding: '4px 12px', borderRadius: '999px', background: 'linear-gradient(135deg, rgba(224,242,254,0.95), rgba(186,230,253,0.85))', border: '1px solid rgba(56, 189, 248, 0.6)', color: '#0369a1', fontSize: '12px', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)' }}>
            About the Platform
          </span>
          <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '4px 0 4px 0', letterSpacing: '-0.02em', color: '#0f172a' }}>
            About TrueNorthRadar
          </h1>
          <p style={{ margin: 0, fontSize: '15.5px', color: '#334155', lineHeight: 1.68 }}>
            <strong>TrueNorthRadar</strong> is a public-interest infrastructure and public safety telemetry platform built to answer one essential question in seconds: <em>&ldquo;Are the critical systems my household and community rely on operating normally right now?&rdquo;</em>
          </p>
          <p style={{ margin: '4px 0 0 0', fontSize: '15px', color: '#475569', lineHeight: 1.65 }}>
            During severe storms, regional power outages, telecom slowdowns, or major cybersecurity incidents, vital information is often scattered across dozens of technical agency portals. TrueNorthRadar unifies verified government alerts and open-data infrastructure signals into clear, actionable regional briefings.
          </p>
        </section>

        {/* Balanced 6-Card 3D Glassy-Glossy Grid */}
        <section aria-label="Platform Pillars" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {pillars.map((p) => (
            <div key={p.num} className="tnr-about-glass-card" style={glass3dCardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '9px', background: 'linear-gradient(145deg, #e0f2fe 0%, #bae6fd 100%)', border: '1px solid rgba(2, 132, 199, 0.35)', color: '#0369a1', fontSize: '12px', fontWeight: 800, boxShadow: 'inset 0 1px 0 #ffffff, 0 2px 6px rgba(2, 132, 199, 0.14)', flexShrink: 0 }}>
                  {p.num}
                </span>
                <h2 style={{ fontSize: '15.5px', fontWeight: 800, margin: 0, color: '#0f172a', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title}</h2>
              </div>
              <p style={{ margin: 0, fontSize: '14.5px', color: '#475569', lineHeight: 1.62 }}>{p.desc}</p>
            </div>
          ))}
        </section>

        {/* Independent Public-Interest Notice */}
        <section style={{ ...glass3dCardStyle, borderLeft: '4px solid #0284c7', padding: '16px 22px', fontSize: '14px', color: '#334155', lineHeight: 1.6 }}>
          <div>
            <strong>Independent Public-Interest Mission:</strong> TrueNorthRadar is an independent situational awareness platform and is not affiliated with or operated by the Government of Canada or any provincial or foreign agency. Always follow official Alert Ready broadcasts and local emergency authorities during active events.
          </div>
        </section>

        {/* Bottom 3D Glassy Card with Sleek Arrow-Free Capsule Button to Developer Profile */}
        <section style={{ ...glass3dCardStyle, background: 'linear-gradient(135deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.75) 100%)', borderColor: 'rgba(147, 197, 253, 0.85)', padding: '22px 26px', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Platform Architecture &amp; Engineering
            </div>
            <h2 style={{ fontSize: '19px', fontWeight: 800, margin: '4px 0', color: '#0f172a' }}>
              Built &amp; Maintained by Kapil Mehta
            </h2>
            <p style={{ margin: 0, fontSize: '14px', color: '#475569' }}>
              Learn more about the founder, technology leadership, and engineering vision behind TrueNorthRadar.
            </p>
          </div>
          <Link
            href="/developer"
            className="tnr-chrome-pill"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(148, 163, 184, 0.5)',
              background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(241, 245, 249, 0.88) 100%)',
              color: '#0f172a',
              fontSize: '13.5px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            About the Developer
          </Link>
        </section>
      </main>
    </SiteChrome>
  )
}