'use client'

import React, { useMemo, useState } from 'react'
import { geoNaturalEarth1, geoOrthographic, geoPath } from 'd3-geo'
import * as topojson from 'topojson-client'
import worldAtlas from 'world-atlas/countries-110m.json'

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
  { id: 'ca-on', regionCode: 'CA-ON', name: 'Ontario, Canada', regionGroup: 'Canada', lat: 43.6532, lng: -79.3832, threatScore: 42, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Ontario municipal, transit, and financial infrastructure.' },
  { id: 'ca-qc', regionCode: 'CA-QC', name: 'Quebec, Canada', regionGroup: 'Canada', lat: 45.5017, lng: -73.5673, threatScore: 38, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Hydro-Quebec and Montreal telecom networks within normal baseline.' },
  { id: 'ca-bc', regionCode: 'CA-BC', name: 'British Columbia, Canada', regionGroup: 'Canada', lat: 49.2827, lng: -123.1207, threatScore: 35, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Pacific port logistics and provincial grids operating normally.' },
]

const DEFAULT_INCIDENTS: IncidentItem[] = [
  { id: 'inc-1', title: 'Canadian & Global Infrastructure Telemetry Active', category: 'emergency', regionCode: 'CA-ON', sourceFeed: 'CCCS Gov Canada', sourceLat: 55.75, sourceLng: 37.61, targetLat: 43.6532, targetLng: -79.3832, createdAt: '2026-12-26T00:00:00.000Z' },
]

export default function RadarClient({ cmsRegions, cmsIncidents }: { cmsRegions: RegionItem[]; cmsIncidents: IncidentItem[] }) {
  const regions = cmsRegions && cmsRegions.length > 0 ? cmsRegions : DEFAULT_REGIONS
  const incidents = cmsIncidents && cmsIncidents.length > 0 ? cmsIncidents : DEFAULT_INCIDENTS

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(regions.find((r) => r.regionCode === 'CA-ON') || regions[0])
  const [mapMode, setMapMode] = useState<'vector' | 'globe' | 'street'>('vector')
  const [viewScope, setViewScope] = useState<'Canada' | 'Global'>('Canada')
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [modalOpen, setModalOpen] = useState<boolean>(false)

  // Floating sidebar states: 'open' | 'minimized' | 'closed'
  const [leftPanel, setLeftPanel] = useState<'open' | 'minimized' | 'closed'>('open')
  const [rightPanel, setRightPanel] = useState<'open' | 'minimized' | 'closed'>('open')
  const [globeYaw, setGlobeYaw] = useState<number>(85)

  const countries = useMemo(() => {
    const topo = worldAtlas as unknown as { objects: { countries: unknown } }
    const geo = topojson.feature(topo as never, topo.objects.countries as never) as unknown as { features: Array<{ id?: string; geometry: unknown }> }
    return geo.features || []
  }, [])

  const projection = useMemo(() => {
    if (mapMode === 'globe') {
      return geoOrthographic()
        .scale(viewScope === 'Canada' ? 360 : 210)
        .translate([500, 260])
        .rotate([globeYaw, viewScope === 'Canada' ? -52 : -20])
        .clipAngle(90)
    }
    return geoNaturalEarth1()
      .scale(viewScope === 'Canada' ? 520 : 185)
      .translate(viewScope === 'Canada' ? [980, 620] : [500, 260])
  }, [mapMode, viewScope, globeYaw])

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection])

  const statusColor = (status: string) => {
    if (status === 'emergency' || status === 'blackout' || status === 'shortage') return '#ef4444'
    if (status === 'disruption' || status === 'delayed' || status === 'degraded') return '#f97316'
    if (status === 'advisory' || status === 'diversion') return '#eab308'
    return '#10b981'
  }

  const filteredIncidents = incidents.filter((inc) => activeFilter === 'all' || inc.category === activeFilter)
  const matchingRegions = regions.filter((r) => r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.regionCode.toLowerCase().includes(searchQuery.toLowerCase()))
  const canadianRegions = matchingRegions
    .filter((r) => r.regionGroup === 'Canada' || r.regionCode.startsWith('CA-'))
    .sort((a, b) => {
      const order = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-MB', 'CA-SK', 'CA-NS', 'CA-NB', 'CA-NL', 'CA-PE', 'CA-NT', 'CA-YT', 'CA-NU']
      return (order.indexOf(a.regionCode) === -1 ? 99 : order.indexOf(a.regionCode)) - (order.indexOf(b.regionCode) === -1 ? 99 : order.indexOf(b.regionCode))
    })
  const globalRegions = matchingRegions.filter((r) => r.regionGroup !== 'Canada' && !r.regionCode.startsWith('CA-'))
  const emergencyAlert = regions.find((r) => r.emergencyStatus === 'emergency')
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${selectedRegion.lng - 2.5},${selectedRegion.lat - 1.5},${selectedRegion.lng + 2.5},${selectedRegion.lat + 1.5}&layer=mapnik&marker=${selectedRegion.lat},${selectedRegion.lng}`

  return (
    <div style={{ background: '#090d16', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif', minHeight: '100vh' }}>
      <header style={{ position: 'sticky', top: 0, zIndex: 50, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '10px 18px', background: '#0f172a', borderBottom: '1px solid #1e293b', overflowX: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', whiteSpace: 'nowrap' }}>
          <a href="#radar" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
              <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
              <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
              <circle cx="22.5" cy="10.5" r="2" fill="#ef4444" />
            </svg>
            <span style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc' }}>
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
          <button onClick={() => setViewScope('Canada')} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Canada' ? '#0284c7' : '#1e293b', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>🇨🇦 Canada View</button>
          <button onClick={() => setViewScope('Global')} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Global' ? '#0284c7' : '#1e293b', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>🌍 Global View</button>
          <a href="/admin" style={{ padding: '6px 11px', fontSize: '12px', color: '#cbd5e1', textDecoration: 'none', border: '1px solid #334155', borderRadius: '6px', background: '#1e293b' }}>Admin ↗</a>
        </div>
      </header>

      {emergencyAlert && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 18px', background: 'rgba(239, 68, 68, 0.2)', borderBottom: '1px solid #991b1b', fontSize: '13px' }}>
          <div><strong style={{ color: '#fca5a5', marginRight: '8px' }}>🔴 EMERGENCY:</strong><span>{emergencyAlert.name} — {emergencyAlert.briefingSummary}</span></div>
          <button onClick={() => { setSelectedRegion(emergencyAlert); setModalOpen(true) }} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 700 }}>Briefing →</button>
        </div>
      )}

      <section id="radar" style={{ position: 'relative', width: '100%', height: 'calc(100vh - 58px)', minHeight: '620px', overflow: 'hidden', background: '#060911', borderBottom: '1px solid #1e293b' }}>
        {/* TOP-CENTER 3-MODE MAP SWITCHER */}
        <div style={{ position: 'absolute', top: '14px', left: '50%', transform: 'translateX(-50%)', zIndex: 30, display: 'flex', gap: '6px', background: 'rgba(15, 23, 42, 0.92)', backdropFilter: 'blur(8px)', padding: '5px', borderRadius: '8px', border: '1px solid #334155' }}>
          {[
            { id: 'vector', label: '🗺️ 2D Vector (Default)' },
            { id: 'globe', label: '🌐 3D Globe' },
            { id: 'street', label: '🛣️ Street Radar' },
          ].map((m) => (
            <button key={m.id} onClick={() => setMapMode(m.id as 'vector' | 'globe' | 'street')} style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: mapMode === m.id ? '#0284c7' : 'transparent', color: mapMode === m.id ? '#fff' : '#cbd5e1', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
              {m.label}
            </button>
          ))}
          {mapMode === 'globe' && (
            <button onClick={() => { setViewScope('Global'); setGlobeYaw((y) => y + 40) }} style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #334155', background: '#1e293b', color: '#38bdf8', fontSize: '12px', cursor: 'pointer' }}>↻ Spin</button>
          )}
        </div>

        {/* FULL-SCREEN MAP CANVAS */}
        {mapMode === 'street' ? (
          <iframe title="Street Tactical Map" src={osmUrl} style={{ width: '100%', height: '100%', border: 'none', filter: 'invert(92%) hue-rotate(180deg) brightness(95%) contrast(92%)' }} />
        ) : (
          <svg viewBox="0 0 1000 520" style={{ width: '100%', height: '100%' }} preserveAspectRatio="xMidYMid slice">
            <rect width="1000" height="520" fill="#060911" />
            {mapMode === 'globe' && <circle cx="500" cy="260" r={viewScope === 'Canada' ? 360 : 210} fill="#0b1324" stroke="#1e293b" strokeWidth="1.5" />}
            <g fill="#162238" stroke="#2d4369" strokeWidth="0.9">
              {countries.map((f, i) => {
                const d = pathGenerator(f as never)
                return d ? <path key={f.id || i} d={d} /> : null
              })}
            </g>
            {filteredIncidents.map((inc, idx) => {
              const sPt = projection([inc.sourceLng ?? (-20 + ((idx * 47) % 140)), inc.sourceLat ?? (35 + ((idx * 17) % 30))])
              const tPt = projection([inc.targetLng ?? selectedRegion.lng, inc.targetLat ?? selectedRegion.lat])
              if (!sPt || !tPt) return null
              const [x1, y1] = sPt
              const [x2, y2] = tPt
              const arcColor = inc.category === 'emergency' ? '#ef4444' : inc.category === 'outage' ? '#f97316' : '#38bdf8'
              return (
                <g key={inc.id}>
                  <path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - 40} ${x2} ${y2}`} fill="none" stroke={arcColor} strokeWidth="2" strokeDasharray="6 6">
                    <animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.1s" repeatCount="indefinite" />
                  </path>
                  <circle cx={x2} cy={y2} r="3.5" fill={arcColor}><animate attributeName="opacity" values="1;0.3;1" dur="1.4s" repeatCount="indefinite" /></circle>
                </g>
              )
            })}
            {regions.map((reg) => {
              const pt = projection([reg.lng, reg.lat])
              if (!pt) return null
              const [cx, cy] = pt
              const color = statusColor(reg.emergencyStatus)
              const isSel = selectedRegion.regionCode === reg.regionCode
              return (
                <g key={reg.id} onClick={() => setSelectedRegion(reg)} style={{ cursor: 'pointer' }}>
                  <circle cx={cx} cy={cy} r={isSel ? 7.5 : 5.5} fill={color} stroke="#fff" strokeWidth={isSel ? 2 : 1} />
                  <text x={cx + 8} y={cy + 3} fill="#f8fafc" fontSize="9.5" fontWeight="700">{reg.regionCode}</text>
                </g>
              )
            })}
          </svg>
        )}

        {/* FLOATING LEFT PANEL (SLIM 235px + MINIMIZE / CLOSE) */}
        {leftPanel === 'closed' ? (
          <button onClick={() => setLeftPanel('open')} style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 35, padding: '8px 12px', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #38bdf8', color: '#f8fafc', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>☰ Regions &amp; Filters</button>
        ) : (
          <aside style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 35, width: '235px', maxHeight: 'calc(100% - 75px)', background: 'rgba(15, 23, 42, 0.92)', backdropFilter: 'blur(8px)', border: '1px solid #334155', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: leftPanel === 'open' ? '10px' : 0 }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>🇨🇦 REGIONS &amp; FILTERS</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button onClick={() => setLeftPanel(leftPanel === 'minimized' ? 'open' : 'minimized')} title="Minimize" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '12px' }}>{leftPanel === 'minimized' ? '+' : '−'}</button>
                <button onClick={() => setLeftPanel('closed')} title="Close" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '11px' }}>✕</button>
              </div>
            </div>
            {leftPanel === 'open' && (
              <div style={{ overflowY: 'auto', paddingRight: '2px' }}>
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="🔍 Search region..." style={{ width: '100%', boxSizing: 'border-box', padding: '6px 9px', borderRadius: '5px', border: '1px solid #334155', background: '#090d16', color: '#f8fafc', fontSize: '12px', marginBottom: '8px' }} />
                {canadianRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); setViewScope('Canada') }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', marginBottom: '2px', borderRadius: '5px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', border: selectedRegion.regionCode === reg.regionCode ? '1px solid #38bdf8' : '1px solid transparent', fontSize: '12.5px' }}>
                    <span>{reg.name.replace(', Canada', '')}</span>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                  </div>
                ))}
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', margin: '8px 0 4px 0' }}>🌍 GLOBAL</div>
                {globalRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); setViewScope('Global') }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', marginBottom: '2px', borderRadius: '5px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', fontSize: '12.5px' }}>
                    <span>{reg.name}</span>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                  </div>
                ))}
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', margin: '10px 0 5px 0' }}>FILTER FEED</div>
                {[{ id: 'all', label: 'All Signals' }, { id: 'emergency', label: '🔴 Emergencies' }, { id: 'outage', label: '⚡ Outages' }, { id: 'supply_chain', label: '🚚 Supply Chain' }, { id: 'hacked_site', label: '🟣 Hacked Sites' }].map((c) => (
                  <button key={c.id} onClick={() => setActiveFilter(c.id)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '5px 8px', marginBottom: '3px', borderRadius: '5px', border: 'none', background: activeFilter === c.id ? '#0284c7' : '#1e293b', color: '#f8fafc', cursor: 'pointer', fontSize: '11.5px' }}>{c.label}</button>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* FLOATING RIGHT PANEL (SLIM 305px + MINIMIZE / CLOSE) */}
        {rightPanel === 'closed' ? (
          <button onClick={() => setRightPanel('open')} style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 35, padding: '8px 12px', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #38bdf8', color: '#f8fafc', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>📊 Dossier &amp; Feed</button>
        ) : (
          <aside style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 35, width: '305px', maxHeight: 'calc(100% - 75px)', background: 'rgba(15, 23, 42, 0.92)', backdropFilter: 'blur(8px)', border: '1px solid #334155', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: rightPanel === 'open' ? '10px' : 0 }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>📍 {selectedRegion.name}</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button onClick={() => setRightPanel(rightPanel === 'minimized' ? 'open' : 'minimized')} title="Minimize" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '12px' }}>{rightPanel === 'minimized' ? '+' : '−'}</button>
                <button onClick={() => setRightPanel('closed')} title="Close" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '11px' }}>✕</button>
              </div>
            </div>
            {rightPanel === 'open' && (
              <div style={{ overflowY: 'auto', paddingRight: '2px' }}>
                <div style={{ background: '#1e293b', padding: '10px', borderRadius: '8px', border: '1px solid #334155', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '6px' }}>
                    <span style={{ color: '#94a3b8', fontWeight: 700 }}>INFRASTRUCTURE MATRIX</span>
                    <span style={{ fontWeight: 800, color: statusColor(selectedRegion.emergencyStatus) }}>INDEX {selectedRegion.threatScore}/100</span>
                  </div>
                  {[{ l: 'Telecom', v: selectedRegion.telecomStatus }, { l: 'Supply Chain', v: selectedRegion.supplyChainStatus }, { l: 'Power/Water', v: selectedRegion.powerWaterStatus }, { l: 'Healthcare', v: selectedRegion.healthcareStatus }].map((r) => (
                    <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #334155', fontSize: '12px' }}>
                      <span>{r.l}</span><strong style={{ color: statusColor(r.v), textTransform: 'uppercase' }}>{r.v}</strong>
                    </div>
                  ))}
                  <p style={{ fontSize: '12px', color: '#e2e8f0', margin: '8px 0', lineHeight: 1.5 }}>{selectedRegion.briefingSummary}</p>
                  <button onClick={() => setModalOpen(true)} style={{ width: '100%', padding: '7px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '5px', fontWeight: 700, cursor: 'pointer', fontSize: '12px' }}>Full Regional Briefing ↗</button>
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', marginBottom: '6px' }}>LIVE SIGNALS ({filteredIncidents.length})</div>
                {filteredIncidents.map((item) => (
                  <div key={item.id} style={{ padding: '9px', background: '#090d16', border: '1px solid #1e293b', borderRadius: '6px', marginBottom: '7px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#38bdf8', marginBottom: '4px' }}>
                      <span>[{item.regionCode}] • {item.category.toUpperCase()}</span><span>{item.sourceFeed}</span>
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#f1f5f9' }}>{item.title}</div>
                    {item.externalUrl && <a href={item.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '4px', fontSize: '11px', color: '#38bdf8', textDecoration: 'none' }}>Verify Source ↗</a>}
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* BOTTOM STATUS LEGEND */}
        <div style={{ position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: 30, background: 'rgba(15, 23, 42, 0.92)', border: '1px solid #334155', padding: '6px 14px', borderRadius: '20px', fontSize: '11px', display: 'flex', gap: '12px', whiteSpace: 'nowrap' }}>
          <span>🔴 Emergency</span><span>🟠 Disruption</span><span>🟡 Advisory</span><span>🟢 Normal</span>
        </div>
      </section>

      <section id="about" style={{ maxWidth: '1140px', margin: '0 auto', padding: '56px 24px', lineHeight: 1.7 }}>
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 40px auto' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em' }}>ABOUT TRUENORTHRADAR</span>
          <h1 style={{ fontSize: '30px', fontWeight: 800, margin: '8px 0 12px 0' }}>Real-Time Cyber &amp; Infrastructure Awareness for Canadians</h1>
          <p style={{ fontSize: '16px', color: '#cbd5e1', margin: 0 }}>Translating complex cyberattacks, internet routing drops, and utility outages into plain-English regional briefings for Canadian households, businesses, and communities.</p>
        </div>
        <div id="preparedness" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '22px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#38bdf8', margin: '0 0 10px 0' }}>🛡️ Citizen Readiness Checklist</h2>
            <ul style={{ margin: 0, paddingLeft: '18px', color: '#cbd5e1', fontSize: '14px', lineHeight: 1.8 }}>
              <li>Keep small backup cash in case local debit/credit terminals go offline.</li>
              <li>Save offline copies of emergency phone numbers and prescriptions.</li>
              <li>Keep a battery radio and charged power bank ready during grid advisories.</li>
            </ul>
          </div>
          <div id="sources" style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '22px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#38bdf8', margin: '0 0 10px 0' }}>📊 Verified Telemetry Sources</h2>
            <ul style={{ margin: 0, paddingLeft: '18px', color: '#cbd5e1', fontSize: '14px', lineHeight: 1.8 }}>
              <li><strong>CCCS (Canada):</strong> Federal cyber alerts &amp; advisories.</li>
              <li><strong>Georgia Tech IODA:</strong> Internet &amp; BGP outage telemetry.</li>
              <li><strong>abuse.ch &amp; GDELT:</strong> Compromised hosts &amp; supply chain news.</li>
            </ul>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid #1e293b', background: '#0f172a', padding: '20px', textAlign: 'center', fontSize: '13px', color: '#94a3b8' }}>
        TrueNorthRadar — Public Cyber &amp; Infrastructure Situational Awareness • Created by Kapil Mehta
      </footer>

      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '16px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '10px', width: '100%', maxWidth: '580px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '18px' }}>📍 {selectedRegion.name} — Regional Briefing</h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: '#e2e8f0', marginTop: '14px' }}>{selectedRegion.briefingSummary}</p>
          </div>
        </div>
      )}
    </div>
  )
}