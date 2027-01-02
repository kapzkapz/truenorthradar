export const metadata = {
  title: '0–100 Infrastructure Risk Score Guide | TrueNorthRadar',
  description: 'Understand how TrueNorthRadar scores Telecom, Cyber, Supply Chain, Power, Water, Weather, and Healthcare stability from 0 to 100 in real time.',
  keywords: ['infrastructure risk score', '0-100 stability index', 'cyber outage severity guide', 'Canada public safety scoring', 'TrueNorthRadar guide'],
}
import React from 'react'
import SiteChrome from '@/components/SiteChrome'


export default function GuidePage() {
  const bands = [
    {
      range: '0–30',
      label: 'Low Risk • Normal',
      color: '#10b981',
      pillBg: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)',
      desc: 'Everyday telecom networks, transit corridors, power grids, and healthcare systems are operating normally across the region.',
    },
    {
      range: '31–60',
      label: 'Moderate • Advisory',
      color: '#eab308',
      pillBg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
      desc: 'Localized weather statements, routine federal cyber bulletins, or minor service advisories are active. Essential services remain normal.',
    },
    {
      range: '61–80',
      label: 'Elevated • Disruption',
      color: '#f97316',
      pillBg: 'linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%)',
      desc: 'Confirmed severe weather warnings, regional power outages, or active telecom/cyber incidents requiring household readiness.',
    },
    {
      range: '81–100',
      label: 'High Alert • Emergency',
      color: '#ef4444',
      pillBg: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)',
      desc: 'Declared provincial or national emergency, evacuation order, or widespread critical infrastructure outage. Follow official alerts.',
    },
  ]

  const rules = [
    {
      num: '01',
      title: 'Peak Active Sector Rule',
      desc: 'Your region score automatically reflects the highest active score among Telecom / Cyber, Supply Chain, Power / Weather, and Healthcare so urgent alerts are never hidden.',
    },
    {
      num: '02',
      title: 'Official Agency Weighting',
      desc: 'Direct bulletins from CCCS, Environment & Climate Change Canada, Health Canada, CFIA, CISA, NCSC, and USGS carry higher priority than general news wires.',
    },
    {
      num: '03',
      title: 'Live Recency Boost & Decay',
      desc: 'Fresh alerts reported within the past 6–24 hours receive a live recency boost and automatically decay back to baseline once incidents are resolved.',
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
                .tnr-guide-4row {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }
        @media (max-width: 1024px) {
          .tnr-guide-4row {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 560px) {
          .tnr-guide-4row {
            grid-template-columns: 1fr;
          }
        }
        .tnr-guide-glass-card {
          transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.36s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.32s ease;
        }
        .tnr-guide-glass-card:hover {
          transform: translateY(-3px);
          border-color: rgba(2, 132, 199, 0.55) !important;
          box-shadow: 0 18px 36px rgba(2, 132, 199, 0.14), 0 4px 0 rgba(2, 132, 199, 0.22), inset 0 1.5px 0 rgba(255, 255, 255, 1) !important;
        }
      `}</style>
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 20px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {/* Hero 3D Glassy-Glossy Overview Card + Visual 0–100 Spectrum Bar */}
        <section style={{ ...glass3dCardStyle, borderTop: '4px solid #0284c7', padding: '26px' }}>
          <span style={{ alignSelf: 'flex-start', display: 'inline-block', padding: '4px 12px', borderRadius: '999px', background: 'linear-gradient(135deg, rgba(224,242,254,0.95), rgba(186,230,253,0.85))', border: '1px solid rgba(56, 189, 248, 0.6)', color: '#0369a1', fontSize: '12px', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)' }}>
            Scoring Methodology
          </span>
          <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '4px 0 4px 0', letterSpacing: '-0.02em', color: '#0f172a' }}>
            0–100 Infrastructure Risk Score Guide
          </h1>
          <p style={{ margin: 0, fontSize: '15.5px', color: '#334155', lineHeight: 1.65 }}>
            How TrueNorthRadar converts official government advisories and verified infrastructure telemetry into clear, real-time 0–100 readiness scores across four severity bands.
          </p>

          {/* 3D Sculpted 0–100 Visual Spectrum Scale Bar */}
          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ height: '12px', borderRadius: '999px', background: 'linear-gradient(90deg, #10b981 0%, #34d399 28%, #eab308 48%, #f97316 74%, #ef4444 100%)', boxShadow: 'inset 0 1.5px 1px rgba(255,255,255,0.7), 0 4px 12px rgba(2,132,199,0.16)', position: 'relative' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800, color: '#475569' }}>
              <span>0 • Normal</span>
              <span>31 • Advisory</span>
              <span>61 • Elevated</span>
              <span>81–100 • High Alert</span>
            </div>
          </div>
        </section>

        {/* 4 Severity Band 3D Glassy-Glossy Cards */}
        <section aria-label="Severity Bands" className="tnr-guide-4row">
          {bands.map((b) => (
            <div key={b.range} className="tnr-guide-glass-card" style={{ ...glass3dCardStyle, padding: '18px 16px', borderLeft: `5px solid ${b.color}` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: '6px' }}>
                <h2 style={{ fontSize: '13.5px', fontWeight: 800, margin: 0, color: '#0f172a', lineHeight: 1.2, whiteSpace: 'nowrap' }}>{b.label}</h2>
                <span style={{ padding: '3px 9px', borderRadius: '999px', background: b.pillBg, border: `1.5px solid ${b.color}`, color: '#0f172a', fontSize: '12px', whiteSpace: 'nowrap', fontWeight: 800, flexShrink: 0, boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.92), 0 3px 8px rgba(15,23,42,0.08)' }}>
                  {b.range}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '14.5px', color: '#475569', lineHeight: 1.6 }}>{b.desc}</p>
            </div>
          ))}
        </section>

        {/* 3 Calculation Pillars in Matching 3D Glassy-Glossy Cards */}
        <section aria-label="Calculation Methodology" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {rules.map((r) => (
            <div key={r.num} className="tnr-guide-glass-card" style={glass3dCardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '9px', background: 'linear-gradient(145deg, #e0f2fe 0%, #bae6fd 100%)', border: '1px solid rgba(2, 132, 199, 0.35)', color: '#0369a1', fontSize: '12px', fontWeight: 800, boxShadow: 'inset 0 1px 0 #ffffff, 0 2px 6px rgba(2, 132, 199, 0.14)', flexShrink: 0 }}>
                  {r.num}
                </span>
                <h2 style={{ fontSize: '15.5px', fontWeight: 800, margin: 0, color: '#0f172a', whiteSpace: 'nowrap' }}>{r.title}</h2>
              </div>
              <p style={{ margin: 0, fontSize: '14.5px', color: '#475569', lineHeight: 1.62 }}>{r.desc}</p>
            </div>
          ))}
        </section>
      </main>
    </SiteChrome>
  )
}