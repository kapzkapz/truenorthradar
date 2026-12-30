'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { geoInterpolate, geoMercator, geoNaturalEarth1, geoOrthographic, geoPath } from 'd3-geo'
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
  isOfficialGov?: boolean
  govLevel?: 'federal' | 'provincial'
  createdAt: string
}

const EXTRA_REGION_PRESETS: RegionItem[] = [
  { id: 'us', regionCode: 'US', name: 'United States', regionGroup: 'North America', lat: 40.7128, lng: -74.006, threatScore: 48, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring U.S. national power grids, telecom backbones, and freight corridors.' },
  { id: 'cn', regionCode: 'CN', name: 'China', regionGroup: 'Asia-Pacific', lat: 39.9042, lng: 116.4074, threatScore: 44, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring major Pacific shipping ports, manufacturing hubs, and energy grids.' },
  { id: 'de', regionCode: 'DE', name: 'Germany', regionGroup: 'Europe', lat: 52.52, lng: 13.405, threatScore: 42, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Central European industrial grids, rail corridors, and telecom networks.' },
  { id: 'jp', regionCode: 'JP', name: 'Japan', regionGroup: 'Asia-Pacific', lat: 35.6762, lng: 139.6503, threatScore: 32, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Asia-Pacific submarine cables, transit networks, and power utilities.' },
  { id: 'in', regionCode: 'IN', name: 'India', regionGroup: 'Asia-Pacific', lat: 28.6139, lng: 77.209, threatScore: 40, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring national digital payment networks, telecom hubs, and regional power grids.' },
  { id: 'gb', regionCode: 'GB', name: 'United Kingdom', regionGroup: 'Europe', lat: 51.5074, lng: -0.1278, threatScore: 43, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring UK financial infrastructure, Atlantic fiber landings, and energy grids.' },
  { id: 'fr', regionCode: 'FR', name: 'France', regionGroup: 'Europe', lat: 48.8566, lng: 2.3522, threatScore: 39, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Western European power interconnectors, rail transit, and telecoms.' },
  { id: 'it', regionCode: 'IT', name: 'Italy', regionGroup: 'Europe', lat: 41.9028, lng: 12.4964, threatScore: 36, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Mediterranean port logistics, national grid, and telecom infrastructure.' },
  { id: 'br', regionCode: 'BR', name: 'Brazil', regionGroup: 'South America', lat: -15.7975, lng: -47.8919, threatScore: 38, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring South American hydroelectric grids, port exports, and telecom networks.' },
  { id: 'kr', regionCode: 'KR', name: 'South Korea', regionGroup: 'Asia-Pacific', lat: 37.5665, lng: 126.978, threatScore: 35, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring high-speed fiber backbones, semiconductor logistics, and power grids.' },
  { id: 'au', regionCode: 'AU', name: 'Australia', regionGroup: 'Oceania', lat: -25.2744, lng: 133.7751, threatScore: 28, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Australian Cyber Security Centre (ACSC) advisories and national power grids.' },
  { id: 'nz', regionCode: 'NZ', name: 'New Zealand', regionGroup: 'Oceania', lat: -40.9006, lng: 174.886, threatScore: 22, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring NCSC New Zealand advisories and national telecom resilience.' },
]

const FALLBACK_REGIONS: RegionItem[] = [
  { id: 'on', regionCode: 'CA-ON', name: 'Ontario, Canada', regionGroup: 'Canada', lat: 43.65, lng: -79.38, threatScore: 42, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Regional telecom, transit, and utility grids monitored.' },
  { id: 'qc', regionCode: 'CA-QC', name: 'Quebec, Canada', regionGroup: 'Canada', lat: 46.8139, lng: -71.208, threatScore: 36, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Provincial power grid and emergency feeds monitored.' },
  { id: 'bc', regionCode: 'CA-BC', name: 'British Columbia, Canada', regionGroup: 'Canada', lat: 49.2827, lng: -123.1207, threatScore: 38, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Pacific ports and provincial utilities monitored.' },
  { id: 'ab', regionCode: 'CA-AB', name: 'Alberta, Canada', regionGroup: 'Canada', lat: 53.5461, lng: -113.4938, threatScore: 35, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Provincial power grid and emergency advisories monitored.' },
  { id: 'mb', regionCode: 'CA-MB', name: 'Manitoba, Canada', regionGroup: 'Canada', lat: 49.8951, lng: -97.1384, threatScore: 28, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Central rail and provincial utilities monitored.' },
  { id: 'sk', regionCode: 'CA-SK', name: 'Saskatchewan, Canada', regionGroup: 'Canada', lat: 50.4452, lng: -104.6189, threatScore: 27, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'SaskPower grid and provincial advisories monitored.' },
  { id: 'ns', regionCode: 'CA-NS', name: 'Nova Scotia, Canada', regionGroup: 'Canada', lat: 44.6488, lng: -63.5752, threatScore: 30, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Atlantic ports and provincial advisories monitored.' },
  { id: 'nb', regionCode: 'CA-NB', name: 'New Brunswick, Canada', regionGroup: 'Canada', lat: 45.9636, lng: -66.6431, threatScore: 26, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'NB Power grid and provincial notices monitored.' },
  { id: 'nl', regionCode: 'CA-NL', name: 'Newfoundland & Labrador, Canada', regionGroup: 'Canada', lat: 47.5615, lng: -52.7126, threatScore: 28, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Offshore energy and provincial advisories monitored.' },
  { id: 'pe', regionCode: 'CA-PE', name: 'Prince Edward Island, Canada', regionGroup: 'Canada', lat: 46.2382, lng: -63.1311, threatScore: 22, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Provincial utilities and emergency notices monitored.' },
  { id: 'nt', regionCode: 'CA-NT', name: 'Northwest Territories, Canada', regionGroup: 'Canada', lat: 62.454, lng: -114.3718, threatScore: 24, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Northern utilities and territorial alerts monitored.' },
  { id: 'yt', regionCode: 'CA-YT', name: 'Yukon, Canada', regionGroup: 'Canada', lat: 60.7212, lng: -135.0568, threatScore: 22, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Yukon Energy grid and territorial advisories monitored.' },
  { id: 'nu', regionCode: 'CA-NU', name: 'Nunavut, Canada', regionGroup: 'Canada', lat: 63.7467, lng: -68.517, threatScore: 24, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Arctic communications and territorial alerts monitored.' },
]

const FALLBACK_EVENTS: IncidentItem[] = [
  { id: 'e1', title: 'CCCS & Global Infrastructure Telemetry Stream Active', category: 'emergency', regionCode: 'CA-ON', sourceFeed: 'CCCS Gov Canada', sourceLat: 55.75, sourceLng: 37.61, targetLat: 43.65, targetLng: -79.38, createdAt: '2026-12-26T00:00:00Z' },
]

const TOPIC_KEYWORDS = ['cyber', 'ransomware', 'ddos', 'outage', 'bgp', 'power', 'grid', 'telecom', 'supply', 'fuel', 'food', 'emergency', 'advisory', 'malware', 'hacked', 'connectivity', 'infrastructure', 'port', 'transit']
const TRUSTED_SOURCES = ['cccs', 'gov', 'ioda', 'gatech', 'cisa', 'ncsc', 'cert', 'gdelt', 'reuters', 'ap', 'cbc', 'ctv', 'global', 'bbc', 'abuse.ch']

const NOISE_BLOCK_RX = /(food bank|cooking class|meal donation|youth crime|auditor report|transit planning|threat 'unfounded'|deem threat|homicide|murder|shooting|stabbing|robbery|assault|charged with|sentenced|court hears|board meeting|city council|school board|governance|charity|fundraiser|lottery|concert|hockey|basketball|baseball|soccer|football)/i
const SITE_OBJECTIVE_RX = /(cyber|ransomware|malware|vulnerability|exploit|breach|ddos|phishing|outage|blackout|power|grid|hydro|ieso|telecom|internet|network|cellular|broadband|fiber|bgp|dns|weather|storm|flood|wildfire|tornado|hurricane|blizzard|freezing rain|boil water|water main|utility|emergency|evacuation|warning|advisory|alert|recall|cfia|public health|outbreak|hospital|transit|rail|freight|port|supply|highway|border|aviation|maritime|seismic|earthquake)/i

function isSiteObjectiveRelevant(item: IncidentItem): boolean {
  if (!isFreshActiveAlert(item)) return false
  if (/(recalled due to undeclared|food recall|undeclared peanut|undeclared sesame|undeclared milk|undeclared egg|cfia|recalls-rappels|on this day|scmp archive|2006 taiwan|xbox|playstation|nintendo|gta 6|fortnite|gaming outage|network outage report and internet health check|forest management|domestic harvesters|op-ed|defence sector|strengthening of canada|commemorating|worker day|ministerial statement)/i.test(`${item.title || ''} ${item.sourceFeed || ''}`)) return false
  if (item.isOfficialGov) return true
  return SITE_OBJECTIVE_RX.test(`${item.title || ''} ${item.sourceFeed || ''}`)
}

function shortenTickerTag(rawTag: string): string {
  return rawTag
    .replace(/🏛️\s*/g, '')
    .replace(/⚠️\s*/g, '')
    .replace(/CCCS GOV CANADA/gi, 'CCCS')
    .replace(/PUBLIC SAFETY CANADA/gi, 'PUBLIC SAFETY')
    .replace(/ENVIRONMENT CANADA\s*\(([^)]+)\)/gi, 'ECCC $1')
    .replace(/HEALTH CANADA & CFIA/gi, 'HEALTH / CFIA')
    .replace(/TRANSPORT & TRAVEL CANADA/gi, 'TRANSPORT')
    .replace(/ONTARIO NEWSROOM \(GOV ON\)/gi, 'ON GOV')
    .replace(/BC GOV NEWS & EMERGENCY/gi, 'BC GOV')
    .replace(/ALBERTA EMERGENCY ALERT/gi, 'AB ALERT')
    .replace(/GOUVERNEMENT DU QUÉBEC/gi, 'QC GOV')
    .replace(/GOVERNMENT OF /gi, '')
    .replace(/\s*\([^)]+\)/g, '')
    .replace(/TELECOM & ISP MONITOR/gi, 'TELECOM')
    .replace(/REGIONAL WIRE/gi, 'WIRE')
    .trim()
    .slice(0, 22)
}

function plainEnglishHeadline(raw: string): string {
  return raw
    .replace(/\[CCCS Canada\]\s*/gi, '')
    .replace(/\(ping-slash24\)/gi, '(local network check)')
    .replace(/\(bgp\)/gi, '(internet routing)')
    .replace(/Connectivity Drop:/gi, 'Internet or Power Slowdown:')
    .replace(/Hacked Site \/ Malware Host:/gi, 'Compromised Website Alert:')
    .trim()
}

function formatFeedTimestamp(iso?: string): string {
  if (!iso) return ''
  const parsed = Date.parse(iso)
  if (Number.isNaN(parsed)) return ''
  const now = Date.now()
  // Clamp any slightly ahead remote server clocks to current local time so alerts never look hours in the future
  const safeMs = parsed > now + 120000 ? now : parsed
  const d = new Date(safeMs)
  const datePart = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  const timePart = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
  return datePart + ', ' + timePart
}

function getRiskDetails(score: number) {
  if (score <= 30) {
    return { level: 'Low Risk', color: '#a7f3d0', borderColor: '#34d399', summary: 'Normal operations. No widespread outages or cyber disruptions reported.' }
  }
  if (score <= 60) {
    return { level: 'Moderate Risk', color: '#fde68a', borderColor: '#f59e0b', summary: 'Routine monitoring or isolated local alerts. Essential everyday services remain normal.' }
  }
  if (score <= 80) {
    return { level: 'Elevated Risk', color: '#fed7aa', borderColor: '#fb923c', summary: 'Active regional cyber or utility advisories. Possible slowdowns in telecom or local services.' }
  }
  return { level: 'High Alert', color: '#fecaca', borderColor: '#f87171', summary: 'Major disruption or government emergency active. Follow official provincial guidance.' }
}

function computeLiveRegionScore(baseScore: number, regionItems: IncidentItem[]): number {
  if (!regionItems || regionItems.length === 0) return baseScore
  let govUrgent = 0
  let govRoutine = 0
  let infraAlerts = 0
  for (const item of regionItems) {
    const t = (item.title || '').toLowerCase()
    const isInfraCat = item.category === 'emergency' || item.category === 'cyber' || item.category === 'outage'
    const isUrgent = /(cyberattack|ransomware|data breach|power outage|blackout|grid failure|network outage|telecom outage|service disruption|emergency warning|evacuation order|vulnerability|exploit)/i.test(t)
    if (item.isOfficialGov) {
      if (isUrgent) govUrgent += 1
      else govRoutine += 1
    } else if (isInfraCat && isUrgent) {
      infraAlerts += 1
    }
  }
  const dynamic = 22 + govUrgent * 12 + govRoutine * 4 + infraAlerts * 7
  const blended = Math.round(baseScore * 0.4 + dynamic * 0.6)
  return Math.max(16, Math.min(95, blended))
}

const SECTOR_PATTERNS = {
  telecom: /(telecom|internet outage|network outage|cyberattack|ransomware|bgp|ddos|cellular outage|fiber cut|emergency services outage|cybersecurity|vulnerability|exploit|security advisory|malware)/i,
  supplyChain: /(supply chain|port closure|rail strike|freight disruption|highway closure|border closure|cargo delay|fuel shortage|transport|aviation|maritime)/i,
  powerWater: /(power outage|grid failure|blackout|boil water|water main|utility outage|power disruption|hydro outage|hydro one|ieso|severe weather|weather statement|weather warning|weather watch|storm warning|freezing rain|freezing drizzle|snow squall|blizzard|tornado|flood|wind warning|fog advisory|extreme cold|heat warning|air quality|avalanche|environment canada|noaa|national weather service|usgs|earthquake)/i,
  healthcare: /(health advisory|hospital outage|health records|medical recall|food recall|public health|outbreak|clinic closure|cfia)/i,
}

function getCategoryStatusStyle(score: number) {
  if (score > 80) return { label: 'High Alert', border: '#ef4444', pillBg: '#fecaca', pillBorder: '#ef4444' }
  if (score > 60) return { label: 'Elevated', border: '#f97316', pillBg: '#fed7aa', pillBorder: '#f97316' }
  if (score > 30) return { label: 'Advisory', border: '#eab308', pillBg: '#fde68a', pillBorder: '#eab308' }
  return { label: 'Normal Monitoring', border: '#10b981', pillBg: '#a7f3d0', pillBorder: '#10b981' }
}

function isSyntheticFallbackItem(item: IncidentItem): boolean {
  return item.id.startsWith('gov-fallback-') || item.id.startsWith('prov-fallback-') || /(telemetry active|monitoring active)$/i.test((item.title || '').trim())
}

function isFreshActiveAlert(item: IncidentItem): boolean {
  if (isSyntheticFallbackItem(item)) return false
  if (!item.createdAt) return true
  const ms = Date.parse(item.createdAt)
  if (Number.isNaN(ms)) return true
  const ageHours = (Date.now() - Math.min(Date.now(), ms)) / 3600000
  const maxHours = item.isOfficialGov ? 168 : 72
  return ageHours <= maxHours
}

function getAdvisoryLifecycleBadge(iso?: string): { text: string; bg: string; border: string } {
  if (!iso) return { text: '🟢 VERIFIED ACTIVE', bg: '#dcfce7', border: '#22c55e' }
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return { text: '🟢 VERIFIED ACTIVE', bg: '#dcfce7', border: '#22c55e' }
  const diffMins = Math.max(1, Math.floor((Date.now() - Math.min(Date.now(), ms)) / 60000))
  if (diffMins < 60) return { text: `🔴 JUST REPORTED • ${diffMins}m ago`, bg: '#fee2e2', border: '#ef4444' }
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return { text: `🟠 TODAY • ${diffHours}h ago`, bg: '#ffedd5', border: '#f97316' }
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays <= 3) return { text: `🟡 ${diffDays}d ago`, bg: '#fef3c7', border: '#eab308' }
  return { text: `🔵 ${diffDays}d ago`, bg: '#e0f2fe', border: '#38bdf8' }
}

function getAdvisorySeverityScore(item: IncidentItem): number {
  if (isSyntheticFallbackItem(item)) return 18
  const txt = `${item.title || ''} ${item.sourceFeed || ''}`.toLowerCase()
  let score = item.isOfficialGov ? 26 : 22

  // High Alert (81-100): Declared emergencies, evacuations, widespread blackouts, critical infrastructure attacks
  if (/(state of emergency|emergency declared|evacuation order|tornado warning|hurricane warning|tsunami warning|widespread blackout|grid collapse|emergency services outage)/i.test(txt)) {
    score = 86
  }
  // Elevated Risk (61-80): Confirmed severe weather warnings, major storms, active power/telecom outages, actively exploited zero-days
  else if (/(severe thunderstorm warning|freezing rain warning|blizzard warning|winter storm warning|snowstorm|ice storm|flood warning|extreme cold warning|heat warning|wind warning|avalanche warning|confirmed outage|major outage|power outage|hydro outage|cuts power|without power|telecom outage|internet outage|ransomware attack|actively exploited)/i.test(txt)) {
    score = 64
  }
  // Moderate / Advisory (31-60): Weather watches/statements, localized delays/closures, data breaches, active cyber incidents
  else if (/(watch|weather statement|special weather|advisory|warning|alert|data breach|breach|hack|hacked|cybersecurity incident|cyber incident|cyberattack|disruption|delay|closure|boil water|water main|outage)/i.test(txt) && !/security advisory \(av\d+/i.test(txt)) {
  }

  // Recency boost (+0 to +6 points for fresher reports within 48h)
  if (item.createdAt) {
    const ms = Date.parse(item.createdAt)
    if (!Number.isNaN(ms)) {
      const ageHours = Math.max(0, (Date.now() - ms) / 3600000)
      if (ageHours <= 6) score += 6
      else if (ageHours <= 24) score += 4
      else if (ageHours <= 48) score += 2
    }
  }
  return Math.min(95, score)
}
function isAdvisoryAlertItem(item: IncidentItem): boolean {
  if (item.createdAt) {
    const ms = Date.parse(item.createdAt)
    if (!Number.isNaN(ms) && Date.now() - ms > 72 * 3600 * 1000) return false
  }
  const titleOnly = item.title || ''
  const isSectorHit =
    SECTOR_PATTERNS.telecom.test(titleOnly) ||
    SECTOR_PATTERNS.supplyChain.test(titleOnly) ||
    SECTOR_PATTERNS.powerWater.test(titleOnly) ||
    SECTOR_PATTERNS.healthcare.test(titleOnly)
  if (isSectorHit) return true
  if (item.isOfficialGov && /(warning|advisory|alert|outage|critical|emergency|vulnerability|exploit|recall)/i.test(titleOnly)) return true
  return false
}

function mergeRegionItems(existing: IncidentItem[] | undefined, incoming: IncidentItem[], forceRegionCode?: string): IncidentItem[] {
  const normalizeCode = (items: IncidentItem[]) =>
    forceRegionCode ? items.map((it) => ({ ...it, regionCode: forceRegionCode })) : items

  const cleanIncoming = normalizeCode(
    (incoming || []).filter((it) => !it.id.startsWith('gov-fallback-') && !it.id.startsWith('prov-fallback-'))
  )
  const base = normalizeCode(existing || [])
  if (cleanIncoming.length === 0) return base.length > 0 ? base : normalizeCode(incoming || [])
  const seen = new Set<string>()
  const merged: IncidentItem[] = []
  for (const item of [...cleanIncoming, ...base]) {
    if (forceRegionCode && item.regionCode && item.regionCode !== forceRegionCode) continue
    const key = plainEnglishHeadline(item.title).toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push(item)
    if (merged.length >= 32) break
  }
  return merged
}

function partitionRegionTelemetry(region: RegionItem, items: IncidentItem[]) {
  const uniqueItems = (items || []).filter(
    (x, idx, arr) =>
      x.regionCode === region.regionCode &&
      arr.findIndex((y) => plainEnglishHeadline(y.title) === plainEnglishHeadline(x.title)) === idx
  )

  const sortFeed = (arr: IncidentItem[]) =>
    [...arr].sort((a, b) => {
      const sa = getAdvisorySeverityScore(a)
      const sb = getAdvisorySeverityScore(b)
      if (sb !== sa) return sb - sa
      const ta = a.createdAt ? Date.parse(a.createdAt) || 0 : 0
      const tb = b.createdAt ? Date.parse(b.createdAt) || 0 : 0
      return tb - ta
    })

  const isFederalItem = (i: IncidentItem) =>
    i.isOfficialGov &&
    i.govLevel !== 'provincial' &&
    !/(environment canada|noaa|national weather service|usgs|seismic)/i.test(i.sourceFeed || '')

  const federalItems = sortFeed(uniqueItems.filter(isFederalItem))
  const regionalItems = sortFeed(uniqueItems.filter((i) => !isFederalItem(i)))

  const scoreBucket = (bucket: IncidentItem[], calmFallback: number) =>
    bucket.length === 0 ? calmFallback : Math.max(...bucket.map((x) => getAdvisorySeverityScore(x)))

  // 4 Sector scores derived cleanly from all active items for this region
  const telecomItems = uniqueItems.filter((i) => SECTOR_PATTERNS.telecom.test(`${i.title} ${i.sourceFeed}`) || /cyber|cccs|cisa|ncsc|bsi|cert|vulnerability/i.test(`${i.title} ${i.sourceFeed}`))
  const weatherItems = uniqueItems.filter((i) => SECTOR_PATTERNS.powerWater.test(`${i.title} ${i.sourceFeed}`) || /weather|environment canada|noaa|usgs|seismic|grid|power|hydro/i.test(`${i.title} ${i.sourceFeed}`))
  const supplyItems = uniqueItems.filter((i) => /transport|travel|supply|port|rail|freight|border|transit|highway/i.test(`${i.title} ${i.sourceFeed}`))
  const healthItems = uniqueItems.filter((i) => /health|cfia|recall|allergen|medical|hospital|outbreak/i.test(`${i.title} ${i.sourceFeed}`))

  const telecomSc = scoreBucket(telecomItems, 16)
  const weatherSc = scoreBucket(weatherItems, 16)
  const supplySc = scoreBucket(supplyItems, 15)
  const healthSc = scoreBucket(healthItems, 15)

  // Transparent Overall Score = Average of all 4 sectors (with safety floor if any sector is Elevated >=61 or High Alert >=81)
  const sectorAvg = Math.round((telecomSc + weatherSc + supplySc + healthSc) / 4)
  const peakSector = Math.max(telecomSc, weatherSc, supplySc, healthSc)
  const overallScore = peakSector > 30 ? peakSector : sectorAvg

  const regionalCardScore = scoreBucket(regionalItems, 16)
  const federalCardScore = scoreBucket(federalItems, 18)

  const toStatus = (sc: number) => (sc > 80 ? 'high alert' : sc > 60 ? 'elevated' : sc > 30 ? 'advisory' : 'normal')
  const reasonText = peakSector > 30 ? `Peak Active Sector: ${peakSector}/100 (Telecom ${telecomSc} • Power/Weather ${weatherSc} • Supply ${supplySc} • Health ${healthSc})` : `All Sectors Normal (Avg ${sectorAvg}/100)`

  return {
    regionalItems,
    federalItems,
    regionalCardScore,
    federalCardScore,
    overallScore,
    reasonText,
    sectors: {
      telecom: toStatus(telecomSc),
      supplyChain: toStatus(supplySc),
      powerWater: toStatus(weatherSc),
      healthcare: toStatus(healthSc),
      telecomScore: telecomSc,
      supplyChainScore: supplySc,
      powerWaterScore: weatherSc,
      healthcareScore: healthSc,
      syncedScore: overallScore,
    },
  }
}
function computeLiveSectorStatuses(region: RegionItem, items: IncidentItem[], rawScore: number) {
  void rawScore
  return partitionRegionTelemetry(region, items).sectors
}

function renderStatusOrb(score: number, size = 12) {
  const { level } = getRiskDetails(score)
  const palette =
    score <= 30
      ? { hi: '#a7f3d0', mid: '#34d399', deep: '#059669', border: 'rgba(5, 150, 105, 0.35)' }
      : score <= 60
        ? { hi: '#fef08a', mid: '#facc15', deep: '#ca8a04', border: 'rgba(202, 138, 4, 0.35)' }
        : score <= 80
          ? { hi: '#fed7aa', mid: '#fb923c', deep: '#ea580c', border: 'rgba(234, 88, 12, 0.35)' }
          : { hi: '#fecaca', mid: '#f87171', deep: '#dc2626', border: 'rgba(220, 38, 38, 0.35)' }
  return (
    <span
      className="tnr-status-orb"
      title={`${level} (${score}/100)`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        flexShrink: 0,
        display: 'inline-block',
        background: `radial-gradient(circle at 32% 28%, ${palette.hi} 0%, ${palette.mid} 55%, ${palette.deep} 100%)`,
        border: `1px solid ${palette.border}`,
      }}
    />
  )
}

const READINESS_ITEMS = [
  { id: 'cash', label: 'Small backup cash ($100–$200 in small bills) in case debit/credit terminals go offline.' },
  { id: 'water_food', label: '72-hour supply of water (2L per person/day) and non-perishable food.' },
  { id: 'power_bank', label: 'Fully charged portable power banks and vehicle phone charging cables.' },
  { id: 'radio', label: 'Battery-powered or hand-crank radio for emergency broadcasts during internet/cell drops.' },
  { id: 'contacts_meds', label: 'Printed list of emergency contacts, prescriptions, and key account numbers.' },
  { id: 'flashlight', label: 'Flashlights, extra batteries, and a stocked household first-aid kit.' },
  { id: 'offline_plan', label: 'Local utility outage phone numbers saved offline and a family meeting plan.' },
  { id: 'shutoff_valves', label: 'Know where main water, electrical breaker, and natural gas shut-off valves are located.' },
  { id: 'offline_maps', label: 'Download offline provincial maps and save nearby municipal warming/cooling shelter locations.' },
  { id: 'vehicle_kit', label: 'Keep vehicle fuel tank at least half-full with a blanket, scraper, and emergency roadside kit.' },
  { id: 'doc_backup', label: 'Store encrypted digital and waterproof copies of IDs, insurance policies, and property records.' },
]

const PROVINCIAL_GUIDES: Record<string, { label: string; url: string }> = {
  'CA-ON': { label: 'Ontario Emergency Preparedness Guide', url: ['https://', 'www.', 'ontario.ca', '/page/be-prepared-emergency'].join('') },
  'CA-QC': { label: 'Qu├⌐bec S├⌐curit├⌐ Publique — Emergency Kit', url: 'https://quebec.ca' },
  'CA-BC': { label: 'PreparedBC — Household Emergency Guide', url: 'https://gov.bc.ca' },
  'CA-AB': { label: 'Alberta Emergency Preparedness', url: 'https://alberta.ca' },
  'CA-MB': { label: 'Manitoba Emergency Measures Guide', url: 'https://gov.mb.ca' },
  'CA-SK': { label: 'Saskatchewan Public Safety Agency', url: 'https://saskpublicsafety.ca' },
  'CA-NS': { label: 'Nova Scotia Emergency Management', url: 'https://novascotia.ca' },
  'CA-NB': { label: 'New Brunswick Emergency Measures', url: 'https://gnb.ca' },
  'CA-NL': { label: 'Newfoundland & Labrador Be Prepared', url: 'https://gov.nl.ca' },
  'CA-PE': { label: 'PEI Emergency Measures Organization', url: 'https://princeedwardisland.ca' },
}
function getCountryGuidance(regionCode: string, regionName: string) {
  if (regionCode.startsWith('CA-')) {
    return {
      agencySummary: 'Canadian Centre for Cyber Security (CCCS), Environment & Climate Change Canada, Public Safety Canada, Transport Canada, and Health Canada / CFIA',
      portalLabel: 'Get Prepared Canada Official Portal',
      portalUrl: ['https://', 'www.', 'getprepared.gc.ca', '/cnt/kts/index-en.aspx'].join(''),
      secondaryLabel: '🔐 CCCS Cyber Alerts',
      secondaryUrl: ['https://', 'www.', 'cyber.gc.ca', '/en/alerts-advisories'].join(''),
      steps: [
        'Follow official Canadian provincial emergency management instructions and Alert Ready broadcasts during severe weather or grid events.',
        'Apply critical software security updates promptly when CCCS issues federal vulnerability advisories.',
        'Keep charged power banks, a 72-hour emergency kit, and small backup cash in case local Interac/payment terminals go offline.',
      ],
    }
  }
  if (regionCode === 'US') {
    return {
      agencySummary: 'U.S. Cybersecurity & Infrastructure Security Agency (CISA), National Weather Service (NWS), FEMA / Ready.gov, and U.S. Department of State',
      portalLabel: '🇺🇸 Ready.gov Official U.S. Emergency Guide',
      portalUrl: ['https://', 'www.', 'ready.gov', '/kit'].join(''),
      secondaryLabel: '🛡️ CISA Cybersecurity Advisories',
      secondaryUrl: ['https://', 'www.', 'cisa.gov', '/news-events/cybersecurity-advisories'].join(''),
      steps: [
        'Monitor Wireless Emergency Alerts (WEA) and NOAA Weather Radio during regional power or severe storm advisories.',
        'Patch enterprise and home devices promptly in response to CISA Known Exploited Vulnerabilities (KEV) advisories.',
        'Maintain a 3-day supply of water, backup battery power, and physical cash in case regional payment networks experience outages.',
      ],
    }
  }
  if (regionCode === 'GB') {
    return {
      agencySummary: 'U.K. National Cyber Security Centre (NCSC), GOV.UK Emergency Preparedness, and the U.K. Met Office',
      portalLabel: '🇬🇧 GOV.UK Prepare for Emergencies',
      portalUrl: ['https://', 'prepare.', 'campaign.gov.uk'].join(''),
      secondaryLabel: '🛡️ NCSC U.K. Advisories & Guidance',
      secondaryUrl: ['https://', 'www.', 'ncsc.gov.uk', '/section/keep-up-to-date/ncsc-news'].join(''),
      steps: [
        'Follow official GOV.UK and Met Office warnings during severe weather, transport, or National Grid advisories.',
        'Apply NCSC UK security guidance and multi-factor authentication across critical accounts and business systems.',
        'Keep a battery torch, portable phone charger, and essential medications accessible in case of localized power cuts.',
      ],
    }
  }
  const agencyMap: Record<string, { summary: string; label: string; url: string; secLabel: string; secUrl: string }> = {
    DE: { summary: 'German Federal Office for Information Security (BSI) and Federal Office of Civil Protection (BBK)', label: '🇩🇪 BBK Germany Emergency Guide', url: ['https://', 'www.', 'bbk.bund.de'].join(''), secLabel: '🛡️ BSI Cyber Advisories', secUrl: ['https://', 'www.', 'bsi.bund.de'].join('') },
    JP: { summary: 'Japan Computer Emergency Response Team (JPCERT/CC) and Cabinet Office Disaster Management', label: '🇯🇵 Japan Disaster Prevention Portal', url: ['https://', 'www.', 'bousai.go.jp'].join(''), secLabel: '🛡️ JPCERT/CC Advisories', secUrl: ['https://', 'www.', 'jpcert.or.jp', '/english/'].join('') },
    IN: { summary: 'Government of India Press Information Bureau (PIB), CERT-In, and National Disaster Management Authority (NDMA)', label: '🇮🇳 NDMA India Preparedness', url: ['https://', 'ndma.', 'gov.in'].join(''), secLabel: '🏛️ PIB Gov of India Releases', secUrl: ['https://', 'pib.', 'gov.in'].join('') },
    FR: { summary: 'French National Cybersecurity Agency (ANSSI / CERT-FR) and Minist├¿re de l—Int├⌐rieur', label: '🇫🇷 Gouvernement.fr Risques', url: ['https://', 'www.', 'gouvernement.fr', '/risques'].join(''), secLabel: '🛡️ CERT-FR Advisories', secUrl: ['https://', 'www.', 'cert.ssi.gouv.fr'].join('') },
    IT: { summary: 'CSIRT Italia (National Cybersecurity Agency) and Dipartimento della Protezione Civile', label: '🇮🇹 Protezione Civile Italia', url: ['https://', 'www.', 'protezionecivile.gov.it'].join(''), secLabel: '🛡️ CSIRT Italia Alerts', secUrl: ['https://', 'www.', 'csirt.gov.it'].join('') },
    BR: { summary: 'CERT.br (Brazilian National Computer Emergency Response Team) and Defesa Civil Nacional', label: '🇧🇷 Gov.br Defesa Civil', url: ['https://', 'www.', 'gov.br'].join(''), secLabel: '🛡️ CERT.br Advisories', secUrl: ['https://', 'www.', 'cert.br'].join('') },
    KR: { summary: 'KrCERT/CC (Korea Internet & Security Agency) and Ministry of the Interior and Safety', label: '🇰🇷 Korea Safety Portal', url: ['https://', 'www.', 'safekorea.go.kr'].join(''), secLabel: '🛡️ KrCERT/CC Alerts', secUrl: ['https://', 'www.', 'boho.or.kr'].join('') },
    CN: { summary: 'National Emergency Management & Public Infrastructure Telemetry Monitoring', label: '🇨🇳 Gov.cn Public Notices', url: ['https://', 'english.', 'www.gov.cn'].join(''), secLabel: '🌐 Global Infrastructure Wire', secUrl: ['https://', 'www.', 'gdacs.org'].join('') },
    AU: { summary: 'Australian Cyber Security Centre (ACSC) and National Emergency Management Agency (NEMA)', label: '🇦🇺 Australian Government Alerts', url: ['https://', 'www.', 'australia.gov.au'].join(''), secLabel: '🛡️ ACSC Cyber Advisories', secUrl: ['https://', 'www.', 'cyber.gov.au'].join('') },
    NZ: { summary: 'New Zealand National Cyber Security Centre (NCSC) and National Emergency Management Agency (NEMA)', label: '🇳🇿 Get Ready New Zealand', url: ['https://', 'getready.', 'govt.nz'].join(''), secLabel: '🛡️ NCSC New Zealand Alerts', secUrl: ['https://', 'www.', 'ncsc.govt.nz'].join('') },
  }
  const info = agencyMap[regionCode] || {
    summary: `Official national cyber, emergency management, and infrastructure authorities for ${regionName}`,
    label: `🌐 ${regionName} Official Portal`,
    url: ['https://', 'www.', 'gdacs.org'].join(''),
    secLabel: '🛡️ Global Cyber & Infrastructure Telemetry',
    secUrl: ['https://', 'www.', 'cisa.gov'].join(''),
  }
  return {
    agencySummary: info.summary,
    portalLabel: info.label,
    portalUrl: info.url,
    secondaryLabel: info.secLabel,
    secondaryUrl: info.secUrl,
    steps: [
      `Follow official national civil protection and emergency alerts issued by authorities in ${regionName}.`,
      'Keep mobile devices charged, backup power available, and critical contact numbers saved offline.',
      'Apply vendor security patches promptly in response to national CERT cybersecurity advisories.',
    ],
  }
}
function CanadaFlagIcon({ width = 20, height = 13 }: { width?: number; height?: number }) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 15"
      style={{ borderRadius: '2px', border: '1px solid #475569', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }}
      aria-label="Canada Flag"
    >
      <rect width="24" height="15" fill="#ffffff" />
      <rect width="6" height="15" fill="#d80621" />
      <rect x="18" width="6" height="15" fill="#d80621" />
      <path
        d="M12 2.4L13.1 5.2L15.6 4.7L14.5 7.2L16.3 8.5L13.6 9.3L13.9 11.1H12.4V13.2H11.6V11.1H10.1L10.4 9.3L7.7 8.5L9.5 7.2L8.4 4.7L10.9 5.2Z"
        fill="#d80621"
      />
    </svg>
  )
}
function CountryFlagIcon({ code, width = 22, height = 14 }: { code: string; width?: number; height?: number }) {
  const norm = (code || '').trim().toUpperCase()
  const s: React.CSSProperties = { borderRadius: '2px', border: '1px solid #475569', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }
  if (norm.startsWith('CA-')) return <CanadaFlagIcon width={width} height={height} />
  switch (norm) {
    case 'US':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="United States Flag">
          <rect width="24" height="15" fill="#b22234" />
          <path d="M0 2.3H24M0 4.6H24M0 6.9H24M0 9.2H24M0 11.5H24M0 13.8H24" stroke="#ffffff" strokeWidth="1.15" />
          <rect width="10.5" height="8" fill="#3c3b6e" />
          <circle cx="3" cy="2.5" r="0.7" fill="#ffffff" /><circle cx="5.5" cy="2.5" r="0.7" fill="#ffffff" /><circle cx="8" cy="2.5" r="0.7" fill="#ffffff" />
          <circle cx="4.2" cy="4.2" r="0.7" fill="#ffffff" /><circle cx="6.8" cy="4.2" r="0.7" fill="#ffffff" />
          <circle cx="3" cy="5.9" r="0.7" fill="#ffffff" /><circle cx="5.5" cy="5.9" r="0.7" fill="#ffffff" /><circle cx="8" cy="5.9" r="0.7" fill="#ffffff" />
        </svg>
      )
    case 'GB':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="United Kingdom Flag">
          <rect width="24" height="15" fill="#012169" />
          <path d="M0 0L24 15M24 0L0 15" stroke="#ffffff" strokeWidth="2.6" />
          <path d="M0 0L24 15M24 0L0 15" stroke="#c8102e" strokeWidth="1.4" />
          <path d="M12 0V15M0 7.5H24" stroke="#ffffff" strokeWidth="4.2" />
          <path d="M12 0V15M0 7.5H24" stroke="#c8102e" strokeWidth="2.4" />
        </svg>
      )
    case 'DE':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="Germany Flag">
          <rect width="24" height="5" fill="#000000" />
          <rect y="5" width="24" height="5" fill="#dd0000" />
          <rect y="10" width="24" height="5" fill="#ffce00" />
        </svg>
      )
    case 'JP':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="Japan Flag">
          <rect width="24" height="15" fill="#ffffff" />
          <circle cx="12" cy="7.5" r="4.2" fill="#bc002d" />
        </svg>
      )
    case 'IN':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="India Flag">
          <rect width="24" height="5" fill="#ff9933" />
          <rect y="5" width="24" height="5" fill="#ffffff" />
          <rect y="10" width="24" height="5" fill="#138808" />
          <circle cx="12" cy="7.5" r="2" fill="none" stroke="#000080" strokeWidth="0.9" />
        </svg>
      )
    case 'CN':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="China Flag">
          <rect width="24" height="15" fill="#de2910" />
          <polygon points="4.5,2.2 5.2,4.2 7.3,4.2 5.6,5.4 6.2,7.4 4.5,6.2 2.8,7.4 3.4,5.4 1.7,4.2 3.8,4.2" fill="#ffde00" />
          <circle cx="8.8" cy="2.3" r="0.6" fill="#ffde00" /><circle cx="10.2" cy="3.8" r="0.6" fill="#ffde00" />
          <circle cx="10.2" cy="5.8" r="0.6" fill="#ffde00" /><circle cx="8.8" cy="7.3" r="0.6" fill="#ffde00" />
        </svg>
      )
    case 'FR':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="France Flag">
          <rect width="8" height="15" fill="#002395" />
          <rect x="8" width="8" height="15" fill="#ffffff" />
          <rect x="16" width="8" height="15" fill="#ed2939" />
        </svg>
      )
    case 'IT':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="Italy Flag">
          <rect width="8" height="15" fill="#009246" />
          <rect x="8" width="8" height="15" fill="#ffffff" />
          <rect x="16" width="8" height="15" fill="#ce2b37" />
        </svg>
      )
    case 'BR':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="Brazil Flag">
          <rect width="24" height="15" fill="#009c3b" />
          <polygon points="12,1.8 21.5,7.5 12,13.2 2.5,7.5" fill="#ffdf00" />
          <circle cx="12" cy="7.5" r="3.2" fill="#002776" />
        </svg>
      )
    case 'AU': return (<svg width={width} height={height} viewBox="0 0 24 15" style={s}><rect width="24" height="15" fill="#00008b"/><rect width="12" height="7.5" fill="#012169"/><path d="M0,0 L12,7.5 M12,0 L0,7.5" stroke="#fff" strokeWidth="1.4"/><path d="M6,0 V7.5 M0,3.75 H12" stroke="#fff" strokeWidth="2.2"/><path d="M6,0 V7.5 M0,3.75 H12" stroke="#e4002b" strokeWidth="1.2"/><circle cx="6" cy="11.2" r="1.3" fill="#fff"/><circle cx="18" cy="3.5" r="0.9" fill="#fff"/><circle cx="16" cy="7" r="0.9" fill="#fff"/><circle cx="20" cy="6.5" r="0.9" fill="#fff"/><circle cx="18" cy="11.5" r="0.9" fill="#fff"/></svg>)
    case 'NZ': return (<svg width={width} height={height} viewBox="0 0 24 15" style={s}><rect width="24" height="15" fill="#00247d"/><rect width="12" height="7.5" fill="#012169"/><path d="M0,0 L12,7.5 M12,0 L0,7.5" stroke="#fff" strokeWidth="1.4"/><path d="M6,0 V7.5 M0,3.75 H12" stroke="#fff" strokeWidth="2.2"/><path d="M6,0 V7.5 M0,3.75 H12" stroke="#cc142b" strokeWidth="1.2"/><circle cx="18" cy="3.2" r="0.95" fill="#cc142b" stroke="#fff" strokeWidth="0.35"/><circle cx="15.8" cy="6.8" r="0.95" fill="#cc142b" stroke="#fff" strokeWidth="0.35"/><circle cx="20.2" cy="6.4" r="0.95" fill="#cc142b" stroke="#fff" strokeWidth="0.35"/><circle cx="18" cy="11.5" r="1.05" fill="#cc142b" stroke="#fff" strokeWidth="0.35"/></svg>)
    case 'KR':
      return (
        <svg width={width} height={height} viewBox="0 0 24 15" style={s} aria-label="South Korea Flag">
          <rect width="24" height="15" fill="#ffffff" />
          <circle cx="12" cy="7.5" r="3.5" fill="#cd2e3a" />
          <path d="M8.5 7.5A3.5 3.5 0 0 0 15.5 7.5A1.75 1.75 0 0 1 12 7.5A1.75 1.75 0 0 0 8.5 7.5Z" fill="#0047a0" />
          <path d="M5 3.5L7 5.5M19 3.5L17 5.5M5 11.5L7 9.5M19 11.5L17 9.5" stroke="#000000" strokeWidth="1.2" />
        </svg>
      )
    default:
      return <span style={{ fontSize: '16px' }}>🌐</span>
  }
}
function ProvincialFlagIcon({ code }: { code: string }) {
  const norm = (code || '').trim().toUpperCase()
  const s: React.CSSProperties = { borderRadius: '2px', border: '1px solid #475569', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }
  switch (norm) {
    case 'CA-ON': // Ontario Red Ensign with Union Jack canton & green/gold shield
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Ontario Flag">
          <rect width="24" height="15" fill="#c8102e" />
          <rect width="11" height="7.5" fill="#012169" />
          <path d="M0 0L11 7.5M11 0L0 7.5" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#ffffff" strokeWidth="2.2" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#c8102e" strokeWidth="1.2" />
          <rect x="15.5" y="4" width="4.5" height="6" rx="1" fill="#00843d" stroke="#facc15" strokeWidth="0.7" />
          <rect x="15.5" y="4" width="4.5" height="2" fill="#ffffff" />
        </svg>
      )
    case 'CA-QC': // Quebec Fleurdelis├⌐ (Blue with white cross & 4 fleurs-de-lis)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Quebec Flag">
          <rect width="24" height="15" fill="#003da5" />
          <path d="M12 0V15M0 7.5H24" stroke="#ffffff" strokeWidth="2.6" />
          <circle cx="5.5" cy="3.8" r="1.3" fill="#ffffff" />
          <circle cx="18.5" cy="3.8" r="1.3" fill="#ffffff" />
          <circle cx="5.5" cy="11.2" r="1.3" fill="#ffffff" />
          <circle cx="18.5" cy="11.2" r="1.3" fill="#ffffff" />
        </svg>
      )
    case 'CA-BC': // British Columbia (Union Jack + Crown top, white/blue wavy bars + setting sun bottom)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="British Columbia Flag">
          <rect width="24" height="7.5" fill="#012169" />
          <path d="M0 0L24 7.5M24 0L0 7.5" stroke="#ffffff" strokeWidth="1.5" />
          <path d="M12 0V7.5M0 3.75H24" stroke="#c8102e" strokeWidth="1.6" />
          <circle cx="12" cy="3.75" r="1.5" fill="#facc15" />
          <rect y="7.5" width="24" height="7.5" fill="#ffffff" />
          <path d="M0 9.5H24M0 12H24M0 14.2H24" stroke="#003da5" strokeWidth="1.3" />
          <circle cx="12" cy="13.5" r="3" fill="#facc15" />
        </svg>
      )
    case 'CA-AB': // Alberta (Royal blue with St. George cross & wheat/mountains shield)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Alberta Flag">
          <rect width="24" height="15" fill="#00529b" />
          <rect x="9.5" y="3" width="5" height="9" rx="1" fill="#ffffff" stroke="#facc15" strokeWidth="0.7" />
          <path d="M12 3V6.2M9.5 4.6H14.5" stroke="#c8102e" strokeWidth="1.1" />
          <rect x="9.8" y="6.3" width="4.4" height="2.6" fill="#38bdf8" />
          <rect x="9.8" y="8.9" width="4.4" height="2.8" fill="#eab308" />
        </svg>
      )
    case 'CA-MB': // Manitoba Red Ensign with bison shield
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Manitoba Flag">
          <rect width="24" height="15" fill="#c8102e" />
          <rect width="11" height="7.5" fill="#012169" />
          <path d="M0 0L11 7.5M11 0L0 7.5" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#c8102e" strokeWidth="1.3" />
          <rect x="15.5" y="4" width="4.5" height="6" rx="1" fill="#00843d" stroke="#ffffff" strokeWidth="0.7" />
        </svg>
      )
    case 'CA-SK': // Saskatchewan (Green top, gold bottom, red lily)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Saskatchewan Flag">
          <rect width="24" height="7.5" fill="#006a4e" />
          <rect y="7.5" width="24" height="7.5" fill="#facc15" />
          <rect x="4" y="2" width="3.5" height="4.5" rx="0.6" fill="#facc15" />
          <circle cx="18" cy="8.5" r="2" fill="#ef4444" />
        </svg>
      )
    case 'CA-NS': // Nova Scotia (White with blue saltire & gold/red lion shield)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Nova Scotia Flag">
          <rect width="24" height="15" fill="#ffffff" />
          <path d="M0 0L24 15M24 0L0 15" stroke="#00529b" strokeWidth="2.5" />
          <rect x="10.2" y="5" width="3.6" height="5" rx="0.8" fill="#facc15" stroke="#c8102e" strokeWidth="0.8" />
        </svg>
      )
    case 'CA-NB': // New Brunswick (Gold with red lion top & lymphad ship bottom)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="New Brunswick Flag">
          <rect width="24" height="5" fill="#c8102e" />
          <rect y="5" width="24" height="10" fill="#facc15" />
          <line x1="6" y1="2.5" x2="18" y2="2.5" stroke="#facc15" strokeWidth="1.6" />
          <path d="M7 10.5H17L15.5 13H8.5Z" fill="#0f172a" />
        </svg>
      )
    case 'CA-NL': // Newfoundland & Labrador (Blue/white left, gold & red triangles right)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Newfoundland & Labrador Flag">
          <rect width="24" height="15" fill="#ffffff" />
          <polygon points="1,1 10,7.5 1,14" fill="#003da5" />
          <polygon points="13,2 23,7.5 13,13" fill="#ffffff" stroke="#c8102e" strokeWidth="1.6" />
          <line x1="12" y1="7.5" x2="23" y2="7.5" stroke="#facc15" strokeWidth="1.5" />
        </svg>
      )
    case 'CA-PE': // Prince Edward Island (White with red/white border, gold lion top & oak trees bottom)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Prince Edward Island Flag">
          <rect width="24" height="15" fill="#ffffff" />
          <rect width="24" height="4.8" fill="#c8102e" />
          <line x1="6" y1="2.4" x2="18" y2="2.4" stroke="#facc15" strokeWidth="1.6" />
          <rect x="3" y="11" width="18" height="2.2" fill="#00843d" />
          <circle cx="8" cy="8.8" r="2" fill="#00843d" />
          <circle cx="15" cy="8.5" r="2.3" fill="#00843d" />
        </svg>
      )
    case 'CA-NT': // Northwest Territories (Blue-white-blue vertical triband with shield)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Northwest Territories Flag">
          <rect width="24" height="15" fill="#00529b" />
          <rect x="6" width="12" height="15" fill="#ffffff" />
          <rect x="10" y="4.5" width="4" height="6" rx="0.8" fill="#c8102e" stroke="#00529b" strokeWidth="0.7" />
        </svg>
      )
    case 'CA-YT': // Yukon (Green-white-blue vertical triband with malamute emblem)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Yukon Flag">
          <rect width="8" height="15" fill="#00843d" />
          <rect x="8" width="8" height="15" fill="#ffffff" />
          <rect x="16" width="8" height="15" fill="#00529b" />
          <circle cx="12" cy="7.5" r="2.2" fill="#c8102e" />
        </svg>
      )
    case 'CA-NU': // Nunavut (Yellow-white vertical with red inuksuk & blue star)
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Nunavut Flag">
          <rect width="12" height="15" fill="#facc15" />
          <rect x="12" width="12" height="15" fill="#ffffff" />
          <path d="M12 3.5V12M9.5 6.5H14.5M10.2 10H13.8" stroke="#c8102e" strokeWidth="1.6" />
          <circle cx="19" cy="4" r="1.3" fill="#00529b" />
        </svg>
      )
    default:
      return null
  }
}

function RegionFlagBadge({ code, width = 22, height = 14, showCanadaWithProvince = false }: { code: string; width?: number; height?: number; showCanadaWithProvince?: boolean }) {
  const norm = (code || '').trim().toUpperCase()
  if (norm.startsWith('CA-')) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
        {showCanadaWithProvince && <CanadaFlagIcon width={width} height={height} />}
        <ProvincialFlagIcon code={norm} />
      </span>
    )
  }
  return <CountryFlagIcon code={norm} width={width} height={height} />
}

function getRegionFlags(regionCode: string): { countryFlag: string; countryLabel: string; isCanadianProvince: boolean } {
  const norm = (regionCode || '').trim().toUpperCase()
  if (norm.startsWith('CA-')) {
    return {
      countryFlag: 'CA',
      countryLabel: 'FEDERAL',
      isCanadianProvince: true,
    }
  }
  const countryMap: Record<string, { flag: string; label: string }> = {
    US: { flag: '🇺🇸', label: 'U.S. FEDERAL' },
    GB: { flag: '🇬🇧', label: 'U.K. NATIONAL' },
    DE: { flag: '🇩🇪', label: 'GERMANY FEDERAL' },
    JP: { flag: '🇯🇵', label: 'JAPAN NATIONAL' },
    IN: { flag: '🇮🇳', label: 'INDIA UNION' },
    CN: { flag: '🇨🇳', label: 'CHINA NATIONAL' },
    FR: { flag: '🇫🇷', label: 'FRANCE NATIONAL' },
    IT: { flag: '🇮🇹', label: 'ITALY NATIONAL' },
    BR: { flag: '🇧🇷', label: 'BRAZIL FEDERAL' },
    KR: { flag: '🇰🇷', label: 'SOUTH KOREA NATIONAL' },
    AU: { flag: '🇦🇺', label: 'AUSTRALIA FEDERAL' },
    NZ: { flag: '🇳🇿', label: 'NEW ZEALAND NATIONAL' },
  }
  const c = countryMap[norm] || { flag: '🌐', label: 'NATIONAL' }
  return { countryFlag: c.flag, countryLabel: c.label, isCanadianProvince: false }
}
function computeDynamicSectorTelemetry(
  region: RegionItem,
  incidents: IncidentItem[]
): {
  overallScore: number
  sectors: Array<{ label: string; status: string; score: number }>
} {
  const baseline = Math.min(28, Math.max(15, Math.round((region.threatScore || 24) * 0.48)))
  let telecomScore = baseline
  let supplyScore = baseline + 2
  let powerScore = baseline - 1
  let healthScore = baseline

  for (const inc of incidents) {
    const text = `${inc.title} ${inc.sourceFeed} ${inc.category}`.toLowerCase()
    const isGov = Boolean(inc.isOfficialGov)
    const bump = isGov ? 16 : 10

    if (/telecom|internet outage|network outage|cellular|mobile network|broadband|fiber cut|bgp|dns outage|ddos|rogers|bell|telus|videotron|freedom mobile|starlink|emergency services outage|isp outage/.test(text)) {
      telecomScore = Math.min(88, telecomScore + bump)
    }
    if (/weather|environment canada|hydro|power|grid|blackout|water|storm|flood|freeze|freezing|wildfire|heat/.test(text)) {
      powerScore = Math.min(90, powerScore + bump)
    }
    if (/transit|rail|freight|port|supply|transport|travel|border|recall|cfia|highway|flight/.test(text)) {
      supplyScore = Math.min(85, supplyScore + (isGov ? 11 : 8))
    }
    if (/health|hospital|listeria|outbreak|medical|ambulance|emergency room|public health/.test(text)) {
      healthScore = Math.min(85, healthScore + (isGov ? 12 : 8))
    }
  }

  const toStatus = (s: number) => (s >= 72 ? 'disrupted' : s >= 42 ? 'advisory' : 'normal')
  const sectors = [
    { label: 'Telecom', status: toStatus(telecomScore), score: telecomScore },
    { label: 'Supply Chain', status: toStatus(supplyScore), score: supplyScore },
    { label: 'Power / Water / Weather', status: toStatus(powerScore), score: powerScore },
    { label: 'Healthcare', status: toStatus(healthScore), score: healthScore },
  ]

  const peak = Math.max(telecomScore, supplyScore, powerScore, healthScore)
  const avg = Math.round((telecomScore + supplyScore + powerScore + healthScore) / 4)
  const overallScore = Math.min(95, Math.round(peak * 0.55 + avg * 0.45))

  return { overallScore, sectors }
}

function getFeedPriorityWeight(item: IncidentItem): number {
  const text = `${item.title} ${item.sourceFeed}`.toLowerCase()
  if (/health canada|cfia|recalled due to undeclared|cheese products|bbq rub|hot chocolate/.test(text)) {
    return 3
  }
  if (/cccs|cisa|ncsc|bsi|jpcert|cert|environment canada|public safety|telecom & isp|outage|power|grid|cyber|emergency|weather|vulnerability/.test(text)) {
    return 1
  }
  return 2
}
export default function RadarClient({ cmsRegions, cmsIncidents }: { cmsRegions: RegionItem[]; cmsIncidents: IncidentItem[] }) {
  const baseRegions = cmsRegions?.length ? cmsRegions : FALLBACK_REGIONS; const regions = useMemo(() => { const codes = new Set(baseRegions.map((r) => r.regionCode)); return [...baseRegions, ...EXTRA_REGION_PRESETS.filter((p) => !codes.has(p.regionCode))] }, [baseRegions])
  const incidents = cmsIncidents?.length ? cmsIncidents : FALLBACK_EVENTS

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(regions.find((r) => r.regionCode === 'CA-ON') || regions[0])
  const [autoDetected, setAutoDetected] = useState<boolean>(false)
  const [mapMode, setMapMode] = useState<'vector' | 'globe' | 'street'>('vector')
  useEffect(() => { setMapMode('globe') }, [])
  const [viewScope, setViewScope] = useState<'Canada' | 'Global'>('Canada')
  const [globalOverview, setGlobalOverview] = useState<boolean>(false)
  const [canadaOverview, setCanadaOverview] = useState<boolean>(false)
  const [activeFilter] = useState<string>('all')
  const [trustedOnly, setTrustedOnly] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [showMoreRegions, setShowMoreRegions] = useState<boolean>(false)
  const [modalOpen, setModalOpen] = useState<boolean>(false)
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    if (!modalOpen) return
    modalCloseBtnRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setModalOpen(false) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalOpen])
  const [modalCountryFilter, setModalCountryFilter] = useState<string>('ALL')
  const [checkedIds, setCheckedIds] = useState<string[]>([])

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('tnr_readiness_checklist_v1')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) setCheckedIds(parsed)
      }
    } catch {}
  }, [])

  const toggleChecklistItem = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      try {
        window.localStorage.setItem('tnr_readiness_checklist_v1', JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const resetChecklist = () => {
    setCheckedIds([])
    try {
      window.localStorage.removeItem('tnr_readiness_checklist_v1')
    } catch {}
  }
  const [isMobile, setIsMobile] = useState<boolean>(false)
  const [isTablet, setIsTablet] = useState<boolean>(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false)

  const [leftPanel, setLeftPanel] = useState<'open' | 'minimized' | 'closed'>('minimized')
  const [menuPos, setMenuPos] = useState<{ x: number; y: number }>({ x: 14, y: 14 })
  const menuDragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({ active: false, startX: 0, startY: 0, origX: 14, origY: 14 })
  const [rightPanel, setRightPanel] = useState<'open' | 'minimized' | 'closed'>('open')

  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [globeYaw, setGlobeYaw] = useState<number>(85)
  const [globePitch, setGlobePitch] = useState<number>(-45)
  const [isHovered, setIsHovered] = useState<boolean>(false)

  const pointerRef = useRef<{ dragging: boolean; x: number; y: number }>({ dragging: false, x: 0, y: 0 })
  const pinchDistRef = useRef<number | null>(null)

  const prevMobileRef = useRef<boolean | null>(null)
  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth <= 1024
      setIsMobile(mobile)
      setIsTablet(window.innerWidth > 820 && window.innerWidth <= 1080)
      if (prevMobileRef.current !== mobile) {
        prevMobileRef.current = mobile
        if (mobile) {
          setLeftPanel('minimized')
          setRightPanel('minimized')
        }
      }
    }
    check()
    const onWinMove = (e: PointerEvent) => { if (!menuDragRef.current.active) return; const nx = Math.max(8, Math.min(window.innerWidth - 365, menuDragRef.current.origX + (e.clientX - menuDragRef.current.startX))); const ny = Math.max(8, Math.min(680, menuDragRef.current.origY + (e.clientY - menuDragRef.current.startY))); setMenuPos({ x: nx, y: ny }) }
    const onWinUp = () => { menuDragRef.current.active = false }
    window.addEventListener('pointermove', onWinMove)
    window.addEventListener('pointerup', onWinUp)
    const onScroll = () => setShowBackToTop(window.scrollY > 260)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', check)
    return () => { window.removeEventListener('pointermove', onWinMove); window.removeEventListener('pointerup', onWinUp); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', check) }
  }, [])

  useEffect(() => {
    if (!autoDetected) return
    const timer = setTimeout(() => setAutoDetected(false), 4500)
    return () => clearTimeout(timer)
  }, [autoDetected])

  const didAutoDetectRef = useRef<boolean>(false)
  useEffect(() => {
    if (didAutoDetectRef.current) return
    didAutoDetectRef.current = true
    fetch('/api/geo')
      .then((res) => res.json())
      .then((data: { regionCode?: string }) => {
        const targetCode = data?.regionCode || 'CA-ON'
        const match = regions.find((r) => r.regionCode === targetCode) || regions.find((r) => r.regionCode === 'CA-ON')
        if (match) {
          setSelectedRegion(match)
          setViewScope(match.regionCode.startsWith('CA-') ? 'Canada' : 'Global')
          setAutoDetected(true)
          setTimeout(() => setAutoDetected(false), 4500)
        }
      })
      .catch(() => {})
  }, [regions])

  useEffect(() => {
    if (mapMode !== 'globe') return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let rafId = 0
    const tick = () => {
      if (!pointerRef.current.dragging) {
        setGlobeYaw((prev) => (prev + 0.22) % 360)
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [mapMode])

  const resetCamera = (scope: 'Canada' | 'Global', targetReg?: RegionItem) => {
    setViewScope(scope)
    setZoomLevel(1)
    setPanOffset({ x: 0, y: 0 })
    if (scope === 'Canada') {
      setGlobalOverview(false)
      if (targetReg) setCanadaOverview(false)
      setGlobeYaw(85)
      setGlobePitch(-45)
      if (!targetReg && !selectedRegion.regionCode.startsWith('CA-')) {
        const caDefault = regions.find((r) => r.regionCode === 'CA-ON') || regions.find((r) => r.regionCode.startsWith('CA-'))
        if (caDefault) setSelectedRegion(caDefault)
      }
    } else {
      setGlobeYaw(10)
      setGlobePitch(-18)
      setCanadaOverview(false)
      if (targetReg) {
        setGlobalOverview(false)
      } else {
        setGlobalOverview(true)
      }
    }
  }

  const countries = useMemo(() => {
    const topo = worldAtlas as unknown as { objects: { countries: unknown } }
    const geo = topojson.feature(topo as never, topo.objects.countries as never) as unknown as { features: Array<{ id?: string; geometry: unknown }> }
    return geo.features || []
  }, [])

  const globeCenterX = (viewScope === 'Canada' ? (isMobile ? 500 : 670) : (isMobile ? 500 : 585)) + panOffset.x
  const globeCenterY = (isMobile ? 245 : (viewScope === 'Canada' ? 275 : 260)) + panOffset.y
  const globeScale = (isMobile ? (viewScope === 'Canada' ? 245 : 225) : (viewScope === 'Canada' ? 325 : 230)) * zoomLevel

  const projection = useMemo(() => {
    const centerX = isMobile ? 500 : 585
    if (mapMode === 'globe') {
      return geoOrthographic()
        .scale(globeScale)
        .translate([globeCenterX, globeCenterY])
        .rotate([globeYaw, globePitch])
        .clipAngle(90)
    }
    const mobile2DScale = viewScope === 'Canada' ? 620 : 240
    const desktop2DScale = viewScope === 'Canada' ? 430 : 185
    return geoNaturalEarth1()
      .scale((isMobile ? mobile2DScale : desktop2DScale) * zoomLevel)
      .translate([
        (viewScope === 'Canada' ? (isMobile ? 1040 : centerX + 515) : (isMobile ? centerX : centerX + 60)) + panOffset.x,
        (viewScope === 'Canada' ? (isMobile ? 690 : 555) : 260) + panOffset.y,
      ])
  }, [mapMode, viewScope, zoomLevel, panOffset, globeYaw, globePitch, isMobile, globeScale, globeCenterX, globeCenterY])

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection])

  const streetTileZoom = useMemo(() => {
    const baseZ = viewScope === 'Canada' ? 4 : 3
    return Math.max(2, Math.min(12, Math.round(baseZ + (zoomLevel - 1) * 1.6)))
  }, [zoomLevel, viewScope])

  const streetProjection = useMemo(() => {
    const centerX = isMobile ? 500 : 660
    const mercatorScale = (256 * Math.pow(2, streetTileZoom)) / (2 * Math.PI)
    const isDefaultZoom = Math.abs(zoomLevel - 1) < 0.05
    const centerLng = isDefaultZoom ? (viewScope === 'Canada' ? -96 : 10) : selectedRegion.lng
    const centerLat = isDefaultZoom ? (viewScope === 'Canada' ? 60 : 22) : selectedRegion.lat
    return geoMercator()
      .center([centerLng, centerLat])
      .scale(mercatorScale)
      .translate([centerX + panOffset.x, (isMobile ? 175 : 135) + panOffset.y])
  }, [selectedRegion.lng, selectedRegion.lat, streetTileZoom, zoomLevel, viewScope, panOffset.x, panOffset.y, isMobile])

  const streetTiles = useMemo(() => {
    if (mapMode !== 'street') return []
    const z = streetTileZoom
    const n = Math.pow(2, z)
    const tileHost = ['https://', 'tile.', 'openstreetmap.', 'org'].join('')
    const centerX = isMobile ? 500 : 660
    const isDefaultZoom = Math.abs(zoomLevel - 1) < 0.05
    const centerLng = isDefaultZoom ? (viewScope === 'Canada' ? -96 : 10) : selectedRegion.lng
    const centerLat = isDefaultZoom ? (viewScope === 'Canada' ? 60 : 22) : selectedRegion.lat

    const lon2tile = (lon: number) => Math.floor(((lon + 180) / 360) * n)
    const lat2tile = (lat: number) => {
      const rad = (lat * Math.PI) / 180
      return Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n)
    }
    const tile2lon = (x: number) => (x / n) * 360 - 180
    const tile2lat = (y: number) => {
      const m = Math.PI - (2 * Math.PI * y) / n
      return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(m) - Math.exp(-m)))
    }

    const cxTile = lon2tile(centerLng) - Math.round(panOffset.x / 256)
    const cyTile = lat2tile(centerLat) - Math.round(panOffset.y / 256)
    const radiusX = 4
    const radiusY = 3
    const list: Array<{ key: string; url: string; x: number; y: number; size: number }> = []

    for (let dx = -radiusX; dx <= radiusX; dx++) {
      for (let dy = -radiusY; dy <= radiusY; dy++) {
        const ty = cyTile + dy
        if (ty < 0 || ty >= n) continue
        const txWrapped = (((cxTile + dx) % n) + n) % n
        const topLeft = streetProjection([tile2lon(cxTile + dx), tile2lat(ty)])
        const botRight = streetProjection([tile2lon(cxTile + dx + 1), tile2lat(ty + 1)])
        if (!topLeft || !botRight) continue
        list.push({
          key: `${z}-${cxTile + dx}-${ty}`,
          url: `${tileHost}/${z}/${txWrapped}/${ty}.png`,
          x: topLeft[0],
          y: topLeft[1],
          size: Math.max(1, botRight[0] - topLeft[0]),
        })
      }
    }
    void centerX
    return list
  }, [mapMode, streetTileZoom, selectedRegion.lng, selectedRegion.lat, panOffset.x, panOffset.y, streetProjection, isMobile])


  const statusColor = (status: string) => {
    if (status === 'high alert' || status === 'emergency' || status === 'blackout' || status === 'shortage') return '#ef4444'
    if (status === 'elevated' || status === 'disruption' || status === 'delayed' || status === 'degraded') return '#f97316'
    if (status === 'advisory' || status === 'diversion') return '#eab308'
    return '#10b981'
  }

  const relevantIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const src = (inc.sourceFeed || '').toLowerCase()
      const ttl = inc.title.toLowerCase()
      if ((src.includes('ioda') || src.includes('georgia') || ttl.includes('georgia')) && selectedRegion.regionCode !== 'US-GA') {
        return false
      }
      const text = `${inc.title} ${inc.category} ${inc.sourceFeed || ''}`.toLowerCase()
      const matchesTopic = TOPIC_KEYWORDS.some((kw) => text.includes(kw))
      if (!matchesTopic) return false
      if (trustedOnly) {
        const isGovOrReputable = TRUSTED_SOURCES.some((ts) => src.includes(ts)) || inc.category === 'emergency'
        if (!isGovOrReputable) return false
      }
      return true
    })
  }, [incidents, trustedOnly, selectedRegion.regionCode])

  const [liveRegionalItems, setLiveRegionalItems] = useState<IncidentItem[]>([])
  const [liveByRegion, setLiveByRegion] = useState<Record<string, IncidentItem[]>>({})
  const [loadingRegionalNews, setLoadingRegionalNews] = useState<boolean>(false)
  const [isOffline, setIsOffline] = useState<boolean>(false)
  const [lastOfflineSync, setLastOfflineSync] = useState<string>('')
  const [tickerIdx, setTickerIdx] = useState<number>(0)

  useEffect(() => {
    let cancelled = false
    setLoadingRegionalNews(true)
    setTickerIdx(0)
    const cacheKey = selectedRegion.regionCode
    const winCache = (typeof window !== 'undefined' ? ((window as unknown as { __tnrCacheV20?: Record<string, { ts: number; items: IncidentItem[] }> }).__tnrCacheV20 ||= {}) : {})
    const cached = winCache[cacheKey]
    if (cached && Date.now() - cached.ts < 180000) {
      setLiveRegionalItems(cached.items)
      setLoadingRegionalNews(false)
      return () => { cancelled = true }
    }
    const params = new URLSearchParams({
      regionCode: selectedRegion.regionCode,
      regionName: selectedRegion.name, _v: '20',
    })
    fetch(`/api/news?${params.toString()}`)
      .then((res) => res.json())
      .then((data: { regionCode?: string; items?: IncidentItem[] }) => {
        if (!cancelled) {
          const rawItems = Array.isArray(data?.items) ? data.items : []
          const items = rawItems
            .filter((it) => (!it.regionCode || it.regionCode.toUpperCase() === cacheKey.toUpperCase()) && isSiteObjectiveRelevant(it))
            .map((it) => ({ ...it, regionCode: cacheKey }))
          winCache[cacheKey] = { ts: Date.now(), items }
          setLiveRegionalItems(items)
          setLiveByRegion((prev) => ({ ...prev, [cacheKey]: items }))
          setLoadingRegionalNews(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveRegionalItems(liveByRegion[selectedRegion.regionCode] || [])
          setLoadingRegionalNews(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [selectedRegion.regionCode, selectedRegion.name])

  useEffect(() => {
    if (!globalOverview) return
    const globalCodes = ['US', 'GB', 'DE', 'JP', 'AU', 'NZ', 'IN', 'FR', 'IT', 'BR', 'KR', 'CN']
    const winCache = (typeof window !== 'undefined' ? ((window as unknown as { __tnrCacheV20?: Record<string, { ts: number; items: IncidentItem[] }> }).__tnrCacheV20 ||= {}) : {})
    globalCodes.forEach((code) => {
      const reg = regions.find((r) => r.regionCode === code)
      if (!reg) return
      const cached = winCache[code]
      if (cached && Date.now() - cached.ts < 180000) {
        setLiveByRegion((prev) => (prev[code] ? prev : { ...prev, [code]: cached.items }))
        return
      }
      fetch(`/api/news?regionCode=${encodeURIComponent(code)}&regionName=${encodeURIComponent(reg.name)}&_v=20`)
        .then((res) => res.json())
        .then((data: { items?: IncidentItem[] }) => {
          const items = Array.isArray(data?.items) ? data.items : []
          winCache[code] = { ts: Date.now(), items }
          setLiveByRegion((prev) => ({ ...prev, [code]: items }))
        })
        .catch(() => {})
    })
  }, [globalOverview, regions])

  useEffect(() => {
    if (!canadaOverview) return
    const caCodes = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-MB', 'CA-SK', 'CA-NS', 'CA-NB', 'CA-NL', 'CA-PE', 'CA-NT', 'CA-YT', 'CA-NU']
    const winCache = (typeof window !== 'undefined' ? ((window as unknown as { __tnrCacheV20?: Record<string, { ts: number; items: IncidentItem[] }> }).__tnrCacheV20 ||= {}) : {})
    caCodes.forEach((code) => {
      const reg = regions.find((r) => r.regionCode === code)
      if (!reg) return
      const cached = winCache[code]
      if (cached && Date.now() - cached.ts < 180000) {
        setLiveByRegion((prev) => (prev[code] ? prev : { ...prev, [code]: cached.items }))
        return
      }
      fetch(`/api/news?regionCode=${encodeURIComponent(code)}&regionName=${encodeURIComponent(reg.name)}&_v=20`)
        .then((res) => res.json())
        .then((data: { items?: IncidentItem[] }) => {
          const items = Array.isArray(data?.items) ? data.items : []
          winCache[code] = { ts: Date.now(), items }
          setLiveByRegion((prev) => ({ ...prev, [code]: items }))
        })
        .catch(() => {})
    })
  }, [canadaOverview, regions])
  const [tickerPaused, setTickerPaused] = useState<boolean>(false)

  const geoFilteredIncidents = useMemo(() => {
    if (globalOverview) {
      const allGlobalLive = Object.values(liveByRegion)
        .flat()
        .filter((inc) => !inc.regionCode.startsWith('CA-'))
      const allGlobalStored = relevantIncidents.filter((inc) => !inc.regionCode.startsWith('CA-'))
      const getAdvPrio = (it: IncidentItem): number => {
        const txt = `${it.sourceFeed || ''} ${it.title}`
        if (SECTOR_PATTERNS.telecom.test(txt) || SECTOR_PATTERNS.supplyChain.test(txt) || SECTOR_PATTERNS.powerWater.test(txt) || SECTOR_PATTERNS.healthcare.test(txt)) return 3
        if (it.isOfficialGov && /(warning|advisory|alert|outage|critical|emergency|vulnerability|exploit|recall)/i.test(txt)) return 2
        if (it.isOfficialGov) return 1
        return 0
      }
      const seenGlobal = new Set<string>()
      return [...allGlobalLive, ...allGlobalStored]
        .sort((a, b) => getAdvPrio(b) - getAdvPrio(a))
        .filter((item) => {
          const k = plainEnglishHeadline(item.title).toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().slice(0, 50)
          if (!k || seenGlobal.has(k)) return false
          seenGlobal.add(k)
          return true
        })
        .slice(0, 32)
    }
    const liveForExactRegion = mergeRegionItems(liveByRegion[selectedRegion.regionCode], liveRegionalItems.filter((x) => x.regionCode === selectedRegion.regionCode), selectedRegion.regionCode).filter(
      (inc) => inc.regionCode === selectedRegion.regionCode
    )
    const storedForExactRegion = relevantIncidents.filter(
      (inc) =>
        inc.regionCode === selectedRegion.regionCode &&
        (activeFilter === 'all' || inc.category === activeFilter)
    )
    const getAdvisoryPriority = (it: IncidentItem): number => {
      const titleOnly = it.title || ''
      const fullTxt = `${it.sourceFeed || ''} ${titleOnly}`
      const isRoutineFoodRecall = /(recall|allergen|undeclared|cfia)/i.test(fullTxt)
      if (SECTOR_PATTERNS.powerWater.test(titleOnly) || SECTOR_PATTERNS.telecom.test(titleOnly) || SECTOR_PATTERNS.supplyChain.test(titleOnly)) return 4
      if (SECTOR_PATTERNS.healthcare.test(titleOnly) && !isRoutineFoodRecall) return 3
      if (isRoutineFoodRecall) return 2
      if (it.isOfficialGov && /(warning|advisory|alert|outage|critical|emergency|vulnerability|exploit)/i.test(fullTxt)) return 2
      if (it.isOfficialGov) return 1
      return 0
    }
    const getTs = (it: IncidentItem) => {
      const ms = it.createdAt ? Date.parse(it.createdAt) : NaN
      return Number.isNaN(ms) ? 0 : ms
    }
    const combined = [...liveForExactRegion, ...storedForExactRegion].sort((a, b) => {
      const pDiff = getAdvisoryPriority(b) - getAdvisoryPriority(a)
      if (pDiff !== 0) return pDiff
      return getTs(b) - getTs(a)
    })
    const seen = new Set<string>()
    return combined.filter((item) => {
      const normalized = plainEnglishHeadline(item.title)
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 50)
      if (!normalized || seen.has(normalized)) return false
      seen.add(normalized)
      return true
    })
  }, [globalOverview, liveByRegion, liveRegionalItems, relevantIncidents, activeFilter, selectedRegion.regionCode])

  const filteredIncidents = geoFilteredIncidents

  const sortedAllRegions = useMemo(() => {
    const order = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-MB', 'CA-SK', 'CA-NS', 'CA-NB', 'CA-NL', 'CA-PE', 'CA-NT', 'CA-YT', 'CA-NU']
    return [...regions]
      .filter((r) => r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.regionCode.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => {
        const ia = order.indexOf(a.regionCode)
        const ib = order.indexOf(b.regionCode)
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
      })
  }, [regions, searchQuery])

  const pinnedRegionCodes = ['CA-ON', 'CA-AB', 'CA-QC', 'CA-BC', 'US', 'GB', 'DE', 'IN', 'CN']
  const orderedScopeRegions = sortedAllRegions
  const visibleCanadianRegions = searchQuery.trim()
    ? orderedScopeRegions
    : pinnedRegionCodes
        .map((code) => orderedScopeRegions.find((r) => r.regionCode === code))
        .filter((r): r is RegionItem => Boolean(r))
  const extraRegions = searchQuery.trim()
    ? []
    : orderedScopeRegions.filter((r) => !pinnedRegionCodes.includes(r.regionCode))

  const activeRegionItems = useMemo(
    () => filteredIncidents.filter((i) => i.regionCode === selectedRegion.regionCode),
    [filteredIncidents, selectedRegion.regionCode]
  )
  const rawSelectedScore = useMemo(
    () => computeLiveRegionScore(selectedRegion.threatScore, activeRegionItems),
    [selectedRegion.threatScore, activeRegionItems]
  )
  const liveSectors = useMemo(
    () => computeLiveSectorStatuses(selectedRegion, activeRegionItems, rawSelectedScore),
    [selectedRegion, activeRegionItems, rawSelectedScore]
  )
  const PROVINCE_CITY_HINTS: Record<string, RegExp> = {
    'CA-ON': /\b(ontario|toronto|ottawa|mississauga|brampton|hamilton|london|markham|vaughan|kitchener|waterloo|windsor|oshawa|barrie|kingston|sudbury|thunder bay|hydro one|toronto hydro)\b/i,
    'CA-QC': /\b(quebec|québec|montreal|montréal|laval|gatineau|longueuil|sherbrooke|saguenay|trois-rivières|hydro-québec|hydro-quebec)\b/i,
    'CA-BC': /\b(british columbia|vancouver|surrey|burnaby|richmond|kelowna|victoria|abbotsford|coquitlam|nanaimo|kamloops|bc hydro)\b/i,
    'CA-AB': /\b(alberta|calgary|edmonton|red deer|lethbridge|fort mcmurray|medicine hat|grande prairie|enmax|epcor|atco)\b/i,
    'CA-MB': /\b(manitoba|winnipeg|brandon|steinbach|thompson|portage la prairie|manitoba hydro)\b/i,
    'CA-SK': /\b(saskatchewan|saskatoon|regina|prince albert|moose jaw|swift current|saskpower)\b/i,
    'CA-NS': /\b(nova scotia|halifax|cape breton|sydney|dartmouth|truro|new glasgow|nova scotia power)\b/i,
    'CA-NB': /\b(new brunswick|moncton|saint john|fredericton|dieppe|miramichi|nb power)\b/i,
    'CA-NL': /\b(newfoundland|labrador|st\. john's|corner brook|mount pearl|gander|newfoundland power|nl hydro)\b/i,
    'CA-PE': /\b(prince edward island|charlottetown|summerside|maritime electric)\b/i,
    'CA-NT': /\b(northwest territories|yellowknife|hay river|inuvik|fort smith|ntpc)\b/i,
    'CA-YT': /\b(yukon|whitehorse|dawson city|watson lake|atco electric yukon)\b/i,
    'CA-NU': /\b(nunavut|iqaluit|rankin inlet|arviat|baker lake|qulliq)\b/i,
  }

  const isProvincialOrRegionalAlert = (it: IncidentItem | null | undefined) =>
    !!it &&
    (!it.isOfficialGov ||
      it.govLevel === 'provincial' ||
      /(environment canada|weather\.gc\.ca|noaa|national weather service|usgs|seismic)/i.test(it.sourceFeed || ''))

  const filterIndividualRegionFeed = (reg: RegionItem, items: IncidentItem[]) =>
    items.filter((it) => it.regionCode === reg.regionCode && !isSyntheticFallbackItem(it) && isSiteObjectiveRelevant(it))

  const buildAllProvincesOverview = (caRegs: RegionItem[], byRegion: Record<string, IncidentItem[]>) => {
    const usedRegionalTitles = new Set<string>()
    return caRegs.map((reg) => {
      const cityRx = PROVINCE_CITY_HINTS[reg.regionCode]
      const regItems = (byRegion[reg.regionCode] || []).filter(
        (x) => x.regionCode === reg.regionCode && !isSyntheticFallbackItem(x) && isSiteObjectiveRelevant(x)
      )
      const seenLocal = new Set<string>()
      const deduped = regItems.filter((it) => {
        const key = plainEnglishHeadline(it.title).toLowerCase()
        if (!key || seenLocal.has(key)) return false
        seenLocal.add(key)
        return true
      })
      const part = partitionRegionTelemetry(reg, deduped)
      const rankedRegional = [...part.regionalItems].sort((a, b) => {
        const hayA = (a.title || '') + ' ' + (a.sourceFeed || '')
        const hayB = (b.title || '') + ' ' + (b.sourceFeed || '')
        const affA = cityRx ? Number(cityRx.test(hayA)) : 0
        const affB = cityRx ? Number(cityRx.test(hayB)) : 0
        if (affB !== affA) return affB - affA
        const timeDiff = (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
        if (timeDiff !== 0) return timeDiff
        return getAdvisorySeverityScore(b) - getAdvisorySeverityScore(a)
      })
      const uniqueRegional = rankedRegional.filter((it) => !usedRegionalTitles.has(plainEnglishHeadline(it.title).toLowerCase()))
      const topPick = uniqueRegional[0] || rankedRegional[0] || null
      if (topPick && isProvincialOrRegionalAlert(topPick)) {
        usedRegionalTitles.add(plainEnglishHeadline(topPick.title).toLowerCase())
      }
      return {
        region: reg,
        score: part.overallScore,
        risk: getRiskDetails(part.overallScore),
        sectors: part.sectors,
        topItem: topPick,
        allItems: deduped,
      }
    })
  }

  const buildAllGlobalOverview = (globalRegs: RegionItem[], byRegion: Record<string, IncidentItem[]>) => {
    const usedTitles = new Set<string>()
    return globalRegs.map((reg) => {
      const regItems = (byRegion[reg.regionCode] || []).filter(
        (x) => x.regionCode === reg.regionCode && !isSyntheticFallbackItem(x) && isSiteObjectiveRelevant(x)
      )
      const seenLocal = new Set<string>()
      const deduped = regItems.filter((it) => {
        const key = plainEnglishHeadline(it.title).toLowerCase()
        if (!key || seenLocal.has(key)) return false
        seenLocal.add(key)
        return true
      })

      const sorted = [...deduped]
        .filter((it) => !usedTitles.has(plainEnglishHeadline(it.title).toLowerCase()))
        .sort(
          (a, b) =>
            (Math.floor(getAdvisorySeverityScore(b) / 31) - Math.floor(getAdvisorySeverityScore(a) / 31)) ||
            ((Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0))
        )

      const topPick = sorted[0] || null
      if (topPick) {
        usedTitles.add(plainEnglishHeadline(topPick.title).toLowerCase())
      }
      const topScore = topPick ? getAdvisorySeverityScore(topPick) : 18
      return {
        region: reg,
        score: topScore,
        risk: getRiskDetails(topScore),
        sectors: partitionRegionTelemetry(reg, deduped).sectors,
        topItem: topPick,
        allItems: deduped,
      }
    })
  }

  const globalCountrySummaries = useMemo(
    () => buildAllGlobalOverview(regions.filter((r) => !r.regionCode.startsWith('CA-')), liveByRegion),
    [regions, liveByRegion]
  )

  const canadaProvinceSummaries = useMemo(
    () => buildAllProvincesOverview(regions.filter((r) => r.regionCode.startsWith('CA-')), liveByRegion),
    [regions, liveByRegion]
  )

  const globalAggregate = useMemo(() => {
    if (!globalCountrySummaries.length) {
      return { score: 35, telecom: 'normal', supplyChain: 'normal', powerWater: 'normal', healthcare: 'normal', telecomScore: 24, supplyChainScore: 22, powerWaterScore: 23, healthcareScore: 21 }
    }
    const pickWorst = (vals: string[]) => (vals.includes('disruption') ? 'disruption' : vals.includes('advisory') ? 'advisory' : 'normal')
    const maxScore = Math.max(...globalCountrySummaries.map((g) => g.score))
    return {
      score: maxScore,
      telecom: pickWorst(globalCountrySummaries.map((g) => g.sectors.telecom)),
      supplyChain: pickWorst(globalCountrySummaries.map((g) => g.sectors.supplyChain)),
      powerWater: pickWorst(globalCountrySummaries.map((g) => g.sectors.powerWater)),
      healthcare: pickWorst(globalCountrySummaries.map((g) => g.sectors.healthcare)),
      telecomScore: Math.max(...globalCountrySummaries.map((g) => g.sectors.telecomScore)),
      supplyChainScore: Math.max(...globalCountrySummaries.map((g) => g.sectors.supplyChainScore)),
      powerWaterScore: Math.max(...globalCountrySummaries.map((g) => g.sectors.powerWaterScore)),
      healthcareScore: Math.max(...globalCountrySummaries.map((g) => g.sectors.healthcareScore)),
    }
  }, [globalCountrySummaries])
  const effectiveSectors = globalOverview ? globalAggregate : liveSectors
  const liveSelectedScore = globalOverview ? globalAggregate.score : liveSectors.syncedScore
  const getRegionLiveScore = (reg: RegionItem) => {
    if (reg.regionCode === selectedRegion.regionCode) return liveSelectedScore
    const cachedForReg = liveByRegion[reg.regionCode]
    const itemsForReg = cachedForReg && cachedForReg.length > 0
      ? cachedForReg
      : incidents.filter((i) => i.regionCode === reg.regionCode)
    const raw = computeLiveRegionScore(reg.threatScore, itemsForReg)
    return computeLiveSectorStatuses(reg, itemsForReg, raw).syncedScore
  }
  const riskInfo = getRiskDetails(liveSelectedScore)

  const countryGuidance = getCountryGuidance(selectedRegion.regionCode, selectedRegion.name)
  const regionFlags = getRegionFlags(selectedRegion.regionCode)


  const streetZoomDelta = Math.max(0.03, 0.18 / zoomLevel)
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(selectedRegion.lng - streetZoomDelta * 1.5).toFixed(4)},${(selectedRegion.lat - streetZoomDelta).toFixed(4)},${(selectedRegion.lng + streetZoomDelta * 1.5).toFixed(4)},${(selectedRegion.lat + streetZoomDelta).toFixed(4)}&layer=mapnik&marker=${selectedRegion.lat},${selectedRegion.lng}`

  const tickerItems = useMemo(() => {
    const items: Array<{ id: string; tag: string; text: string; url: string }> = []

    if (globalOverview) {
      for (const g of globalCountrySummaries) {
        if (g.topItem && isAdvisoryAlertItem(g.topItem)) {
          items.push({
            id: `global-ticker-${g.region.regionCode}-${g.topItem.id}`,
            tag: `${g.topItem.isOfficialGov ? '🏛️ ' : '⚠∩╕Å '}${g.region.name.toUpperCase()} • ${(g.topItem.sourceFeed || 'ADVISORY').toUpperCase()}`,
            text: plainEnglishHeadline(g.topItem.title),
            url: g.topItem.externalUrl || '',
          })
        }
      }
      if (items.length === 0) {
        items.push({
          id: 'global-routine-status',
          tag: '🌐 GLOBAL',
          text: 'All 12 monitored global economies operating normally — no urgent international advisories active.',
          url: '',
        })
      }
      return items
    }

    if (selectedRegion.emergencyStatus === 'emergency') {
      items.push({
        id: 'em-' + selectedRegion.id,
        tag: 'GOV ALERT',
        text: `${selectedRegion.name}: ${plainEnglishHeadline(selectedRegion.briefingSummary || 'Active emergency advisory')}`,
        url: '',
      })
    }

    for (const inc of geoFilteredIncidents.slice(0, 12)) {
      items.push({
        id: inc.id,
        tag: `${inc.isOfficialGov ? '🏛️ ' : ''}${(inc.sourceFeed || selectedRegion.regionCode).toUpperCase()}`,
        text: plainEnglishHeadline(inc.title),
        url: inc.externalUrl || '',
      })
    }

    if (items.length === 0) {
      items.push({
        id: 'live-status-' + selectedRegion.regionCode,
        tag: selectedRegion.regionCode,
        text: `${selectedRegion.name}: ${selectedRegion.briefingSummary || 'All monitored telecom, power grid, and essential transit systems operating normally.'}`,
        url: '',
      })
    }

    return items
  }, [globalOverview, globalCountrySummaries, selectedRegion, geoFilteredIncidents])

  useEffect(() => {
    setTickerIdx(0)
  }, [selectedRegion.regionCode, viewScope, globalOverview])

  useEffect(() => {
    if (tickerItems.length <= 1 || tickerPaused) return
    const timer = setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % tickerItems.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [tickerPaused, tickerItems.length])

  const renderWaves = () => {
    const continentalHubs: Array<{ name: string; lng: number; lat: number; cat: string }> = [
      { name: 'Europe', lng: 13.405, lat: 52.52, cat: 'ddos' },
      { name: 'Asia-East', lng: 116.4074, lat: 39.9042, cat: 'emergency' },
      { name: 'Asia-South', lng: 77.209, lat: 28.6139, cat: 'outage' },
      { name: 'South-America', lng: -47.8919, lat: -15.7975, cat: 'supply_chain' },
      { name: 'Oceania', lng: 151.2093, lat: -33.8688, cat: 'outage' },
      { name: 'North-Pacific', lng: -123.1207, lat: 49.2827, cat: 'ddos' },
      { name: 'North-Atlantic', lng: -0.1278, lat: 51.5074, cat: 'emergency' },
    ]

    const sources = continentalHubs
      .filter((h) => Math.hypot(h.lng - selectedRegion.lng, h.lat - selectedRegion.lat) > 8)
      .slice(0, 6)
      .map((hub, idx) => {
        const inc = filteredIncidents[idx]
        return {
          id: inc ? `${inc.id}-cont-${idx}` : `cont-${selectedRegion.regionCode}-${hub.name}`,
          sLng: hub.lng,
          sLat: hub.lat,
          tLng: selectedRegion.lng,
          tLat: selectedRegion.lat,
          category: inc?.category || hub.cat,
        }
      })

    if (mapMode === 'street') {
      const tPt = streetProjection([selectedRegion.lng, selectedRegion.lat])
      if (!tPt) return null
      const [x2, y2] = tPt
      return sources.map((w) => {
        const sPt = streetProjection([w.sLng, w.sLat])
        if (!sPt) return null
        const [x1, y1] = sPt
        const c = w.category === 'emergency' ? '#ef4444' : w.category === 'outage' ? '#f97316' : '#0284c7'
        const arcLift = Math.max(22, Math.abs(x2 - x1) * 0.14)
        return (
          <g key={`street-${w.id}`}>
            <path
              d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - arcLift} ${x2} ${y2}`}
              fill="none"
              stroke={c}
              strokeWidth="1.45"
              strokeOpacity="0.82"
              className="tnr-wave-arc"
            >
              <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.3s" repeatCount="indefinite" />
            </path>
            <circle cx={x1} cy={y1} r="2.4" fill={c} opacity="0.85" />
            <circle cx={x2} cy={y2} r="4" fill={c}>
              <animate attributeName="opacity" values="0.95;0.3;0.95" dur="1.5s" repeatCount="indefinite" />
            </circle>
          </g>
        )
      })
    }

    return sources.map((w) => {
      const c = w.category === 'emergency' ? '#ef4444' : w.category === 'outage' ? '#f97316' : '#38bdf8'

      if (mapMode === 'globe') {
        const interp = geoInterpolate([w.sLng, w.sLat], [w.tLng, w.tLat])
        const coords = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((t) => interp(t))
        const pathD = pathGenerator({ type: 'LineString', coordinates: coords } as never)
        const sPt = projection([w.sLng, w.sLat])
        const tPt = projection([w.tLng, w.tLat])
        if (!pathD) return null
        return (
          <g key={w.id}>
            <path d={pathD} fill="none" stroke={c} strokeWidth="1.45" strokeOpacity="0.85" className="tnr-wave-arc">
              <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.3s" repeatCount="indefinite" />
            </path>
            {sPt && <circle cx={sPt[0]} cy={sPt[1]} r="2.4" fill={c} opacity="0.85" />}
            {tPt && (
              <circle cx={tPt[0]} cy={tPt[1]} r="4" fill={c}>
                <animate attributeName="opacity" values="0.95;0.3;0.95" dur="1.5s" repeatCount="indefinite" />
              </circle>
            )}
          </g>
        )
      }

      const sPt = projection([w.sLng, w.sLat])
      const tPt = projection([w.tLng, w.tLat])
      if (!sPt || !tPt) return null
      const [x1, y1] = sPt
      const [x2, y2] = tPt
      const lift = Math.max(22, Math.abs(x2 - x1) * 0.15)
      return (
        <g key={w.id}>
          <path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`} fill="none" stroke={c} strokeWidth="1.45" strokeOpacity="0.85" className="tnr-wave-arc">
            <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.3s" repeatCount="indefinite" />
          </path>
          <circle cx={x1} cy={y1} r="2.4" fill={c} opacity="0.85" />
          <circle cx={x2} cy={y2} r="4" fill={c}>
            <animate attributeName="opacity" values="0.95;0.3;0.95" dur="1.5s" repeatCount="indefinite" />
          </circle>
        </g>
      )
    })
  }

  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('light')
  const [lightTint, setLightTint] = useState<string>('#e2e8f0')
  const [darkTint, setDarkTint] = useState<string>('#03050a')
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md')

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
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0
      setShowBackToTop(y > (window.innerWidth <= 1024 ? 80 : 260))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('touchmove', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('touchmove', onScroll)
    }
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

  // Offline Resilience: register Service Worker, monitor online/offline connectivity & persist last-known-good snapshot
  useEffect(() => {
    if (typeof window === 'undefined') return
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    try {
      const savedSnap = window.localStorage.getItem('tnr_offline_snapshot_v1')
      if (savedSnap) {
        const parsed = JSON.parse(savedSnap) as { savedAt?: string; byRegion?: Record<string, IncidentItem[]> }
        if (parsed?.byRegion) {
          setLiveByRegion((prev) => ({ ...parsed.byRegion!, ...prev }))
          if (parsed.savedAt) setLastOfflineSync(parsed.savedAt)
        }
      }
    } catch {}

    const syncOnlineState = () => setIsOffline(!navigator.onLine)
    syncOnlineState()
    window.addEventListener('online', syncOnlineState)
    window.addEventListener('offline', syncOnlineState)
    return () => {
      window.removeEventListener('online', syncOnlineState)
      window.removeEventListener('offline', syncOnlineState)
    }
  }, [])

  useEffect(() => {
    if (Object.keys(liveByRegion).length === 0) return
    try {
      const stamp = new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
      window.localStorage.setItem('tnr_offline_snapshot_v1', JSON.stringify({ savedAt: stamp, byRegion: liveByRegion }))
      setLastOfflineSync(stamp)
    } catch {}
  }, [liveByRegion])
  useEffect(() => {
    if (typeof window === 'undefined') return
    const m = window.location.pathname.match(/^\/region\/([a-z0-9-]+)$/i)
    if (!m) return
    const targetCode = m[1].toUpperCase()
    const found = regions.find((r) => r.regionCode.toUpperCase() === targetCode)
    if (found) {
      setAutoDetected(false)
      setGlobalOverview(false)
      setCanadaOverview(false)
      setSelectedRegion(found)
      const nextScope = found.regionCode.startsWith('CA-') ? 'Canada' : 'Global'
      setViewScope(nextScope)
      resetCamera(nextScope, found)
    }
  }, [regions])
  const isLight = themeMode === 'light'
  const ui = {
    pageBg: isLight ? lightTint : darkTint,
    cardBg: isLight ? '#ffffff' : '#070b14',
    cardGlass: isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(7, 11, 20, 0.96)',
    innerBg: isLight ? '#f8fafc' : '#04070d',
    innerGlass: isLight ? '#f1f5f9' : 'rgba(4, 7, 13, 0.72)',
    tileBg: isLight ? '#e2e8f0' : '#0d1424',
    activeTileBg: isLight ? '#cbd5e1' : '#131d33',
    btnActiveBg: isLight ? '#cbd5e1' : '#0284c7',
    border: isLight ? '#94a3b8' : '#1e293b',
    borderStrong: isLight ? '#64748b' : '#334155',
    textMain: isLight ? '#0f172a' : '#f1f5f9',
    textBody: isLight ? '#1e293b' : '#e2e8f0',
    textSub: isLight ? '#334155' : '#cbd5e1',
    textMuted: isLight ? '#475569' : '#94a3b8',
    accentBlue: isLight ? '#273449' : '#7dd3fc',
    accentGreen: isLight ? '#273449' : '#6ee7b7',
    accentGold: isLight ? '#273449' : '#fde047',
    accentGoldText: isLight ? '#1e293b' : '#fde047',
    accentRed: isLight ? '#273449' : '#fca5a5',
    advisoryCardBg: isLight ? '#ffffff' : 'rgba(234, 179, 8, 0.12)',
    cardShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.12)' : 'none',
    tickerBg: isLight ? '#cbd5e1' : '#04060c',
    mobileStripBg: isLight ? '#cbd5e1' : '#0b1120',
  }
  useEffect(() => {
    if (!modalOpen || modalCountryFilter === 'ALL') return
    const targetReg = regions.find((r) => r.regionCode === modalCountryFilter)
    if (!targetReg) return
    fetch(`/api/news?regionCode=${encodeURIComponent(targetReg.regionCode)}&regionName=${encodeURIComponent(targetReg.name)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: IncidentItem[] } | null) => {
        if (data?.items && Array.isArray(data.items)) {
          setLiveByRegion((prev) => ({ ...prev, [targetReg.regionCode]: mergeRegionItems(prev[targetReg.regionCode], data.items!, targetReg.regionCode) }))
        }
      })
      .catch(() => {})
  }, [modalOpen, modalCountryFilter, regions])
  return (
    <div className={`tnr-root ${themeMode === "light" ? "tnr-light" : ""} tnr-font-${fontScale}`} style={{ background: ui.pageBg, color: ui.textMain, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif', WebkitFontSmoothing: 'antialiased', MozOsxFontSmoothing: 'grayscale', textRendering: 'optimizeLegibility', minHeight: '100vh', width: '100%', maxWidth: '100%', fontSize: '16px' }}>
      <style>{`
        @keyframes tnrDash {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes tnrPulseLoad { 0%, 100% { opacity: 1; } 50% { opacity: 0.72; } }
        @keyframes tnrTimerSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .tnr-timer-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #fecaca;
          border: 1.5px solid #f87171;
          flex-shrink: 0;
        }
        .tnr-hourglass-spin {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          animation: tnrTimerSpin 3.4s ease-in-out infinite;
          transform-origin: center center;
        }
        .tnr-loading-pill { animation: tnrPulseLoad 1.2s ease-in-out infinite; }
        @keyframes tnrTickerFadeSlide { 0% { opacity: 0; transform: translateY(5px); } 100% { opacity: 1; transform: translateY(0); } }
        .tnr-ticker-slide { animation: tnrTickerFadeSlide 0.32s cubic-bezier(0.16, 1, 0.3, 1); }
        .tnr-root, .tnr-root *, .tnr-root *::before, .tnr-root *::after {
          box-sizing: border-box;
          word-break: normal;
          overflow-wrap: break-word;
        }
        @media (max-width: 820px) {
  .tnr-root header { flex-wrap: wrap !important; gap: 8px !important; padding: 10px 12px !important; }
  .tnr-root header > div { max-width: 100% !important; min-width: 0 !important; flex-wrap: wrap !important; }
  .tnr-root main, .tnr-root section, .tnr-root article { max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; overflow-x: hidden !important; }
  .tnr-modal-dialog { width: calc(100vw - 20px) !important; max-width: calc(100vw - 20px) !important; margin: 0 auto !important; padding: 14px !important; box-sizing: border-box !important; overflow-x: hidden !important; }
  .tnr-modal-dialog * { max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; word-break: normal !important; overflow-wrap: break-word !important; }
}
        .tnr-root {
          overflow-x: hidden;
        }
        @media (prefers-reduced-motion: reduce) {
          .tnr-loading-pill, .tnr-hourglass-spin, .tnr-headline-stage, .tnr-wave-arc, .tnr-logo-spin, .tnr-ticker-track {
            animation: none !important;
            -webkit-animation: none !important;
          }
        }
        @media (max-width: 820px) {
          .tnr-root section,
          .tnr-root header,
          .tnr-root footer {
            max-width: 100vw !important;
            overflow-x: hidden !important;
          }
          .tnr-card-wrap,
          .tnr-modal-dialog {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            overflow-wrap: break-word;
            word-break: break-word;
          }
        }
        .tnr-root p,
        .tnr-root li,
        .tnr-root input,
        .tnr-root select {
          font-size: 16px !important;
          line-height: 1.55;
        }
        .tnr-root label span {
          font-size: 16px !important;
        }
        @keyframes tnrSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes tnrSlideCenterPause {
          0% { opacity: 0; transform: translateY(4px); }
          14% { opacity: 1; transform: translateY(0px); }
          82% { opacity: 1; transform: translateY(0px); }
          100% { opacity: 0; transform: translateY(-4px); }
        }
        .tnr-headline-stage {
          animation: tnrSlideCenterPause 6.8s ease-in-out forwards;
          -webkit-animation: tnrSlideCenterPause 6.8s ease-in-out forwards;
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
          animation: tnrTicker 105s linear infinite;
          -webkit-animation: tnrTicker 105s linear infinite;
        }
        .tnr-ticker-wrap:hover .tnr-ticker-track {
          animation-play-state: paused;
          -webkit-animation-play-state: paused;
        }
      
        @media (max-width: 1024px) {
          .tnr-root header { flex-wrap: wrap !important; gap: 8px !important; padding: 10px 12px !important; }
          .tnr-root header > div { max-width: 100% !important; min-width: 0 !important; flex-wrap: wrap !important; }
          .tnr-root main, .tnr-root section, .tnr-root article, .tnr-root footer { max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; overflow-x: hidden !important; }
          .tnr-root input, .tnr-root select { font-size: 16px !important; max-width: 100% !important; min-width: 0 !important; }
          .tnr-modal-dialog { width: calc(100vw - 20px) !important; max-width: calc(100vw - 20px) !important; max-height: 90dvh !important; margin: 0 auto !important; padding: 14px !important; box-sizing: border-box !important; overflow-x: hidden !important; }
          .tnr-modal-dialog * { max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; word-break: normal !important; overflow-wrap: break-word !important; }
        }
        @media (max-width: 420px) {
          .tnr-root header button, .tnr-root nav a { padding-left: 8px !important; padding-right: 8px !important; }
          .tnr-modal-dialog { width: calc(100vw - 12px) !important; max-width: calc(100vw - 12px) !important; padding: 12px !important; }
        }
      `}</style>

      {/* TOP BAR WITH TIGHT, ZERO-GAP LOGO & NATURAL MAPLE LEAF */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: ui.cardBg, borderBottom: `1px solid ${ui.border}`, paddingTop: '10px', paddingBottom: '10px', paddingLeft: isMobile ? 'max(12px, env(safe-area-inset-left))' : '20px', paddingRight: isMobile ? 'max(12px, env(safe-area-inset-right))' : '20px', boxSizing: 'border-box', width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', width: '100%', minWidth: 0 }}>
          <a href="#radar" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: isMobile ? '7px' : '11px', minWidth: 0, flex: isMobile ? '1 1 auto' : '0 0 auto' }}>
            <svg width={isMobile ? '30' : (isTablet ? '54' : '48')} height={isMobile ? '30' : (isTablet ? '54' : '48')} viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
              <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
              <g>
                <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="22.5" cy="10.5" r="2.2" fill="#ef4444" />
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="0 16 16"
                  to="360 16 16"
                  dur="5s"
                  repeatCount="indefinite"
                />
              </g>
              <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
            </svg>
            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0px', fontSize: isMobile ? '20px' : (isTablet ? '35px' : '31px'), fontWeight: 900, letterSpacing: '-0.03em', color: ui.textMain, lineHeight: 1 }}>
                <span>TrueNorth</span>
                <span style={{ fontSize: isMobile ? '22px' : (isTablet ? '37px' : '34px'), lineHeight: 1, margin: '0 1px' }} role="img" aria-label="Maple Leaf">&#x1F341;</span>
                <span style={{ color: ui.accentBlue }}>Radar</span>
              </span>
              <span style={{ fontSize: isMobile ? '10px' : '12.5px', fontWeight: 600, color: ui.textSub, letterSpacing: '0.01em', lineHeight: 1.2, marginTop: '2px', whiteSpace: isMobile ? 'normal' : 'nowrap' }}>
                Real-Time Cyber, Outage &amp; Infrastructure Radar
              </span>
            </span>
          </a>

          {isMobile ? (
            <button onClick={() => setMobileMenuOpen((v) => !v)} style={{ padding: '10px 16px', minHeight: '42px', borderRadius: '8px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 700, cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap' }}>
              {mobileMenuOpen ? '✕ Close' : '☰ Menu'}
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', minWidth: 0 }}>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', whiteSpace: 'nowrap' }}>
                <div role="group" aria-label="Accessibility Display Controls" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 5px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: ui.innerBg }}>
                  <button
                    onClick={() => updateA11y(themeMode === 'dark' ? 'light' : 'dark', fontScale)}
                    aria-pressed={themeMode === 'light'}
                    title={themeMode === 'dark' ? 'Switch to High-Contrast Daylight Theme (WCAG AA)' : 'Switch to Dark Radar Theme'}
                    style={{ padding: '3px 8px', borderRadius: '4px', border: 'none', background: themeMode === 'light' ? ui.btnActiveBg : ui.tileBg, color: themeMode === 'light' ? (isLight ? '#000000' : '#ffffff') : ui.textMain, fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {themeMode === 'dark' ? '☀️ Light' : '🌙 Dark'}
                  </button>
                  <div role="group" aria-label="Page Background Tint" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '0 5px', borderLeft: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}` }}>
                    {(isLight
                      ? [
                          { hex: '#cbd5e1', label: 'Medium Slate' },
                          { hex: '#94a3b8', label: 'Steel Grey' },
                          { hex: '#64748b', label: 'Deep Slate' },
                          { hex: '#475569', label: 'Charcoal Slate' },
                        ]
                      : [
                          { hex: '#03050a', label: 'Obsidian Void' },
                          { hex: '#090d16', label: 'Midnight Radar' },
                          { hex: '#0f172a', label: 'Deep Slate' },
                          { hex: '#111827', label: 'Carbon Night' },
                        ]
                    ).map((sw) => {
                      const activeHex = isLight ? lightTint : darkTint
                      return (
                        <button
                          key={`desk-tint-${sw.hex}`}
                          onClick={() => {
                            if (isLight) {
                              setLightTint(sw.hex)
                              try { window.sessionStorage.setItem('tnr_light_tint_v1', sw.hex) } catch {}
                            } else {
                              setDarkTint(sw.hex)
                              try { window.sessionStorage.setItem('tnr_dark_tint_v1', sw.hex) } catch {}
                            }
                          }}
                          title={`Page Background: ${sw.label}`}
                          aria-label={`Page Background: ${sw.label}`}
                          style={{ width: '24px', height: '24px', borderRadius: '50%', background: sw.hex, border: activeHex === sw.hex ? (isLight ? '2.5px solid #0f172a' : '2.5px solid #38bdf8') : '1.5px solid #64748b', cursor: 'pointer', padding: 0, flexShrink: 0 }}
                        />
                      )
                    })}
                  </div>
                  {(['sm', 'md', 'lg'] as const).map((sz, idx) => (
                    <button
                      key={`desk-fs-${sz}`}
                      onClick={() => updateA11y(themeMode, sz)}
                      aria-pressed={fontScale === sz}
                      title={sz === 'sm' ? 'Compact Text (13px)' : sz === 'md' ? 'Default Text Size (14px)' : 'Large Accessible Text (15.5px)'}
                      style={{ padding: '3px 6px', borderRadius: '4px', border: 'none', background: fontScale === sz ? ui.btnActiveBg : 'transparent', color: fontScale === sz ? (isLight ? '#000000' : '#ffffff') : ui.textMain, fontSize: idx === 0 ? '11.5px' : idx === 1 ? '12.5px' : '14px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {idx === 0 ? 'A−' : idx === 1 ? 'A' : 'A+'}
                    </button>
                  ))}
                </div>
                <button onClick={() => resetCamera('Canada')} style={{ padding: '5px 10px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: viewScope === 'Canada' ? ui.btnActiveBg : ui.tileBg, color: viewScope === 'Canada' ? (isLight ? '#000000' : '#ffffff') : ui.textMain, cursor: 'pointer', fontSize: '12px', fontWeight: 700 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><CanadaFlagIcon width={16} height={11} /><span>Canada</span></span></button>
                <button onClick={() => resetCamera('Global')} style={{ padding: '5px 10px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: viewScope === 'Global' ? ui.btnActiveBg : ui.tileBg, color: viewScope === 'Global' ? (isLight ? '#000000' : '#ffffff') : ui.textMain, cursor: 'pointer', fontSize: '12px', fontWeight: 700 }}>🌍 Global</button>
              </div>
              <nav style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '16px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {[
                  { href: '#radar', icon: '📡', label: 'Live Radar', isAccent: false },
                  { href: '#index-guide', icon: '📊', label: 'Index Guide', isAccent: false },
                  { href: '#about', icon: '💡', label: 'About & Benefits', isAccent: false },
                  { href: '#preparedness', icon: '🛡️', label: 'Citizen Guide', isAccent: false },
                  { href: '/about', icon: '👤', label: 'Founder & Creator', isAccent: true },
                ].map((nav) => (
                  <a
                    key={nav.href}
                    href={nav.href}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: nav.isAccent ? ui.accentBlue : ui.textMain,
                      textDecoration: 'none',
                      fontWeight: 700,
                      letterSpacing: '0.01em',
                    }}
                  >
                    <span style={{ fontSize: '16px', lineHeight: 1 }}>{nav.icon}</span>
                    <span>{nav.label}</span>
                  </a>
                ))}
              </nav>
            </div>
          )}
        </div>

        {isMobile && mobileMenuOpen && (
          <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: `1px solid ${ui.border}`, display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '16px', fontWeight: 600 }}>
            <a href="#radar" onClick={() => setMobileMenuOpen(false)} style={{ color: ui.textBody, textDecoration: 'none' }}>📡 Live Radar</a>
            <a href="#index-guide" onClick={() => setMobileMenuOpen(false)} style={{ color: ui.textMuted, textDecoration: 'none' }}>📊 Index Guide</a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)} style={{ color: ui.textMuted, textDecoration: 'none' }}>💡 About &amp; Benefits</a>
            <a href="#preparedness" onClick={() => setMobileMenuOpen(false)} style={{ color: ui.textMuted, textDecoration: 'none' }}>🛡️ Citizen Guide</a>
            <a href="/about" style={{ color: ui.accentBlue, textDecoration: 'none' }}>👤 Founder &amp; Creator</a>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button onClick={() => { resetCamera('Canada'); setMobileMenuOpen(false) }} style={{ flex: 1, padding: '7px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: viewScope === 'Canada' ? ui.btnActiveBg : ui.tileBg, color: viewScope === 'Canada' ? (isLight ? '#000000' : '#ffffff') : ui.textMain, fontSize: '14px', fontWeight: 600 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><CanadaFlagIcon width={18} height={12} /><span>Canada</span></span></button>
              <button onClick={() => { resetCamera('Global'); setMobileMenuOpen(false) }} style={{ flex: 1, padding: '7px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: viewScope === 'Global' ? ui.btnActiveBg : ui.tileBg, color: viewScope === 'Global' ? (isLight ? '#000000' : '#ffffff') : ui.textMain, fontSize: '14px', fontWeight: 600 }}>🌍 Global</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '6px', borderTop: `1px solid ${ui.border}` }}>
              <button
                onClick={() => updateA11y(themeMode === 'dark' ? 'light' : 'dark', fontScale)}
                aria-pressed={themeMode === 'light'}
                style={{ flex: 1, padding: '7px 10px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: themeMode === 'light' ? ui.btnActiveBg : ui.tileBg, color: themeMode === 'light' ? (isLight ? '#000000' : '#ffffff') : ui.textMain, fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}
              >
                {themeMode === 'dark' ? '☀️ Reverse Light Mode' : '🌙 Dark Radar Mode'}
              </button>
              <div style={{ display: 'inline-flex', gap: '4px' }}>
                {(['sm', 'md', 'lg'] as const).map((sz, idx) => (
                  <button
                    key={`mob-fs-${sz}`}
                    onClick={() => updateA11y(themeMode, sz)}
                    aria-pressed={fontScale === sz}
                    style={{ padding: '7px 10px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: fontScale === sz ? ui.btnActiveBg : ui.tileBg, color: fontScale === sz ? (isLight ? '#000000' : '#ffffff') : ui.textMain, fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {idx === 0 ? 'A−' : idx === 1 ? 'A' : 'A+'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* BOLD, HIGH-VISIBILITY LIVE ALERTS & PLAIN-ENGLISH TICKER */}
      <div
        onMouseEnter={() => setTickerPaused(true)}
        onMouseLeave={() => setTickerPaused(false)}
        style={{ display: 'flex', alignItems: 'stretch', background: ui.tickerBg, borderTop: `1px solid ${ui.borderStrong}`, borderBottom: `1px solid ${ui.borderStrong}`, minHeight: isMobile ? '50px' : '40px', maxHeight: isMobile ? '60px' : '40px', height: isMobile ? 'auto' : '40px', overflow: 'hidden', fontSize: isMobile ? '12px' : '13px', padding: 0, margin: 0 }}
      >
        <div style={{ background: isLight ? '#fee2e2' : 'rgba(239, 68, 68, 0.16)', borderRight: isLight ? '1px solid #fca5a5' : '1px solid rgba(239, 68, 68, 0.35)', borderLeft: '3px solid #ef4444', color: isLight ? '#991b1b' : '#fecaca', fontWeight: 700, padding: isMobile ? '6px 9px' : '0 14px', display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: isMobile ? '2px' : '6px', letterSpacing: '0.04em', flexShrink: 0, lineHeight: 1.1 }}>
          {isMobile ? (
            <>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444' }} />
                <span>LIVE</span>
              </span>
              <span style={{ fontSize: '12px' }}>ALERTS</span>
            </>
          ) : (
            <>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444' }} />
              <span>LIVE ALERTS</span>
            </>
          )}
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: isMobile ? 'flex-start' : 'center', alignItems: 'center', padding: isMobile ? '8px 12px' : '0 18px', overflow: 'hidden', textAlign: isMobile ? 'left' : 'center', minHeight: '24px', color: ui.textMain }}>
          {tickerItems.length > 0 && (() => {
            const current = tickerItems[tickerIdx % tickerItems.length]
            return (
              <div key={`tick-${tickerIdx % Math.max(1, tickerItems.length)}`} style={{ display: isMobile ? '-webkit-box' : 'inline-flex', WebkitLineClamp: isMobile ? 2 : undefined, WebkitBoxOrient: isMobile ? 'vertical' : undefined, alignItems: 'center', gap: '7px', width: '100%', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isMobile ? 'normal' : 'nowrap', wordBreak: 'normal', overflowWrap: 'break-word', lineHeight: isMobile ? 1.3 : 1.25 }}>
                <span style={{ color: ui.textMuted, fontWeight: 500, fontSize: isMobile ? '12px' : '13px', flexShrink: 0 }}>[{shortenTickerTag(current.tag)}]</span>
                {current.url ? (
                  <a href={current.url} target="_blank" rel="noopener noreferrer" style={{ color: ui.textBody, textDecoration: 'none', fontWeight: 500, overflow: isMobile ? 'visible' : 'hidden', textOverflow: isMobile ? 'clip' : 'ellipsis', whiteSpace: isMobile ? 'normal' : 'nowrap', wordBreak: 'normal', overflowWrap: 'break-word' }}>
                    {current.text} ↗
                  </a>
                ) : (
                  <span style={{ color: ui.textBody, fontWeight: 500, overflow: isMobile ? 'visible' : 'hidden', textOverflow: isMobile ? 'clip' : 'ellipsis', whiteSpace: isMobile ? 'normal' : 'nowrap', wordBreak: 'normal', overflowWrap: 'break-word' }}>{current.text}</span>
                )}
              </div>
            )
          })()}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: isMobile ? '0 8px' : '0 12px', borderLeft: `1px solid ${ui.border}`, background: isLight ? 'rgba(241,245,249,0.85)' : 'rgba(15,23,42,0.75)', flexShrink: 0 }}>
          {tickerItems.length > 1 && (
            <>
              <span style={{ fontSize: '12px', fontWeight: 700, color: ui.textMuted, fontVariantNumeric: 'tabular-nums', paddingRight: '2px' }}>
                {(tickerIdx % tickerItems.length) + 1}/{tickerItems.length}
              </span>
              <button
                type="button"
                onClick={() => { setTickerPaused(true); setTickerIdx((prev) => (prev - 1 + tickerItems.length) % tickerItems.length) }}
                aria-label="Previous alert"
                title="Previous alert"
                style={{ width: '26px', height: '26px', borderRadius: '999px', border: `1px solid ${ui.borderStrong}`, background: ui.cardBg, color: ui.textMain, fontSize: '14px', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => { setTickerPaused(true); setTickerIdx((prev) => (prev + 1) % tickerItems.length) }}
                aria-label="Next alert"
                title="Next alert"
                style={{ width: '26px', height: '26px', borderRadius: '999px', border: `1px solid ${ui.borderStrong}`, background: ui.cardBg, color: ui.textMain, fontSize: '14px', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
              >
                ›
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setTickerPaused((p) => !p)}
            aria-pressed={tickerPaused}
            title={tickerPaused ? 'Ticker is paused — click to resume' : 'Ticker is live — click to pause'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              height: '28px',
              padding: '0 11px',
              borderRadius: '999px',
              border: tickerPaused ? '1.5px solid #f59e0b' : '1.5px solid #10b981',
              background: tickerPaused
                ? (isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.18)')
                : (isLight ? '#dcfce7' : 'rgba(16, 185, 129, 0.16)'),
              color: tickerPaused
                ? (isLight ? '#92400e' : '#fcd34d')
                : (isLight ? '#065f46' : '#6ee7b7'),
              fontSize: '12px',
              fontWeight: 800,
              letterSpacing: '0.02em',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: tickerPaused ? '#f59e0b' : '#10b981', flexShrink: 0 }} />
            <span>{tickerPaused ? '▶ Resume' : '⏸ Pause'}</span>
          </button>
        </div>
      </div>

      {isOffline && (
        <div role="status" style={{ background: '#fef3c7', borderBottom: '1px solid #f59e0b', color: '#1e293b', padding: '8px 16px', fontSize: '14px', fontWeight: 700, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '8px', textAlign: 'center' }}>
          <span>📡 Offline Mode — Connection lost. Displaying cached regional telemetry{lastOfflineSync ? ` (last synced ${lastOfflineSync})` : ''} &amp; 72-Hour Citizen Readiness Checklist.</span>
        </div>
      )}

      {/* MOBILE STACKED DROPDOWNS */}
      {isMobile && (
        <div style={{ padding: '10px 12px', background: ui.mobileStripBg, borderBottom: `1px solid ${ui.border}`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ background: ui.cardBg, border: `1px solid ${ui.borderStrong}`, borderRadius: '8px', padding: '10px' }}>
            <div onClick={() => setLeftPanel(leftPanel === 'open' ? 'minimized' : 'open')} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '16px', fontWeight: 700, color: ui.accentBlue, lineHeight: 1.35, minWidth: 0 }}>
                {viewScope === 'Global' ? <span>🌐</span> : <CanadaFlagIcon />}
                <span>REGIONS</span>
                <span style={{ color: ui.textBody, fontWeight: 700 }}>({globalOverview ? 'Global Overview' : canadaOverview ? 'All Canadian Provinces' : selectedRegion.name.replace(', Canada', '')})</span>
                {autoDetected && <span style={{ color: ui.accentGreen, fontSize: '12px' }}>• Auto-Detected</span>}
              </span>
              <span style={{ fontSize: '16px', color: ui.textSub, fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0, padding: '3px 7px', borderRadius: '5px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}` }}>
                {leftPanel === 'open' ? '▲ Hide' : '▼ Select'}
              </span>
            </div>
            {leftPanel === 'open' && (
              <div style={{ marginTop: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                <div style={{ position: 'relative', width: '100%', marginBottom: '8px' }}><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="🔍 Search province or country..." style={{ width: '100%', boxSizing: 'border-box', padding: '7px 30px 7px 10px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.innerBg, color: ui.textMain, fontSize: '16px' }} />{searchQuery && <button type="button" onClick={() => setSearchQuery('')} title="Clear search" aria-label="Clear search" style={{ position: 'absolute', right: '7px', top: '50%', transform: 'translateY(-50%)', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, borderRadius: '4px', width: '22px', height: '22px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>✕</button>}</div>
                {visibleCanadianRegions.map((reg) => (
                  <button type="button" key={reg.id} aria-pressed={selectedRegion.regionCode === reg.regionCode} onClick={() => { setAutoDetected(false); setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global', reg); setLeftPanel('minimized'); setRightPanel('open') }} style={{ width: '100%', textAlign: 'left', color: ui.textMain, fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderRadius: '5px', background: selectedRegion.regionCode === reg.regionCode ? ui.activeTileBg : 'transparent', fontSize: '16px' }}>
                    <span>{reg.name.replace(', Canada', '')}</span>
                    {renderStatusOrb(getRegionLiveScore(reg), 12)}
                  </button>
                ))}
                {extraRegions.length > 0 && (
                  <button onClick={() => setShowMoreRegions((v) => !v)} style={{ width: '100%', marginTop: '6px', padding: '6px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.accentBlue, fontSize: '16px', fontWeight: 700 }}>
                    {showMoreRegions ? '▲ Less Regions' : `▼ More Regions (${extraRegions.length})`}
                  </button>
                )}
                {showMoreRegions && (() => {
                  const extraCa = extraRegions.filter((r) => r.regionCode.startsWith('CA-'))
                  const extraGlobal = extraRegions.filter((r) => !r.regionCode.startsWith('CA-'))
                  const renderRow = (reg: RegionItem) => (
                    <button type="button" key={reg.id} aria-pressed={selectedRegion.regionCode === reg.regionCode} onClick={() => { setAutoDetected(false); setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global', reg); setLeftPanel('minimized'); setRightPanel('open') }} style={{ width: '100%', textAlign: 'left', color: ui.textMain, fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 8px', borderRadius: '5px', background: selectedRegion.regionCode === reg.regionCode ? ui.activeTileBg : 'transparent', fontSize: '16px' }}>
                      <span>{reg.name.replace(', Canada', '')}</span>
                      {renderStatusOrb(getRegionLiveScore(reg), 12)}
                    </button>
                  )
                  return (
                    <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {extraCa.length > 0 && (
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: ui.accentBlue, letterSpacing: '0.05em', padding: '4px 6px' }}>🇨🇦 CANADIAN PROVINCES &amp; TERRITORIES ({extraCa.length})</div>
                          {extraCa.map(renderRow)}
                        </div>
                      )}
                      {extraGlobal.length > 0 && (
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: ui.accentGreen, letterSpacing: '0.05em', padding: '4px 6px' }}>🌍 REST OF WORLD ({extraGlobal.length})</div>
                          {extraGlobal.map(renderRow)}
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            )}
          </div>

          <div style={{ background: ui.cardBg, border: `1px solid ${ui.borderStrong}`, borderRadius: '8px', padding: '10px' }}>
            <div onClick={() => setRightPanel(rightPanel === 'open' ? 'minimized' : 'open')} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0, flex: 1 }}>
                <span style={{ fontSize: '14px', fontWeight: 700, color: ui.accentBlue, lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  📍 {globalOverview ? 'GLOBAL STATUS' : 'REGIONAL STATUS'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: isLight ? '#1f2937' : riskInfo.color, lineHeight: 1.3 }}>
                  {renderStatusOrb(liveSelectedScore, 11)}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{globalOverview ? 'All 12 Economies' : selectedRegion.name.replace(', Canada', '')} • {riskInfo.level} ({liveSelectedScore}/100)</span>
                </span>
              </div>
              <span style={{ fontSize: '14px', color: ui.textSub, fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0, padding: '4px 8px', borderRadius: '5px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}` }}>
                {rightPanel === 'open' ? '▲ Hide' : '▼ Details'}
              </span>
            </div>
            {rightPanel === 'open' && (
              <div style={{ marginTop: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                <div style={{ background: isLight ? '#f8fafc' : '#090f1c', padding: '10px', borderRadius: '8px', border: isLight ? '1px solid #cbd5e1' : '1px solid #263349', marginBottom: '8px' }}>
                  <div style={{ marginBottom: '8px' }}>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: ui.textMain, marginBottom: '6px', letterSpacing: '0.02em' }}>
                      {globalOverview ? 'GLOBAL INFRASTRUCTURE STATUS' : 'REGIONAL INFRASTRUCTURE STATUS'}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span style={{ fontSize: '16px', fontWeight: 700, padding: '5px 9px', borderRadius: '5px', background: riskInfo.color, color: isLight ? '#1e293b' : '#090d16', whiteSpace: 'nowrap' }}>
                        {riskInfo.level} • {liveSelectedScore}/100
                      </span>
                      <a
                        href="#index-guide"
                        onClick={(e) => {
                          e.preventDefault()
                          document.getElementById('index-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }}
                        title="Jump to Score Guide"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '16px', fontWeight: 700, padding: '5px 9px', borderRadius: '5px', background: ui.btnActiveBg, color: isLight ? '#1e293b' : '#ffffff', border: `1px solid ${ui.borderStrong}`, textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' }}
                      >
                        Score Guide ↓
                      </a>
                    </div>
                  </div>
                  {loadingRegionalNews && (<div className="tnr-loading-pill" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 700, color: isLight ? '#991b1b' : '#fecaca', background: isLight ? '#fee2e2' : 'rgba(239, 68, 68, 0.18)', border: isLight ? '1px solid #fca5a5' : '1px solid rgba(248, 113, 113, 0.35)', borderRadius: '6px', padding: '5px 8px', marginBottom: '6px' }}><span className="tnr-timer-badge" aria-hidden="true"><span className="tnr-hourglass-spin"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="5" y="2.5" width="14" height="2.4" rx="1" fill="#991b1b" /><rect x="5" y="19.1" width="14" height="2.4" rx="1" fill="#991b1b" /><path d="M7 4.9H17V7.2C17 9.6 14.8 11.2 12 12C9.2 11.2 7 9.6 7 7.2V4.9Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M7 19.1H17V16.8C17 14.4 14.8 12.8 12 12C9.2 12.8 7 14.4 7 16.8V19.1Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8.8 7.5H15.2C14.7 9.1 13.5 10.2 12 10.7C10.5 10.2 9.3 9.1 8.8 7.5Z" fill="#dc2626" /><path d="M8.5 18.2H15.5C15.1 16.6 13.8 15.6 12 15.2C10.2 15.6 8.9 16.6 8.5 18.2Z" fill="#dc2626" /><line x1="12" y1="12" x2="12" y2="15.4" stroke="#dc2626" strokeWidth="1.3" strokeLinecap="round" /></svg></span></span><span>Syncing live telemetry...</span></div>)}
                      {[{ l: 'Telecom / Cyber Attack', v: effectiveSectors.telecom, sc: effectiveSectors.telecomScore }, { l: 'Supply Chain', v: effectiveSectors.supplyChain, sc: effectiveSectors.supplyChainScore }, { l: 'Power / Water / Weather', v: effectiveSectors.powerWater, sc: effectiveSectors.powerWaterScore }, { l: 'Healthcare', v: effectiveSectors.healthcare, sc: effectiveSectors.healthcareScore }].map((r) => (
                    <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3.5px 0', borderBottom: `1px solid ${ui.borderStrong}`, fontSize: '16px' }}>
                      <span>{r.l}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <strong style={{ color: statusColor(r.v), textTransform: 'uppercase' }}>{r.v}</strong>
                        <span style={{ padding: '1px 5px', borderRadius: '4px', background: ui.innerBg, border: `1px solid ${statusColor(r.v)}66`, color: statusColor(r.v), fontSize: '12px', fontWeight: 800 }}>{r.sc}/100</span>
                      </span>
                    </div>
                  ))}
                  <p style={{ fontSize: '16px', color: ui.textBody, margin: '8px 0', lineHeight: 1.45 }}>{selectedRegion.briefingSummary}</p>
                  <button onClick={() => { setModalCountryFilter(globalOverview ? 'ALL' : selectedRegion.regionCode); setModalOpen(true) }} style={{ width: '100%', padding: '7px', background: ui.btnActiveBg, color: isLight ? '#1e293b' : '#ffffff', border: `1px solid ${ui.borderStrong}`, borderRadius: '5px', fontWeight: 700, cursor: 'pointer', fontSize: '16px' }}>Full Briefing &amp; Guidance ↗</button>
                </div>
                {loadingRegionalNews && filteredIncidents.length === 0 && (
                  <div style={{ padding: '10px', fontSize: '16px', color: ui.textMuted }}>Loading latest reports for {selectedRegion.name}...</div>
                )}
                {[...filteredIncidents].sort((a, b) => (Number(isAdvisoryAlertItem(b)) - Number(isAdvisoryAlertItem(a))) || ((Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)) || (getFeedPriorityWeight(a) - getFeedPriorityWeight(b))).map((item) => (
                  <div key={item.id} style={{ padding: '10px 11px', background: isAdvisoryAlertItem(item) ? ui.advisoryCardBg : ui.innerBg, border: isAdvisoryAlertItem(item) ? '1px solid rgba(234, 179, 8, 0.55)' : `1px solid ${ui.border}`, borderRadius: '7px', marginBottom: '8px', boxShadow: ui.cardShadow }}>{isAdvisoryAlertItem(item) && <div style={{ fontSize: '12px', fontWeight: 700, color: ui.accentGold, marginBottom: '3px', letterSpacing: '0.03em' }}>⚠ ADVISORY PRIORITY</div>}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', color: ui.accentBlue, fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.isOfficialGov ? `🏛️ GOV • ${item.sourceFeed}` : `[${item.regionCode}] • ${item.sourceFeed}`}</span>{formatFeedTimestamp(item.createdAt) && <span style={{ color: ui.textMuted, fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>{formatFeedTimestamp(item.createdAt)}</span>}</div>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: ui.textSub, lineHeight: 1.45, wordBreak: 'normal', overflowWrap: 'break-word' }}>{plainEnglishHeadline(item.title)}</div>
                    {item.externalUrl && (
                      <a href={item.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '7px', padding: '5px 10px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, fontSize: '12px', fontWeight: 700, color: ui.textMain, textDecoration: 'none' }}><span>Read Official Report</span><span>↗</span></a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CENTERED FULL-VIEWPORT INTERACTIVE MAP */}
      <section id="radar" title="Drag map anywhere to pan or rotate 3D globe • Scroll or pinch to zoom" style={{ position: 'relative', width: '100%', height: isMobile ? '460px' : (leftPanel === 'open' ? (showMoreRegions ? '860px' : '660px') : '480px'), minHeight: isMobile ? '460px' : (leftPanel === 'open' ? (showMoreRegions ? '860px' : '660px') : '480px'), overflow: 'hidden', background: isLight ? '#dbeafe' : '#0a1628', borderBottom: isMobile ? 'none' : `1px solid ${ui.border}` }}>
        {!isMobile && (
          <div style={{ position: 'absolute', top: '14px', right: '14px', zIndex: 35, display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'stretch' }}>
            {/* Right-Hand Horizontal Map-View Controls */}
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '3px', background: ui.cardGlass, padding: '3px', borderRadius: '10px', border: `1px solid ${ui.borderStrong}`, boxShadow: isLight ? '0 4px 14px rgba(15, 23, 42, 0.12)' : '0 4px 18px rgba(0,0,0,0.45)' }}>
              {[
                { id: 'vector', label: '🗺️ 2D Vector' },
                { id: 'globe', label: '🌐 3D Globe' },
                { id: 'street', label: '🛣️ Street Radar' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMapMode(m.id as 'vector' | 'globe' | 'street')}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '7px',
                    border: mapMode === m.id ? `1px solid ${ui.borderStrong}` : '1px solid transparent',
                    background: mapMode === m.id ? ui.btnActiveBg : 'transparent',
                    color: mapMode === m.id ? (isLight ? '#000000' : '#ffffff') : ui.textMain,
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textAlign: 'left',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Compact Right-Hand Vertical Zoom & Reset Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignSelf: 'flex-end', width: '44px', background: ui.cardGlass, padding: '5px', borderRadius: '10px', border: `1px solid ${ui.borderStrong}`, boxShadow: isLight ? '0 4px 14px rgba(15, 23, 42, 0.12)' : '0 4px 18px rgba(0,0,0,0.45)' }}>
              <button onClick={() => setZoomLevel((z) => Math.min(4.5, Number((z + 0.35).toFixed(2))))} title="Zoom In" style={{ width: '100%', height: '30px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 700, cursor: 'pointer', padding: 0 }}>+</button>
              <button onClick={() => setZoomLevel((z) => Math.max(0.6, Number((z - 0.35).toFixed(2))))} title="Zoom Out" style={{ width: '100%', height: '30px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 700, cursor: 'pointer', padding: 0 }}>−</button>
              <button onClick={() => resetCamera(viewScope)} title="Reset Zoom (1x)" style={{ width: '100%', height: '28px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '12px', fontWeight: 700, cursor: 'pointer', padding: 0 }}>1x</button>
              <button
                onClick={() => {
                  resetCamera(viewScope, selectedRegion)
                  setMenuPos({ x: 14, y: 14 })
                  setShowMoreRegions(false)
                  setLeftPanel('open')
                  setRightPanel('open')
                }}
                title={mapMode === 'globe' ? 'Reset Globe' : mapMode === 'street' ? 'Reset Street Radar' : 'Reset Map'}
                style={{ width: '100%', height: '30px', borderRadius: '6px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                ↺
              </button>
            </div>
          </div>
        )}

        {/* MOBILE COMPACT ZOOM BAR */}
        {isMobile && (
          <div style={{ position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: 35, display: 'flex', alignItems: 'center', gap: '5px', background: ui.cardGlass, border: `1px solid ${ui.borderStrong}`, padding: '5px 10px', borderRadius: '20px' }}>
            <button onClick={() => setZoomLevel((z) => Math.min(4.5, Number((z + 0.35).toFixed(2))))} style={{ width: '28px', height: '28px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 700 }}>+</button>
            <button onClick={() => setZoomLevel((z) => Math.max(0.6, Number((z - 0.35).toFixed(2))))} style={{ width: '28px', height: '28px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 700 }}>−</button>
            <button onClick={() => resetCamera(viewScope)} style={{ padding: '0 8px', height: '28px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '12px', fontWeight: 700 }}>1x</button>
            <button onClick={() => resetCamera(viewScope, selectedRegion)} style={{ padding: '0 9px', height: '28px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.textMain, fontSize: '12px', fontWeight: 700 }}>↺ Reset Map</button>
          </div>
        )}

        {/* RISK-LEVEL LEGEND KEPT UNCHANGED AT BOTTOM CENTER */}
        {!isMobile && (
          <div style={{ position: 'absolute', bottom: '26px', left: 'calc(50% + 120px)', transform: 'translateX(-50%)', zIndex: 35, display: 'flex', alignItems: 'center', gap: '12px', background: ui.cardGlass, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, padding: '7px 16px', borderRadius: '24px', fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap', boxShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.12)' : '0 4px 20px rgba(0,0,0,0.45)' }}>
            <span>🟢 Low (0–30)</span><span>🟡 Moderate (31–60)</span><span>🟠 Elevated (61–80)</span><span>🔴 High Alert (81–100)</span>
          </div>
        )}

        {mapMode === 'street' ? (
          <svg
            viewBox="0 0 1000 520"
            onMouseDown={(e) => { pointerRef.current = { dragging: true, x: e.clientX, y: e.clientY } }}
            onMouseMove={(e) => {
              if (!pointerRef.current.dragging) return
              const dx = e.clientX - pointerRef.current.x
              const dy = e.clientY - pointerRef.current.y
              pointerRef.current = { dragging: true, x: e.clientX, y: e.clientY }
              setPanOffset((p) => ({ x: p.x + dx * 1.2, y: p.y + dy * 1.2 }))
            }}
            onMouseUp={() => { pointerRef.current.dragging = false }}
            onMouseLeave={() => { pointerRef.current.dragging = false }}
            onTouchStart={(e) => {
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
                setPanOffset((p) => ({ x: p.x + dx * 1.4, y: p.y + dy * 1.4 }))
              }
            }}
            onTouchEnd={() => {
              pointerRef.current.dragging = false
              pinchDistRef.current = null
            }}
            style={{ width: '100%', height: '100%', touchAction: 'pan-y', cursor: 'grab', background: '#070d19' }}
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <radialGradient id="tnrPin3dGreen" cx="32%" cy="28%" r="70%"><stop offset="0%" stopColor="#a7f3d0" /><stop offset="48%" stopColor="#34d399" /><stop offset="100%" stopColor="#059669" /></radialGradient><radialGradient id="tnrPin3dYellow" cx="32%" cy="28%" r="70%"><stop offset="0%" stopColor="#fef08a" /><stop offset="48%" stopColor="#facc15" /><stop offset="100%" stopColor="#ca8a04" /></radialGradient><radialGradient id="tnrPin3dOrange" cx="32%" cy="28%" r="70%"><stop offset="0%" stopColor="#fed7aa" /><stop offset="48%" stopColor="#fb923c" /><stop offset="100%" stopColor="#ea580c" /></radialGradient><radialGradient id="tnrPin3dRed" cx="32%" cy="28%" r="70%"><stop offset="0%" stopColor="#fecaca" /><stop offset="48%" stopColor="#f87171" /><stop offset="100%" stopColor="#dc2626" /></radialGradient><radialGradient id="tnrPin3dBlue" cx="32%" cy="28%" r="70%"><stop offset="0%" stopColor="#bae6fd" /><stop offset="48%" stopColor="#38bdf8" /><stop offset="100%" stopColor="#0369a1" /></radialGradient>
              <filter id="tnrDarkOsm">
                <feColorMatrix type="matrix" values="-0.85 0 0 0 0.92  0 -0.82 0 0 0.94  0 0 -0.72 0 0.98  0 0 0 1 0" />
              </filter>
              <pattern id="streetTacticalGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#132036" strokeWidth="0.7" />
                <path d="M 18 0 L 18 36 M 0 18 L 36 18" fill="none" stroke="#0d1729" strokeWidth="0.4" />
              </pattern>
            </defs>
            <rect width="1000" height="520" fill={isLight ? '#e2e8f0' : '#090d16'} />
            <g>
              {streetTiles.map((t) => (
                <image
                  key={t.key}
                  href={t.url}
                  x={t.x}
                  y={t.y}
                  width={t.size + 0.6}
                  height={t.size + 0.6}
                  preserveAspectRatio="none"
                />
              ))}
            </g>

            {/* Synchronized Radar Waves Originating Directly From Selected Location */}
            {renderWaves()}

            {/* All Region Pins + Highlighted Selected Location Origin Beacon */}
            {regions.map((reg) => {
              const pt = streetProjection([reg.lng, reg.lat])
              if (!pt) return null
              const [cx, cy] = pt
              const liveSc = getRegionLiveScore(reg)
              const pin3dFill = liveSc > 80 ? 'url(#tnrPin3dRed)' : liveSc > 60 ? 'url(#tnrPin3dOrange)' : liveSc > 30 ? 'url(#tnrPin3dYellow)' : 'url(#tnrPin3dGreen)'
              const isSel = selectedRegion.regionCode === reg.regionCode
              return (
                <g key={reg.id} onClick={() => { setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg) }} style={{ cursor: 'pointer' }}>
                  {isSel && (
                    <>
                      <circle cx={cx} cy={cy} r="16" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.75">
                        <animate attributeName="r" from="6" to="22" dur="1.8s" repeatCount="indefinite" />
                        <animate attributeName="opacity" from="0.9" to="0" dur="1.8s" repeatCount="indefinite" />
                      </circle>
                      <line x1={cx - 14} y1={cy} x2={cx + 14} y2={cy} stroke="#38bdf8" strokeWidth="1" opacity="0.8" />
                      <line x1={cx} y1={cy - 14} x2={cx} y2={cy + 14} stroke="#38bdf8" strokeWidth="1" opacity="0.8" />
                    </>
                  )}
                  <circle cx={cx} cy={cy} r={isSel ? 7.5 : 5.5} fill={isSel ? 'url(#tnrPin3dBlue)' : pin3dFill} stroke={isSel ? '#38bdf8' : 'none'} strokeWidth={isSel ? 1.6 : 0} />
                  <text x={cx + 9} y={cy + 3} fill={isSel ? (isLight ? '#0369a1' : '#38bdf8') : (isLight ? '#0f172a' : '#e2e8f0')} fontSize={isSel ? '10.5' : '8.5'} fontWeight="800">
                    {isSel ? `${reg.name.split(',')[0].toUpperCase()} (${reg.regionCode})` : reg.regionCode}
                  </text>
                </g>
              )
            })}
          </svg>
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
            style={{ width: '100%', height: '100%', touchAction: 'pan-y', cursor: 'grab' }}
            preserveAspectRatio="xMidYMid meet"
          >
                        <defs>
              <radialGradient id="tnrPin3dGreen" cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#a7f3d0" />
                <stop offset="48%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </radialGradient>
              <radialGradient id="tnrPin3dYellow" cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="48%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#ca8a04" />
              </radialGradient>
              <radialGradient id="tnrPin3dOrange" cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#fed7aa" />
                <stop offset="48%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#ea580c" />
              </radialGradient>
              <radialGradient id="tnrPin3dRed" cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#fecaca" />
                <stop offset="48%" stopColor="#f87171" />
                <stop offset="100%" stopColor="#dc2626" />
              </radialGradient>
              <radialGradient id="tnrPin3dBlue" cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#bae6fd" />
                <stop offset="48%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0369a1" />
              </radialGradient>
            </defs>
            <rect width="1000" height="520" fill={isLight ? '#dbeafe' : '#0a1628'} />
            {mapMode === 'globe' && <circle cx={globeCenterX} cy={globeCenterY} r={globeScale} fill={isLight ? '#bfdbfe' : '#0c1d36'} stroke="none" />}
            <g fill={isLight ? '#ffffff' : '#162238'} stroke={isLight ? '#64748b' : '#2d4369'} strokeWidth="0.9">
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
              const liveSc = getRegionLiveScore(reg)
              const pin3dFill = liveSc > 80 ? 'url(#tnrPin3dRed)' : liveSc > 60 ? 'url(#tnrPin3dOrange)' : liveSc > 30 ? 'url(#tnrPin3dYellow)' : 'url(#tnrPin3dGreen)'
              const isSel = selectedRegion.regionCode === reg.regionCode
              return (
                <g key={reg.id} onClick={() => { setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg) }} style={{ cursor: 'pointer' }}>
                  <circle cx={cx} cy={cy} r={isSel ? 8 : 6} fill={pin3dFill} stroke={isSel ? '#38bdf8' : 'none'} strokeWidth={isSel ? 1.6 : 0} />
                  <text x={cx + 9} y={cy + 3} fill={isLight ? '#0f172a' : '#f8fafc'} fontSize="9.5" fontWeight="800">{reg.regionCode}</text>
                </g>
              )
            })}
          </svg>
        )}

        {/* BOTH FLOATING MENUS STACKED VERTICALLY ON LEFT SIDE OF DESKTOP */}
        {!isMobile && (
          <div style={{ position: 'absolute', top: `${menuPos.y}px`, left: `${menuPos.x}px`, zIndex: 35, width: '320px', display: 'flex', flexDirection: 'column', gap: '10px', overflow: 'visible' }}>
            {/* TOP LEFT FLOATING CARD: ENTIRE REGIONS BAR CLICKABLE TO OPEN/CLOSE */}
            {leftPanel === 'closed' ? (
              <button onClick={() => setLeftPanel('open')} title="Click to open Regions menu" style={{ padding: '9px 12px', borderRadius: '8px', background: ui.cardGlass, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, fontSize: '16px', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>☰ Open Regions Menu</button>
            ) : (
              <aside style={{ background: ui.cardGlass, backdropFilter: 'blur(8px)', border: `1px solid ${ui.borderStrong}`, borderRadius: '10px', padding: '8px', boxShadow: isLight ? '0 10px 28px rgba(15, 23, 42, 0.18)' : '0 8px 24px rgba(0,0,0,0.4)' }}>
                <div
                  onClick={() => setLeftPanel(leftPanel === 'minimized' ? 'open' : 'minimized')}
                  onPointerDown={(e) => { menuDragRef.current = { active: true, startX: e.clientX, startY: e.clientY, origX: menuPos.x, origY: menuPos.y } }}
                  title="Click bar to expand/collapse • Drag map or panel anywhere"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: leftPanel === 'open' ? '8px' : 0, cursor: 'pointer', userSelect: 'none', padding: '2px 4px', borderRadius: '6px' }}
                >
                  <span style={{ fontSize: '16px', fontWeight: 700, color: ui.accentBlue }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>{viewScope === 'Global' ? <span>🌐</span> : <CanadaFlagIcon />}<span>REGIONS</span></span> {autoDetected ? '(AUTO-DETECTED)' : ''}
                  </span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, borderRadius: '4px', width: '24px', height: '24px', fontWeight: 800 }}>{leftPanel === 'minimized' ? '+' : '−'}</span>
                    <button onClick={(e) => { e.stopPropagation(); setLeftPanel('closed') }} title="Close" style={{ background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                  </div>
                </div>
                {leftPanel === 'open' && (
                  <div>
                    <div style={{ position: 'relative', width: '100%', marginBottom: '7px' }}><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="🔍 Search province or country..." style={{ width: '100%', boxSizing: 'border-box', padding: '6px 28px 6px 9px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.innerBg, color: ui.textMain, fontSize: '16px' }} />{searchQuery && <button type="button" onClick={() => setSearchQuery('')} title="Clear search" aria-label="Clear search" style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: isLight ? '#cbd5e1' : '#1e293b', border: `1px solid ${ui.borderStrong}`, color: ui.textMain, borderRadius: '4px', width: '22px', height: '22px', fontSize: '12px', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0, zIndex: 5 }}>✕</button>}</div>
                    {searchQuery.trim() ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px' }}>
                        {visibleCanadianRegions.map((reg) => (
                          <button type="button" key={reg.id} aria-pressed={selectedRegion.regionCode === reg.regionCode} onClick={() => { setAutoDetected(false); setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global', reg); setLeftPanel('minimized'); setRightPanel('open') }} style={{ width: '100%', textAlign: 'left', color: ui.textMain, fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', padding: '4px 7px', borderRadius: '4px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? ui.activeTileBg : ui.innerGlass, border: selectedRegion.regionCode === reg.regionCode ? `1px solid ${ui.borderStrong}` : '1px solid transparent', fontSize: '16px', overflow: 'hidden' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}><RegionFlagBadge code={reg.regionCode} width={16} height={10} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span></span>
                            {renderStatusOrb(getRegionLiveScore(reg), 12)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <button
                            type="button"
                            aria-pressed={canadaOverview}
                            onClick={() => { setAutoDetected(false); setGlobalOverview(false); setCanadaOverview(true); resetCamera('Canada'); setLeftPanel('minimized'); setRightPanel('open') }}
                            style={{ width: '100%', fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', padding: '5px 7px', borderRadius: '4px', cursor: 'pointer', background: canadaOverview ? ui.activeTileBg : ui.innerGlass, border: canadaOverview ? `1px solid ${ui.borderStrong}` : '1px solid transparent', fontSize: '14px', fontWeight: 700, color: ui.accentBlue, overflow: 'hidden' }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}><CanadaFlagIcon width={16} height={10} /><span>Canada</span></span>
                            {renderStatusOrb(canadaProvinceSummaries.length ? Math.max(...canadaProvinceSummaries.map((p) => p.score)) : 35, 12)}
                          </button>
                          {['CA-ON', 'CA-AB', 'CA-QC', 'CA-BC'].map((code) => {
                            const reg = regions.find((r) => r.regionCode === code)
                            if (!reg) return null
                            const isAct = !canadaOverview && !globalOverview && selectedRegion.regionCode === reg.regionCode
                            return (
                              <button type="button" key={reg.id} aria-pressed={isAct} onClick={() => { setAutoDetected(false); setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg); resetCamera('Canada', reg); setLeftPanel('minimized'); setRightPanel('open') }} style={{ width: '100%', color: ui.textMain, fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', padding: '5px 7px', borderRadius: '4px', cursor: 'pointer', background: isAct ? ui.activeTileBg : ui.innerGlass, border: isAct ? `1px solid ${ui.borderStrong}` : '1px solid transparent', fontSize: '14px', overflow: 'hidden' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}><RegionFlagBadge code={reg.regionCode} width={16} height={10} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span></span>
                                {renderStatusOrb(getRegionLiveScore(reg), 12)}
                              </button>
                            )
                          })}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          {['US', 'GB', 'DE', 'IN', 'CN'].map((code) => {
                            const reg = regions.find((r) => r.regionCode === code)
                            if (!reg) return null
                            const isAct = !canadaOverview && !globalOverview && selectedRegion.regionCode === reg.regionCode
                            return (
                              <button type="button" key={reg.id} aria-pressed={isAct} onClick={() => { setAutoDetected(false); setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg); resetCamera('Global', reg); setLeftPanel('minimized'); setRightPanel('open') }} style={{ width: '100%', color: ui.textMain, fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', padding: '5px 7px', borderRadius: '4px', cursor: 'pointer', background: isAct ? ui.activeTileBg : ui.innerGlass, border: isAct ? `1px solid ${ui.borderStrong}` : '1px solid transparent', fontSize: '14px', overflow: 'hidden' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}><RegionFlagBadge code={reg.regionCode} width={16} height={10} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name}</span></span>
                                {renderStatusOrb(getRegionLiveScore(reg), 12)}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    {extraRegions.length > 0 && (
                      <button onClick={() => setShowMoreRegions((v) => !v)} style={{ width: '100%', marginTop: '5px', padding: '5px 8px', borderRadius: '5px', border: `1px solid ${ui.borderStrong}`, background: ui.tileBg, color: ui.accentBlue, fontSize: '16px', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
                        {showMoreRegions ? '▲ Hide Additional Regions' : `▼ More Regions (${extraRegions.length})`}
                      </button>
                    )}
                    {showMoreRegions && (() => {
                      const extraCa = extraRegions.filter((r) => r.regionCode.startsWith('CA-'))
                      const extraGlobal = extraRegions.filter((r) => !r.regionCode.startsWith('CA-'))
                      const renderTile = (reg: RegionItem) => (
                        <button type="button" key={reg.id} aria-pressed={selectedRegion.regionCode === reg.regionCode} onClick={() => { setAutoDetected(false); setGlobalOverview(false); setCanadaOverview(false); setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global', reg); setLeftPanel('minimized'); setRightPanel('open') }} style={{ width: '100%', textAlign: 'left', color: ui.textMain, fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '3px', padding: '4px 6px', borderRadius: '4px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? ui.activeTileBg : ui.innerGlass, border: selectedRegion.regionCode === reg.regionCode ? `1px solid ${ui.borderStrong}` : '1px solid transparent', fontSize: '16px', overflow: 'hidden' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}><RegionFlagBadge code={reg.regionCode} width={16} height={10} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span></span>
                          {renderStatusOrb(getRegionLiveScore(reg), 12)}
                        </button>
                      )
                      return (
                        <div style={{ maxHeight: '340px', overflowY: 'auto', overflowX: 'hidden', marginTop: '6px', paddingRight: '4px', borderTop: `1px solid ${ui.border}`, paddingTop: '6px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {extraCa.length > 0 && (
                            <div>
                              <div style={{ fontSize: '12px', fontWeight: 700, color: ui.accentBlue, letterSpacing: '0.05em', marginBottom: '4px' }}>🇨🇦 CANADIAN PROVINCES &amp; TERRITORIES ({extraCa.length})</div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                                {extraCa.map(renderTile)}
                              </div>
                            </div>
                          )}
                          {extraGlobal.length > 0 && (
                            <div>
                              <div style={{ fontSize: '12px', fontWeight: 700, color: ui.accentGreen, letterSpacing: '0.05em', marginBottom: '4px' }}>🌍 REST OF WORLD ({extraGlobal.length})</div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                                {extraGlobal.map(renderTile)}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                )}
              </aside>
            )}

            {/* BOTTOM LEFT FLOATING CARD: ENTIRE BAR CLICKABLE TO EXPAND/COLLAPSE (NO VERIFIED FEED HERE) */}
            {rightPanel === 'closed' ? (
              <button onClick={() => setRightPanel('open')} title="Click to open Regional Briefing" style={{ padding: '9px 12px', borderRadius: '8px', background: ui.cardGlass, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, fontSize: '16px', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>📊 Open Regional Briefing</button>
            ) : (
              <aside style={{ background: ui.cardGlass, backdropFilter: 'blur(8px)', border: `1px solid ${ui.borderStrong}`, borderRadius: '10px', padding: '8px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: isLight ? '0 10px 28px rgba(15, 23, 42, 0.18)' : '0 8px 24px rgba(0,0,0,0.4)' }}>
                <div
                  onClick={() => setRightPanel(rightPanel === 'minimized' ? 'open' : 'minimized')}
                  title="Click bar to expand or collapse Regional Briefing"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: rightPanel === 'open' ? '8px' : 0, cursor: 'pointer', userSelect: 'none', padding: '2px 4px', borderRadius: '6px' }}
                >
                  <span style={{ fontSize: '14px', fontWeight: 700, color: ui.accentBlue, letterSpacing: '0.02em' }}>
                    {globalOverview ? '🌐 GLOBAL BRIEFING' : '📊 REGIONAL BRIEFING'}
                  </span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, borderRadius: '4px', width: '24px', height: '24px', fontWeight: 800 }}>{rightPanel === 'minimized' ? '+' : '−'}</span>
                    <button onClick={(e) => { e.stopPropagation(); setRightPanel('closed') }} title="Close" style={{ background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                  </div>
                </div>
                {rightPanel === 'open' && (
                  <div style={{ overflowY: 'visible', overflowX: 'hidden', paddingRight: '2px' }}>
                    <div style={{ background: isLight ? '#f8fafc' : '#090f1c', padding: '9px', borderRadius: '7px', border: isLight ? '1px solid #cbd5e1' : '1px solid #263349' }}>
                      <div style={{ marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '16px', fontWeight: 700, color: ui.textMain, marginBottom: '3px', lineHeight: 1.25 }}>
                          {globalOverview ? (
                            <span>🌐 Global Overview (12 Economies)</span>
                          ) : canadaOverview ? (
                            <>
                              <CanadaFlagIcon width={20} height={13} />
                              <span>Canada (All 13 Regions)</span>
                            </>
                          ) : (
                            <>
                              <RegionFlagBadge code={selectedRegion.regionCode} width={20} height={13} />
                              <span>{selectedRegion.name}</span>
                            </>
                          )}
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', color: ui.textMuted, whiteSpace: 'nowrap', marginBottom: '6px' }}>
                          REGIONAL INFRASTRUCTURE STATUS
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: '6px', width: '100%', boxSizing: 'border-box' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '6px 10px', borderRadius: '5px', background: riskInfo.color, color: isLight ? '#1e293b' : '#090d16', fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.2 }}>
                            {riskInfo.level} • {liveSelectedScore}/100
                          </span>
                          <a
                            href="#index-guide"
                            onClick={(e) => {
                              e.preventDefault()
                              document.getElementById('index-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                            }}
                            title="Jump to Score Guide"
                            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '6px 10px', borderRadius: '5px', background: ui.btnActiveBg, color: isLight ? '#1e293b' : '#ffffff', border: `1px solid ${ui.borderStrong}`, fontSize: '14px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap', lineHeight: 1.2, cursor: 'pointer' }}
                          >
                            Score Guide ↓
                          </a>
                        </div>
                      </div>
                      {loadingRegionalNews && (<div className="tnr-loading-pill" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 700, color: isLight ? '#991b1b' : '#fecaca', background: isLight ? '#fee2e2' : 'rgba(239, 68, 68, 0.18)', border: isLight ? '1px solid #fca5a5' : '1px solid rgba(248, 113, 113, 0.35)', borderRadius: '6px', padding: '5px 8px', marginBottom: '6px' }}><span className="tnr-timer-badge" aria-hidden="true"><span className="tnr-hourglass-spin"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="5" y="2.5" width="14" height="2.4" rx="1" fill="#991b1b" /><rect x="5" y="19.1" width="14" height="2.4" rx="1" fill="#991b1b" /><path d="M7 4.9H17V7.2C17 9.6 14.8 11.2 12 12C9.2 11.2 7 9.6 7 7.2V4.9Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M7 19.1H17V16.8C17 14.4 14.8 12.8 12 12C9.2 12.8 7 14.4 7 16.8V19.1Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8.8 7.5H15.2C14.7 9.1 13.5 10.2 12 10.7C10.5 10.2 9.3 9.1 8.8 7.5Z" fill="#dc2626" /><path d="M8.5 18.2H15.5C15.1 16.6 13.8 15.6 12 15.2C10.2 15.6 8.9 16.6 8.5 18.2Z" fill="#dc2626" /><line x1="12" y1="12" x2="12" y2="15.4" stroke="#dc2626" strokeWidth="1.3" strokeLinecap="round" /></svg></span></span><span>Syncing live telemetry...</span></div>)}
                      {[{ l: 'Telecom / Cyber Attack', v: effectiveSectors.telecom, sc: effectiveSectors.telecomScore }, { l: 'Supply Chain', v: effectiveSectors.supplyChain, sc: effectiveSectors.supplyChainScore }, { l: 'Power / Water / Weather', v: effectiveSectors.powerWater, sc: effectiveSectors.powerWaterScore }, { l: 'Healthcare', v: effectiveSectors.healthcare, sc: effectiveSectors.healthcareScore }].map((r) => (
                        <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4.5px 0', borderBottom: isLight ? '1px solid #e2e8f0' : '1px solid #1e293b', fontSize: '16px' }}>
                          <span style={{ color: ui.textBody, fontWeight: 600 }}>{r.l}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <strong style={{ color: statusColor(r.v), textTransform: 'uppercase', fontSize: '14px', letterSpacing: '0.03em' }}>{r.v}</strong>
                            <span style={{ padding: '1px 6px', borderRadius: '4px', background: ui.innerBg, border: `1px solid ${statusColor(r.v)}66`, color: statusColor(r.v), fontSize: '14px', fontWeight: 800 }}>
                              {r.sc}/100
                            </span>
                          </span>
                        </div>
                      ))}
                      <button onClick={() => { setModalCountryFilter(globalOverview ? 'ALL' : selectedRegion.regionCode); setModalOpen(true) }} style={{ marginTop: '8px', width: '100%', padding: '7px', background: ui.btnActiveBg, color: isLight ? '#1e293b' : '#ffffff', border: `1px solid ${ui.borderStrong}`, borderRadius: '5px', fontWeight: 700, cursor: 'pointer', fontSize: '16px' }}>Full Briefing &amp; Guidance ↗</button>
                    </div>
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </section>

      {isMobile && (
        <div style={{ background: ui.mobileStripBg, borderBottom: `1px solid ${ui.border}`, padding: '8px 12px', display: 'flex', justifyContent: 'center' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', width: '100%', background: ui.cardBg, padding: '5px', borderRadius: '8px', border: `1px solid ${ui.borderStrong}` }}>
            {[
              { id: 'vector', label: '🗺️ 2D Vector' },
              { id: 'globe', label: '🌐 3D Globe' },
              { id: 'street', label: '🛣️ Street Radar' },
            ].map((m) => (
              <button
                key={`mob-mode-${m.id}`}
                onClick={() => setMapMode(m.id as 'vector' | 'globe' | 'street')}
                style={{
                  padding: '8px 6px',
                  borderRadius: '6px',
                  border: 'none',
                  background: mapMode === m.id ? ui.btnActiveBg : 'transparent',
                  color: mapMode === m.id ? (isLight ? '#000000' : '#ffffff') : ui.textMain,
                  fontSize: '16px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}


      {/* COMPACT REGIONAL INFRASTRUCTURE STATUS EXPLANATION */}
      <section style={{ maxWidth: '1140px', margin: '0 auto', padding: isMobile ? '14px 12px 0 12px' : '20px 20px 0 20px' }}>
        <div
          id="ministry-alerts"
          style={{
            background: ui.cardBg,
            borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: `1px solid ${ui.border}`,
            borderRadius: '12px',
            padding: isMobile ? '16px' : '24px',
            boxShadow: ui.cardShadow,
            marginBottom: '0px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', width: '100%' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: isMobile ? '10.5px' : '13px', fontWeight: 700, color: ui.accentRed, letterSpacing: '0.05em', lineHeight: 1.35 }}>
                  {viewScope === "Global" ? "OFFICIAL GLOBAL & NATIONAL AGENCY TELEMETRY" : "OFFICIAL NATIONAL & PROVINCIAL AGENCY TELEMETRY"}
                </div>
                <h2 style={{ fontSize: isMobile ? '18px' : '21px', fontWeight: 700, color: ui.textMain, margin: '6px 0 0 0', display: 'flex', alignItems: 'flex-start', gap: '8px', lineHeight: 1.3 }}>
                  <span style={{ flexShrink: 0, lineHeight: 1.25 }}>🏛️</span>
                  <span>Official Government &amp; Ministry Alerts</span>
                </h2>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px', fontSize: isMobile ? '17px' : '24px', fontWeight: 700, color: ui.textMain, lineHeight: 1.15, whiteSpace: isMobile ? 'normal' : 'nowrap', flexShrink: 0, marginTop: isMobile ? '2px' : '-2px' }}>
                {globalOverview ? (
                  <span>🌐 Global Overview (All 12 Economies)</span>
                ) : canadaOverview ? (
                  <>
                    <CanadaFlagIcon width={27} height={17} />
                    <span>All Canadian Provinces &amp; Territories (13)</span>
                  </>
                ) : (
                  <>
                    <RegionFlagBadge code={selectedRegion.regionCode} width={27} height={17} />
                    <span>{selectedRegion.name}</span>
                  </>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', width: isMobile ? '100%' : 'auto' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: ui.innerBg, border: `1px solid ${ui.borderStrong}`, borderRadius: '6px', padding: '7px 10px', fontSize: '16px', fontWeight: 700, color: ui.textSub, width: isMobile ? '100%' : 'auto', maxWidth: '100%', boxSizing: 'border-box' }}>
                <span style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>📍 Region:</span>
                <select
                  aria-label="Select Province or Country for Official Alerts"
                  value={globalOverview ? 'GLOBAL_ALL' : canadaOverview ? 'CANADA_ALL' : selectedRegion.regionCode}
                  onChange={(e) => {
                    const val = e.target.value
                    setAutoDetected(false)
                    if (val === 'GLOBAL_ALL') {
                      setCanadaOverview(false)
                      setGlobalOverview(true)
                      setViewScope('Global')
                      setGlobeYaw(10)
                      setGlobePitch(-18)
                    } else if (val === 'CANADA_ALL') {
                      setGlobalOverview(false)
                      setCanadaOverview(true)
                      setViewScope('Canada')
                      setGlobeYaw(85)
                      setGlobePitch(-45)
                    } else {
                      const found = regions.find((r) => r.regionCode === val)
                      if (found) {
                        setGlobalOverview(false)
                        setCanadaOverview(false)
                        setSelectedRegion(found)
                        const nextScope = found.regionCode.startsWith('CA-') ? 'Canada' : 'Global'
                        setViewScope(nextScope)
                        setZoomLevel(1)
                        setPanOffset({ x: 0, y: 0 })
                        if (nextScope === 'Canada') {
                          setGlobeYaw(85)
                          setGlobePitch(-45)
                        } else {
                          setGlobeYaw(10)
                          setGlobePitch(-18)
                        }
                      }
                    }
                  }}
                  style={{ background: ui.innerBg, color: ui.accentBlue, border: 'none', fontSize: '16px', fontWeight: 700, cursor: 'pointer', outline: 'none', flex: isMobile ? 1 : undefined, minWidth: 0, maxWidth: isMobile ? '100%' : '340px', textOverflow: 'ellipsis' }}
                >
                  <option value="CANADA_ALL">🍁 Canadian Provinces Overview (All 13 Provinces &amp; Territories)</option>
                  <option value="GLOBAL_ALL">🌐 Global Overview (All 12 Countries)</option>
                  <optgroup label="🇨🇦 Canadian Provinces & Territories">
                    {regions.filter((r) => r.regionCode.startsWith('CA-')).map((r) => (
                      <option key={`sel-ca-${r.regionCode}`} value={r.regionCode}>{r.name.replace(', Canada', '')}</option>
                    ))}
                  </optgroup>
                  <optgroup label="🌍 Global Economies">
                    {regions.filter((r) => !r.regionCode.startsWith('CA-')).map((r) => (
                      <option key={`sel-gl-${r.regionCode}`} value={r.regionCode}>{r.name}</option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <span style={{ padding: '7px 12px', borderRadius: '6px', background: riskInfo.color, color: isLight ? '#1e293b' : '#090d16', fontSize: '16px', fontWeight: 700, whiteSpace: 'nowrap', width: isMobile ? '100%' : 'auto', textAlign: 'center', boxSizing: 'border-box' }}>
                {riskInfo.level} • {liveSelectedScore}/100
              </span>
              <button
                onClick={() => { setModalCountryFilter(globalOverview ? 'ALL' : selectedRegion.regionCode); setModalOpen(true) }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  background: ui.btnActiveBg,
                  color: isLight ? '#1e293b' : '#ffffff',
                  border: `1px solid ${ui.borderStrong}`,
                  fontSize: '16px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  width: isMobile ? '100%' : 'auto',
                  textAlign: 'center',
                }}
              >
                Open Full Briefing &amp; Guidance ↗
              </button>
            </div>
          </div>

          <p style={{ fontSize: '14px', color: ui.textSub, margin: 0, lineHeight: 1.6 }}>
            Live official advisories aggregated directly from federal cybersecurity, public safety, meteorological, and provincial emergency channels.
          </p>

          {loadingRegionalNews ? (
            <div
              className="tnr-loading-pill"
              style={{
                background: isLight ? '#fef2f2' : 'rgba(239, 68, 68, 0.12)',
                border: isLight ? '1px solid #fecaca' : '1px solid rgba(248, 113, 113, 0.35)',
                borderRadius: '8px',
                padding: '12px 15px',
                fontSize: '16px',
                fontWeight: 700,
                color: isLight ? '#991b1b' : '#fecaca',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span className="tnr-timer-badge" aria-hidden="true"><span className="tnr-hourglass-spin"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="5" y="2.5" width="14" height="2.4" rx="1" fill="#991b1b" /><rect x="5" y="19.1" width="14" height="2.4" rx="1" fill="#991b1b" /><path d="M7 4.9H17V7.2C17 9.6 14.8 11.2 12 12C9.2 11.2 7 9.6 7 7.2V4.9Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M7 19.1H17V16.8C17 14.4 14.8 12.8 12 12C9.2 12.8 7 14.4 7 16.8V19.1Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8.8 7.5H15.2C14.7 9.1 13.5 10.2 12 10.7C10.5 10.2 9.3 9.1 8.8 7.5Z" fill="#dc2626" /><path d="M8.5 18.2H15.5C15.1 16.6 13.8 15.6 12 15.2C10.2 15.6 8.9 16.6 8.5 18.2Z" fill="#dc2626" /><line x1="12" y1="12" x2="12" y2="15.4" stroke="#dc2626" strokeWidth="1.3" strokeLinecap="round" /></svg></span></span>
              <span>Fetching live federal &amp; provincial ministry advisories for {selectedRegion.name}...</span>
            </div>
          ) : (globalOverview || canadaOverview) ? (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
              {[...(canadaOverview ? canadaProvinceSummaries : globalCountrySummaries)]
                .sort((a, b) => (Date.parse(b.topItem?.createdAt || '') || 0) - (Date.parse(a.topItem?.createdAt || '') || 0))
                .map((entry) => {
                  const tItem = entry.topItem
                  const tSev = entry.score
                  const tSt = getCategoryStatusStyle(tSev)
                  const tLife = tItem ? getAdvisoryLifecycleBadge(tItem.createdAt) : null
                  const shortRegName = entry.region.name.split(',')[0].trim()
                  const isCaProv = entry.region.regionCode.startsWith('CA-')
                  return (
                    <div
                      key={`ov-${entry.region.regionCode}`}
                      style={{
                        background: ui.cardBg,
                        borderTop: `1px solid ${ui.border}`,
                        borderRight: `1px solid ${ui.border}`,
                        borderBottom: `1px solid ${ui.border}`,
                        borderLeft: `5px solid ${tSt.border}`,
                        borderRadius: '10px',
                        padding: '16px 18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                        boxShadow: ui.cardShadow,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setModalCountryFilter(entry.region.regionCode)
                            setModalOpen(true)
                          }}
                          title={`Open ${shortRegName} Briefing & Guidance`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'flex-start',
                            gap: '8px',
                            minWidth: 0,
                            flex: isMobile ? '1 1 100%' : '1 1 auto',
                            width: isMobile ? '100%' : 'auto',
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            margin: 0,
                            textAlign: 'left',
                            cursor: 'pointer',
                            color: ui.textMain,
                            fontFamily: 'inherit',
                          }}
                        >
                          <span style={{ paddingTop: '3px', flexShrink: 0 }}><RegionFlagBadge code={entry.region.regionCode} width={22} height={14} /></span>
                          <span style={{ fontSize: isMobile ? '18.5px' : '20px', fontWeight: 800, color: ui.textMain, lineHeight: 1.28, whiteSpace: 'normal', overflow: 'visible', wordBreak: 'normal', overflowWrap: 'break-word', textDecoration: 'underline', textDecorationColor: ui.borderStrong, textUnderlineOffset: '3px' }}>
                            {shortRegName}
                          </span>
                        </button>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 10px',
                            borderRadius: '6px',
                            background: tSt.pillBg,
                            border: `1px solid ${tSt.pillBorder}`,
                            color: '#1e293b',
                            fontSize: '12px',
                            fontWeight: 700,
                            letterSpacing: '0.03em',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          <span>{tSev > 60 ? '⚠' : '●'} {tSt.label.toUpperCase()}</span>
                          <span>• {tSev}/100</span>
                        </span>
                      </div>

                      {tItem && tLife ? (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                            <span style={{ padding: '2px 8px', borderRadius: '5px', background: tLife.bg, border: `1px solid ${tLife.border}`, color: '#0f172a', fontSize: '12px', fontWeight: 700 }}>
                              {tLife.text}
                            </span>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                              🕒 Verified {lastOfflineSync || formatFeedTimestamp(tItem.createdAt) || 'Live'}
                            </span>
                          </div>

                          <div style={{ fontSize: '16px', fontWeight: 600, color: ui.textMain, lineHeight: 1.5, wordBreak: 'normal', overflowWrap: 'break-word' }}>
                            {plainEnglishHeadline(tItem.title)}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                            <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                              {tItem.isOfficialGov ? '✅ Official Agency Confirmed' : '📡 Media Report • Monitoring'}
                            </span>
                            <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                              {isCaProv ? '📍 Regional' : `🌐 ${shortRegName} National`}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${ui.border}` }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                              <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                {(tItem.isOfficialGov ? '🏛️ ' : '📰 ') + tItem.sourceFeed}
                              </span>
                              {formatFeedTimestamp(tItem.createdAt) && (
                                <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                                  Published {formatFeedTimestamp(tItem.createdAt)}
                                </span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                              {tItem.externalUrl && (
                                <a
                                  href={/^https?:\/\//i.test(tItem.externalUrl) ? tItem.externalUrl : countryGuidance.portalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 11px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, fontSize: '12px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
                                >
                                  <span>Read Notice</span>
                                  <span>↗</span>
                                </a>
                              )}
                              <button
                                onClick={() => {
                                  setModalCountryFilter(entry.region.regionCode)
                                  setModalOpen(true)
                                }}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 11px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, fontSize: '12px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                              >
                                <span>{isCaProv ? 'Province Brief' : 'Country Brief'}</span>
                                <span>↗</span>
                              </button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                            <span style={{ padding: '2px 8px', borderRadius: '5px', background: '#dcfce7', border: '1px solid #22c55e', color: '#0f172a', fontSize: '12px', fontWeight: 700 }}>
                              🟢 NORMAL BASELINE
                            </span>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                              {lastOfflineSync ? `🕒 Checked ${lastOfflineSync}` : '⏳ Checking...'}
                            </span>
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 500, color: ui.textSub, lineHeight: 1.5 }}>
                            Normal provincial operations across {shortRegName}. No active provincial weather, grid, or infrastructure alerts.
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                            <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                              ✅ Official Portal Monitoring
                            </span>
                            <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                              {isCaProv ? '📍 Regional' : `🌐 ${shortRegName} National`}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${ui.border}` }}>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                              🏛️ Routine Baseline Active
                            </span>
                            <button
                              onClick={() => {
                                setModalCountryFilter(entry.region.regionCode)
                                setModalOpen(true)
                              }}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 11px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, fontSize: '12px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                            >
                              <span>{isCaProv ? 'Province Brief' : 'Country Brief'}</span>
                              <span>↗</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
            </div>
          ) : (
            // UNIFIED 2-COLUMN STREAM: PROVINCIAL/REGIONAL FEED + FEDERAL/NATIONAL FEED (ZERO EMPTY BOXES)
            (() => {
              const regionNameShort = selectedRegion.name.split(',')[0].trim()
              const isProv = selectedRegion.regionCode.startsWith('CA-')
              const regionPool = [...filteredIncidents, ...(liveByRegion[selectedRegion.regionCode] || [])].filter(isSiteObjectiveRelevant)
              const part = partitionRegionTelemetry(selectedRegion, regionPool)

              const cards = [
                {
                  key: 'regional_stream',
                  scopeBadge: isProv ? `${regionNameShort.toUpperCase()} PROVINCIAL & REGIONAL` : `${regionNameShort.toUpperCase()} NATIONAL & REGIONAL`,
                  title: isProv
                    ? `🏛️ ${regionNameShort} Provincial, Weather & Infrastructure Feed`
                    : `🌐 ${regionNameShort} Regional Infrastructure & Hazard Feed`,
                  score: part.regionalCardScore,
                  items: part.regionalItems,
                  fallbackTitle: `${regionNameShort} Official Emergency & Infrastructure Portal — Routine Monitoring Active`,
                  fallbackSource: countryGuidance.portalLabel,
                  fallbackUrl: countryGuidance.portalUrl,
                },
                {
                  key: 'federal_stream',
                  scopeBadge: isProv ? 'CANADA FEDERAL AGENCIES' : '🛡️ NATIONAL & GLOBAL CYBER / HAZARD AGENCIES',
                  title: isProv
                    ? '🛡️ Federal Advisories (CCCS Cyber, Public Safety, Health Canada / CFIA & Transport)'
                    : `🛡️ Official Cyber, Security & Hazard Advisories (${regionNameShort})`,
                  score: part.federalCardScore,
                  items: part.federalItems,
                  fallbackTitle: 'National Cybersecurity & Public Safety Telemetry — Routine Baseline Active',
                  fallbackSource: isProv ? 'Government of Canada (canada.ca)' : countryGuidance.portalLabel,
                  fallbackUrl: isProv ? 'https://canada.ca' : countryGuidance.portalUrl,
                },
              ]

              return (
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '16px' }}>
                  {cards.map((card) => {
                    const st = getCategoryStatusStyle(card.score)
                    return (
                      <div
                        key={`min-cat-${card.key}`}
                        style={{
                          background: ui.innerBg,
                          borderTop: `1px solid ${ui.border}`,
                          borderRight: `1px solid ${ui.border}`,
                          borderBottom: `1px solid ${ui.border}`,
                          borderLeft: `5px solid ${st.border}`,
                          borderRadius: '10px',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', borderBottom: `1px solid ${ui.border}`, paddingBottom: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: ui.textMuted, letterSpacing: '0.05em' }}>
                              {card.scopeBadge}
                            </span>
                            <span style={{ padding: '2px 8px', borderRadius: '5px', background: st.pillBg, border: `1px solid ${st.pillBorder}`, color: '#1e293b', fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                              {st.label} • {card.score}/100
                            </span>
                          </div>
                          <div style={{ fontSize: '16px', fontWeight: 700, color: ui.textMain, lineHeight: 1.35 }}>
                            {card.title} ({card.items.length})
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 500, color: ui.textSub, lineHeight: 1.4 }}>
                            {card.key === 'federal_stream'
                              ? (isProv
                                  ? 'National cyber software patch bulletins & federal safety alerts across Canada (0–30 = routine vendor updates; everyday services normal).'
                                  : `National cyber & emergency agency advisories for ${regionNameShort} (0–30 = routine monitoring).`)
                              : `Local power grid, severe weather warnings, telecom & transit reports specific to ${regionNameShort}.`}
                          </div>
                        </div>

                        {card.items.length > 0 ? (
                          card.items.slice(0, 6).map((adv) => {
                            const itemSev = getAdvisorySeverityScore(adv)
                            const itemSt = getCategoryStatusStyle(itemSev)
                            return (
                              <div
                                key={`min-item-${adv.id}`}
                                style={{
                                  padding: '15px 16px',
                                  background: itemSev >= 61 ? ui.advisoryCardBg : ui.cardBg,
                                  borderTop: `1px solid ${ui.border}`,
                                  borderRight: `1px solid ${ui.border}`,
                                  borderBottom: `1px solid ${ui.border}`,
                                  borderLeft: `4px solid ${itemSt.border}`,
                                  borderRadius: '8px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '10px',
                                }}
                              >
                                {(() => {
                                  const itemLife = getAdvisoryLifecycleBadge(adv.createdAt)
                                  return (
                                    <>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                          <span style={{ padding: '2.5px 9px', borderRadius: '5px', background: itemLife.bg, border: `1px solid ${itemLife.border}`, color: '#0f172a', fontSize: '12px', fontWeight: 700, letterSpacing: '0.02em' }}>
                                            {itemLife.text}
                                          </span>
                                          {itemSev > 30 && (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2.5px 9px', borderRadius: '5px', background: itemSt.pillBg, border: `1px solid ${itemSt.pillBorder}`, color: '#1e293b', fontSize: '12px', fontWeight: 700, letterSpacing: '0.03em' }}>
                                              <span>{itemSev > 60 ? '⚠' : '●'} {itemSt.label.toUpperCase()}</span>
                                              <span>• {itemSev}/100</span>
                                            </span>
                                          )}
                                        </div>
                                        <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                                          🕒 Verified {lastOfflineSync || formatFeedTimestamp(adv.createdAt) || 'Live'}
                                        </span>
                                      </div>

                                      <div style={{ fontSize: '16px', fontWeight: 600, color: ui.textMain, lineHeight: 1.55, wordBreak: 'normal', overflowWrap: 'break-word' }}>
                                        {plainEnglishHeadline(adv.title)}
                                      </div>

                                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                                        <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                          {adv.isOfficialGov ? '✅ Official Agency Confirmed' : '📡 Media Report • Monitoring'}
                                        </span>
                                        <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                          {card.key === 'federal_stream'
                                            ? (isProv ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><CanadaFlagIcon width={15} height={10} /><span>National / Federal</span></span> : `🌐 ${regionNameShort} National`)
                                            : '📍 Regional'}
                                        </span>
                                      </div>

                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingTop: '8px', borderTop: `1px solid ${ui.border}` }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                          <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                            {(adv.isOfficialGov ? '🏛️ ' : '📰 ') + adv.sourceFeed}
                                          </span>
                                          {formatFeedTimestamp(adv.createdAt) && (
                                            <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                                              Published {formatFeedTimestamp(adv.createdAt)}
                                            </span>
                                          )}
                                        </div>
                                        {adv.externalUrl && (
                                          <a href={/^https?:\/\//i.test(adv.externalUrl) ? adv.externalUrl : countryGuidance.portalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 12px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, fontSize: '14px', fontWeight: 700, color: ui.textMain, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                                            <span>Read Notice</span><span>↗</span>
                                          </a>
                                        )}
                                      </div>
                                    </>
                                  )
                                })()}
                              </div>
                            )
                          })
                        ) : (
                          <div style={{ padding: '16px 18px', background: ui.cardBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: '4px solid #10b981', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '6px', background: '#a7f3d0', border: '1px solid #10b981', color: '#1e293b', fontSize: '12px', fontWeight: 700 }}>
                                ● NORMAL • {card.score}/100
                              </span>
                              <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                                {lastOfflineSync ? `🕒 Checked ${lastOfflineSync}` : '⏳ Checking...'}
                              </span>
                            </div>
                            <div>
                              <span style={{ padding: '2.5px 9px', borderRadius: '5px', background: '#dcfce7', border: '1px solid #22c55e', color: '#0f172a', fontSize: '12px', fontWeight: 700 }}>
                                🟢 NORMAL BASELINE
                              </span>
                            </div>
                            <div style={{ fontSize: '16px', fontWeight: 600, color: ui.textMain, lineHeight: 1.55, wordBreak: 'normal', overflowWrap: 'break-word' }}>
                              {card.fallbackTitle}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                              <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                ✅ Official Portal Monitoring
                              </span>
                              <span style={{ padding: '3px 9px', borderRadius: '5px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                {card.key === 'federal_stream' ? (isProv ? '🇨🇦 National / Federal' : `🌐 ${regionNameShort} National`) : '📍 Regional'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${ui.border}` }}>
                              <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                🏛️ {card.fallbackSource}
                              </span>
                              <a href={card.fallbackUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 12px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, fontSize: '14px', fontWeight: 700, color: ui.textMain, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                                <span>Open Portal</span><span>↗</span>
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })()
          )}

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${ui.border}` }}>
            <a
              href={countryGuidance.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: ui.tileBg,
                border: `1px solid ${ui.borderStrong}`,
                color: ui.textMain,
                fontSize: '14px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                {selectedRegion.regionCode.startsWith('CA-') ? <CanadaFlagIcon width={18} height={12} /> : <CountryFlagIcon code={selectedRegion.regionCode} width={18} height={12} />}
                <span>{countryGuidance.portalLabel}</span>
              </span>
              <span style={{ flexShrink: 0 }}>↗</span>
            </a>
            <a
              href={countryGuidance.secondaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: ui.tileBg,
                border: `1px solid ${ui.borderStrong}`,
                color: ui.textMain,
                fontSize: '14px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <span>{countryGuidance.secondaryLabel}</span>
              <span style={{ flexShrink: 0 }}>↗</span>
            </a>
          </div>

          <div style={{ background: ui.innerBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: '3px solid #38bdf8', borderRadius: '6px', padding: '10px 12px', fontSize: '16px', color: ui.textMuted, lineHeight: 1.55 }}>
            <strong style={{ color: ui.textBody }}>Official Source Disclaimer:</strong> Alerts and advisories shown above are aggregated from official government ministries, national cybersecurity centres, meteorological agencies, and verified public news wires and GDELT telemetry without editorial alteration. Always verify local emergency orders on the linked official government portal.
          </div>
        </div>
      </section>

      <section id="index-guide" style={{ maxWidth: '1140px', margin: '0 auto', padding: isMobile ? '14px 12px 0 12px' : '20px 20px 0 20px', scrollMarginTop: '72px' }}>
        <div style={{ background: isLight ? '#e2e8f0' : ui.cardBg, border: `1px solid ${ui.borderStrong}`, borderRadius: '10px', padding: '18px 20px', boxShadow: ui.cardShadow }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: ui.textMain, fontFamily: 'inherit' }}>
              What Does Regional Infrastructure Status Mean?
            </h2>
            <span style={{ fontSize: '12px', fontWeight: 700, color: ui.textMuted, letterSpacing: '0.06em' }}>STATUS SCALE GUIDE</span>
          </div>
          <p style={{ fontSize: '16px', color: ui.textSub, margin: '0 0 12px 0', lineHeight: 1.55 }}>
            Measures how likely cyberattacks, internet drops, or utility issues are to impact everyday services (internet, banking, transit, power) across your selected province, state, or country.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
            {[
              { range: '0–30 • Low Risk', color: '#10b981', pillBg: '#a7f3d0', pillBorder: '#10b981', desc: 'Normal daily operations; no widespread disruptions.' },
              { range: '31–60 • Moderate', color: '#eab308', pillBg: '#fde68a', pillBorder: '#eab308', desc: 'Routine monitoring or minor localized alerts; services normal.' },
              { range: '61–80 • Elevated', color: '#f97316', pillBg: '#fed7aa', pillBorder: '#f97316', desc: 'Active regional outages, cyber incidents, or supply delays.' },
              { range: '81–100 • High Alert', color: '#ef4444', pillBg: '#fecaca', pillBorder: '#ef4444', desc: 'Major disruption or government emergency declaration.' },
            ].map((tier) => (
              <div key={tier.range} style={{ background: isLight ? '#f1f5f9' : ui.innerBg, borderTop: `1px solid ${ui.borderStrong}`, borderRight: `1px solid ${ui.borderStrong}`, borderBottom: `1px solid ${ui.borderStrong}`, borderLeft: `4px solid ${tier.color}`, borderRadius: '7px', padding: '10px 12px' }}>
                <div style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '6px', background: tier.pillBg, border: `1px solid ${tier.pillBorder}`, fontSize: '14px', fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>{tier.range}</div>
                <p style={{ fontSize: '16px', color: ui.textSub, margin: 0, lineHeight: 1.45 }}>{tier.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '10px', padding: '12px 14px', borderRadius: '7px', background: isLight ? '#f1f5f9' : ui.innerBg, border: `1px solid ${ui.borderStrong}`, fontSize: '14px', color: ui.textSub, lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div>
              <strong style={{ color: ui.textMain }}>How Scores Are Calculated:</strong> Each region and sector (<strong style={{ color: ui.textMain }}>Telecom / Cyber Attack</strong>, <strong style={{ color: ui.textMain }}>Supply Chain</strong>, <strong style={{ color: ui.textMain }}>Power / Water / Weather</strong>, <strong style={{ color: ui.textMain }}>Healthcare</strong>) is scored live from <strong style={{ color: ui.textMain }}>0 to 100</strong> by combining baseline telemetry with active official federal, provincial, and national advisories. If any sector enters <strong style={{ color: isLight ? '#92400e' : '#fef08a' }}>Advisory (31–60)</strong> or <strong style={{ color: isLight ? '#b91c1c' : '#fecaca' }}>Elevated/High Alert (61–100)</strong>, the overall region score automatically elevates to match the highest active sector risk.
            </div>
            <div style={{ borderTop: `1px dashed ${ui.border}`, paddingTop: '10px', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(250px, 1fr))', gap: '10px' }}>
              <div style={{ background: ui.cardBg, border: `1px solid ${ui.border}`, borderRadius: '7px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: ui.textMain }}>🕒 Card Age &amp; Recency Pills</div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', color: ui.textSub, lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <li><strong style={{ color: ui.textMain }}>🔴 JUST REPORTED (&lt;1h) &amp; 🟠 TODAY (&lt;24h):</strong> Shows publication freshness, not danger level.</li>
                  <li><strong style={{ color: ui.textMain }}>🟡 1–3d ago &amp; 🔵 4–7d ago:</strong> Tracks ongoing active multi-day advisories.</li>
                </ul>
              </div>
              <div style={{ background: ui.cardBg, border: `1px solid ${ui.border}`, borderRadius: '7px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: ui.textMain }}>🏛️ Regional vs. Federal Feeds</div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', color: ui.textSub, lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <li><strong style={{ color: ui.textMain }}>Left Column (Provincial/Regional):</strong> Local power outages, severe weather, transit &amp; regional incidents.</li>
                  <li><strong style={{ color: ui.textMain }}>Right Column (Federal/National):</strong> National cyber &amp; safety bulletins (0–30 = routine IT vendor patches).</li>
                </ul>
              </div>
              <div style={{ background: ui.cardBg, border: `1px solid ${ui.border}`, borderRadius: '7px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: ui.textMain }}>⏳ Auto-Expiry &amp; Freshness</div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', color: ui.textSub, lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <li><strong style={{ color: ui.textMain }}>72-Hour Media Window:</strong> Verified news wire reports expire automatically after 3 days.</li>
                  <li><strong style={{ color: ui.textMain }}>7-Day Official Agency Window:</strong> Government &amp; CERT advisories expire after 7 days.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" style={{ maxWidth: '1140px', margin: '0 auto', padding: isMobile ? '28px 12px' : '44px 20px', lineHeight: 1.7 }}>
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 36px auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '6px' }}>
            <svg width="34" height="34" viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
              <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
              <g>
                <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="22.5" cy="10.5" r="2.2" fill="#ef4444" />
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="0 16 16"
                  to="360 16 16"
                  dur="5s"
                  repeatCount="indefinite"
                />
              </g>
              <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
            </svg>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0px', fontSize: '28px', fontWeight: 700, letterSpacing: '-0.03em', color: ui.textMain, lineHeight: 1 }}>
              <span>TrueNorth</span>
              <span style={{ fontSize: '28px', lineHeight: 1, margin: '0 1px' }} role="img" aria-label="Maple Leaf">&#x1F341;</span>
              <span style={{ color: ui.accentBlue }}>Radar</span>
            </span>
          </div>
          <h2 style={{ fontSize: '28px', fontWeight: 700, margin: '8px 0 12px 0', color: ui.textMain }}>Real-Time Cyber &amp; Infrastructure Awareness for Canadians</h2>
          <p style={{ fontSize: '16px', color: ui.textSub, margin: 0 }}>
            TrueNorthRadar translates complex cyberattacks, internet routing drops, and utility outages into plain-English regional briefings—helping Canadians see how digital events impact everyday life, power grids, banking, and supply chains.
          </p>
        </div>

        {/* 4 KEY BENEFITS CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px', marginBottom: '36px' }}>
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
              desc: 'View live telemetry streams from government cyber centres and global open-data feeds in one distraction-free dashboard.',
            },
          ].map((card) => (
            <div key={card.title} style={{ background: ui.cardBg, border: `1px solid ${ui.border}`, borderRadius: '10px', padding: '20px', boxShadow: ui.cardShadow }}>
              <div style={{ fontSize: '28px', marginBottom: '8px' }}>{card.icon}</div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px 0', color: ui.textMain }}>{card.title}</h3>
              <p style={{ fontSize: '16px', color: ui.textSub, margin: 0, lineHeight: 1.6 }}>{card.desc}</p>
            </div>
          ))}
        </div>

                {/* CITIZEN GUIDE & UPDATED VERIFIED REPUTABLE SOURCES */}
        <div id="preparedness" style={{ display: 'grid', gridTemplateColumns: (!globalOverview && selectedRegion.regionCode.startsWith('CA-')) ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr', gap: '20px' }}>
          {!globalOverview && selectedRegion.regionCode.startsWith('CA-') && (
          <div style={{ background: ui.cardBg, border: `1px solid ${ui.border}`, borderRadius: '10px', padding: '24px', boxShadow: ui.cardShadow, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px', height: '100%', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 700, color: ui.accentBlue, margin: 0 }}>🛡️ Interactive Citizen Readiness Checklist</h2>
              <span style={{ fontSize: '16px', fontWeight: 700, padding: '3px 9px', borderRadius: '12px', background: checkedIds.length === READINESS_ITEMS.length ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.15)', color: isLight ? '#000000' : (checkedIds.length === READINESS_ITEMS.length ? '#34d399' : '#38bdf8') }}>
                {checkedIds.length}/{READINESS_ITEMS.length} Ready ({Math.round((checkedIds.length / READINESS_ITEMS.length) * 100)}%)
              </span>
            </div>

            <div style={{ width: '100%', height: '6px', background: ui.innerBg, borderRadius: '4px', overflow: 'hidden', border: `1px solid ${ui.border}` }}>
              <div style={{ width: `${(checkedIds.length / READINESS_ITEMS.length) * 100}%`, height: '100%', background: checkedIds.length === READINESS_ITEMS.length ? '#10b981' : '#38bdf8', transition: 'width 0.25s ease' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, gap: '8px' }}>
              {READINESS_ITEMS.map((item) => {
                const isChecked = checkedIds.includes(item.id)
                return (
                  <label
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '7px',
                      background: isChecked ? 'rgba(16, 185, 129, 0.08)' : ui.innerBg,
                      border: isChecked ? '1px solid rgba(16, 185, 129, 0.35)' : `1px solid ${ui.border}`,
                      cursor: 'pointer',
                      fontSize: '16px',
                      color: isChecked ? ui.textMuted : ui.textMain,
                      lineHeight: 1.5,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleChecklistItem(item.id)}
                      style={{ marginTop: '3px', width: '16px', height: '16px', accentColor: '#10b981', cursor: 'pointer', flexShrink: 0 }}
                    />
                    <span style={{ textDecoration: isChecked ? 'line-through' : 'none' }}>{item.label}</span>
                  </label>
                )
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px', borderTop: `1px solid ${ui.border}` }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {PROVINCIAL_GUIDES[selectedRegion.regionCode] && (
                  <a
                    href={PROVINCIAL_GUIDES[selectedRegion.regionCode].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      padding: '9px 10px',
                      borderRadius: '8px',
                      background: ui.tileBg,
                      border: `1px solid ${ui.borderStrong}`,
                      color: ui.textMain,
                      fontSize: isMobile ? '12px' : '13.5px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {`📋 ${PROVINCIAL_GUIDES[selectedRegion.regionCode].label.replace(' Preparedness', '')}`}
                    </span>
                    <span style={{ flexShrink: 0 }}>↗</span>
                  </a>
                )}
                <a
                  href={countryGuidance.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                    padding: '9px 10px',
                    borderRadius: '8px',
                    background: ui.tileBg,
                    border: `1px solid ${ui.borderStrong}`,
                    color: ui.textMain,
                    fontSize: isMobile ? '12px' : '13.5px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {countryGuidance.portalLabel.replace(' Official Portal', '')}
                  </span>
                  <span style={{ flexShrink: 0 }}>↗</span>
                </a>
              </div>
              {checkedIds.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    onClick={resetChecklist}
                    style={{ background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, color: ui.textMain, borderRadius: '6px', padding: '4px 10px', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Reset Checklist
                  </button>
                </div>
              )}
            </div>
          </div>
          )}

          <div id="sources" style={{ background: ui.cardBg, border: `1px solid ${ui.border}`, borderRadius: '10px', padding: '24px', boxShadow: ui.cardShadow, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 700, color: ui.accentBlue, margin: '0 0 12px 0' }}>📊 Verified Reputable Sources</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[
                  {
                    title: '🇨🇦 Canadian Centre for Cyber Security (CCCS) & Public Safety Canada',
                    desc: 'Official federal cybersecurity advisories, active vulnerability warnings, and national public safety notices. Link opens the official Government of Canada cyber alerts portal.',
                    linkText: 'Open CCCS Cyber Alerts ↗',
                    url: 'https://www.' + 'cyber.gc.ca' + '/en/alerts-advisories',
                  },
                  {
                    title: '🌦️ Environment & Climate Change Canada (ECCC)',
                    desc: 'Live provincial and territorial severe weather alerts, storm warnings, and grid-impacting weather watches across all 13 regions. Link opens official ECCC weather alerts.',
                    linkText: 'Open Environment Canada Alerts ↗',
                    url: 'https://weather.gc.ca',
                  },
                  {
                    title: '🏥 Health Canada, CFIA & Transport Canada',
                    desc: 'National public health advisories, food and medical recalls, supply chain disruptions, and travel notices. Link opens official Government of Canada recalls and safety portal.',
                    linkText: 'Open Recalls & Safety Alerts ↗',
                    url: 'https://' + 'recalls-rappels.canada.ca' + '/en',
                  },
                  {
                    title: '🏛️ Provincial & Territorial Emergency Newsrooms (All 13)',
                    desc: 'Direct provincial releases from Ontario Newsroom, BC Gov News, Alberta Emergency Alert, Gouvernement du Québec, and emergency agencies nationwide. Link opens Get Prepared Canada.',
                    linkText: 'Open Get Prepared Canada ↗',
                    url: 'https://getprepared.gc.ca',
                  },
                  {
                    title: '🛡️ International National CERTs & Ministries (12 Economies)',
                    desc: 'Official national cyber and infrastructure feeds when viewing global regions: CISA (U.S.), NCSC (U.K.), BSI (Germany), JPCERT/CC (Japan), ACSC (Australia), NCSC (NZ), CSIRT Italia, CERT-FR, CERT.br, KrCERT/CC, PIB India, and Gov.cn. Link opens CISA Advisories.',
                    linkText: 'Open CISA Advisories ↗',
                    url: 'https://www.' + 'cisa.gov' + '/news-events/cybersecurity-advisories',
                  },
                  {
                    title: '🌐 Global Public Broadcasters & GDELT Open Telemetry',
                    desc: 'Verified regional infrastructure reporting from BBC U.K., NPR U.S., DW Germany, NHK World, ABC Australia, RNZ New Zealand, and GDELT global event monitoring. Link opens GDELT Project.',
                    linkText: 'Open GDELT Telemetry ↗',
                    url: 'https://gdeltproject.org',
                  },
                ].map((src) => (
                  <div
                    key={src.title}
                    style={{
                      padding: '11px 13px',
                      borderRadius: '8px',
                      background: ui.innerBg,
                      border: `1px solid ${ui.border}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                    }}
                  >
                    <div style={{ fontSize: '16px', fontWeight: 700, color: ui.textMain }}>{src.title}</div>
                    <p style={{ margin: 0, fontSize: '14px', color: ui.textSub, lineHeight: 1.5 }}>{src.desc}</p>
                    <div>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          marginTop: '2px',
                          padding: '4px 10px',
                          borderRadius: '5px',
                          background: ui.tileBg,
                          border: `1px solid ${ui.borderStrong}`,
                          color: ui.textMain,
                          fontSize: '12px',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        {src.linkText}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: ui.innerBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: '3px solid #38bdf8', borderRadius: '6px', padding: '10px 12px', fontSize: '16px', color: ui.textMuted, lineHeight: 1.55 }}>
              <strong style={{ color: ui.textBody }}>Direct-From-Ministry Verification:</strong> Official government advisories are pulled directly from published government and ministry feeds for situational awareness only. TrueNorthRadar is independent and not affiliated with any government agency.
            </div>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: '1140px', margin: '0 auto', padding: isMobile ? '14px 12px 24px 12px' : '16px 20px 28px 20px' }}>
        <div
          role="note"
          aria-label="Independent Platform Disclosure"
          style={{
            background: isLight ? '#e2e8f0' : ui.cardBg,
            border: `1px solid ${ui.borderStrong}`,
            borderRadius: '10px',
            padding: '14px 18px',
            boxShadow: ui.cardShadow,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ padding: '2px 8px', borderRadius: '5px', background: isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.16)', border: `1px solid ${isLight ? '#7dd3fc' : 'rgba(56, 189, 248, 0.4)'}`, color: isLight ? '#0369a1' : '#7dd3fc', fontWeight: 700, fontSize: '12px', letterSpacing: '0.03em' }}>
              🛡️ INDEPENDENT OPEN-DATA INITIATIVE
            </span>
            <a
              href="#index-guide"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('index-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              style={{ color: isLight ? '#0369a1' : '#7dd3fc', fontSize: '14px', fontWeight: 700, textDecoration: 'underline', whiteSpace: 'nowrap' }}
            >
              Scoring Methodology &amp; Data Sources ↑
            </a>
          </div>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '14px', color: ui.textSub, lineHeight: 1.5 }}>
            <li>
              <strong style={{ color: ui.textMain }}>Non-Government Affiliation:</strong> Community-built open-data dashboard created independently by Kapil Mehta — <strong style={{ color: ui.textMain }}>not affiliated with or endorsed by the Government of Canada</strong> or any ministry.
            </li>
            <li>
              <strong style={{ color: ui.textMain }}>Public Feed Aggregation:</strong> Pulls live headlines directly from official federal/provincial RSS feeds and verified news wires without editorial alteration.
            </li>
          </ul>
        </div>
      </section>
      <footer style={{ borderTop: `1px solid ${ui.border}`, background: ui.cardBg, padding: '20px', textAlign: 'center', fontSize: '16px', color: ui.textMuted }}>
        TrueNorthRadar — Real-Time Cyber, Outage &amp; Infrastructure Radar • Created by Kapil Mehta
      </footer>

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
            background: ui.cardGlass,
            border: '1px solid #38bdf8',
            color: ui.textMain,
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <span style={{ color: ui.accentBlue, fontSize: '16px', lineHeight: 1 }}>↑</span>
          <span>Top</span>
        </button>
      )}

      {modalOpen && (() => {
        const allSummaries = [...canadaProvinceSummaries, ...globalCountrySummaries]
        const modalPoolList = canadaOverview ? canadaProvinceSummaries : globalCountrySummaries
        const modalTargetSummary = modalCountryFilter !== 'ALL'
          ? allSummaries.find((g) => g.region.regionCode === modalCountryFilter)
          : null
        const modalRegion = modalTargetSummary ? modalTargetSummary.region : selectedRegion
        const modalLivePart = partitionRegionTelemetry(modalRegion, [ ...(liveByRegion[modalRegion.regionCode] || []), ...(modalRegion.regionCode === selectedRegion.regionCode ? liveRegionalItems : []), ...(modalTargetSummary ? modalTargetSummary.allItems : filteredIncidents) ])
        const modalScore = modalTargetSummary ? modalTargetSummary.score : modalLivePart.overallScore
        const modalRisk = getRiskDetails(modalScore)
        const modalSectors = modalTargetSummary ? modalTargetSummary.sectors : modalLivePart.sectors
        const modalGuidance = getCountryGuidance(modalRegion.regionCode, modalRegion.name)
        const isAllGlobalModal = (globalOverview || canadaOverview) && modalCountryFilter === 'ALL'

        return (
          <div role="dialog" aria-modal="true" aria-labelledby="tnr-briefing-modal-title" onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: isMobile ? '10px' : '16px', boxSizing: 'border-box' }}>
            <div className="tnr-modal-dialog" style={{ background: ui.cardBg, border: `1px solid ${ui.borderStrong}`, borderRadius: '12px', width: '100%', maxWidth: '680px', maxHeight: isMobile ? '90vh' : '88vh', overflowY: 'auto', overflowX: 'hidden', padding: isMobile ? '14px' : '22px', display: 'flex', flexDirection: 'column', gap: '12px', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: `1px solid ${ui.border}`, paddingBottom: '12px', gap: '12px' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: ui.textMuted, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    {isAllGlobalModal ? 'GLOBAL MULTI-COUNTRY SITUATION BRIEFING' : 'REGIONAL SITUATION & MINISTRY GUIDANCE'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <h2 id="tnr-briefing-modal-title" style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: ui.textMain, display: 'inline-flex', alignItems: 'center', gap: '8px', lineHeight: 1.25 }}>
                      {isAllGlobalModal ? (
                        <span>🌐 Global Priority Briefing (12 Economies)</span>
                      ) : (
                        <>
                          <RegionFlagBadge code={modalRegion.regionCode} width={22} height={14} />
                          <span>{modalRegion.name}</span>
                        </>
                      )}
                    </h2>
                    <span style={{ padding: '4px 10px', borderRadius: '6px', background: modalRisk.color, color: isLight ? '#1e293b' : '#090d16', fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {modalRisk.level} • {modalScore}/100
                    </span>
                  </div>
                </div>
                <button ref={modalCloseBtnRef} type="button" onClick={() => setModalOpen(false)} aria-label="Close Briefing Modal" style={{ background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, borderRadius: '8px', color: ui.textMain, width: '34px', height: '34px', fontSize: '16px', fontWeight: 700, cursor: 'pointer', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
              </div>

              {/* Interactive Region / Province / Country Selector inside Modal */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px', background: ui.innerBg, border: `1px solid ${ui.border}`, borderRadius: '10px' }}>
                <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: ui.textMuted, letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>📍 SWITCH PROVINCE OR COUNTRY</span>
                  <select
                    aria-label="Select Region inside Briefing Modal"
                    value={modalCountryFilter}
                    onChange={(e) => {
                      const val = e.target.value
                      setModalCountryFilter(val)
                      if (val === 'ALL') {
                        if (!globalOverview && !canadaOverview) {
                          setCanadaOverview(true)
                        }
                      } else {
                        const found = regions.find((r) => r.regionCode === val)
                        if (found) {
                          setAutoDetected(false)
                          setGlobalOverview(false)
                          setCanadaOverview(false)
                          setSelectedRegion(found)
                          const nextScope = found.regionCode.startsWith('CA-') ? 'Canada' : 'Global'
                          setViewScope(nextScope)
                          setZoomLevel(1)
                          setPanOffset({ x: 0, y: 0 })
                          if (nextScope === 'Canada') {
                            setGlobeYaw(85)
                            setGlobePitch(-45)
                          } else {
                            setGlobeYaw(10)
                            setGlobePitch(-18)
                          }
                        }
                      }
                    }}
                    style={{ background: ui.cardBg, color: ui.textMain, border: `1px solid ${ui.borderStrong}`, borderRadius: '7px', padding: '7px 10px', fontSize: '16px', fontWeight: 700, cursor: 'pointer', outline: 'none', flex: 1, width: '100%' }}
                  >
                    <option value="ALL">{globalOverview ? '🌐 Global Overview (All 12 Countries)' : '🍁 Canadian Provinces Overview (All 13)'}</option>
                    <optgroup label="🇨🇦 Canadian Provinces & Territories">
                      {regions.filter((r) => r.regionCode.startsWith('CA-')).map((r) => (
                        <option key={`m-sel-ca-${r.regionCode}`} value={r.regionCode}>{r.name.replace(', Canada', '')}</option>
                      ))}
                    </optgroup>
                    <optgroup label="🌍 Global Economies">
                      {regions.filter((r) => !r.regionCode.startsWith('CA-')).map((r) => (
                        <option key={`m-sel-gl-${r.regionCode}`} value={r.regionCode}>{r.name}</option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* Symmetrical 2-Column Overview Switcher */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <button
                    onClick={() => {
                      setCanadaOverview(true)
                      setGlobalOverview(false)
                      setModalCountryFilter('ALL')
                    }}
                    style={{
                      padding: '7px 8px',
                      borderRadius: '6px',
                      border: `1px solid ${(canadaOverview && modalCountryFilter === 'ALL') ? ui.btnActiveBg : ui.borderStrong}`,
                      background: (canadaOverview && modalCountryFilter === 'ALL') ? ui.btnActiveBg : ui.tileBg,
                      color: (canadaOverview && modalCountryFilter === 'ALL') ? (isLight ? '#000000' : '#ffffff') : ui.textMain,
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'center',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    🍁 Provinces (13)
                  </button>
                  <button
                    onClick={() => {
                      setGlobalOverview(true)
                      setCanadaOverview(false)
                      setModalCountryFilter('ALL')
                    }}
                    style={{
                      padding: '7px 8px',
                      borderRadius: '6px',
                      border: `1px solid ${(globalOverview && modalCountryFilter === 'ALL') ? ui.btnActiveBg : ui.borderStrong}`,
                      background: (globalOverview && modalCountryFilter === 'ALL') ? ui.btnActiveBg : ui.tileBg,
                      color: (globalOverview && modalCountryFilter === 'ALL') ? (isLight ? '#000000' : '#ffffff') : ui.textMain,
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'center',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    🌐 Countries (12)
                  </button>
                </div>

                {/* Symmetrical 4-Column Quick Flag Grid (2 even rows of 4) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  {['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'US', 'GB', 'DE', 'AU'].map((qCode) => {
                    const qReg = regions.find((r) => r.regionCode === qCode)
                    if (!qReg) return null
                    const isAct = modalCountryFilter === qCode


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
    cardGlass: isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(7, 11, 20, 0.96)',
    innerBg: isLight ? '#f8fafc' : '#04070d',
    innerGlass: isLight ? '#f1f5f9' : 'rgba(4, 7, 13, 0.72)',
    tileBg: isLight ? '#e2e8f0' : '#0d1424',
    activeTileBg: isLight ? '#cbd5e1' : '#131d33',
    btnActiveBg: isLight ? '#cbd5e1' : '#0284c7',
    border: isLight ? '#94a3b8' : '#1e293b',
    borderStrong: isLight ? '#64748b' : '#334155',
    textMain: isLight ? '#0f172a' : '#f1f5f9',
    textBody: isLight ? '#1e293b' : '#e2e8f0',
    textSub: isLight ? '#334155' : '#cbd5e1',
    textMuted: isLight ? '#475569' : '#94a3b8',
    accentBlue: isLight ? '#273449' : '#7dd3fc',
    accentGreen: isLight ? '#273449' : '#6ee7b7',
    accentGold: isLight ? '#273449' : '#fde047',
    accentGoldText: isLight ? '#1e293b' : '#fde047',
    accentRed: isLight ? '#273449' : '#fca5a5',
    advisoryCardBg: isLight ? '#ffffff' : 'rgba(234, 179, 8, 0.12)',
    cardShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.12)' : 'none',
    tickerBg: isLight ? '#cbd5e1' : '#04060c',
    mobileStripBg: isLight ? '#cbd5e1' : '#0b1120',
  }
  return (
                      <button
                        key={`m-quick-${qCode}`}
                        onClick={() => {
                          setGlobalOverview(false)
                          setCanadaOverview(false)
                          setSelectedRegion(qReg)
                          setModalCountryFilter(qCode)
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                          padding: '6px 6px',
                          borderRadius: '6px',
                          border: `1px solid ${isAct ? ui.btnActiveBg : ui.borderStrong}`,
                          background: isAct ? ui.btnActiveBg : ui.tileBg,
                          color: isAct ? (isLight ? '#000000' : '#ffffff') : ui.textMain,
                          fontSize: '14px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <RegionFlagBadge code={qCode} width={16} height={10} />
                        <span>{qCode.replace('CA-', '')}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Section A: Situation Overview & Color-Coded Sector Status */}
              <div style={{ background: ui.innerBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: `4px solid ${modalRisk.color}`, borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '16px', fontWeight: 700, color: ui.accentBlue, marginBottom: '6px' }}>1. REGIONAL OVERVIEW &amp; SECTOR STATUS</div>
                <p style={{ fontSize: '16px', lineHeight: 1.6, color: ui.textBody, margin: '0 0 10px 0' }}>
                  {isAllGlobalModal
                    ? 'Showing the #1 highest-priority live advisory from each monitored global economy, ranked by current infrastructure risk score.'
                    : modalRegion.briefingSummary}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '8px', fontSize: '16px' }}>
                  {[
                    { l: 'Telecom / Cyber Attack', v: modalSectors.telecom, sc: modalSectors.telecomScore },
                    { l: 'Supply Chain', v: modalSectors.supplyChain, sc: modalSectors.supplyChainScore },
                    { l: 'Power / Water / Weather', v: modalSectors.powerWater, sc: modalSectors.powerWaterScore },
                    { l: 'Healthcare', v: modalSectors.healthcare, sc: modalSectors.healthcareScore },
                  ].map((sRow) => (
                    <div key={sRow.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', padding: '7px 10px', borderRadius: '6px', background: ui.cardBg, border: `1px solid ${statusColor(sRow.v)}55` }}>
                      <span style={{ fontWeight: 600, color: ui.textBody }}>{sRow.l}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <strong style={{ color: statusColor(sRow.v), textTransform: 'uppercase', fontSize: '16px' }}>{sRow.v}</strong>
                        <span style={{ padding: '2px 6px', borderRadius: '4px', background: ui.innerBg, color: statusColor(sRow.v), fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap' }}>{sRow.sc}/100</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section B: Active Official Ministry Advisories Grouped by Category */}
              <div style={{ background: ui.innerBg, border: `1px solid ${ui.border}`, borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '16px', fontWeight: 700, color: ui.accentRed, marginBottom: '10px' }}>
                  {isAllGlobalModal ? '2. TOP PRIORITY ADVISORY BY REGION' : `2. ACTIVE ADVISORIES BY CATEGORY (${modalRegion.name.toUpperCase()})`}
                </div>
                {isAllGlobalModal ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {modalPoolList.map((g) => (
                      <div
                        key={`modal-all-${g.region.regionCode}`}
                        style={{
                          padding: '10px 12px',
                          background: g.topItem && isAdvisoryAlertItem(g.topItem) ? ui.advisoryCardBg : ui.cardBg,
                          borderTop: (g.topItem && isAdvisoryAlertItem(g.topItem) && !isLight) ? '1px solid rgba(234, 179, 8, 0.55)' : `1px solid ${ui.border}`,
                          borderRight: (g.topItem && isAdvisoryAlertItem(g.topItem) && !isLight) ? '1px solid rgba(234, 179, 8, 0.55)' : `1px solid ${ui.border}`,
                          borderBottom: (g.topItem && isAdvisoryAlertItem(g.topItem) && !isLight) ? '1px solid rgba(234, 179, 8, 0.55)' : `1px solid ${ui.border}`,
                          borderLeft: `4px solid ${g.risk.color}`,
                          borderRadius: '7px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '16px', fontWeight: 700, color: ui.textMain }}>
                            <RegionFlagBadge code={g.region.regionCode} width={18} height={11} />
                            <span>{g.region.name}</span>
                          </span>
                          <span style={{ padding: '2px 7px', borderRadius: '4px', background: g.risk.color, color: isLight ? '#1e293b' : '#090d16', fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {g.risk.level} • {g.score}/100
                          </span>
                        </div>
                        <div style={{ fontSize: '16px', fontWeight: 600, color: ui.textSub, lineHeight: 1.45 }}>
                          {g.topItem ? plainEnglishHeadline(g.topItem.title) : (g.region.briefingSummary || 'Routine national infrastructure monitoring active.')}
                        </div>
                        {g.topItem?.externalUrl && (
                          <a href={g.topItem.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '7px', padding: '5px 10px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, fontSize: '14px', fontWeight: 700, color: ui.textMain, textDecoration: 'none' }}>
                            <span>Verify Official Source</span><span>↗</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (() => {
                  const rawModalPool = [
                    ...(liveByRegion[modalRegion.regionCode] || []),
                    ...(modalRegion.regionCode === selectedRegion.regionCode ? liveRegionalItems : []),
                    ...(modalTargetSummary ? modalTargetSummary.allItems : filteredIncidents),
                  ]
                  const poolItems = rawModalPool
                    .filter((x, idx, arr) => x.regionCode === modalRegion.regionCode && arr.findIndex((y) => plainEnglishHeadline(y.title) === plainEnglishHeadline(x.title)) === idx)
                    .sort((a, b) => (Number(isAdvisoryAlertItem(b)) - Number(isAdvisoryAlertItem(a))) || ((Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)))
                  const mNameShort = modalRegion.name.split(',')[0].trim()
                  const mIsProv = modalRegion.regionCode.startsWith('CA-')
                  const mPart = partitionRegionTelemetry(modalRegion, poolItems)

                  const rawGroups: Array<{ key: string; baseOrder: number; heading: string; items: IncidentItem[]; peakScore: number }> = [
                    {
                      key: 'regional_stream',
                      baseOrder: 1,
                      heading: mIsProv
                        ? `🏛️ ${mNameShort} Provincial, Weather & Infrastructure Feed`
                        : `🌐 ${mNameShort} Regional Infrastructure & Hazard Feed`,
                      items: mPart.regionalItems,
                      peakScore: mPart.regionalCardScore,
                    },
                    {
                      key: 'federal_stream',
                      baseOrder: 2,
                      heading: mIsProv
                        ? '🛡️ Canada Federal Advisories (CCCS Cyber, Public Safety, Health Canada / CFIA & Transport)'
                        : `🛡️ Official Cyber, Security & Hazard Advisories (${mNameShort})`,
                      items: mPart.federalItems,
                      peakScore: mPart.federalCardScore,
                    },
                  ]

                  const groups = [...rawGroups].sort((a, b) => {
                    const aEsc = a.peakScore >= 61 ? 1 : 0
                    const bEsc = b.peakScore >= 61 ? 1 : 0
                    if (aEsc !== bEsc) return bEsc - aEsc
                    return a.baseOrder - b.baseOrder
                  })

                  if (groups.length > 0) {
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {groups.map((grp) => (
                          <div key={grp.key} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: ui.textMain, paddingBottom: '4px', borderBottom: `1px solid ${ui.border}` }}>
                              <span>{grp.heading} ({grp.items.length})</span>
                              {grp.peakScore >= 61 && (
                                <span style={{ padding: '2px 8px', borderRadius: '5px', background: grp.peakScore > 80 ? '#fecaca' : '#fed7aa', border: `1px solid ${grp.peakScore > 80 ? '#f87171' : '#fb923c'}`, color: '#1e293b', fontSize: '12px', fontWeight: 700 }}>
                                  {grp.peakScore > 80 ? '🔴 PRIMARY HIGH-ALERT DRIVER' : '🟠 PRIMARY ELEVATED-RISK DRIVER'}
                                </span>
                              )}
                            </div>
                            {grp.items.length === 0 ? (
                              <div style={{ padding: '14px 16px', background: ui.cardBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: '4px solid #10b981', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '2.5px 9px', borderRadius: '5px', background: '#a7f3d0', border: '1px solid #10b981', color: '#1e293b', fontSize: '12px', fontWeight: 700 }}>
                                    ● NORMAL • {grp.peakScore}/100
                                  </span>
                                  <span style={{ padding: '2px 8px', borderRadius: '5px', background: '#dcfce7', border: '1px solid #22c55e', color: '#0f172a', fontSize: '12px', fontWeight: 700 }}>
                                    🟢 NORMAL BASELINE
                                  </span>
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 600, color: ui.textMain, lineHeight: 1.5 }}>
                                  {mNameShort} Official Emergency &amp; Infrastructure Portal — Routine Monitoring Active (no active provincial outages or severe weather alerts).
                                </div>
                              </div>
                            ) : grp.items.map((item) => {
                              const mSev = getAdvisorySeverityScore(item)
                              const mSt = getCategoryStatusStyle(mSev)
                              return (
                              <div key={`modal-inc-${item.id}`} style={{ padding: '15px 16px', background: mSev >= 61 ? ui.advisoryCardBg : ui.cardBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: `4px solid ${mSt.border}`, borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {(() => {
                                  const mLife = getAdvisoryLifecycleBadge(item.createdAt)
                                  return (
                                    <>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '2.5px 9px', borderRadius: '5px', background: mSt.pillBg, border: `1px solid ${mSt.pillBorder}`, color: '#1e293b', fontSize: '12px', fontWeight: 700, letterSpacing: '0.03em' }}>
                                          <span>{mSev > 60 ? '⚠' : '●'} {mSt.label.toUpperCase()}</span>
                                          <span>• {mSev}/100</span>
                                        </span>
                                        <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                                          🕒 Verified {lastOfflineSync || formatFeedTimestamp(item.createdAt) || 'Live'}
                                        </span>
                                      </div>
                                      <div>
                                        <span style={{ padding: '2px 8px', borderRadius: '5px', background: mLife.bg, border: `1px solid ${mLife.border}`, color: '#0f172a', fontSize: '12px', fontWeight: 700 }}>
                                          {mLife.text}
                                        </span>
                                      </div>
                                      <div style={{ fontSize: '16px', fontWeight: 600, color: ui.textMain, lineHeight: 1.5, wordBreak: 'normal', overflowWrap: 'break-word' }}>
                                        {plainEnglishHeadline(item.title)}
                                      </div>
                                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                                        <span style={{ padding: '2.5px 8px', borderRadius: '4px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                          {item.isOfficialGov ? '✅ Official Agency Confirmed' : '📡 Media Report • Monitoring'}
                                        </span>
                                        <span style={{ padding: '2.5px 8px', borderRadius: '4px', background: ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                          {grp.key === 'federal_stream' ? (mIsProv ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><CanadaFlagIcon width={15} height={10} /><span>National / Federal</span></span> : `🌐 ${mNameShort} National`) : '📍 Regional'}
                                        </span>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: `1px solid ${ui.border}` }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                          <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textSub }}>
                                            {(item.isOfficialGov ? '🏛️ ' : '📰 ') + item.sourceFeed}
                                          </span>
                                          {formatFeedTimestamp(item.createdAt) && (
                                            <span style={{ fontSize: '12px', fontWeight: 600, color: ui.textMuted }}>
                                              Published {formatFeedTimestamp(item.createdAt)}
                                            </span>
                                          )}
                                        </div>
                                        {item.externalUrl && (
                                          <a href={item.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 11px', borderRadius: '6px', background: ui.tileBg, border: `1px solid ${ui.borderStrong}`, fontSize: '12px', fontWeight: 700, color: ui.textMain, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                                            <span>Read Notice</span><span>↗</span>
                                          </a>
                                        )}
                                      </div>
                                    </>
                                  )
                                })()}
                              </div>
                            )})}
                          </div>
                        ))}
                      </div>
                    )
                  }

                  if (loadingRegionalNews) {
                    return (
                      <div className="tnr-loading-pill" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', borderRadius: '6px', background: isLight ? '#fee2e2' : 'rgba(239, 68, 68, 0.18)', border: isLight ? '1px solid #fca5a5' : '1px solid rgba(248, 113, 113, 0.35)', color: isLight ? '#991b1b' : '#fecaca', fontSize: '16px', fontWeight: 700 }}>
                        <span className="tnr-timer-badge" aria-hidden="true"><span className="tnr-hourglass-spin"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="5" y="2.5" width="14" height="2.4" rx="1" fill="#991b1b" /><rect x="5" y="19.1" width="14" height="2.4" rx="1" fill="#991b1b" /><path d="M7 4.9H17V7.2C17 9.6 14.8 11.2 12 12C9.2 11.2 7 9.6 7 7.2V4.9Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M7 19.1H17V16.8C17 14.4 14.8 12.8 12 12C9.2 12.8 7 14.4 7 16.8V19.1Z" fill="#ffffff" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8.8 7.5H15.2C14.7 9.1 13.5 10.2 12 10.7C10.5 10.2 9.3 9.1 8.8 7.5Z" fill="#dc2626" /><path d="M8.5 18.2H15.5C15.1 16.6 13.8 15.6 12 15.2C10.2 15.6 8.9 16.6 8.5 18.2Z" fill="#dc2626" /><line x1="12" y1="12" x2="12" y2="15.4" stroke="#dc2626" strokeWidth="1.3" strokeLinecap="round" /></svg></span></span>
                        <span>Fetching live official agency &amp; regional advisories for {modalRegion.name}...</span>
                      </div>
                    )
                  }

                  return <p style={{ fontSize: '16px', color: ui.textMuted, margin: 0 }}>No urgent active warnings reported for this region.</p>
                })()}
              </div>

              {/* Section C: Country-Specific Citizen Action Guidance */}
              <div style={{ background: ui.innerBg, borderTop: `1px solid ${ui.border}`, borderRight: `1px solid ${ui.border}`, borderBottom: `1px solid ${ui.border}`, borderLeft: '3px solid #10b981', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '16px', fontWeight: 700, color: ui.accentGreen, marginBottom: '6px' }}>
                  3. RECOMMENDED ACTION STEPS ({isAllGlobalModal ? 'GLOBAL INFRASTRUCTURE' : modalRegion.name.toUpperCase()})
                </div>
                <ul style={{ margin: '0 0 10px 0', paddingLeft: '18px', fontSize: '16px', color: ui.textSub, lineHeight: 1.7 }}>
                  {modalGuidance.steps.map((step, sIdx) => (
                    <li key={sIdx}>{step}</li>
                  ))}
                </ul>
                <a href={modalGuidance.portalUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '16px', fontWeight: 700, color: ui.accentBlue, textDecoration: 'none' }}>
                  {modalGuidance.portalLabel} ↗
                </a>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}