'use client'

import React, { useState } from 'react'

export interface RegionItem {
  id: string
  regionCode: string
  name: string
  regionGroup: string
  lat: number
  lng: number
  threatScore: number
  emergencyStatus: 'normal' | 'advisory' | 'disruption' | 'emergency'
  telecomStatus: string
  supplyChainStatus: string
  powerWaterStatus: string
  healthcareStatus: string
  briefingSummary?: string
}

export interface IncidentItem {
  id: string
  title: string
  category: string
  regionCode: string
  sourceFeed?: string
  sourceLat?: number
  sourceLng?: number
  targetLat?: number
  targetLng?: number
  externalUrl?: string
  createdAt: string
}

const DEFAULT_REGIONS: RegionItem[] = [
  {
    id: 'ca-on',
    regionCode: 'CA-ON',
    name: 'Ontario, Canada',
    regionGroup: 'Canada',
    lat: 43.6532,
    lng: -79.3832,
    threatScore: 42,
    emergencyStatus: 'advisory',
    telecomStatus: 'normal',
    supplyChainStatus: 'normal',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary: 'Monitoring Ontario municipal, transit, and financial infrastructure.',
  },
  {
    id: 'ca-qc',
    regionCode: 'CA-QC',
    name: 'Quebec, Canada',
    regionGroup: 'Canada',
    lat: 45.5017,
    lng: -73.5673,
    threatScore: 38,
    emergencyStatus: 'advisory',
    telecomStatus: 'normal',
    supplyChainStatus: 'normal',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary: 'Hydro-Quebec and Montreal telecom networks within normal baseline.',
  },
  {
    id: 'ca-bc',
    regionCode: 'CA-BC',
    name: 'British Columbia, Canada',
    regionGroup: 'Canada',
    lat: 49.2827,
    lng: -123.1207,
    threatScore: 35,
    emergencyStatus: 'normal',
    telecomStatus: 'normal',
    supplyChainStatus: 'normal',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary: 'Pacific port logistics and provincial grids operating normally.',
  },
]

const DEFAULT_INCIDENTS: IncidentItem[] = [
  {
    id: 'inc-1',
    title: 'Canadian & Global Infrastructure Telemetry Active',
    category: 'emergency',
    regionCode: 'CA-ON',
    sourceFeed: 'CCCS Gov Canada',
    sourceLat: 55.75,
    sourceLng: 37.61,
    targetLat: 43.6532,
    targetLng: -79.3832,
    createdAt: '2026-12-26T00:00:00.000Z',
  },
]

function projectCoords(lat: number, lng: number): [number, number] {
  const x = ((lng + 180) / 360) * 1000
  const y = ((90 - lat) / 180) * 500
  return [x, y]
}

export default function RadarClient({
  cmsRegions,
  cmsIncidents,
}: {
  cmsRegions: RegionItem[]
  cmsIncidents: IncidentItem[]
}) {
  const regions = cmsRegions && cmsRegions.length > 0 ? cmsRegions : DEFAULT_REGIONS
  const incidents = cmsIncidents && cmsIncidents.length > 0 ? cmsIncidents : DEFAULT_INCIDENTS

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(
    regions.find((r) => r.regionCode === 'CA-ON') || regions[0]
  )
  const [viewMode, setViewMode] = useState<'Canada' | 'Global'>('Canada')
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [modalOpen, setModalOpen] = useState<boolean>(false)

  const statusColor = (status: string) => {
    if (status === 'emergency' || status === 'blackout' || status === 'shortage') return '#ef4444'
    if (status === 'disruption' || status === 'delayed' || status === 'degraded') return '#f97316'
    if (status === 'advisory' || status === 'diversion') return '#eab308'
    return '#10b981'
  }

  const statusBadgeText = (status: string) => {
    if (status === 'emergency') return 'EMERGENCY'
    if (status === 'disruption') return 'DISRUPTION'
    if (status === 'advisory') return 'ADVISORY'
    return 'NORMAL'
  }

  const viewBox = viewMode === 'Canada' ? '120 35 310 175' : '0 0 1000 500'

  const filteredIncidents = incidents.filter((inc) => {
    if (activeFilter !== 'all' && inc.category !== activeFilter) return false
    return true
  })

  const matchingRegions = regions.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.regionCode.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const canadianRegions = matchingRegions
    .filter((r) => r.regionGroup === 'Canada' || r.regionCode.startsWith('CA-'))
    .sort((a, b) => {
      const order = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-MB', 'CA-SK', 'CA-NS', 'CA-NB', 'CA-NL', 'CA-PE', 'CA-NT', 'CA-YT', 'CA-NU']
      const ia = order.indexOf(a.regionCode)
      const ib = order.indexOf(b.regionCode)
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })

  const globalRegions = matchingRegions.filter(
    (r) => r.regionGroup !== 'Canada' && !r.regionCode.startsWith('CA-')
  )

  const emergencyAlert = regions.find((r) => r.emergencyStatus === 'emergency')

  return (
    <div style={{ background: '#090d16', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif', minHeight: '100vh' }}>
            {/* TOP NAVIGATION MENU (SINGLE ROW: LINKS LEFT, VIEW CONTROLS RIGHT) */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '10px 18px', background: '#0f172a', borderBottom: '1px solid #1e293b', overflowX: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', whiteSpace: 'nowrap' }}>
          <a href="#radar" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://w3.org">
              <defs>
                <linearGradient id="tnrGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
              </defs>
              <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="url(#tnrGrad)" strokeWidth="2" />
              <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
              <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
              <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
              <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
              <circle cx="22.5" cy="10.5" r="2" fill="#ef4444" />
            </svg>
            <span style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc', lineHeight: 1 }}>
              TrueNorth<span style={{ color: '#38bdf8' }}>Radar</span>
            </span>
          </a>
          <nav style={{ display: 'flex', gap: '14px', fontSize: '13px', fontWeight: 600 }}>
            <a href="#radar" style={{ color: '#e2e8f0', textDecoration: 'none' }}>📡 Live Radar</a>
            <a href="#about" style={{ color: '#94a3b8', textDecoration: 'none' }}>💡 About &amp; Benefits</a>
            <a href="#preparedness" style={{ color: '#94a3b8', textDecoration: 'none' }}>🛡️ Citizen Guide</a>
            <a href="#sources" style={{ color: '#94a3b8', textDecoration: 'none' }}>📊 Data Sources</a>
            <a href="/about" style={{ color: '#38bdf8', textDecoration: 'none' }}>👤 Founder &amp; Creator</a>
          </nav>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', whiteSpace: 'nowrap', marginLeft: 'auto' }}>
          <button
            onClick={() => setViewMode('Canada')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #334155',
              background: viewMode === 'Canada' ? '#0284c7' : '#1e293b',
              color: '#fff',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            🇨🇦 Canada View
          </button>
          <button
            onClick={() => setViewMode('Global')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #334155',
              background: viewMode === 'Global' ? '#0284c7' : '#1e293b',
              color: '#fff',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            🌍 Global View
          </button>
          <a
            href="/admin"
            style={{ padding: '6px 11px', fontSize: '12px', color: '#cbd5e1', textDecoration: 'none', border: '1px solid #334155', borderRadius: '6px', background: '#1e293b' }}
          >
            Admin ↗
          </a>
        </div>
      </header>

      {/* ACTIVE EMERGENCY BANNER */}
      {emergencyAlert && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 20px', background: 'rgba(239, 68, 68, 0.18)', borderBottom: '1px solid #991b1b', fontSize: '13px' }}>
          <div>
            <strong style={{ color: '#fca5a5', marginRight: '8px' }}>🔴 ACTIVE EMERGENCY ALERT:</strong>
            <span>{emergencyAlert.name} — {emergencyAlert.briefingSummary}</span>
          </div>
          <button
            onClick={() => {
              setSelectedRegion(emergencyAlert)
              setModalOpen(true)
            }}
            style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 700 }}
          >
            Read Briefing →
          </button>
        </div>
      )}

      {/* MAIN INTERACTIVE RADAR WORKSPACE */}
      <section id="radar" style={{ display: 'flex', flexWrap: 'wrap', minHeight: 'calc(100vh - 62px)', borderBottom: '1px solid #1e293b' }}>
        {/* LEFT SIDEBAR: SEARCH + CANADIAN PROVINCES + GLOBAL REGIONS + FILTERS */}
        <aside style={{ width: '280px', flexShrink: 0, background: '#0f172a', borderRight: '1px solid #1e293b', padding: '16px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 Search province or country..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '9px 12px',
                borderRadius: '6px',
                border: '1px solid #334155',
                background: '#090d16',
                color: '#f8fafc',
                fontSize: '13px',
                marginBottom: '14px',
              }}
            />

            <div style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', marginBottom: '8px', letterSpacing: '0.05em' }}>
              🇨🇦 CANADIAN PROVINCES
            </div>
            <div style={{ maxHeight: '260px', overflowY: 'auto', paddingRight: '4px' }}>
              {canadianRegions.map((reg) => (
                <div
                  key={reg.id}
                  onClick={() => {
                    setSelectedRegion(reg)
                    setViewMode('Canada')
                  }}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    marginBottom: '4px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent',
                    border: selectedRegion.regionCode === reg.regionCode ? '1px solid #38bdf8' : '1px solid transparent',
                    fontSize: '14px',
                  }}
                >
                  <span>{reg.name.replace(', Canada', '')}</span>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                </div>
              ))}
            </div>

            <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', marginTop: '14px', marginBottom: '8px', letterSpacing: '0.05em' }}>
              🌍 GLOBAL REGIONS
            </div>
            {globalRegions.map((reg) => (
              <div
                key={reg.id}
                onClick={() => {
                  setSelectedRegion(reg)
                  setViewMode('Global')
                }}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  marginBottom: '4px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent',
                  border: selectedRegion.regionCode === reg.regionCode ? '1px solid #38bdf8' : '1px solid transparent',
                  fontSize: '14px',
                }}
              >
                <span>{reg.name}</span>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
              </div>
            ))}
          </div>

          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', marginBottom: '8px', letterSpacing: '0.05em' }}>
              FILTER LIVE EVENTS
            </div>
            {[
              { id: 'all', label: 'All Live Events' },
              { id: 'emergency', label: '🔴 Gov Emergencies' },
              { id: 'outage', label: '⚡ Power & Internet Outages' },
              { id: 'supply_chain', label: '🚚 Food & Fuel Supply' },
              { id: 'hacked_site', label: '🟣 Hacked Websites' },
              { id: 'ddos', label: '🔵 DDoS & Ransomware' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveFilter(cat.id)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 12px',
                  marginBottom: '5px',
                  borderRadius: '6px',
                  border: 'none',
                  background: activeFilter === cat.id ? '#0284c7' : '#1e293b',
                  color: '#f8fafc',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: 500,
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </aside>

        {/* CENTER INTERACTIVE SVG RADAR MAP */}
        <main style={{ flex: 1, minWidth: '340px', minHeight: '520px', position: 'relative', background: 'radial-gradient(circle at center, #0f172a 0%, #060911 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '14px', left: '16px', background: 'rgba(15, 23, 42, 0.9)', border: '1px solid #1e293b', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', color: '#38bdf8', fontWeight: 600 }}>
            ● LIVE TELEMETRY STREAM ({filteredIncidents.length} Active Signals)
          </div>

          <svg viewBox={viewBox} style={{ width: '100%', height: '100%' }} preserveAspectRatio="xMidYMid meet">
            <defs>
              <pattern id="radarGrid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1e293b" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="1000" height="500" fill="url(#radarGrid)" />

            <g fill="#162238" stroke="#283b5c" strokeWidth="1.2">
              <path d="M 110,65 L 175,45 L 250,42 L 320,55 L 345,95 L 325,130 L 295,145 L 285,185 L 255,215 L 220,210 L 195,170 L 160,130 L 115,95 Z" />
              <path d="M 355,32 L 415,28 L 425,65 L 375,78 Z" />
              <path d="M 285,245 L 345,260 L 375,320 L 340,415 L 305,435 L 290,340 Z" />
              <path d="M 465,65 L 545,55 L 585,85 L 565,135 L 485,140 L 465,105 Z" />
              <path d="M 470,155 L 555,155 L 595,225 L 555,345 L 515,350 L 485,245 L 455,205 Z" />
              <path d="M 585,60 L 795,55 L 875,95 L 845,185 L 755,225 L 655,205 L 590,145 Z" />
              <path d="M 785,285 L 875,285 L 885,350 L 795,355 Z" />
            </g>

            {filteredIncidents.map((inc, idx) => {
              const sLat = inc.sourceLat ?? (35 + ((idx * 17) % 30))
              const sLng = inc.sourceLng ?? (-20 + ((idx * 47) % 140))
              const tLat = inc.targetLat ?? selectedRegion.lat
              const tLng = inc.targetLng ?? selectedRegion.lng
              const [x1, y1] = projectCoords(sLat, sLng)
              const [x2, y2] = projectCoords(tLat, tLng)
              const cx = (x1 + x2) / 2
              const cy = Math.min(y1, y2) - 35
              const arcColor =
                inc.category === 'emergency'
                  ? '#ef4444'
                  : inc.category === 'outage'
                  ? '#f97316'
                  : inc.category === 'hacked_site'
                  ? '#c084fc'
                  : '#38bdf8'

              return (
                <g key={inc.id}>
                  <path
                    d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                    fill="none"
                    stroke={arcColor}
                    strokeWidth={viewMode === 'Canada' ? 1.5 : 2.2}
                    strokeDasharray="6 6"
                  >
                    <animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.1s" repeatCount="indefinite" />
                  </path>
                  <circle cx={x1} cy={y1} r={viewMode === 'Canada' ? 2 : 3} fill="#94a3b8" />
                  <circle cx={x2} cy={y2} r={viewMode === 'Canada' ? 2.5 : 3.5} fill={arcColor}>
                    <animate attributeName="opacity" values="1;0.3;1" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                </g>
              )
            })}

            {regions.map((reg) => {
              const [cx, cy] = projectCoords(reg.lat, reg.lng)
              const color = statusColor(reg.emergencyStatus)
              const isSelected = selectedRegion.regionCode === reg.regionCode
              const baseR = viewMode === 'Canada' ? 4.5 : 6.5
              return (
                <g key={reg.id} onClick={() => setSelectedRegion(reg)} style={{ cursor: 'pointer' }}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? baseR * 1.45 : baseR}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  <text x={cx + baseR + 4} y={cy + 3} fill="#f8fafc" fontSize={viewMode === 'Canada' ? '7.5' : '10'} fontWeight="700">
                    {reg.regionCode}
                  </text>
                </g>
              )
            })}
          </svg>

          <div style={{ position: 'absolute', bottom: '16px', left: '16px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #334155', padding: '10px 16px', borderRadius: '8px', fontSize: '12px', display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
            <span>🔴 State of Emergency</span>
            <span>🟠 Outage / Supply Disruption</span>
            <span>🟡 Gov Advisory</span>
            <span>🟢 Normal Baseline</span>
          </div>
        </main>

        {/* RIGHT SIDEBAR: REGIONAL DOSSIER & READABLE LIVE FEED */}
        <aside style={{ width: '370px', flexShrink: 0, background: '#0f172a', borderLeft: '1px solid #1e293b', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#1e293b', padding: '16px', borderRadius: '8px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '17px', fontWeight: 700 }}>📍 {selectedRegion.name}</span>
              <span style={{ fontSize: '12px', fontWeight: 800, padding: '4px 10px', borderRadius: '5px', background: statusColor(selectedRegion.emergencyStatus), color: '#000' }}>
                {statusBadgeText(selectedRegion.emergencyStatus)} • {selectedRegion.threatScore}/100
              </span>
            </div>

            <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', marginTop: '12px', marginBottom: '6px' }}>
              INFRASTRUCTURE HEALTH STATUS
            </div>
            {[
              { label: 'Telecom & Internet', val: selectedRegion.telecomStatus },
              { label: 'Food & Fuel Supply', val: selectedRegion.supplyChainStatus },
              { label: 'Power & Water Grid', val: selectedRegion.powerWaterStatus },
              { label: 'Healthcare & Civic', val: selectedRegion.healthcareStatus },
            ].map((row) => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #334155', fontSize: '13px' }}>
                <span style={{ color: '#e2e8f0' }}>{row.label}</span>
                <strong style={{ color: statusColor(row.val), textTransform: 'uppercase' }}>{row.val}</strong>
              </div>
            ))}

            <p style={{ fontSize: '13px', color: '#e2e8f0', marginTop: '12px', lineHeight: 1.6 }}>
              {selectedRegion.briefingSummary || 'No active civilian disruptions reported.'}
            </p>

            <button
              onClick={() => setModalOpen(true)}
              style={{ marginTop: '10px', width: '100%', padding: '10px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 700, cursor: 'pointer', fontSize: '13px' }}
            >
              Open Full Regional Briefing & Guidance ↗
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', maxHeight: '420px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', marginBottom: '10px', letterSpacing: '0.05em' }}>
              LIVE INCIDENT FEED ({filteredIncidents.length})
            </div>
            {filteredIncidents.map((item) => (
              <div key={item.id} style={{ padding: '12px', background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#38bdf8', marginBottom: '6px', fontWeight: 600 }}>
                  <span>[{item.regionCode}] • {item.category.replace('_', ' ').toUpperCase()}</span>
                  <span>{item.sourceFeed}</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, lineHeight: 1.45, color: '#f1f5f9' }}>
                  {item.title}
                </div>
                {item.externalUrl && (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-block', marginTop: '6px', fontSize: '12px', color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}
                  >
                    Verify Official Source ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        </aside>
      </section>

      {/* ABOUT & BENEFITS SECTION (CLEAR, READABLE & ADSENSE READY) */}
      <section id="about" style={{ maxWidth: '1140px', margin: '0 auto', padding: '56px 24px', lineHeight: 1.7 }}>
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 44px auto' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            ABOUT TRUENORTHRADAR
          </span>
          <h1 style={{ fontSize: '30px', fontWeight: 800, margin: '10px 0 14px 0', color: '#f8fafc' }}>
            Real-Time Cyber & Infrastructure Awareness for Canadians
          </h1>
          <p style={{ fontSize: '16px', color: '#cbd5e1', margin: 0 }}>
            TrueNorthRadar translates complex global cyberattacks, internet routing drops, and utility outages into plain-English regional briefings—helping Canadians see how digital events impact everyday life, power grids, banking, and supply chains.
          </p>
        </div>

        {/* 4 KEY BENEFITS GRID */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '48px' }}>
          {[
            {
              icon: '🏠',
              title: 'Everyday Households',
              desc: 'Quickly check whether a local internet slowdown, payment terminal outage, or utility disruption is an isolated home issue or a wider provincial event.',
            },
            {
              icon: '🏢',
              title: 'Canadian Businesses',
              desc: 'Monitor regional telecom stability, ransomware trends, and federal cyber advisories to protect point-of-sale systems and remote teams.',
            },
            {
              icon: '🚚',
              title: 'Logistics & Supply Chains',
              desc: 'Track port, freight, fuel, and cold-chain disruptions across Ontario, Quebec, BC, and major North American trade corridors.',
            },
            {
              icon: '🛡️',
              title: 'IT & Community Planners',
              desc: 'View live telemetry streams from government cyber centres and academic network monitors in one distraction-free dark-mode dashboard.',
            },
          ].map((card) => (
            <div key={card.title} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '22px' }}>
              <div style={{ fontSize: '28px', marginBottom: '10px' }}>{card.icon}</div>
              <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '0 0 8px 0', color: '#f8fafc' }}>{card.title}</h3>
              <p style={{ fontSize: '14px', color: '#cbd5e1', margin: 0 }}>{card.desc}</p>
            </div>
          ))}
        </div>

        {/* CITIZEN PREPAREDNESS & DATA SOURCES */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          <div id="preparedness" style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 12px 0', color: '#38bdf8' }}>
              🛡️ Practical Citizen Readiness Checklist
            </h2>
            <ul style={{ margin: 0, paddingLeft: '20px', color: '#cbd5e1', fontSize: '14px', lineHeight: 1.8 }}>
              <li>Keep a small amount of backup cash in case local debit or credit networks go offline.</li>
              <li>Save offline copies of important phone numbers, prescriptions, and household emergency plans.</li>
              <li>Keep a battery-powered radio and charged power bank ready during severe weather or grid advisories.</li>
              <li>Always confirm local evacuations or emergencies through official provincial and municipal emergency channels.</li>
            </ul>
          </div>

          <div id="sources" style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 12px 0', color: '#38bdf8' }}>
              📊 Verified Open-Data Telemetry Sources
            </h2>
            <p style={{ fontSize: '14px', color: '#cbd5e1', margin: '0 0 12px 0' }}>
              TrueNorthRadar refreshes every 15 minutes using publicly verified intelligence feeds:
            </p>
            <ul style={{ margin: 0, paddingLeft: '20px', color: '#cbd5e1', fontSize: '14px', lineHeight: 1.8 }}>
              <li><strong>Canadian Centre for Cyber Security (CCCS):</strong> Official federal alerts and advisories.</li>
              <li><strong>Georgia Tech IODA:</strong> Internet outage detection and BGP routing telemetry.</li>
              <li><strong>abuse.ch URLhaus:</strong> Verified compromised domains and active malware hosts.</li>
              <li><strong>GDELT Global Wire:</strong> Real-time global news indexing on supply chain and infrastructure disruptions.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer style={{ borderTop: '1px solid #1e293b', background: '#0f172a', padding: '24px', textAlign: 'center', fontSize: '13px', color: '#94a3b8' }}>
        <p style={{ margin: '0 0 6px 0', color: '#cbd5e1', fontWeight: 600 }}>
          TrueNorthRadar — Public Cyber & Infrastructure Situational Awareness
        </p>
        <p style={{ margin: 0 }}>
          Informational monitoring only. During an active life-safety emergency, always follow official local, provincial, or federal emergency authorities.
        </p>
      </footer>

      {/* FULL REGIONAL BRIEFING MODAL */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '16px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '10px', width: '100%', maxWidth: '620px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '19px' }}>📍 {selectedRegion.name} — Regional Briefing</h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '15px', lineHeight: 1.65, color: '#e2e8f0', marginTop: '16px' }}>
              {selectedRegion.briefingSummary}
            </p>
            <div style={{ background: '#090d16', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b', marginTop: '14px', fontSize: '14px' }}>
              <strong style={{ color: '#38bdf8' }}>Recommended Civilian Steps:</strong>
              <ul style={{ margin: '8px 0 0 18px', color: '#cbd5e1', lineHeight: 1.7 }}>
                <li>Keep offline copies of emergency contacts and medical prescriptions.</li>
                <li>Maintain small backup cash in case local payment terminals go offline.</li>
                <li>Verify outages via official provincial or federal advisories before traveling.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}