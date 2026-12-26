'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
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

const FALLBACK_REGIONS: RegionItem[] = [
  { id: 'on', regionCode: 'CA-ON', name: 'Ontario, Canada', regionGroup: 'Canada', lat: 43.65, lng: -79.38, threatScore: 42, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Regional telecom, transit, and utility grids monitored.' },
]

const FALLBACK_EVENTS: IncidentItem[] = [
  { id: 'e1', title: 'CCCS & Global Infrastructure Telemetry Stream Active', category: 'emergency', regionCode: 'CA-ON', sourceFeed: 'CCCS Gov Canada', sourceLat: 55.75, sourceLng: 37.61, targetLat: 43.65, targetLng: -79.38, createdAt: '2026-12-26T00:00:00Z' },
]

const TOPIC_KEYWORDS = ['cyber', 'ransomware', 'ddos', 'outage', 'bgp', 'power', 'grid', 'telecom', 'supply', 'fuel', 'food', 'emergency', 'advisory', 'malware', 'hacked', 'connectivity', 'infrastructure', 'port', 'transit']
const TRUSTED_SOURCES = ['cccs', 'gov', 'ioda', 'gatech', 'cisa', 'ncsc', 'cert', 'gdelt', 'reuters', 'ap', 'cbc', 'bbc', 'abuse.ch']

export default function RadarClient({ cmsRegions, cmsIncidents }: { cmsRegions: RegionItem[]; cmsIncidents: IncidentItem[] }) {
  const regions = cmsRegions?.length ? cmsRegions : FALLBACK_REGIONS
  const incidents = cmsIncidents?.length ? cmsIncidents : FALLBACK_EVENTS

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(regions.find((r) => r.regionCode === 'CA-ON') || regions[0])
  const [mapMode, setMapMode] = useState<'vector' | 'globe' | 'street'>('vector')
  const [viewScope, setViewScope] = useState<'Canada' | 'Global'>('Canada')
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [trustedOnly, setTrustedOnly] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [modalOpen, setModalOpen] = useState<boolean>(false)
  const [isMobile, setIsMobile] = useState<boolean>(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)

  const [leftPanel, setLeftPanel] = useState<'open' | 'minimized' | 'closed'>('open')
  const [rightPanel, setRightPanel] = useState<'open' | 'minimized' | 'closed'>('open')
  const [leftPos, setLeftPos] = useState<{ x: number; y: number }>({ x: 16, y: 16 })
  const [rightPos, setRightPos] = useState<{ x: number; y: number }>({ x: 16, y: 16 })

  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [globeYaw, setGlobeYaw] = useState<number>(85)
  const [globePitch, setGlobePitch] = useState<number>(-45)
  const [isHovered, setIsHovered] = useState<boolean>(false)

  const pointerRef = useRef<{ dragging: boolean; x: number; y: number }>({ dragging: false, x: 0, y: 0 })
  const panelDragRef = useRef<{ target: 'left' | 'right' | null; startX: number; startY: number; origX: number; origY: number }>({ target: null, startX: 0, startY: 0, origX: 0, origY: 0 })
  const pinchDistRef = useRef<number | null>(null)

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth <= 820
      setIsMobile(mobile)
      if (mobile) {
        setLeftPanel('minimized')
        setRightPanel('minimized')
      }
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!panelDragRef.current.target) return
      const dx = e.clientX - panelDragRef.current.startX
      const dy = e.clientY - panelDragRef.current.startY
      if (panelDragRef.current.target === 'left') {
        setLeftPos({ x: Math.max(8, panelDragRef.current.origX + dx), y: Math.max(8, panelDragRef.current.origY + dy) })
      } else {
        setRightPos({ x: Math.max(8, panelDragRef.current.origX - dx), y: Math.max(8, panelDragRef.current.origY + dy) })
      }
    }
    const onUp = () => { panelDragRef.current.target = null }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  useEffect(() => {
    if (mapMode !== 'globe') return
    let rafId = 0
    const tick = () => {
      if (!isHovered && !pointerRef.current.dragging) {
        setGlobeYaw((prev) => (prev + 0.22) % 360)
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [mapMode, isHovered])

  const resetCamera = (scope: 'Canada' | 'Global') => {
    setViewScope(scope)
    setZoomLevel(1)
    setPanOffset({ x: 0, y: 0 })
    if (scope === 'Canada') {
      setGlobeYaw(85)
      setGlobePitch(-45)
    } else {
      setGlobePitch(-20)
    }
  }

  const countries = useMemo(() => {
    const topo = worldAtlas as unknown as { objects: { countries: unknown } }
    const geo = topojson.feature(topo as never, topo.objects.countries as never) as unknown as { features: Array<{ id?: string; geometry: unknown }> }
    return geo.features || []
  }, [])

  const projection = useMemo(() => {
    if (mapMode === 'globe') {
      return geoOrthographic()
        .scale((viewScope === 'Canada' ? 320 : 215) * zoomLevel)
        .translate([500 + panOffset.x, 260 + panOffset.y])
        .rotate([globeYaw, globePitch])
        .clipAngle(90)
    }
    return geoNaturalEarth1()
      .scale((viewScope === 'Canada' ? 520 : 185) * zoomLevel)
      .translate([
        (viewScope === 'Canada' ? 980 : 500) + panOffset.x,
        (viewScope === 'Canada' ? 620 : 260) + panOffset.y,
      ])
  }, [mapMode, viewScope, zoomLevel, panOffset, globeYaw, globePitch])

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection])

  const statusColor = (status: string) => {
    if (status === 'emergency' || status === 'blackout' || status === 'shortage') return '#ef4444'
    if (status === 'disruption' || status === 'delayed' || status === 'degraded') return '#f97316'
    if (status === 'advisory' || status === 'diversion') return '#eab308'
    return '#10b981'
  }

  const relevantIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const text = `${inc.title} ${inc.category} ${inc.sourceFeed || ''}`.toLowerCase()
      const matchesTopic = TOPIC_KEYWORDS.some((kw) => text.includes(kw))
      if (!matchesTopic) return false
      if (trustedOnly) {
        const src = (inc.sourceFeed || '').toLowerCase()
        const isGovOrReputable = TRUSTED_SOURCES.some((ts) => src.includes(ts)) || inc.category === 'emergency'
        if (!isGovOrReputable) return false
      }
      return true
    })
  }, [incidents, trustedOnly])

  const filteredIncidents = relevantIncidents.filter((inc) => activeFilter === 'all' || inc.category === activeFilter)
  const matchingRegions = regions.filter((r) => r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.regionCode.toLowerCase().includes(searchQuery.toLowerCase()))
  const canadianRegions = matchingRegions
    .filter((r) => r.regionGroup === 'Canada' || r.regionCode.startsWith('CA-'))
    .sort((a, b) => {
      const order = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-MB', 'CA-SK', 'CA-NS', 'CA-NB', 'CA-NL', 'CA-PE', 'CA-NT', 'CA-YT', 'CA-NU']
      return (order.indexOf(a.regionCode) === -1 ? 99 : order.indexOf(a.regionCode)) - (order.indexOf(b.regionCode) === -1 ? 99 : order.indexOf(b.regionCode))
    })
  const globalRegions = matchingRegions.filter((r) => r.regionGroup !== 'Canada' && !r.regionCode.startsWith('CA-'))
  const emergencyAlert = regions.find((r) => r.emergencyStatus === 'emergency')
  const streetZoomDelta = Math.max(0.03, 0.18 / zoomLevel)
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(selectedRegion.lng - streetZoomDelta * 1.5).toFixed(4)},${(selectedRegion.lat - streetZoomDelta).toFixed(4)},${(selectedRegion.lng + streetZoomDelta * 1.5).toFixed(4)},${(selectedRegion.lat + streetZoomDelta).toFixed(4)}&layer=mapnik&marker=${selectedRegion.lat},${selectedRegion.lng}`

  const tickerItems = [
    ...(emergencyAlert
      ? [{ id: 'em-' + emergencyAlert.id, tag: 'GOV EMERGENCY', text: `: ${emergencyAlert.briefingSummary || 'Active emergency declaration'}`, url: '' }]
      : []),
    ...relevantIncidents.slice(0, 14).map((inc) => ({
      id: inc.id,
      tag: (inc.sourceFeed || inc.category).toUpperCase(),
      text: `[${inc.regionCode}] ${inc.title}`,
      url: inc.externalUrl || '',
    })),
  ]

  const renderWaves = () =>
    filteredIncidents.map((inc, idx) => {
      const sPt = projection([inc.sourceLng ?? (-20 + ((idx * 47) % 140)), inc.sourceLat ?? (35 + ((idx * 17) % 30))])
      const tPt = projection([inc.targetLng ?? selectedRegion.lng, inc.targetLat ?? selectedRegion.lat])
      if (!sPt || !tPt) return null
      const [x1, y1] = sPt
      const [x2, y2] = tPt
      const c = inc.category === 'emergency' ? '#ef4444' : inc.category === 'outage' ? '#f97316' : '#38bdf8'
      return (
        <g key={inc.id}>
          <path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - 40} ${x2} ${y2}`} fill="none" stroke={c} strokeWidth="2.2" className="tnr-wave-arc">
            <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.1s" repeatCount="indefinite" />
          </path>
          <circle cx={x2} cy={y2} r="4" fill={c}>
            <animate attributeName="opacity" values="1;0.25;1" dur="1.3s" repeatCount="indefinite" />
          </circle>
        </g>
      )
    })

  return (
    <div style={{ background: '#090d16', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif', minHeight: '100vh' }}>
      <style>{`
        @keyframes tnrDash {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes tnrSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes tnrTicker {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .tnr-wave-arc {
          stroke-dasharray: 6 6;
          animation: tnrDash 1.1s linear infinite;
          -webkit-animation: tnrDash 1.1s linear infinite;
        }
        .tnr-logo-spin {
          transform-origin: 16px 16px;
          animation: tnrSpin 14s linear infinite;
          -webkit-animation: tnrSpin 14s linear infinite;
        }
        .tnr-ticker-track {
          display: inline-flex;
          white-space: nowrap;
          animation: tnrTicker 95s linear infinite;
          -webkit-animation: tnrTicker 95s linear infinite;
        }
        .tnr-ticker-wrap:hover .tnr-ticker-track {
          animation-play-state: paused;
          -webkit-animation-play-state: paused;
        }
      `}</style>

      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: '#0f172a', borderBottom: '1px solid #1e293b', padding: '10px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <a href="#radar" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
              <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
              <g className="tnr-logo-spin">
                <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="22.5" cy="10.5" r="2.2" fill="#ef4444" />
              </g>
              <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
            </svg>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: isMobile ? '19px' : '22px', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc' }}>
              <span>True North</span>
              <span style={{ fontSize: isMobile ? '22px' : '25px', lineHeight: 1 }} role="img" aria-label="Maple Leaf">&#x1F341;</span>
              <span style={{ color: '#38bdf8' }}>Radar</span>
            </span>
          </a>

          {isMobile ? (
            <button onClick={() => setMobileMenuOpen((v) => !v)} style={{ padding: '7px 12px', borderRadius: '6px', border: '1px solid #334155', background: '#1e293b', color: '#f8fafc', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
              {mobileMenuOpen ? '✕ Close' : '☰ Menu'}
            </button>
          ) : (
            <>
              <nav style={{ display: 'flex', gap: '14px', fontSize: '13px', fontWeight: 600 }}>
                <a href="#radar" style={{ color: '#e2e8f0', textDecoration: 'none' }}>📡 Live Radar</a>
                <a href="#about" style={{ color: '#94a3b8', textDecoration: 'none' }}>💡 About &amp; Benefits</a>
                <a href="#preparedness" style={{ color: '#94a3b8', textDecoration: 'none' }}>🛡️ Citizen Guide</a>
                <a href="#sources" style={{ color: '#94a3b8', textDecoration: 'none' }}>📊 Data Sources</a>
                <a href="/about" style={{ color: '#38bdf8', textDecoration: 'none' }}>👤 Founder &amp; Creator</a>
              </nav>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button onClick={() => resetCamera('Canada')} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Canada' ? '#0284c7' : '#1e293b', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>🇨🇦 Canada</button>
                <button onClick={() => resetCamera('Global')} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Global' ? '#0284c7' : '#1e293b', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>🌍 Global</button>
                <a href="/admin" style={{ padding: '6px 11px', fontSize: '12px', color: '#cbd5e1', textDecoration: 'none', border: '1px solid #334155', borderRadius: '6px', background: '#1e293b' }}>Admin ↗</a>
              </div>
            </>
          )}
        </div>

        {isMobile && mobileMenuOpen && (
          <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #1e293b', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
            <a href="#radar" onClick={() => setMobileMenuOpen(false)} style={{ color: '#e2e8f0', textDecoration: 'none' }}>📡 Live Radar</a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)} style={{ color: '#94a3b8', textDecoration: 'none' }}>💡 About &amp; Benefits</a>
            <a href="#preparedness" onClick={() => setMobileMenuOpen(false)} style={{ color: '#94a3b8', textDecoration: 'none' }}>🛡️ Citizen Guide</a>
            <a href="#sources" onClick={() => setMobileMenuOpen(false)} style={{ color: '#94a3b8', textDecoration: 'none' }}>📊 Data Sources</a>
            <a href="/about" style={{ color: '#38bdf8', textDecoration: 'none' }}>👤 Founder &amp; Creator</a>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button onClick={() => { resetCamera('Canada'); setMobileMenuOpen(false) }} style={{ flex: 1, padding: '7px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Canada' ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '12px', fontWeight: 600 }}>🇨🇦 Canada</button>
              <button onClick={() => { resetCamera('Global'); setMobileMenuOpen(false) }} style={{ flex: 1, padding: '7px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Global' ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '12px', fontWeight: 600 }}>🌍 Global</button>
              <a href="/admin" style={{ padding: '7px 12px', fontSize: '12px', color: '#cbd5e1', textDecoration: 'none', border: '1px solid #334155', borderRadius: '6px', background: '#1e293b' }}>Admin ↗</a>
            </div>
          </div>
        )}
      </header>

      {/* REFINED LIVE ALERTS TICKER (SUBTLE ACCENT + COMFORTABLE 95s SPEED) */}
      <div className="tnr-ticker-wrap" style={{ display: 'flex', alignItems: 'center', background: '#0c1322', borderBottom: '1px solid #1e293b', height: '36px', overflow: 'hidden', fontSize: '12.5px' }}>
        <div style={{ background: 'rgba(239, 68, 68, 0.14)', borderRight: '1px solid rgba(239, 68, 68, 0.35)', borderLeft: '3px solid #ef4444', color: '#fca5a5', fontWeight: 500, padding: '0 14px', height: '100%', display: 'flex', alignItems: 'center', gap: '7px', letterSpacing: '0.03em', flexShrink: 0, zIndex: 5 }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444' }} />
          <span>Live Alerts</span>
        </div>
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          <div className="tnr-ticker-track">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <span key={`${item.id}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', marginRight: '44px', color: '#cbd5e1', fontWeight: 400 }}>
                <span style={{ color: '#38bdf8', fontWeight: 600, marginRight: '7px' }}>[{item.tag}]</span>
                {item.url ? (
                  <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: '#e2e8f0', textDecoration: 'none' }}>{item.text} ↗</a>
                ) : (
                  <span>{item.text}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* MOBILE STACKED DROPDOWN PANELS ABOVE MAP */}
      {isMobile && (
        <div style={{ padding: '10px 12px', background: '#0b1120', borderBottom: '1px solid #1e293b', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '10px' }}>
            <div onClick={() => setLeftPanel(leftPanel === 'open' ? 'minimized' : 'open')} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>🇨🇦 REGIONS &amp; FILTERS ({selectedRegion.name})</span>
              <span style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 700 }}>{leftPanel === 'open' ? '▲ Hide' : '▼ Select'}</span>
            </div>
            {leftPanel === 'open' && (
              <div style={{ marginTop: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="🔍 Search province or country..." style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '5px', border: '1px solid #334155', background: '#090d16', color: '#f8fafc', fontSize: '12px', marginBottom: '8px' }} />
                {canadianRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera('Canada'); setLeftPanel('minimized') }} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderRadius: '5px', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', fontSize: '13px' }}>
                    <span>{reg.name.replace(', Canada', '')}</span>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                  </div>
                ))}
                {globalRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera('Global'); setLeftPanel('minimized') }} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderRadius: '5px', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', fontSize: '13px' }}>
                    <span>🌍 {reg.name}</span>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '10px' }}>
            <div onClick={() => setRightPanel(rightPanel === 'open' ? 'minimized' : 'open')} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>📍 DOSSIER &amp; TOPIC FEED ({filteredIncidents.length})</span>
              <span style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 700 }}>{rightPanel === 'open' ? '▲ Hide' : '▼ Expand'}</span>
            </div>
            {rightPanel === 'open' && (
              <div style={{ marginTop: '8px', maxHeight: '260px', overflowY: 'auto' }}>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                  <button onClick={() => setTrustedOnly(true)} style={{ flex: 1, padding: '5px', borderRadius: '5px', border: '1px solid #334155', background: trustedOnly ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '11px', fontWeight: 600 }}>🛡️ Verified / Gov</button>
                  <button onClick={() => setTrustedOnly(false)} style={{ flex: 1, padding: '5px', borderRadius: '5px', border: '1px solid #334155', background: !trustedOnly ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '11px', fontWeight: 600 }}>🌐 All Topic News</button>
                </div>
                <div style={{ background: '#1e293b', padding: '9px', borderRadius: '6px', marginBottom: '8px', fontSize: '12px' }}>
                  <div style={{ fontWeight: 700, marginBottom: '4px' }}>Index: {selectedRegion.threatScore}/100 • {selectedRegion.emergencyStatus.toUpperCase()}</div>
                  <p style={{ margin: 0, color: '#cbd5e1' }}>{selectedRegion.briefingSummary}</p>
                </div>
                {filteredIncidents.map((item) => (
                  <div key={item.id} style={{ padding: '8px', background: '#090d16', border: '1px solid #1e293b', borderRadius: '6px', marginBottom: '6px', fontSize: '12px' }}>
                    <div style={{ color: '#38bdf8', fontSize: '10px', fontWeight: 700 }}>[{item.regionCode}] • {item.sourceFeed}</div>
                    <div style={{ fontWeight: 600 }}>{item.title}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* INTERACTIVE MAP CANVAS */}
      <section id="radar" style={{ position: 'relative', width: '100%', height: isMobile ? '470px' : 'calc(100vh - 94px)', minHeight: '440px', overflow: 'hidden', background: '#060911', borderBottom: '1px solid #1e293b' }}>
        <div style={{ position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: 30, display: 'flex', gap: '4px', background: 'rgba(15, 23, 42, 0.94)', padding: '4px', borderRadius: '8px', border: '1px solid #334155', whiteSpace: 'nowrap' }}>
          {[
            { id: 'vector', label: '🗺️ 2D Vector' },
            { id: 'globe', label: '🌐 3D Globe' },
            { id: 'street', label: '🛣️ Street Radar' },
          ].map((m) => (
            <button key={m.id} onClick={() => setMapMode(m.id as 'vector' | 'globe' | 'street')} style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', background: mapMode === m.id ? '#0284c7' : 'transparent', color: mapMode === m.id ? '#fff' : '#cbd5e1', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}>
              {m.label}
            </button>
          ))}
        </div>

        {/* CENTERED BOTTOM CONTROLS BAR: ZOOM (+ / - / 1x) + STATUS LEGEND (NEVER HIDDEN BEHIND RIGHT PANEL) */}
        <div style={{ position: 'absolute', bottom: '14px', left: '50%', transform: 'translateX(-50%)', zIndex: 35, display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #334155', padding: '6px 14px', borderRadius: '24px', fontSize: '11.5px', whiteSpace: 'nowrap', boxShadow: '0 4px 20px rgba(0,0,0,0.45)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', paddingRight: '10px', borderRight: '1px solid #334155' }}>
            <button onClick={() => setZoomLevel((z) => Math.min(4.5, Number((z + 0.35).toFixed(2))))} title="Zoom In" style={{ width: '26px', height: '26px', borderRadius: '5px', border: '1px solid #334155', background: '#1e293b', color: '#f8fafc', fontSize: '15px', fontWeight: 700, cursor: 'pointer' }}>+</button>
            <button onClick={() => setZoomLevel((z) => Math.max(0.6, Number((z - 0.35).toFixed(2))))} title="Zoom Out" style={{ width: '26px', height: '26px', borderRadius: '5px', border: '1px solid #334155', background: '#1e293b', color: '#f8fafc', fontSize: '15px', fontWeight: 700, cursor: 'pointer' }}>−</button>
            <button onClick={() => resetCamera(viewScope)} title="Reset View" style={{ padding: '0 7px', height: '26px', borderRadius: '5px', border: '1px solid #334155', background: '#090d16', color: '#38bdf8', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>1x</button>
          </div>
          {!isMobile && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <span>🔴 Emergency</span><span>🟠 Disruption</span><span>🟡 Advisory</span><span>🟢 Normal</span>
            </div>
          )}
        </div>

        {mapMode === 'street' ? (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <iframe title="City Tactical Map" src={osmUrl} style={{ width: '100%', height: '100%', border: 'none', filter: 'invert(90%) hue-rotate(180deg) contrast(105%)' }} />
            <svg viewBox="0 0 1000 520" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} preserveAspectRatio="xMidYMid slice">
              {renderWaves()}
            </svg>
          </div>
        ) : (
          <svg
            viewBox="0 0 1000 520"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => { setIsHovered(false); pointerRef.current.dragging = false }}
            onMouseDown={(e) => { pointerRef.current = { dragging: true, x: e.clientX, y: e.clientY } }}
            onMouseMove={(e) => {
              if (!pointerRef.current.dragging) return
              const dx = e.clientX - pointerRef.current.x
              const dy = e.clientY - pointerRef.current.y
              pointerRef.current = { dragging: true, x: e.clientX, y: e.clientY }
              if (mapMode === 'globe') {
                setGlobeYaw((y) => (y + dx * 0.45) % 360)
                setGlobePitch((p) => Math.max(-80, Math.min(80, p - dy * 0.45)))
              } else {
                setPanOffset((p) => ({ x: p.x + dx * 1.2, y: p.y + dy * 1.2 }))
              }
            }}
            onMouseUp={() => { pointerRef.current.dragging = false }}
            onTouchStart={(e) => {
              setIsHovered(true)
              if (e.touches.length === 2) {
                const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
                pinchDistRef.current = dist
              } else if (e.touches.length === 1) {
                pointerRef.current = { dragging: true, x: e.touches[0].clientX, y: e.touches[0].clientY }
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchDistRef.current !== null) {
                const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
                const ratio = dist / pinchDistRef.current
                pinchDistRef.current = dist
                setZoomLevel((z) => Math.max(0.6, Math.min(4.5, Number((z * ratio).toFixed(3)))))
              } else if (e.touches.length === 1 && pointerRef.current.dragging) {
                const dx = e.touches[0].clientX - pointerRef.current.x
                const dy = e.touches[0].clientY - pointerRef.current.y
                pointerRef.current = { dragging: true, x: e.touches[0].clientX, y: e.touches[0].clientY }
                if (mapMode === 'globe') {
                  setGlobeYaw((y) => (y + dx * 0.55) % 360)
                  setGlobePitch((p) => Math.max(-80, Math.min(80, p - dy * 0.55)))
                } else {
                  setPanOffset((p) => ({ x: p.x + dx * 1.4, y: p.y + dy * 1.4 }))
                }
              }
            }}
            onTouchEnd={() => {
              pointerRef.current.dragging = false
              pinchDistRef.current = null
              setIsHovered(false)
            }}
            style={{ width: '100%', height: '100%', touchAction: 'none', cursor: 'grab' }}
            preserveAspectRatio="xMidYMid slice"
          >
            <rect width="1000" height="520" fill="#060911" />
            {mapMode === 'globe' && <circle cx={500 + panOffset.x} cy={260 + panOffset.y} r={(viewScope === 'Canada' ? 320 : 215) * zoomLevel} fill="#0b1324" stroke="#1e293b" strokeWidth="1.5" />}
            <g fill="#162238" stroke="#2d4369" strokeWidth="0.9">
              {countries.map((f, i) => {
                const d = pathGenerator(f as never)
                return d ? <path key={f.id || i} d={d} /> : null
              })}
            </g>
            {renderWaves()}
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

        {/* DRAGGABLE DESKTOP FLOATING LEFT PANEL */}
        {!isMobile && (leftPanel === 'closed' ? (
          <button onClick={() => setLeftPanel('open')} style={{ position: 'absolute', top: `${leftPos.y}px`, left: `${leftPos.x}px`, zIndex: 35, padding: '8px 12px', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #38bdf8', color: '#f8fafc', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>☰ Regions</button>
        ) : (
          <aside style={{ position: 'absolute', top: `${leftPos.y}px`, left: `${leftPos.x}px`, zIndex: 35, width: '230px', maxHeight: 'calc(100% - 75px)', background: 'rgba(15, 23, 42, 0.92)', backdropFilter: 'blur(8px)', border: '1px solid #334155', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
            <div
              onMouseDown={(e) => { panelDragRef.current = { target: 'left', startX: e.clientX, startY: e.clientY, origX: leftPos.x, origY: leftPos.y } }}
              title="Drag to move panel"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: leftPanel === 'open' ? '10px' : 0, cursor: 'move', userSelect: 'none' }}
            >
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>⋮⋮ 🇨🇦 REGIONS</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button onClick={() => setLeftPanel(leftPanel === 'minimized' ? 'open' : 'minimized')} title="Minimize" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer' }}>{leftPanel === 'minimized' ? '+' : '−'}</button>
                <button onClick={() => setLeftPanel('closed')} title="Close" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '11px' }}>✕</button>
              </div>
            </div>
            {leftPanel === 'open' && (
              <div style={{ overflowY: 'auto' }}>
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="🔍 Search..." style={{ width: '100%', boxSizing: 'border-box', padding: '6px 9px', borderRadius: '5px', border: '1px solid #334155', background: '#090d16', color: '#f8fafc', fontSize: '12px', marginBottom: '8px' }} />
                {canadianRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera('Canada') }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', marginBottom: '2px', borderRadius: '5px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', fontSize: '12.5px' }}>
                    <span>{reg.name.replace(', Canada', '')}</span>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: statusColor(reg.emergencyStatus) }} />
                  </div>
                ))}
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', margin: '8px 0 4px 0' }}>🌍 GLOBAL</div>
                {globalRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera('Global') }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', marginBottom: '2px', borderRadius: '5px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', fontSize: '12.5px' }}>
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
        ))}

        {/* DRAGGABLE DESKTOP FLOATING RIGHT PANEL */}
        {!isMobile && (rightPanel === 'closed' ? (
          <button onClick={() => setRightPanel('open')} style={{ position: 'absolute', top: `${rightPos.y}px`, right: `${rightPos.x}px`, zIndex: 35, padding: '8px 12px', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #38bdf8', color: '#f8fafc', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>📊 Dossier</button>
        ) : (
          <aside style={{ position: 'absolute', top: `${rightPos.y}px`, right: `${rightPos.x}px`, zIndex: 35, width: '305px', maxHeight: 'calc(100% - 75px)', background: 'rgba(15, 23, 42, 0.92)', backdropFilter: 'blur(8px)', border: '1px solid #334155', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
            <div
              onMouseDown={(e) => { panelDragRef.current = { target: 'right', startX: e.clientX, startY: e.clientY, origX: rightPos.x, origY: rightPos.y } }}
              title="Drag to move panel"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: rightPanel === 'open' ? '10px' : 0, cursor: 'move', userSelect: 'none' }}
            >
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>⋮⋮ 📍 {selectedRegion.name}</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button onClick={() => setRightPanel(rightPanel === 'minimized' ? 'open' : 'minimized')} title="Minimize" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer' }}>{rightPanel === 'minimized' ? '+' : '−'}</button>
                <button onClick={() => setRightPanel('closed')} title="Close" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '11px' }}>✕</button>
              </div>
            </div>
            {rightPanel === 'open' && (
              <div style={{ overflowY: 'auto' }}>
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

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#94a3b8' }}>TOPIC NEWS ({filteredIncidents.length})</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button onClick={() => setTrustedOnly(true)} style={{ padding: '2px 6px', borderRadius: '4px', border: '1px solid #334155', background: trustedOnly ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '10px', cursor: 'pointer' }}>🛡️ Verified</button>
                    <button onClick={() => setTrustedOnly(false)} style={{ padding: '2px 6px', borderRadius: '4px', border: '1px solid #334155', background: !trustedOnly ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '10px', cursor: 'pointer' }}>All</button>
                  </div>
                </div>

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
        ))}
      </section>

      <section id="about" style={{ maxWidth: '1140px', margin: '0 auto', padding: '48px 20px', lineHeight: 1.7 }}>
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 36px auto' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em' }}>ABOUT TRUENORTHRADAR</span>
          <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '8px 0 12px 0' }}>Real-Time Cyber &amp; Infrastructure Awareness for Canadians</h1>
          <p style={{ fontSize: '15px', color: '#cbd5e1', margin: 0 }}>Translating complex cyberattacks, internet routing drops, and utility outages into plain-English regional briefings for Canadian households, businesses, and communities.</p>
        </div>
        <div id="preparedness" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '22px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#38bdf8', margin: '0 0 10px 0' }}>🛡️ Citizen Readiness Checklist</h2>
            <ul style={{ margin: 0, paddingLeft: '18px', color: '#cbd5e1', fontSize: '14px', lineHeight: 1.8 }}>
              <li>Keep small backup cash in case local debit/credit terminals go offline.</li>
              <li>Save offline copies of emergency phone numbers and prescriptions.</li>
              <li>Keep a battery radio and charged power bank ready during grid advisories.</li>
            </ul>
          </div>
          <div id="sources" style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '22px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#38bdf8', margin: '0 0 10px 0' }}>📊 Verified Telemetry Sources</h2>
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
