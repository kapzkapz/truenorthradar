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
    threatScore: 84,
    emergencyStatus: 'emergency',
    telecomStatus: 'degraded',
    supplyChainStatus: 'delayed',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary:
      'Municipal cyber incident impacting regional transit portals and Hwy 401 cold-chain logistics routing. Emergency services remain fully operational.',
  },
  {
    id: 'ca-bc',
    regionCode: 'CA-BC',
    name: 'British Columbia, Canada',
    regionGroup: 'Canada',
    lat: 49.2827,
    lng: -123.1207,
    threatScore: 62,
    emergencyStatus: 'disruption',
    telecomStatus: 'normal',
    supplyChainStatus: 'delayed',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary:
      'Port logistics scheduling system experiencing ransomware-related latency; fuel and freight terminals operating on manual backup dispatch.',
  },
  {
    id: 'ca-qc',
    regionCode: 'CA-QC',
    name: 'Quebec, Canada',
    regionGroup: 'Canada',
    lat: 45.5017,
    lng: -73.5673,
    threatScore: 45,
    emergencyStatus: 'advisory',
    telecomStatus: 'normal',
    supplyChainStatus: 'normal',
    powerWaterStatus: 'advisory',
    healthcareStatus: 'normal',
    briefingSummary:
      'CCCS advisory issued regarding elevated DDoS probing against provincial utility and municipal portals.',
  },
  {
    id: 'ca-ab',
    regionCode: 'CA-AB',
    name: 'Alberta, Canada',
    regionGroup: 'Canada',
    lat: 51.0447,
    lng: -114.0719,
    threatScore: 28,
    emergencyStatus: 'normal',
    telecomStatus: 'normal',
    supplyChainStatus: 'normal',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary: 'Energy grid and provincial telecom networks operating within normal baseline parameters.',
  },
  {
    id: 'us-ny',
    regionCode: 'US',
    name: 'United States (Northeast)',
    regionGroup: 'North America',
    lat: 40.7128,
    lng: -74.006,
    threatScore: 58,
    emergencyStatus: 'advisory',
    telecomStatus: 'degraded',
    supplyChainStatus: 'normal',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary: 'CISA & IODA telemetry detect localized BGP routing anomalies and elevated botnet traffic.',
  },
  {
    id: 'eu-de',
    regionCode: 'DE',
    name: 'Germany (Central Europe)',
    regionGroup: 'Europe',
    lat: 52.52,
    lng: 13.405,
    threatScore: 51,
    emergencyStatus: 'advisory',
    telecomStatus: 'normal',
    supplyChainStatus: 'delayed',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary: 'CERT-Bund alert active for industrial supply-chain phishing and DDoS waves.',
  },
  {
    id: 'ap-jp',
    regionCode: 'JP',
    name: 'Japan (Tokyo Hub)',
    regionGroup: 'Asia-Pacific',
    lat: 35.6762,
    lng: 139.6503,
    threatScore: 34,
    emergencyStatus: 'normal',
    telecomStatus: 'normal',
    supplyChainStatus: 'normal',
    powerWaterStatus: 'normal',
    healthcareStatus: 'normal',
    briefingSummary: 'JPCERT telemetry stable; routine automated botnet scanning mitigated at edge.',
  },
]

const DEFAULT_INCIDENTS: IncidentItem[] = [
  {
    id: 'inc-1',
    title: 'Municipal & Transit Portal Cyber Disruption (Southern Ontario)',
    category: 'emergency',
    regionCode: 'CA-ON',
    sourceFeed: 'CCCS / Gov',
    sourceLat: 55.75,
    sourceLng: 37.61,
    targetLat: 43.65,
    targetLng: -79.38,
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    id: 'inc-2',
    title: 'Regional ISP BGP Route Drop Detected (Greater Toronto / Ottawa)',
    category: 'outage',
    regionCode: 'CA-ON',
    sourceFeed: 'Georgia Tech IODA',
    sourceLat: 40.71,
    sourceLng: -74.0,
    targetLat: 45.42,
    targetLng: -75.69,
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    id: 'inc-3',
    title: 'Port Freight Dispatch Ransomware Delay (Vancouver)',
    category: 'supply_chain',
    regionCode: 'CA-BC',
    sourceFeed: 'GDELT / Verified',
    sourceLat: 39.9,
    sourceLng: 116.4,
    targetLat: 49.28,
    targetLng: -123.12,
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    id: 'inc-4',
    title: 'Automated Botnet C2 & Hacked Web Defacement Wave',
    category: 'hacked_site',
    regionCode: 'CA-QC',
    sourceFeed: 'abuse.ch URLhaus',
    sourceLat: 52.37,
    sourceLng: 4.89,
    targetLat: 45.5,
    targetLng: -73.56,
    createdAt: '2026-12-26T00:00:00.000Z',
  },
]

// Equirectangular projection helper (1000 x 500 SVG coordinate space)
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

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(regions.find((r) => r.regionCode === 'CA-ON') || regions[0])
  const [viewMode, setViewMode] = useState<'Canada' | 'Global'>('Canada')
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [modalOpen, setModalOpen] = useState<boolean>(false)

  const statusColor = (status: string) => {
    if (status === 'emergency' || status === 'blackout' || status === 'shortage') return '#ef4444'
    if (status === 'disruption' || status === 'delayed' || status === 'degraded') return '#f97316'
    if (status === 'advisory' || status === 'diversion') return '#eab308'
    return '#10b981'
  }

  // SVG viewBox focuses tightly on Canada/North America or expands to full World
  const viewBox = viewMode === 'Canada' ? '120 35 310 175' : '0 0 1000 500'

  const filteredIncidents = incidents.filter((inc) => {
    if (activeFilter !== 'all' && inc.category !== activeFilter) return false
    return true
  })

  const emergencyAlert = regions.find((r) => r.emergencyStatus === 'emergency')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#090d16', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <style>{`
        @keyframes dashFlow {
          to { stroke-dashoffset: -24; }
        }
        @keyframes pulseRing {
          0% { r: 5; opacity: 0.9; }
          100% { r: 16; opacity: 0; }
        }
        .attack-arc {
          stroke-dasharray: 6, 6;
          animation: dashFlow 1.2s linear infinite;
        }
        .pulse-circle {
          animation: pulseRing 2s ease-out infinite;
        }
      `}</style>

      {/* TOP NAVIGATION BAR */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 18px', background: '#0f172a', borderBottom: '1px solid #1e293b' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '0.05em', color: '#38bdf8' }}>
            🛡️ TRUENORTHRADAR
          </span>
          <span style={{ fontSize: '11px', color: '#94a3b8', borderLeft: '1px solid #334155', paddingLeft: '10px' }}>
            GLOBAL CYBER & INFRASTRUCTURE MONITOR
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={() => setViewMode('Canada')}
            style={{
              padding: '6px 12px',
              borderRadius: '4px',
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
              borderRadius: '4px',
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
            style={{ padding: '6px 10px', fontSize: '11px', color: '#94a3b8', textDecoration: 'none', border: '1px solid #1e293b', borderRadius: '4px' }}
          >
            CMS Admin ↗
          </a>
        </div>
      </header>

      {/* BREAKING EMERGENCY BANNER */}
      {emergencyAlert && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 18px', background: 'rgba(239, 68, 68, 0.15)', borderBottom: '1px solid #7f1d1d', fontSize: '12px' }}>
          <div>
            <strong style={{ color: '#ef4444', marginRight: '8px' }}>🔴 ACTIVE STATE OF EMERGENCY:</strong>
            <span>{emergencyAlert.name} — {emergencyAlert.briefingSummary}</span>
          </div>
          <button
            onClick={() => {
              setSelectedRegion(emergencyAlert)
              setModalOpen(true)
            }}
            style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}
          >
            Inspect Briefing →
          </button>
        </div>
      )}

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* LEFT RAIL */}
        <aside style={{ width: '260px', background: '#0f172a', borderRight: '1px solid #1e293b', padding: '14px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#38bdf8', marginBottom: '8px', letterSpacing: '0.06em' }}>
              🇨🇦 CANADIAN PROVINCES
            </div>
            {regions
              .filter((r) => r.regionGroup === 'Canada' || r.regionCode.startsWith('CA-'))
              .sort((a, b) => {
                const order = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-MB', 'CA-SK', 'CA-NS', 'CA-NB', 'CA-NL', 'CA-PE', 'CA-NT', 'CA-YT', 'CA-NU']
                const ia = order.indexOf(a.regionCode)
                const ib = order.indexOf(b.regionCode)
                return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
              })
              .map((reg) => (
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
                    padding: '7px 10px',
                    marginBottom: '3px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent',
                    border: selectedRegion.regionCode === reg.regionCode ? '1px solid #38bdf8' : '1px solid transparent',
                    fontSize: '13px',
                  }}
                >
                  <span>{reg.name.replace(', Canada', '')}</span>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                </div>
              ))}

            <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', marginTop: '14px', marginBottom: '8px', letterSpacing: '0.06em' }}>
              🌍 GLOBAL REGIONS
            </div>
            {regions
              .filter((r) => r.regionGroup !== 'Canada' && !r.regionCode.startsWith('CA-'))
              .map((reg) => (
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
                    padding: '7px 10px',
                    marginBottom: '3px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent',
                    border: selectedRegion.regionCode === reg.regionCode ? '1px solid #38bdf8' : '1px solid transparent',
                    fontSize: '13px',
                  }}
                >
                  <span>{reg.name}</span>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                </div>
              ))}
          </div>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: '8px', letterSpacing: '0.06em' }}>
              FILTER CATEGORIES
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
                  padding: '7px 10px',
                  marginBottom: '4px',
                  borderRadius: '4px',
                  border: 'none',
                  background: activeFilter === cat.id ? '#0284c7' : '#1e293b',
                  color: '#f8fafc',
                  cursor: 'pointer',
                  fontSize: '12px',
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </aside>

        {/* CENTER SELF-CONTAINED SVG RADAR CANVAS */}
        <main style={{ flex: 1, position: 'relative', background: 'radial-gradient(circle at center, #0f172a 0%, #060911 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <svg
            viewBox={viewBox}
            style={{ width: '100%', height: '100%', transition: 'all 0.5s ease' }}
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Latitude / Longitude Radar Grid */}
            <defs>
              <pattern id="radarGrid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1e293b" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="1000" height="500" fill="url(#radarGrid)" />

            {/* Stylized Continents & Canada Silhouette */}
            <g fill="#162238" stroke="#283b5c" strokeWidth="1.2">
              {/* Canada & North America */}
              <path d="M 110,65 L 175,45 L 250,42 L 320,55 L 345,95 L 325,130 L 295,145 L 285,185 L 255,215 L 220,210 L 195,170 L 160,130 L 115,95 Z" />
              {/* Greenland */}
              <path d="M 355,32 L 415,28 L 425,65 L 375,78 Z" />
              {/* South America */}
              <path d="M 285,245 L 345,260 L 375,320 L 340,415 L 305,435 L 290,340 Z" />
              {/* Europe */}
              <path d="M 465,65 L 545,55 L 585,85 L 565,135 L 485,140 L 465,105 Z" />
              {/* Africa */}
              <path d="M 470,155 L 555,155 L 595,225 L 555,345 L 515,350 L 485,245 L 455,205 Z" />
              {/* Asia */}
              <path d="M 585,60 L 795,55 L 875,95 L 845,185 L 755,225 L 655,205 L 590,145 Z" />
              {/* Australia */}
              <path d="M 785,285 L 875,285 L 885,350 L 795,355 Z" />
            </g>

            {/* Animated Cyber Attack Arcs (Native SVG Animation + Guaranteed Live Coordinates) */}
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
                    <animate
                      attributeName="stroke-dashoffset"
                      from="24"
                      to="0"
                      dur="1.1s"
                      repeatCount="indefinite"
                    />
                  </path>
                  <circle cx={x1} cy={y1} r={viewMode === 'Canada' ? 2 : 3} fill="#94a3b8" />
                  <circle cx={x2} cy={y2} r={viewMode === 'Canada' ? 2.5 : 3.5} fill={arcColor}>
                    <animate attributeName="opacity" values="1;0.3;1" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                </g>
              )
            })}

            {/* Clickable Regional Nodes */}
            {regions.map((reg) => {
              const [cx, cy] = projectCoords(reg.lat, reg.lng)
              const color = statusColor(reg.emergencyStatus)
              const isSelected = selectedRegion.regionCode === reg.regionCode
              const baseR = viewMode === 'Canada' ? 4.5 : 6.5
              return (
                <g
                  key={reg.id}
                  onClick={() => setSelectedRegion(reg)}
                  style={{ cursor: 'pointer' }}
                >
                  {reg.emergencyStatus === 'emergency' && (
                    <circle cx={cx} cy={cy} r={baseR * 2.2} fill={color} className="pulse-circle" />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? baseR * 1.4 : baseR}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  <text
                    x={cx + baseR + 4}
                    y={cy + 3}
                    fill="#f8fafc"
                    fontSize={viewMode === 'Canada' ? '7.5' : '10'}
                    fontWeight="600"
                  >
                    {reg.regionCode}
                  </text>
                </g>
              )
            })}
          </svg>

          {/* Bottom Legend */}
          <div style={{ position: 'absolute', bottom: '16px', left: '16px', background: 'rgba(15, 23, 42, 0.92)', border: '1px solid #1e293b', padding: '10px 14px', borderRadius: '6px', fontSize: '11px', display: 'flex', gap: '14px' }}>
            <span>🔴 State of Emergency</span>
            <span>🟠 Supply / Outage Disruption</span>
            <span>🟡 Gov Advisory</span>
            <span>🟢 Normal</span>
          </div>
        </main>

        {/* RIGHT DOSSIER & LIVE STREAM */}
        <aside style={{ width: '350px', background: '#0f172a', borderLeft: '1px solid #1e293b', padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#1e293b', padding: '14px', borderRadius: '6px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '15px', fontWeight: 700 }}>📍 {selectedRegion.name}</span>
              <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px', background: statusColor(selectedRegion.emergencyStatus), color: '#000' }}>
                INDEX: {selectedRegion.threatScore}/100
              </span>
            </div>

            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', marginTop: '10px', marginBottom: '6px' }}>
              REAL-WORLD INFRASTRUCTURE MATRIX
            </div>
            {[
              { label: 'Telecom & Internet', val: selectedRegion.telecomStatus },
              { label: 'Food & Fuel Supply', val: selectedRegion.supplyChainStatus },
              { label: 'Power & Water Grid', val: selectedRegion.powerWaterStatus },
              { label: 'Healthcare & Civic', val: selectedRegion.healthcareStatus },
            ].map((row) => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #334155', fontSize: '12px' }}>
                <span>{row.label}</span>
                <strong style={{ color: statusColor(row.val), textTransform: 'uppercase' }}>{row.val}</strong>
              </div>
            ))}

            <p style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '10px', lineHeight: 1.5 }}>
              {selectedRegion.briefingSummary || 'No active civilian disruptions reported.'}
            </p>

            <button
              onClick={() => setModalOpen(true)}
              style={{ marginTop: '10px', width: '100%', padding: '8px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600, cursor: 'pointer', fontSize: '12px' }}
            >
              Open Full Regional Briefing ↗
            </button>
          </div>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: '8px', letterSpacing: '0.06em' }}>
              LIVE GLOBAL & CANADIAN FEED ({filteredIncidents.length})
            </div>
            {filteredIncidents.map((item) => (
              <div key={item.id} style={{ padding: '10px', background: '#090d16', border: '1px solid #1e293b', borderRadius: '5px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#38bdf8', marginBottom: '4px' }}>
                  <span>[{item.regionCode}] • {item.category.toUpperCase()}</span>
                  <span>{item.sourceFeed}</span>
                </div>
                <div style={{ fontSize: '12px', fontWeight: 600 }}>{item.title}</div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* FULL BRIEFING MODAL */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', width: '90%', maxWidth: '600px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '18px' }}>📍 {selectedRegion.name} — Intelligence Briefing</h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#e2e8f0', marginTop: '16px' }}>
              {selectedRegion.briefingSummary}
            </p>
            <div style={{ background: '#090d16', padding: '12px', borderRadius: '6px', border: '1px solid #1e293b', marginTop: '14px', fontSize: '13px' }}>
              <strong>Civilian Digital Disruption Guidance (Canada):</strong>
              <ul style={{ margin: '8px 0 0 18px', color: '#cbd5e1', lineHeight: 1.6 }}>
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
