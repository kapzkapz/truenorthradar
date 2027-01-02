'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { BrandWordmark } from './BrandWordmark'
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
  primarySector?: 'telecom' | 'supply' | 'power' | 'health'
  isOfficialGov?: boolean
  govLevel?: 'federal' | 'provincial' | 'municipal'
  licenseNote?: string
  isDevelopingPulse?: boolean
  severityScore?: number
  factBrief?: string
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
  if (item.isOfficialGov || item.isDevelopingPulse || item.primarySector) return true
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
  const maxHours = item.isOfficialGov ? 720 : 168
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
  if (typeof item.severityScore === 'number') return item.severityScore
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
    score = 38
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
    if (!Number.isNaN(ms) && Date.now() - ms > 74 * 3600 * 1000) return false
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

function partitionRegionTelemetry(region: RegionItem, items: IncidentItem[], serverScores?: Record<string, { overallScore: number; telecomScore: number; supplyChainScore: number; powerWaterScore: number; healthcareScore: number }>) {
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

  const telecomSc = scoreBucket(telecomItems, 11)
  const weatherSc = scoreBucket(weatherItems, 16)
  const supplySc = scoreBucket(supplyItems, 15)
  const healthSc = scoreBucket(healthItems, 15)

  // Transparent Overall Score = Average of all 4 sectors (with safety floor if any sector is Elevated >=61 or High Alert >=81)
  // Scores are computed exclusively on the server (/api/news); client renders pre-computed values only
  const srv = serverScores?.[region.regionCode]
  const overallScore = srv ? srv.overallScore : (uniqueItems.length === 0 ? 17 : Math.max(telecomSc, weatherSc, supplySc, healthSc))
  const adjTelecom = srv ? srv.telecomScore : telecomSc
  const adjWeather = srv ? srv.powerWaterScore : weatherSc
  const adjSupply = srv ? srv.supplyChainScore : supplySc
  const adjHealth = srv ? srv.healthcareScore : healthSc
  const peakSector = overallScore

  const regionalCardScore = regionalItems.length > 0 ? scoreBucket(regionalItems, 16) : 15
  const federalCardScore = federalItems.length > 0 ? scoreBucket(federalItems, 18) : 16

  const toStatus = (sc: number) => (sc > 80 ? 'high alert' : sc > 60 ? 'elevated' : sc > 30 ? 'advisory' : 'normal')
  const devCount = uniqueItems.filter((i) => i.isDevelopingPulse).length
  const reasonText =
    peakSector > 30
      ? `TNR-Pulse Active: ${overallScore}/100 (Telecom ${adjTelecom} • Power/Weather ${adjWeather} • Supply ${adjSupply} • Health ${adjHealth}${devCount > 0 ? ` • ${devCount} Developing` : ''})`
      : `Baseline Telemetry (${overallScore}/100 • ${uniqueItems.length} Active Signals Monitored)`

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

const REGION_SUBZONES: Record<string, string[]> = {
  'CA-ON': ['Greater Toronto & Hamilton (GTA)', 'Ottawa & Eastern ON', 'Southwestern ON', 'Central / Niagara', 'Northern ON'],
  'CA-QC': ['Greater Montréal', 'Québec City & Capitale-Nationale', 'Outaouais / Gatineau', 'Eastern Townships', 'Northern QC'],
  'CA-BC': ['Metro Vancouver & Fraser Valley', 'Vancouver Island / Victoria', 'Okanagan & Interior', 'Northern BC'],
  'CA-AB': ['Calgary Metro', 'Edmonton Metro', 'Central AB / Red Deer', 'Northern AB / Wood Buffalo'],
  'CA-MB': ['Winnipeg Metro', 'Southern MB', 'Northern MB'],
  'CA-SK': ['Saskatoon Metro', 'Regina Metro', 'Northern SK'],
  'CA-NS': ['Halifax Regional (HRM)', 'Cape Breton', 'South Shore / Valley'],
  'CA-NB': ['Moncton / Dieppe', 'Fredericton', 'Saint John'],
  'CA-NL': ["St. John's Metro", 'Central / Western NL', 'Labrador'],
  'CA-PE': ['Charlottetown / Queens', 'Summerside / Prince', 'Kings County'],
  'CA-NT': ['Yellowknife', 'Inuvik / Beaufort', 'Hay River / South Slave'],
  'CA-YT': ['Whitehorse', 'Dawson City / Klondike', 'Southern Lakes'],
  'CA-NU': ['Iqaluit / Baffin', 'Rankin Inlet / Kivalliq', 'Cambridge Bay / Kitikmeot'],
}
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
function formatRelativeAge(iso?: string): string {
  if (!iso) return 'Live'
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return 'Live'
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000))
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  return `${diffDay}d ago`
}
function getAdvisoryAgeHours(iso?: string): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return null
  return Math.max(0, (Date.now() - ms) / 3600000)
}

function getAgeBadgeStyle(iso: string | undefined, sevScore: number, isLight: boolean) {
  const hrs = getAdvisoryAgeHours(iso)
  const st = getCategoryStatusStyle(sevScore)
  // Within 3 hours: full vibrant advisory severity color; 3-24h: soft severity tint; >24h: neutral aged slate
  if (hrs === null || hrs <= 4) {
    return {
      bg: isLight ? `linear-gradient(155deg, rgba(255,255,255,0.92) 0%, ${st.pillBg} 100%)` : 'rgba(30,41,59,0.9)',
      border: st.pillBorder,
      color: isLight ? '#0f172a' : '#f8fafc',
      fresh: true,
    }
  }
  if (hrs <= 24) {
    return {
      bg: isLight ? `${st.pillBg}88` : 'rgba(30,41,59,0.75)',
      border: `${st.pillBorder}99`,
      color: isLight ? '#334155' : '#cbd5e1',
      fresh: false,
    }
  }
  return {
    bg: isLight ? 'rgba(226,232,240,0.85)' : 'rgba(15,23,42,0.75)',
    border: isLight ? 'rgba(148,163,184,0.6)' : 'rgba(71,85,105,0.6)',
    color: isLight ? '#475569' : '#94a3b8',
    fresh: false,
  }
}

function resolveSafeAdvisoryUrl(rawUrl: string | undefined | null, fallbackUrl: string): string {
  const cleanFallback = /^https?:\/\//i.test((fallbackUrl || '').trim()) ? fallbackUrl.trim() : 'https://canada.ca'
  if (!rawUrl || typeof rawUrl !== 'string') return cleanFallback
  const trimmed = rawUrl.trim()
  if (!trimmed || /^(javascript|data|vbscript|about|file):/i.test(trimmed)) return cleanFallback
  const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed
  if (!/^https?:\/\/[^\s/$.?#][^\s]*$/i.test(normalized)) return cleanFallback
  return normalized
}
function AnimatedFeedRow({ index, isOpen = true, children }: { index: number; isOpen?: boolean; children: React.ReactNode }) {
  const [shown, setShown] = useState<boolean>(false)
  useEffect(() => {
    if (!isOpen) { setShown(false); return }
    setShown(false)
    let raf = 0
    const t = window.setTimeout(() => { raf = window.requestAnimationFrame(() => setShown(true)) }, 60 + Math.min(index, 12) * 135)
    return () => { window.clearTimeout(t); if (raf) window.cancelAnimationFrame(raf) }
  }, [index, isOpen])
  return (
    <div style={{ opacity: shown ? 1 : 0, transform: shown ? 'translateX(0px)' : 'translateX(36px)', transition: 'opacity 1.35s cubic-bezier(0.22, 1, 0.36, 1), transform 1.35s cubic-bezier(0.22, 1, 0.36, 1)' }}>
      {children}
    </div>
  )
}
function AnimatedRegionHeader({ regionKey, titleNode, badgeNode, timeNode }: { regionKey: string; titleNode: React.ReactNode; badgeNode: React.ReactNode; timeNode: React.ReactNode }) {
  const [visible, setVisible] = useState<boolean>(false)
  useEffect(() => { setVisible(false); const t = window.setTimeout(() => setVisible(true), 50); return () => window.clearTimeout(t) }, [regionKey])
  return <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px', opacity: visible ? 1 : 0, transition: 'opacity 0.9s ease' }}>{titleNode}{badgeNode}{timeNode}</div>
}
function AnimatedScoreCounter({ value, duration = 1400 }: { value: number; duration?: number }) {
  const [displayVal, setDisplayVal] = useState<number>(value)
  const prevRef = useRef<number>(value)
  useEffect(() => {
    const startVal = prevRef.current, endVal = value
    if (startVal === endVal) return
    let rafId = 0, startTime: number | null = null
    const step = (now: number) => {
      if (startTime === null) startTime = now
      const t = Math.min(1, (now - startTime) / duration)
      setDisplayVal(Math.round(startVal + (endVal - startVal) * (1 - Math.pow(1 - t, 3))))
      if (t < 1) rafId = window.requestAnimationFrame(step)
      else prevRef.current = endVal
    }
    rafId = window.requestAnimationFrame(step)
    return () => { if (rafId) window.cancelAnimationFrame(rafId) }
  }, [value, duration])
  return <>{displayVal}</>
}
function AnimatedSectorBar({ regionKey, value, color, trackBg }: { regionKey?: string; value: number; color: string; trackBg: string }) {
  const [fillReady, setFillReady] = useState<boolean>(false)
  useEffect(() => {
    setFillReady(false)
    let raf1 = 0
    let raf2 = 0
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setFillReady(true))
    })
    return () => {
      if (raf1) window.cancelAnimationFrame(raf1)
      if (raf2) window.cancelAnimationFrame(raf2)
    }
  }, [regionKey])
  const clamped = fillReady ? Math.max(10, Math.min(100, value)) : 0
  const spectrumPos = Math.max(0, Math.min(100, ((Math.max(10, Math.min(100, value)) - 15) / 75) * 100))
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '13px',
        borderRadius: '999px',
        background: trackBg,
        border: '1px solid rgba(148,163,184,0.45)',
        overflow: 'hidden',
        padding: '2px',
        boxShadow: 'inset 0 2.5px 5px rgba(15,23,42,0.22), inset 0 -1px 1px rgba(255,255,255,0.85), 0 1px 0 rgba(255,255,255,0.9)',
      }}
    >
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          width: `${clamped}%`,
          height: '100%',
          borderRadius: '999px',
          backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 48%, rgba(0,0,0,0.14) 100%), linear-gradient(90deg, #10b981 0%, #34d399 24%, #eab308 48%, #f97316 74%, #ef4444 100%)',
          backgroundSize: '100% 100%, 360% 100%',
          backgroundPosition: `0% 0%, ${spectrumPos}% 50%`,
          boxShadow: `0 2px 10px ${color}77, inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -1.5px 2px rgba(0,0,0,0.22)`,
          transition: 'width 2.2s cubic-bezier(0.16, 1, 0.3, 1), background-position 2.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: '45%',
            background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0) 100%)',
            animation: 'tnrCrystalShimmer 4.2s cubic-bezier(0.4, 0, 0.2, 1) infinite',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  )
}
function resolveNearestSupportedRegion(regions: RegionItem[]): RegionItem | null {
  if (!regions || regions.length === 0 || typeof Intl === 'undefined') return null
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').toLowerCase()
  const langs = (typeof navigator !== 'undefined' ? [navigator.language, ...(navigator.languages || [])] : []).join(',').toLowerCase()

  const findCode = (code: string) => regions.find((r) => r.regionCode.toUpperCase() === code.toUpperCase()) || null

  // 1. Exact Canadian province / territory timezone & locale matching
  if (tz.includes('toronto') || tz.includes('nipigon') || tz.includes('thunder_bay') || tz.includes('atikokan')) return findCode('CA-ON')
  if (tz.includes('montreal')) return findCode('CA-QC')
  if (tz.includes('vancouver') || tz.includes('dawson_creek') || tz.includes('fort_nelson') || tz.includes('creston')) return findCode('CA-BC')
  if (tz.includes('edmonton') || tz.includes('calgary')) return findCode('CA-AB')
  if (tz.includes('winnipeg') || tz.includes('rainy_river')) return findCode('CA-MB')
  if (tz.includes('regina') || tz.includes('swift_current')) return findCode('CA-SK')
  if (tz.includes('halifax') || tz.includes('glace_bay')) return findCode('CA-NS')
  if (tz.includes('moncton')) return findCode('CA-NB')
  if (tz.includes('st_johns')) return findCode('CA-NL')
  if (tz.includes('yellowknife') || tz.includes('inuvik')) return findCode('CA-NT')
  if (tz.includes('whitehorse') || tz.includes('dawson')) return findCode('CA-YT')
  if (tz.includes('iqaluit') || tz.includes('rankin_inlet') || tz.includes('resolute')) return findCode('CA-NU')
  if (langs.includes('-ca')) return findCode('CA-ON')

  // 2. Direct global country match OR nearest supported neighbor (e.g. Poland, Netherlands, Belgium, Austria, Switzerland -> Germany)
  const NEAREST_COUNTRY_RULES: Array<{ test: RegExp; code: string }> = [
    { test: /(warsaw|poland|amsterdam|netherlands|brussels|belgium|vienna|austria|zurich|switzerland|prague|czech|bratislava|slovakia|budapest|hungary|copenhagen|denmark|luxembourg|zagreb|croatia|ljubljana|slovenia|bucharest|romania|sofia|bulgaria|kyiv|ukraine|vilnius|lithuania|riga|latvia|tallinn|estonia|berlin|munich|germany|-pl\b|-nl\b|-be\b|-at\b|-ch\b|-cz\b|-sk\b|-hu\b|-dk\b|-hr\b|-si\b|-ro\b|-bg\b|-ua\b|-lt\b|-lv\b|-ee\b|-de\b)/i, code: 'DE' },
    { test: /(london|dublin|ireland|reykjavik|iceland|belfast|edinburgh|united kingdom|-gb\b|-uk\b|-ie\b|-is\b)/i, code: 'GB' },
    { test: /(paris|france|monaco|andorra|casablanca|morocco|algiers|algeria|tunis|tunisia|-fr\b|-mc\b|-ma\b|-dz\b|-tn\b)/i, code: 'FR' },
    { test: /(madrid|lisbon|portugal|gibraltar|spain|-es\b|-pt\b|-gi\b)/i, code: 'ES' },
    { test: /(rome|milan|italy|athens|greece|malta|nicosia|cyprus|tirane|albania|-it\b|-gr\b|-mt\b|-cy\b|-al\b)/i, code: 'IT' },
    { test: /(stockholm|oslo|norway|helsinki|finland|sweden|-se\b|-no\b|-fi\b)/i, code: 'SE' },
    { test: /(tokyo|seoul|korea|taipei|taiwan|hong_kong|hong kong|macau|shanghai|beijing|china|japan|-jp\b|-kr\b|-tw\b|-hk\b|-cn\b)/i, code: 'JP' },
    { test: /(singapore|kuala_lumpur|malaysia|jakarta|indonesia|bangkok|thailand|ho_chi_minh|hanoi|vietnam|manila|philippines|brunei|phnom_penh|cambodia|-sg\b|-my\b|-id\b|-th\b|-vn\b|-ph\b)/i, code: 'SG' },
    { test: /(sydney|melbourne|brisbane|perth|auckland|new zealand|fiji|port_moresby|australia|-au\b|-nz\b|-fj\b)/i, code: 'AU' },
    { test: /(kolkata|mumbai|delhi|india|colombo|sri lanka|kathmandu|nepal|dhaka|bangladesh|karachi|pakistan|dubai|abu_dhabi|uae|riyadh|saudi|qatar|kuwait|muscat|bahrain|jerusalem|tel_aviv|israel|istanbul|turkey|-in\b|-lk\b|-np\b|-bd\b|-pk\b|-ae\b|-sa\b|-qa\b|-il\b|-tr\b)/i, code: 'IN' },
    { test: /(sao_paulo|brazil|buenos_aires|argentina|santiago|chile|bogota|colombia|lima|peru|montevideo|uruguay|asuncion|paraguay|la_paz|bolivia|guayaquil|ecuador|caracas|venezuela|-br\b|-ar\b|-cl\b|-co\b|-pe\b|-uy\b)/i, code: 'BR' },
    { test: /(new_york|chicago|denver|los_angeles|phoenix|anchorage|honolulu|mexico_city|mexico|monterrey|costa_rica|panama|jamaica|puerto_rico|johannesburg|south africa|lagos|nigeria|nairobi|kenya|cairo|egypt|-us\b|-mx\b|-cr\b|-pa\b|-za\b|-ng\b|-ke\b|-eg\b)/i, code: 'US' },
  ]
  const combined = `${tz} ${langs}`
  for (const rule of NEAREST_COUNTRY_RULES) {
    if (rule.test.test(combined)) {
      const matched = findCode(rule.code)
      if (matched) return matched
    }
  }

  // 3. Default fallback for any unlisted country -> United States (US), or first available region
  return findCode('US') || findCode('CA-ON') || regions[0]
}
export default function RadarClient({ cmsRegions, cmsIncidents }: { cmsRegions: RegionItem[]; cmsIncidents: IncidentItem[] }) {
  const baseRegions = cmsRegions?.length ? cmsRegions : FALLBACK_REGIONS; const regions = useMemo(() => { const codes = new Set(baseRegions.map((r) => r.regionCode)); return [...baseRegions, ...EXTRA_REGION_PRESETS.filter((p) => !codes.has(p.regionCode))] }, [baseRegions])
  const incidents = cmsIncidents?.length ? cmsIncidents : FALLBACK_EVENTS

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(regions.find((r) => r.regionCode === 'CA-ON') || regions[0])
  const [autoDetected, setAutoDetected] = useState<boolean>(false)
  const [homeLanded, setHomeLanded] = useState<boolean>(false)
  useEffect(() => {
    setCanadaOverview(false)
    setGlobalOverview(false)
    const detected = resolveNearestSupportedRegion(regions)
    if (detected && detected.regionCode !== selectedRegion.regionCode) {
      setSelectedRegion(detected)
      const sc = detected.regionCode.startsWith('CA-') ? 'Canada' : 'Global'
      setViewScope(sc)
      resetCamera(sc, detected)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { const t = window.setTimeout(() => setHomeLanded(true), 30); return () => window.clearTimeout(t) }, [])
  const [shareOpen, setShareOpen] = useState<boolean>(false)
  const [shareCopied, setShareCopied] = useState<boolean>(false)
  const [footerHoverIdx, setFooterHoverIdx] = useState<number>(0)
  const [shareHoverIdx, setShareHoverIdx] = useState<number>(0)
  const [topScopeHover, setTopScopeHover] = useState<'Canada' | 'Global' | null>(null)
  const [leftScopeHover, setLeftScopeHover] = useState<'Canada' | 'Global' | null>(null)
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false)
  const [hudDropdownOpen, setHudDropdownOpen] = useState<boolean>(false)
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false)
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false)
  const [mobileNavIdx, setMobileNavIdx] = useState<number>(0)
  const [floatingDrawer, setFloatingDrawer] = useState<'none' | 'brief' | 'share'>('none')
  const [lastFloatingTab, setLastFloatingTab] = useState<'brief' | 'share'>('brief')
  useEffect(() => { if (floatingDrawer !== 'none') setLastFloatingTab(floatingDrawer) }, [floatingDrawer])
  const [modalOpen, setModalOpen] = useState<boolean>(false)
  const [headerVisible, setHeaderVisible] = useState<boolean>(true)
  const lastScrollYRef = useRef<number>(0)
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      if (y < 48 || modalOpen || settingsOpen) { setHeaderVisible(true); lastScrollYRef.current = y; return }
      if (y > lastScrollYRef.current + 10) setHeaderVisible(false)
      else if (y < lastScrollYRef.current - 8) setHeaderVisible(true)
      lastScrollYRef.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [modalOpen, settingsOpen])
  const [feedTab, setFeedTab] = useState<'all' | 'developing' | 'regional' | 'federal' | 'telecom' | 'supply' | 'power' | 'health'>('all')
  const [feedOpen, setFeedOpen] = useState<boolean>(false)
  useEffect(() => { if (feedOpen) setShowBackToTop(true) }, [feedOpen])
  useEffect(() => { if (feedOpen) setShowBackToTop(true) }, [feedOpen])
  const [pulseDrawerOpen, setPulseDrawerOpen] = useState<boolean>(false)
  const [zoneMenuOpen, setZoneMenuOpen] = useState<boolean>(false)
  const [crowdReported, setCrowdReported] = useState<Record<string, string>>({})
  const [selectedSubZone, setSelectedSubZone] = useState<string>('')
  useEffect(() => { setSelectedSubZone(''); setZoneMenuOpen(false) }, [selectedRegion.regionCode])
  const pageMountTimeRef = useRef<number>(Date.now())
  const submitCrowdPulse = async (issue: 'power' | 'telecom' | 'water' | 'transit' | 'weather' | 'health', label: string) => {
    const key = `${selectedRegion.regionCode}:${issue}`
    if (crowdReported[key]) return
    setCrowdReported((prev) => ({ ...prev, [key]: label }))
    try {
      await fetch('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tnr-pulse': '1' },
        body: JSON.stringify({ regionCode: selectedRegion.regionCode, subZone: selectedSubZone, issue, loadedAt: pageMountTimeRef.current, website: '' }),
      })
      const winCache = (window as unknown as { __tnrCacheV114?: Record<string, unknown> }).__tnrCacheV114
      if (winCache) delete winCache[selectedRegion.regionCode]
      const res = await fetch(`/api/news?regionCode=${encodeURIComponent(selectedRegion.regionCode)}&regionName=${encodeURIComponent(selectedRegion.name)}&_v=114&t=${Date.now()}`)
      const data = await res.json()
      if (Array.isArray(data?.items)) {
        setLiveRegionalItems(data.items)
        setLiveByRegion((prev) => ({ ...prev, [selectedRegion.regionCode]: data.items }))
      }
      if (typeof data?.brewingScore === 'number') {
        setBrewingByRegion((prev) => ({ ...prev, [selectedRegion.regionCode]: { score: data.brewingScore, topic: data.brewingTopic || 'Community Early Buzz' } }))
      }
    } catch {}
  }
  const [briefAccordion, setBriefAccordion] = useState<'actions' | 'scoring' | 'checklist' | null>(null)
  const feedSectionRef = useRef<HTMLElement | null>(null)
  const radarSectionRef = useRef<HTMLElement | null>(null)
  const citizenPulseRef = useRef<HTMLDivElement | null>(null)
  const smoothScrollToCitizenPulse = () => {
    window.setTimeout(() => {
      smoothGlideToY(() => {
        const el = citizenPulseRef.current || feedSectionRef.current
        return el ? el.getBoundingClientRect().top + window.scrollY - 86 : window.scrollY
      }, 1200)
    }, 150)
  }
  const smoothGlideToY = (getTargetY: () => number, duration = 1150) => {
    if (typeof window === 'undefined') return
    const startY = window.scrollY
    let startTime: number | null = null
    const step = (now: number) => {
      if (startTime === null) startTime = now
      const t = Math.min(1, (now - startTime) / duration)
      const ease = t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      const targetY = Math.max(0, Math.min(maxY, getTargetY()))
      window.scrollTo(0, startY + (targetY - startY) * ease)
      if (t < 1) window.requestAnimationFrame(step)
    }
    window.requestAnimationFrame(step)
  }
  const smoothScrollToFeed = () => {
    window.setTimeout(() => {
      smoothGlideToY(() => {
        const el = feedSectionRef.current
        return el ? el.getBoundingClientRect().top + window.scrollY - 68 : window.scrollY
      }, 1150)
    }, 140)
  }
  const getRegionSharePayload = () => {
    const slug = selectedRegion.regionCode.toLowerCase()
    const origin = 'https://truenorthradar.ca'
    return { url: `${origin}/region/${slug}`, title: `${selectedRegion.name} Live Radar (${liveSelectedScore}/100)`, text: `${selectedRegion.name} Infrastructure Index: ${liveSelectedScore}/100.` }
  }
  const handleCopyShareLink = async () => { try { await navigator.clipboard.writeText(getRegionSharePayload().url); setShareCopied(true); window.setTimeout(() => setShareCopied(false), 2400) } catch {} }
  const [mapMode, setMapMode] = useState<'vector' | 'globe' | 'street'>('vector')
  useEffect(() => { setMapMode('globe') }, [])
  const [viewScope, setViewScope] = useState<'Canada' | 'Global'>('Canada')
  const [globalOverview, setGlobalOverview] = useState<boolean>(false)
  const [canadaOverview, setCanadaOverview] = useState<boolean>(false)
  const [activeFilter] = useState<string>('all')
  const [trustedOnly, setTrustedOnly] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [showMoreRegions, setShowMoreRegions] = useState<boolean>(false)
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
  const [lastCheckedPulse, setLastCheckedPulse] = useState<string | null>(null)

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
      const adding = !prev.includes(id)
      if (adding) { setLastCheckedPulse(id); window.setTimeout(() => setLastCheckedPulse((cur) => (cur === id ? null : cur)), 650) }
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
  const [isTabletPort, setIsTabletPort] = useState<boolean>(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false)
  const [barResetKey, setBarResetKey] = useState<number>(0)
  const wasScrolledDownRef = useRef<boolean>(false)
  useEffect(() => { if (!showBackToTop) { setFloatingDrawer('none'); setHudDropdownOpen(false) } }, [showBackToTop])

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
      const w = window.innerWidth
      const mobile = w <= 1024
      setIsMobile(mobile)
      setIsTabletPort(w >= 700 && w <= 1024)
      setIsTablet(w > 820 && w <= 1080)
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
  const globeScale = (isMobile ? (viewScope === 'Canada' ? 215 : 205) : (viewScope === 'Canada' ? 250 : 215)) * zoomLevel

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
  const [brewingByRegion, setBrewingByRegion] = useState<Record<string, { score: number; topic: string }>>({})
  const [serverScoresByRegion, setServerScoresByRegion] = useState<Record<string, { overallScore: number; telecomScore: number; supplyChainScore: number; powerWaterScore: number; healthcareScore: number }>>({})
  const [loadingRegionalNews, setLoadingRegionalNews] = useState<boolean>(false)
  const [isOffline, setIsOffline] = useState<boolean>(false)
  const [lastOfflineSync, setLastOfflineSync] = useState<string>('')
  const [tickerIdx, setTickerIdx] = useState<number>(0)

  useEffect(() => {
    let cancelled = false
    setLoadingRegionalNews(true)
    setTickerIdx(0)
    const cacheKey = selectedRegion.regionCode
    const winCache = (typeof window !== 'undefined' ? ((window as unknown as { __tnrCacheV114?: Record<string, { ts: number; items: IncidentItem[] }> }).__tnrCacheV114 ||= {}) : {})
    const cached = winCache[cacheKey]
    if (cached && Date.now() - cached.ts < 180000) {
      setLiveRegionalItems(cached.items)
      setLoadingRegionalNews(false)
      return () => { cancelled = true }
    }
    const params = new URLSearchParams({
      regionCode: selectedRegion.regionCode,
      regionName: selectedRegion.name, _v: '114',
    })
    fetch(`/api/news?${params.toString()}`)
      .then((res) => res.json())
      .then((data: { regionCode?: string; brewingScore?: number; brewingTopic?: string; items?: IncidentItem[] }) => {
        if (!cancelled) {
          const rawItems = Array.isArray(data?.items) ? data.items : []
          const items = rawItems
            .filter((it) => (!it.regionCode || it.regionCode.toUpperCase() === cacheKey.toUpperCase()) && isSiteObjectiveRelevant(it))
            .map((it) => ({ ...it, regionCode: cacheKey }))
          winCache[cacheKey] = { ts: Date.now(), items }
          setLiveRegionalItems(items)
          setLiveByRegion((prev) => ({ ...prev, [cacheKey]: items }))
          if (typeof data?.brewingScore === 'number') setBrewingByRegion((prev) => ({ ...prev, [cacheKey]: { score: data.brewingScore!, topic: data.brewingTopic || 'Infrastructure Watch' } }))
          if ((data as { scores?: { overallScore: number; telecomScore: number; supplyChainScore: number; powerWaterScore: number; healthcareScore: number } })?.scores) { setServerScoresByRegion((prev) => ({ ...prev, [cacheKey]: (data as { scores: { overallScore: number; telecomScore: number; supplyChainScore: number; powerWaterScore: number; healthcareScore: number } }).scores })) }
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
    const winCache = (typeof window !== 'undefined' ? ((window as unknown as { __tnrCacheV114?: Record<string, { ts: number; items: IncidentItem[] }> }).__tnrCacheV114 ||= {}) : {})
    globalCodes.forEach((code) => {
      const reg = regions.find((r) => r.regionCode === code)
      if (!reg) return
      const cached = winCache[code]
      if (cached && Date.now() - cached.ts < 180000) {
        setLiveByRegion((prev) => (prev[code] ? prev : { ...prev, [code]: cached.items }))
        return
      }
      fetch(`/api/news?regionCode=${encodeURIComponent(code)}&regionName=${encodeURIComponent(reg.name)}&_v=114`)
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
    if (viewScope !== 'Canada' && !canadaOverview) return
    const caCodes = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-MB', 'CA-SK', 'CA-NS', 'CA-NB', 'CA-NL', 'CA-PE', 'CA-NT', 'CA-YT', 'CA-NU']
    const winCache = (typeof window !== 'undefined' ? ((window as unknown as { __tnrCacheV114?: Record<string, { ts: number; items: IncidentItem[] }> }).__tnrCacheV114 ||= {}) : {})
    caCodes.forEach((code) => {
      const reg = regions.find((r) => r.regionCode === code)
      if (!reg) return
      const cached = winCache[code]
      if (cached && Date.now() - cached.ts < 180000) {
        setLiveByRegion((prev) => (prev[code] ? prev : { ...prev, [code]: cached.items }))
        return
      }
      fetch(`/api/news?regionCode=${encodeURIComponent(code)}&regionName=${encodeURIComponent(reg.name)}&_v=114`)
        .then((res) => res.json())
        .then((data: { items?: IncidentItem[] }) => {
          const items = Array.isArray(data?.items) ? data.items : []
          winCache[code] = { ts: Date.now(), items }
          setLiveByRegion((prev) => ({ ...prev, [code]: items }))
        })
        .catch(() => {})
    })
  }, [viewScope, canadaOverview, regions])
  const [tickerPaused, setTickerPaused] = useState<boolean>(false)

  const geoFilteredIncidents = useMemo(() => {
    const PROV_EXCLUSIONS: Record<string, RegExp> = {
      'CA-ON': /\b(montreal|quebec|laval|gatineau|hydro-quebec|vancouver|victoria|british columbia|bc hydro|calgary|edmonton|alberta|winnipeg|manitoba|regina|saskatoon|saskatchewan|halifax|nova scotia|moncton|fredericton|new brunswick|st\. john's|newfoundland|charlottetown|prince edward island|yellowknife|whitehorse|iqaluit)\b/i,
      'CA-QC': /\b(toronto|ottawa|mississauga|ontario|hydro one|vancouver|british columbia|bc hydro|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland|yukon|nunavut)\b/i,
      'CA-BC': /\b(toronto|ottawa|ontario|hydro one|montreal|quebec|hydro-quebec|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland|nunavut)\b/i,
      'CA-AB': /\b(toronto|ottawa|ontario|hydro one|montreal|quebec|hydro-quebec|vancouver|british columbia|bc hydro|winnipeg|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland|nunavut)\b/i,
      'CA-MB': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|regina|saskatoon|saskatchewan|halifax|nova scotia|new brunswick|newfoundland)\b/i,
      'CA-SK': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|halifax|nova scotia|new brunswick|newfoundland)\b/i,
      'CA-NS': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|moncton|fredericton|new brunswick|st\. john's|newfoundland)\b/i,
      'CA-NB': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|halifax|nova scotia|st\. john's|newfoundland)\b/i,
      'CA-NL': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|halifax|nova scotia|new brunswick)\b/i,
      'CA-PE': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|halifax|nova scotia|new brunswick|newfoundland)\b/i,
      'CA-NT': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland)\b/i,
      'CA-YT': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland)\b/i,
      'CA-NU': /\b(toronto|ontario|montreal|quebec|vancouver|british columbia|calgary|edmonton|alberta|winnipeg|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland)\b/i,
    }
    const getAdvPrio = (it: IncidentItem): number => {
      const sev = getAdvisorySeverityScore(it)
      if (sev >= 60) return 3
      if (sev >= 35) return 2
      if (it.isOfficialGov) return 1
      return 0
    }
    const dedupeAndSort = (list: IncidentItem[], limit = 28) => {
      const seen = new Set<string>()
      return list
        .sort((a, b) => {
          const pd = getAdvPrio(b) - getAdvPrio(a)
          if (pd !== 0) return pd
          const sd = getAdvisorySeverityScore(b) - getAdvisorySeverityScore(a)
          if (sd !== 0) return sd
          return (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
        })
        .filter((item) => {
          const k = plainEnglishHeadline(item.title).toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().slice(0, 56)
          if (!k || seen.has(k)) return false
          seen.add(k)
          return true
        })
        .slice(0, limit)
    }
    if (globalOverview) {
      const allGlobalLive = Object.values(liveByRegion).flat().filter((inc) => !inc.regionCode.startsWith('CA-'))
      const allGlobalStored = relevantIncidents.filter((inc) => !inc.regionCode.startsWith('CA-'))
      return dedupeAndSort([...allGlobalLive, ...allGlobalStored], 32)
    }
    if (canadaOverview) {
      const allCaLive = Object.values(liveByRegion).flat().filter((inc) => inc.regionCode.startsWith('CA-'))
      const allCaStored = [...relevantIncidents, ...incidents].filter((inc) => inc.regionCode.startsWith('CA-'))
      return dedupeAndSort([...allCaLive, ...allCaStored], 32)
    }
    const code = selectedRegion.regionCode
    const excl = PROV_EXCLUSIONS[code]
    const matchesExactRegion = (inc: IncidentItem) => {
      if (inc.regionCode !== code) return false
      if (excl && !inc.isOfficialGov && excl.test(`${inc.title || ''} ${inc.sourceFeed || ''}`)) return false
      return true
    }
    const liveForExactRegion = mergeRegionItems(
      liveByRegion[code],
      liveRegionalItems.filter((x) => x.regionCode === code),
      code
    ).filter(matchesExactRegion)
    return dedupeAndSort(liveForExactRegion, 28)
  }, [globalOverview, canadaOverview, liveByRegion, relevantIncidents, incidents, liveRegionalItems, selectedRegion.regionCode])
  const sortedAllRegions = useMemo(() => [...regions].sort((a, b) => a.name.localeCompare(b.name)), [regions])
  const globalCountrySummaries = useMemo(() => {
    return regions
      .filter((r) => !r.regionCode.startsWith('CA-'))
      .map((r) => {
        const itemsForReg = liveByRegion[r.regionCode] || incidents.filter((i) => i.regionCode === r.regionCode)
        const sec = partitionRegionTelemetry(r, itemsForReg, serverScoresByRegion).sectors
        return { region: r, score: sec.syncedScore, sectors: sec, topItem: itemsForReg[0] || null }
      })
  }, [regions, liveByRegion, incidents])
  const globalAggregate = useMemo(() => {
    const list = globalCountrySummaries
    const maxOr = (arr: number[], fb: number) => (arr.length > 0 ? Math.max(...arr) : fb)
    const telecomScore = maxOr(list.map((g) => g.sectors.telecomScore), 16)
    const supplyChainScore = maxOr(list.map((g) => g.sectors.supplyChainScore), 15)
    const powerWaterScore = maxOr(list.map((g) => g.sectors.powerWaterScore), 16)
    const healthcareScore = maxOr(list.map((g) => g.sectors.healthcareScore), 15)
    return {
      score: Math.max(telecomScore, supplyChainScore, powerWaterScore, healthcareScore),
      telecomScore,
      supplyChainScore,
      powerWaterScore,
      healthcareScore,
      syncedScore: Math.max(telecomScore, supplyChainScore, powerWaterScore, healthcareScore),
    }
  }, [globalCountrySummaries])
  const liveSectors = useMemo(() => {
    if (canadaOverview) {
      const caSectors = regions
        .filter((r) => r.regionCode.startsWith('CA-'))
        .map((r) => partitionRegionTelemetry(r, geoFilteredIncidents.filter((i) => i.regionCode === r.regionCode), serverScoresByRegion).sectors)
      if (caSectors.length > 0) {
        const telecomScore = Math.max(...caSectors.map((s) => s.telecomScore))
        const supplyChainScore = Math.max(...caSectors.map((s) => s.supplyChainScore))
        const powerWaterScore = Math.max(...caSectors.map((s) => s.powerWaterScore))
        const healthcareScore = Math.max(...caSectors.map((s) => s.healthcareScore))
        return { telecomScore, supplyChainScore, powerWaterScore, healthcareScore, syncedScore: Math.max(telecomScore, supplyChainScore, powerWaterScore, healthcareScore) }
      }
    }
    return partitionRegionTelemetry(selectedRegion, geoFilteredIncidents, serverScoresByRegion).sectors
  }, [canadaOverview, regions, selectedRegion, geoFilteredIncidents])
  const effectiveSectors = globalOverview ? globalAggregate : liveSectors
  const liveSelectedScore = globalOverview ? globalAggregate.score : liveSectors.syncedScore
  const getRegionLiveScore = (reg: RegionItem) => {
    if (reg.regionCode === selectedRegion.regionCode) return liveSelectedScore
    const cachedForReg = liveByRegion[reg.regionCode]
    const itemsForReg = cachedForReg && cachedForReg.length > 0
      ? cachedForReg
      : incidents.filter((i) => i.regionCode === reg.regionCode)
    return partitionRegionTelemetry(reg, itemsForReg).sectors.syncedScore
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

  const filteredIncidents = geoFilteredIncidents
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
        const inc = geoFilteredIncidents[idx]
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
      if (y > 240) { wasScrolledDownRef.current = true } else if (y <= 24 && wasScrolledDownRef.current) { wasScrolledDownRef.current = false; setBarResetKey((k) => k + 1) }
      const targetEl = citizenPulseRef.current || feedSectionRef.current
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect()
        setShowBackToTop(rect.top <= window.innerHeight * 0.55)
      } else {
        setShowBackToTop(y > 360)
      }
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
    textMain: isLight ? '#1e293b' : '#f1f5f9',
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
    <div className={`tnr-root ${themeMode === "light" ? "tnr-light" : ""} tnr-font-${fontScale}`} style={{ background: ui.pageBg, color: ui.textMain, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif', WebkitFontSmoothing: 'antialiased', MozOsxFontSmoothing: 'grayscale', textRendering: 'geometricPrecision', minHeight: '100vh', width: '100%', maxWidth: '100%', fontSize: '16px' }}>
      <style>{`
        .tnr-region-row, .tnr-pill-btn, .tnr-acc-item { backdrop-filter: blur(14px); box-shadow: inset 0 1.5px 0 rgba(255,255,255,0.94), 0 3px 0 rgba(148,163,184,0.34), 0 8px 18px rgba(15,23,42,0.08) !important; transition: transform 0.72s cubic-bezier(0.16,1,0.3,1), border-color 0.45s ease, box-shadow 0.72s cubic-bezier(0.16,1,0.3,1), background 0.55s ease !important; }
        .tnr-region-row:hover, .tnr-pill-btn:hover, .tnr-acc-item:hover { border-color: #0284c7 !important; transform: translateY(-2px) !important; }
        .tnr-pill-btn[data-active='true'] { background: linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.92) 55%, rgba(186,230,253,0.72) 100%) !important; color: #0369a1 !important; border-color: #0284c7 !important; box-shadow: 0 6px 16px rgba(2,132,199,0.18), 0 2.5px 0 rgba(2,132,199,0.34), inset 0 1.5px 1px rgba(255,255,255,0.98) !important; }
        .tnr-nav-active { background: linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%) !important; color: #ffffff !important; border-color: #0284c7 !important; box-shadow: 0 8px 20px rgba(2,132,199,0.36), 0 3px 0 rgba(3,105,161,0.45), inset 0 2px 1px rgba(255,255,255,0.68) !important; }
        .tnr-nav-active:hover { transform: translateY(-2.5px) !important; box-shadow: 0 12px 26px rgba(2,132,199,0.46), 0 4px 0 rgba(3,105,161,0.5), inset 0 2px 1px rgba(255,255,255,0.82) !important; }
        .tnr-pill-btn:hover { box-shadow: 0 10px 22px rgba(2,132,199,0.2), 0 4px 0 rgba(2,132,199,0.28), inset 0 2px 1px rgba(255,255,255,0.98) !important; }
        html, body, button, input, select { font-family: var(--font-cyber), 'Rambla', sans-serif; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: geometricPrecision; }
        @keyframes tnrShareUnfoldLeft { 0% { opacity: 0; transform: translateX(28px) scale(0.95); } 100% { opacity: 1; transform: translateX(0px) scale(1); } }
        .tnr-share-left-dock { transform-origin: right center; animation: tnrShareUnfoldLeft 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .tnr-region-row { transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), background 0.45s ease, border-color 0.42s ease, box-shadow 0.48s cubic-bezier(0.22, 1, 0.36, 1) !important; }
        .tnr-region-row:hover { transform: translateX(4px) translateY(-1px) !important; background: linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.92) 100%) !important; border-color: #38bdf8 !important; box-shadow: 0 8px 18px rgba(2,132,199,0.16), inset 0 1.5px 0 rgba(255,255,255,0.98) !important; }
        .tnr-settings-glass { backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); transition: opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1), transform 1.05s cubic-bezier(0.16, 1, 0.3, 1) !important; }
        .tnr-futuristic-foot-link { position: relative; z-index: 1; transition: color 0.38s ease, transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.38s ease, background 0.38s ease !important; }
        .tnr-futuristic-foot-link:hover { background: rgba(224, 242, 254, 0.78) !important; color: #0369a1 !important; transform: translateY(-1.5px) !important; box-shadow: 0 4px 14px rgba(56, 189, 248, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.95) !important; }
        .tnr-futuristic-foot-link:active { transform: translateY(1.5px) scale(0.96) !important; transition-duration: 0.14s !important; }
        .tnr-acc-item { backdrop-filter: blur(20px) saturate(140%) !important; -webkit-backdrop-filter: blur(20px) saturate(140%) !important; box-shadow: 0 12px 28px rgba(2,132,199,0.09), 0 3px 0 rgba(148,163,184,0.26), inset 0 2px 1px rgba(255,255,255,0.98) !important; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.35s ease, box-shadow 0.45s cubic-bezier(0.22, 1, 0.36, 1), background 0.4s ease !important; }
        .tnr-acc-item:hover { transform: translateY(-2px) !important; border-color: #0284c7 !important; box-shadow: 0 16px 34px rgba(2,132,199,0.16), 0 4px 0 rgba(2,132,199,0.28), inset 0 2px 1px rgba(255,255,255,1) !important; }
        .tnr-acc-cross-btn { position: relative; overflow: hidden; width: 38px !important; height: 38px !important; min-width: 38px !important; min-height: 38px !important; border-radius: 12px !important; backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(14px); transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), background 0.4s ease, border-color 0.35s ease, box-shadow 0.45s cubic-bezier(0.22, 1, 0.36, 1), color 0.35s ease !important; }
        .tnr-acc-item:hover .tnr-acc-cross-btn { border-color: #0284c7 !important; box-shadow: 0 8px 20px rgba(2,132,199,0.28), 0 2px 0 rgba(2,132,199,0.34), inset 0 2px 1px rgba(255,255,255,1) !important; }
        .tnr-region-row:active, .tnr-pill-btn:active { transform: translateY(2.5px) scale(0.955) !important; filter: brightness(0.95) !important; box-shadow: 0 2px 6px rgba(2,132,199,0.22), inset 0 2px 4px rgba(15,23,42,0.16) !important; transition-duration: 0.09s !important; }
        .tnr-brief-cta { transition: transform 0.4s cubic-bezier(0.22,1,0.36,1), border-color 0.3s ease !important; }
        .tnr-brief-cta:hover { transform: translateY(-2px) !important; border-color: #0284c7 !important; }
        .tnr-brief-cta:active { transform: translateY(2px) scale(0.97) !important; transition-duration: 0.15s !important; }
        @keyframes tnrSoftShake { 0%, 100% { transform: translateX(0) scale(1); } 20% { transform: translateX(-4px) scale(1.012); } 45% { transform: translateX(4px) scale(1.012); } 70% { transform: translateX(-2px) scale(1.005); } }
        .tnr-check-shake { animation: tnrSoftShake 0.52s cubic-bezier(0.22, 1, 0.36, 1); }
        @keyframes tnrCrystalShimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(220%); } }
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
  .tnr-root header { overflow: visible !important; z-index: 160 !important; padding: 12px 14px !important; }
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
          .tnr-root footer {
            max-width: 100vw !important;
            overflow-x: hidden !important;
          }
          .tnr-root header { overflow: visible !important; z-index: 160 !important; }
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
          .tnr-root { padding-bottom: calc(env(safe-area-inset-bottom, 16px) + 78px) !important; -webkit-tap-highlight-color: transparent; overflow-x: hidden !important; width: 100% !important; }
          .tnr-root header { padding: 12px 14px !important; }
          .tnr-root main { padding: 12px 14px 28px !important; gap: 14px !important; width: 100% !important; }
          .tnr-root section, .tnr-root article { width: 100% !important; max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; }
          .tnr-pill-btn, .tnr-brief-cta, .tnr-acc-item {
            backdrop-filter: blur(18px) saturate(175%) !important;
            -webkit-backdrop-filter: blur(18px) saturate(175%) !important;
            box-shadow: 0 8px 20px rgba(2,132,199,0.16), 0 3px 0 rgba(148,163,184,0.34), inset 0 1.5px 0 rgba(255,255,255,0.98) !important;
            transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.55s ease, border-color 0.35s ease !important;
          }
          .tnr-pill-btn:active, .tnr-brief-cta:active {
            transform: translateY(2.5px) scale(0.955) !important;
            box-shadow: 0 2px 6px rgba(2,132,199,0.22), inset 0 2px 4px rgba(15,23,42,0.16) !important;
            transition-duration: 0.09s !important;
          }
          .tnr-nav-active {
            background: linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%) !important;
            color: #ffffff !important;
            border-color: #0284c7 !important;
            box-shadow: 0 8px 22px rgba(2,132,199,0.40), 0 3px 0 rgba(3,105,161,0.48), inset 0 2px 1px rgba(255,255,255,0.75) !important;
          }
          .tnr-mobile-region-strip { display: flex; overflow-x: auto; gap: 9px; padding: 4px 2px 8px; -webkit-overflow-scrolling: touch; scroll-snap-type: x mandatory; scrollbar-width: none; }
          .tnr-mobile-region-strip::-webkit-scrollbar { display: none; }
          .tnr-mobile-region-pill { scroll-snap-align: start; flex-shrink: 0; }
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
      <header style={{ position: 'relative', zIndex: 160, width: '100%', background: isLight ? 'linear-gradient(180deg, rgba(255,255,255,0.97) 0%, rgba(224,242,254,0.82) 55%, rgba(241,245,249,0.95) 100%)' : 'linear-gradient(180deg, rgba(17,25,46,0.96) 0%, rgba(9,14,28,0.94) 100%)', backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)', borderBottom: `1.5px solid ${isLight ? 'rgba(186,230,253,0.95)' : ui.border}`, boxShadow: isLight ? '0 10px 28px rgba(15,23,42,0.08)' : '0 12px 30px rgba(0,0,0,0.5)', padding: isMobile ? '11px 14px' : '12px 24px' }}>
  <div style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: '8px', position: 'relative' }}>
    <Link href="/" style={{ textDecoration: 'none', color: ui.textMain, minWidth: 0 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', transform: isMobile ? 'scale(0.88)' : 'none', transformOrigin: 'left center' }}><BrandWordmark accentColor={ui.accentBlue} subColor={ui.textMuted} compact={isMobile} /></span>
    </Link>

    {isMobile ? (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {/* Original Top-Right Gear Button */}
        <button type="button" className="tnr-pill-btn" data-active={settingsOpen} aria-expanded={settingsOpen} aria-label="Settings" onClick={() => { setMobileNavOpen(false); setSettingsOpen((v) => !v) }} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', borderRadius: '999px', border: '1.5px solid rgba(2,132,199,0.52)', background: isLight ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : 'rgba(30,41,59,0.92)', color: isLight ? '#0369a1' : ui.textMain, cursor: 'pointer', flexShrink: 0 }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: settingsOpen ? 'rotate(65deg)' : 'rotate(0deg)', transition: 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)' }}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
        {/* Clean 3-Line Hamburger Menu Pill (Auto-Sized, Zero Clipping) */}
        <button type="button" className="tnr-pill-btn tnr-nav-active" aria-expanded={mobileNavOpen} aria-label="Menu" onClick={() => { setSettingsOpen(false); setMobileNavOpen((v) => !v) }} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px', width: 'auto', minWidth: 'unset', minHeight: '38px', padding: '7px 12px', borderRadius: '999px', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', color: '#ffffff', fontSize: '13.5px', fontWeight: 800, cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap' }}>
          {mobileNavOpen ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          )}
          <span>{mobileNavOpen ? 'Close' : 'Menu'}</span>
        </button>

        {/* Full-Width Centered Mobile Settings Card (Zero Left/Right Clipping) */}
        <div aria-hidden={!settingsOpen} className="tnr-settings-glass" style={{ position: 'fixed', left: '14px', right: '14px', top: '72px', width: 'auto', maxWidth: '460px', margin: '0 auto', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.95) 100%)' : 'rgba(15,23,42,0.98)', border: '1.5px solid rgba(56,189,248,0.65)', borderRadius: '22px', padding: '16px', boxShadow: '0 24px 54px rgba(15,23,42,0.28), inset 0 1.5px 0 #ffffff', zIndex: 200, display: 'flex', flexDirection: 'column', gap: '14px', opacity: settingsOpen ? 1 : 0, transform: settingsOpen ? 'translateY(0px) scale(1)' : 'translateY(-14px) scale(0.96)', pointerEvents: settingsOpen ? 'auto' : 'none', transition: 'opacity 0.72s cubic-bezier(0.16, 1, 0.3, 1), transform 0.72s cubic-bezier(0.16, 1, 0.3, 1)' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.06em', color: '#0369a1', marginBottom: '8px' }}>MAP PROJECTION</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '7px' }}>
              {(['globe', 'vector', 'street'] as const).map((m) => (
                <button key={m} type="button" className="tnr-pill-btn" data-active={mapMode === m} onClick={() => setMapMode(m)} style={{ padding: '9px 6px', borderRadius: '14px', border: `1.5px solid ${mapMode === m ? '#0284c7' : 'rgba(148,163,184,0.45)'}`, background: mapMode === m ? 'linear-gradient(155deg, #ffffff 0%, #bae6fd 100%)' : ui.tileBg, color: mapMode === m ? '#0369a1' : ui.textMain, fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}>{m === 'globe' ? '3D Globe' : m === 'vector' ? '2D Map' : 'Street'}</button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.06em', color: '#0369a1' }}>THEME MODE</span>
            <button type="button" role="switch" aria-checked={themeMode === 'dark'} onClick={() => updateA11y(themeMode === 'light' ? 'dark' : 'light', fontScale)} style={{ position: 'relative', display: 'inline-grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', width: '146px', height: '38px', padding: '3px', borderRadius: '999px', border: '1.5px solid #0284c7', background: themeMode === 'dark' ? '#0f172a' : '#e0f2fe', cursor: 'pointer' }}>
              <span aria-hidden="true" style={{ position: 'absolute', top: '3px', bottom: '3px', left: '3px', width: 'calc(50% - 3px)', borderRadius: '999px', background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)', transform: themeMode === 'dark' ? 'translateX(100%)' : 'translateX(0%)', transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }} />
              <span style={{ position: 'relative', zIndex: 1, fontSize: '12.5px', fontWeight: 800, color: themeMode === 'light' ? '#ffffff' : '#94a3b8', textAlign: 'center' }}>Light</span>
              <span style={{ position: 'relative', zIndex: 1, fontSize: '12.5px', fontWeight: 800, color: themeMode === 'dark' ? '#ffffff' : '#0369a1', textAlign: 'center' }}>Dark</span>
            </button>
          </div>
        </div>

        {/* Full-Width Centered 2-Column 3D Frosted Glass Navigation Sheet (No Ugly Arrows, Clean Modern Cards) */}
        <div aria-hidden={!mobileNavOpen} style={{ position: 'fixed', left: '14px', right: '14px', top: '72px', width: 'auto', maxWidth: '460px', margin: '0 auto', borderRadius: '22px', padding: '14px', background: isLight ? 'linear-gradient(160deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.95) 100%)' : 'rgba(15,23,42,0.98)', backdropFilter: 'blur(26px)', WebkitBackdropFilter: 'blur(26px)', border: '1.5px solid rgba(56,189,248,0.65)', boxShadow: '0 24px 54px rgba(15,23,42,0.28), inset 0 1.5px 0 #ffffff', zIndex: 205, opacity: mobileNavOpen ? 1 : 0, transform: mobileNavOpen ? 'translateY(0px) scale(1)' : 'translateY(-14px) scale(0.96)', pointerEvents: mobileNavOpen ? 'auto' : 'none', transition: 'opacity 0.78s cubic-bezier(0.16, 1, 0.3, 1), transform 0.78s cubic-bezier(0.16, 1, 0.3, 1)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px' }}>
            {[
              { href: '/', label: 'Live Radar', active: true },
              { href: '/guide', label: 'Score Guide', active: false },
              { href: '/checklist', label: 'Checklist', active: false },
              { href: '/sources', label: 'Sources', active: false },
              { href: '/about', label: 'About', active: false },
              { href: '/contact', label: 'Contact Us', active: false },
            ].map((item, idx) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => { setMobileNavIdx(idx); setMobileNavOpen(false) }}
                className={`tnr-pill-btn ${item.active ? 'tnr-nav-active' : ''}`}
                style={{
                  padding: '12px 10px',
                  borderRadius: '15px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textDecoration: 'none',
                  fontSize: '14.5px',
                  fontWeight: 600,
                  border: `1.5px solid ${item.active ? '#0284c7' : 'rgba(56,189,248,0.48)'}`,
                  background: item.active
                    ? 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)'
                    : isLight
                      ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)'
                      : 'rgba(30,41,59,0.9)',
                  color: item.active ? '#ffffff' : (isLight ? '#0369a1' : '#f1f5f9'),
                }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    ) : (
      <nav aria-label="Primary Navigation" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '7px' }}>
        {[{ href: '/', label: 'Live Radar', active: true }, { href: '/guide', label: 'Score Guide', active: false }, { href: '/checklist', label: 'Checklist', active: false }, { href: '/sources', label: 'Sources', active: false }, { href: '/about', label: 'About', active: false }].map((nav) => (
          <Link key={nav.href} href={nav.href} className={`tnr-pill-btn ${nav.active ? 'tnr-nav-active' : ''}`} data-active={nav.active} onClick={() => { if (!nav.active) { document.documentElement.classList.add("tnr-page-leaving"); window.setTimeout(() => document.documentElement.classList.remove("tnr-page-leaving"), 1600) } }} style={{ padding: '7px 15px', borderRadius: '999px', border: `1px solid ${nav.active ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.5)' : ui.border)}`, background: nav.active ? 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)' : (isLight ? 'linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(241,245,249,0.62) 100%)' : 'rgba(30,41,59,0.78)'), color: nav.active ? '#ffffff' : ui.textMain, fontSize: '13.5px', fontWeight: 700, textDecoration: 'none' }}>{nav.label}</Link>
        ))}
        <div style={{ position: 'relative' }}>
          <button type="button" className="tnr-pill-btn" data-active={settingsOpen} aria-expanded={settingsOpen} onClick={() => setSettingsOpen((v) => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 16px', borderRadius: '999px', border: `1.5px solid ${settingsOpen ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.5)' : ui.border)}`, background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.82) 55%, rgba(241,245,249,0.78) 100%)' : 'linear-gradient(155deg, rgba(30,41,59,0.88) 0%, rgba(15,23,42,0.74) 100%)', color: settingsOpen && isLight ? '#0369a1' : ui.textMain, fontFamily: 'var(--font-cyber), "Rambla", sans-serif', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: settingsOpen ? 'rotate(65deg)' : 'rotate(0deg)', transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            <span>Settings</span>
          </button>
          <div aria-hidden={!settingsOpen} className="tnr-settings-glass" style={{ position: 'absolute', right: 0, top: 'calc(100% + 9px)', width: '264px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(224,242,254,0.88) 55%, rgba(241,245,249,0.94) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.96) 0%, rgba(9,14,28,0.92) 100%)', border: `1.5px solid ${isLight ? 'rgba(56,189,248,0.45)' : ui.borderStrong}`, borderRadius: '16px', padding: '14px', boxShadow: isLight ? '0 18px 38px rgba(2,132,199,0.16), 0 4px 0 rgba(148,163,184,0.25), inset 0 1.5px 0 rgba(255,255,255,0.98)' : '0 18px 40px rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', flexDirection: 'column', gap: '12px', opacity: settingsOpen ? 1 : 0, transform: settingsOpen ? 'translateY(0px) scale(1)' : 'translateY(-10px) scale(0.96)', pointerEvents: settingsOpen ? 'auto' : 'none' }}>
            <div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, letterSpacing: '0.05em', color: ui.textMuted, marginBottom: '6px' }}>MAP PROJECTION</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px' }}>
                {(['globe', 'vector', 'street'] as const).map((m) => (
                  <button key={m} type="button" className="tnr-pill-btn" data-active={mapMode === m} onClick={() => setMapMode(m)} style={{ padding: '6px 4px', borderRadius: '999px', border: `1px solid ${mapMode === m ? '#0284c7' : ui.border}`, background: mapMode === m ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.92) 100%)' : ui.tileBg, color: mapMode === m ? '#0369a1' : ui.textMain, fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>{m === 'globe' ? '3D Globe' : m === 'vector' ? '2D Map' : 'Street'}</button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 700, letterSpacing: '0.05em', color: ui.textMuted }}>THEME MODE</span>
              <button type="button" role="switch" aria-checked={themeMode === 'dark'} aria-label="Toggle Light and Dark Mode" onClick={() => updateA11y(themeMode === 'light' ? 'dark' : 'light', fontScale)} style={{ position: 'relative', display: 'inline-grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', width: '134px', height: '32px', padding: '3px', borderRadius: '999px', border: `1.5px solid ${themeMode === 'dark' ? '#38bdf8' : 'rgba(2,132,199,0.45)'}`, background: themeMode === 'dark' ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' : 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.88) 100%)', boxShadow: 'inset 0 2px 4px rgba(15,23,42,0.12)', cursor: 'pointer' }}>
                <span aria-hidden="true" style={{ position: 'absolute', top: '2.5px', bottom: '2.5px', left: '2.5px', width: 'calc(50% - 2.5px)', borderRadius: '999px', background: themeMode === 'dark' ? 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)' : 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)', boxShadow: '0 3px 10px rgba(2,132,199,0.38), inset 0 1px 0 rgba(255,255,255,0.55)', transform: themeMode === 'dark' ? 'translateX(100%)' : 'translateX(0%)', transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }} />
                <span style={{ position: 'relative', zIndex: 1, fontSize: '11.5px', fontWeight: 700, color: themeMode === 'light' ? '#ffffff' : '#94a3b8', textAlign: 'center', transition: 'color 0.35s ease' }}>Light</span>
                <span style={{ position: 'relative', zIndex: 1, fontSize: '11.5px', fontWeight: 700, color: themeMode === 'dark' ? '#ffffff' : '#0369a1', textAlign: 'center', transition: 'color 0.35s ease' }}>Dark</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    )}
  </div>
</header>
<div aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, background: isLight ? 'radial-gradient(circle at 18% 12%, rgba(56,189,248,0.12) 0%, transparent 45%), radial-gradient(circle at 84% 22%, rgba(14,165,233,0.09) 0%, transparent 48%), linear-gradient(180deg, #f4f7fb 0%, #e9eef5 100%)' : 'radial-gradient(circle at 20% 10%, rgba(14,165,233,0.14) 0%, transparent 45%), #060a14' }} />
<main style={{ position: 'relative', zIndex: 1, maxWidth: '1240px', margin: '0 auto', padding: isMobile ? '10px 12px 28px' : '12px 24px 36px', display: 'flex', flexDirection: 'column', gap: '12px', opacity: homeLanded ? 1 : 0, transition: 'opacity 1.8s cubic-bezier(0.16,1,0.3,1)' }}>
  <section aria-label="Region Status Summary" style={{ position: 'relative', zIndex: 35, background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(241,245,249,0.88) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.94) 0%, rgba(9,14,28,0.88) 100%)', backdropFilter: 'blur(16px)', borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.85)' : ui.border}`, borderRight: `1px solid ${isLight ? 'rgba(203,213,225,0.85)' : ui.border}`, borderBottom: `1px solid ${isLight ? 'rgba(203,213,225,0.85)' : ui.border}`, borderLeft: `5px solid ${riskInfo.borderColor}`, borderRadius: '16px', padding: isMobile ? '10px 12px' : '11px 16px', boxShadow: isLight ? '0 12px 28px rgba(15,23,42,0.06), 0 3px 0 rgba(148,163,184,0.25), inset 0 1.5px 0 rgba(255,255,255,0.95)' : '0 12px 30px rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
    <AnimatedRegionHeader regionKey={selectedRegion.regionCode}
      titleNode={<div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}><RegionFlagBadge code={selectedRegion.regionCode} width={26} height={16} /><h1 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: ui.textMain, letterSpacing: '-0.02em' }}>{globalOverview ? 'Global Overview' : canadaOverview ? 'Canada Overview' : selectedRegion.name}</h1></div>}
      badgeNode={(() => {
        const brewInfo = brewingByRegion[selectedRegion.regionCode] || { score: 31, topic: 'Routine Grid & Cyber Watch' }
        const brewSc = brewInfo.score
        const brewBorder = brewSc > 80 ? '#ef4444' : brewSc > 60 ? '#fb923c' : brewSc > 30 ? '#f59e0b' : '#34d399'
        const brewDot = brewSc > 80 ? '#dc2626' : brewSc > 60 ? '#ea580c' : brewSc > 30 ? '#f59e0b' : '#10b981'
        const brewBg = brewSc > 30 ? 'linear-gradient(160deg, rgba(255,255,255,0.92) 0%, rgba(254,243,199,0.92) 52%, rgba(245,158,11,0.28) 100%)' : 'linear-gradient(160deg, rgba(255,255,255,0.92) 0%, rgba(220,252,231,0.92) 52%, rgba(52,211,153,0.28) 100%)'
        return isMobile ? (
                        <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'stretch', gap: '10px' }}>
                          {/* Card 1: Regional Stability Index */}
                          <div style={{ padding: '12px 13px', borderRadius: '18px', background: liveSelectedScore > 60 ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(255,237,213,0.94) 100%)' : liveSelectedScore > 30 ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(254,243,199,0.94) 100%)' : 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(220,252,231,0.94) 100%)', border: `1.5px solid ${riskInfo.borderColor}`, boxShadow: `0 10px 24px ${riskInfo.borderColor}28, 0 3px 0 ${riskInfo.borderColor}66, inset 0 2px 1px #ffffff`, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: liveSelectedScore > 60 ? '#ea580c' : liveSelectedScore > 30 ? '#f59e0b' : '#10b981', boxShadow: `0 0 8px ${riskInfo.borderColor}`, flexShrink: 0 }} />
                              <span style={{ fontSize: '10.5px', fontWeight: 800, letterSpacing: '0.05em', color: '#475569', textTransform: 'uppercase' }}>Stability Index</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: '21px', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}><AnimatedScoreCounter value={liveSelectedScore} /><span style={{ fontSize: '13px', fontWeight: 700, color: '#64748b' }}>/100</span></strong>
                              <span style={{ fontSize: '11.5px', fontWeight: 800, color: liveSelectedScore > 60 ? '#c2410c' : liveSelectedScore > 30 ? '#b45309' : '#047857' }}>{liveSelectedScore > 30 ? riskInfo.level : 'Normal'}</span>
                            </div>
                            <div style={{ width: '100%', height: '7px', borderRadius: '999px', background: 'rgba(15,23,42,0.08)', overflow: 'hidden', padding: '1px' }}>
                              <div style={{ width: `${Math.max(12, Math.min(100, liveSelectedScore))}%`, height: '100%', borderRadius: '999px', background: liveSelectedScore > 60 ? 'linear-gradient(90deg, #fb923c, #ea580c)' : liveSelectedScore > 30 ? 'linear-gradient(90deg, #fbbf24, #f59e0b)' : 'linear-gradient(90deg, #34d399, #10b981)', transition: 'width 1.2s cubic-bezier(0.16, 1, 0.3, 1)' }} />
                            </div>
                          </div>

                          {/* Card 2: Early Signal Radar */}
                          <div style={{ padding: '12px 13px', borderRadius: '18px', background: brewBg, border: `1.5px solid ${brewBorder}`, boxShadow: `0 10px 24px ${brewBorder}28, 0 3px 0 ${brewBorder}66, inset 0 2px 1px #ffffff`, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: brewDot, boxShadow: `0 0 8px ${brewDot}`, flexShrink: 0 }} />
                              <span style={{ fontSize: '10.5px', fontWeight: 800, letterSpacing: '0.05em', color: '#475569', textTransform: 'uppercase' }}>Early Radar</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: '21px', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}><AnimatedScoreCounter value={brewSc} /><span style={{ fontSize: '13px', fontWeight: 700, color: '#64748b' }}>/100</span></strong>
                              <span style={{ fontSize: '11.5px', fontWeight: 800, color: brewSc > 60 ? '#c2410c' : brewSc > 30 ? '#b45309' : '#047857' }}>{brewSc > 60 ? 'Elevated' : brewSc > 30 ? 'Watch' : 'Calm'}</span>
                            </div>
                            <div style={{ width: '100%', height: '7px', borderRadius: '999px', background: 'rgba(15,23,42,0.08)', overflow: 'hidden', padding: '1px' }}>
                              <div style={{ width: `${Math.max(12, Math.min(100, brewSc))}%`, height: '100%', borderRadius: '999px', background: brewSc > 60 ? 'linear-gradient(90deg, #fb923c, #ea580c)' : brewSc > 30 ? 'linear-gradient(90deg, #fbbf24, #f59e0b)' : 'linear-gradient(90deg, #34d399, #10b981)', transition: 'width 1.2s cubic-bezier(0.16, 1, 0.3, 1)' }} />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 15px', borderRadius: '999px', background: liveSelectedScore > 30 ? 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(254,243,199,0.92) 52%, rgba(245,158,11,0.3) 100%)' : 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(220,252,231,0.92) 52%, rgba(52,211,153,0.3) 100%)', border: `1.5px solid ${riskInfo.borderColor}`, boxShadow: `0 6px 16px ${riskInfo.borderColor}2e, 0 2.5px 0 ${riskInfo.borderColor}77, inset 0 1.5px 1px rgba(255,255,255,0.96)`, color: '#0f172a', fontSize: '13.5px', fontWeight: 800 }}>
                            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: liveSelectedScore > 60 ? '#ea580c' : liveSelectedScore > 30 ? '#f59e0b' : '#10b981', flexShrink: 0 }} />
                            <span>{liveSelectedScore > 30 ? riskInfo.level : 'All Systems Normal'} {'\u2022'} <AnimatedScoreCounter value={liveSelectedScore} />/100</span>
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '5px 11px', borderRadius: '999px', whiteSpace: 'nowrap', background: brewBg, border: `1.5px solid ${brewBorder}`, boxShadow: `0 6px 16px ${brewBorder}26, 0 2.5px 0 ${brewBorder}66, inset 0 1.5px 1px rgba(255,255,255,0.96)`, color: '#0f172a', fontSize: '13.5px', fontWeight: 800 }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: brewDot, flexShrink: 0 }} />
                            <span>Early Signal Radar {'\u2022'} <AnimatedScoreCounter value={brewSc} />/100</span>
                          </span>
                        </div>
                      )
      })()}
      timeNode={<span style={{ fontSize: '13.5px', color: ui.textMuted }}>{lastOfflineSync ? `Updated ${lastOfflineSync}` : 'Syncing live telemetry...'}</span>}
    />
    <div style={{ width: isMobile ? '100%' : 'auto', display: isMobile ? 'grid' : 'flex', gridTemplateColumns: isMobile ? '1fr 1fr' : undefined, alignItems: 'center', gap: '9px' }}>
      <button type="button" className="tnr-brief-cta" onClick={() => { const next = !modalOpen; setBriefAccordion(null); setModalOpen(next); if (next) setShareOpen(false) }} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '7px 16px', borderRadius: '999px', border: `1.5px solid ${isLight ? 'rgba(2,132,199,0.45)' : 'rgba(56,189,248,0.45)'}`, background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.95) 0%, rgba(224,242,254,0.88) 52%, rgba(186,230,253,0.58) 100%)' : 'rgba(12,74,110,0.75)', color: isLight ? '#0369a1' : '#e0f2fe', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer', boxShadow: isLight ? '0 6px 16px rgba(2,132,199,0.16), 0 2.5px 0 rgba(2,132,199,0.32), inset 0 1.5px 1px rgba(255,255,255,0.96)' : 'none' }}>
        <span style={{ fontFamily: 'var(--font-cyber), "Rambla", sans-serif', letterSpacing: '0.01em' }}>{modalOpen ? 'Close Brief' : 'Situation Brief'}</span>
      </button>
      <button
        type="button"
        className="tnr-pill-btn"
        data-active={shareOpen}
        aria-expanded={shareOpen}
        onClick={() => {
          const next = !shareOpen
          setShareOpen(next)
          if (next) setModalOpen(false)
        }}
        style={{
          padding: '7px 16px',
          borderRadius: '999px',
          border: `1.5px solid ${shareOpen ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.5)' : ui.border)}`,
          background: isLight
            ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.75) 55%, rgba(241,245,249,0.85) 100%)'
            : 'rgba(30,41,59,0.8)',
          color: shareOpen && isLight ? '#0369a1' : ui.textMain,
          fontSize: '13.5px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {shareOpen ? 'Close Share' : 'Share'}
      </button>
    </div>
  </section>
  {(() => {
    const p = getRegionSharePayload()
    const eu = encodeURIComponent(p.url), et = encodeURIComponent(p.text), es = encodeURIComponent(p.title)
    const slowCloseShare = () => window.setTimeout(() => setShareOpen(false), 1100)
    const sharePlatforms = [
      {
        name: 'X / Twitter',
        href: `https://twitter.com{et}&url=${eu}`,
        accent: '#0f172a',
        tint: 'rgba(226,232,240,0.92)',
        edge: 'rgba(15,23,42,0.22)',
        icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
      },
      {
        name: 'Facebook',
        href: `https://facebook.com{eu}`,
        accent: '#1877f2',
        tint: 'rgba(219,234,254,0.95)',
        edge: 'rgba(24,119,242,0.28)',
        icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/></svg>,
      },
      {
        name: 'LinkedIn',
        href: `https://linkedin.com{eu}`,
        accent: '#0a66c2',
        tint: 'rgba(224,242,254,0.95)',
        edge: 'rgba(10,102,194,0.28)',
        icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>,
      },
      {
        name: 'WhatsApp',
        href: `https://wa.me{et}%20${eu}`,
        accent: '#16a34a',
        tint: 'rgba(220,252,231,0.95)',
        edge: 'rgba(22,163,74,0.28)',
        icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2m5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.15.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.29 2.33 1.44.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.15.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.7-.17 1.38z"/></svg>,
      },
      {
        name: 'Email',
        href: `mailto:?subject=${es}&body=${et}%0A%0A${eu}`,
        accent: '#0284c7',
        tint: 'rgba(224,242,254,0.95)',
        edge: 'rgba(2,132,199,0.28)',
        icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>,
      },
    ]
    return (
      <div aria-hidden={!shareOpen} style={{ marginTop: shareOpen ? '0px' : '-12px', display: 'grid', gridTemplateRows: shareOpen ? '1fr' : '0fr', opacity: shareOpen ? 1 : 0, pointerEvents: shareOpen ? 'auto' : 'none', transition: 'margin-top 1.25s cubic-bezier(0.16, 1, 0.3, 1), grid-template-rows 1.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1)' }}>
        <div style={{ minHeight: 0, overflow: 'hidden' }}>
          <section aria-label="Share Region Radar" style={{ background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(241,245,249,0.92) 100%)' : 'rgba(17,25,46,0.94)', borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderRight: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderBottom: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderLeft: '5px solid #0284c7', borderRadius: '18px', padding: isMobile ? '14px 16px' : '15px 22px', boxShadow: isLight ? '0 12px 28px rgba(15,23,42,0.06), 0 3px 0 rgba(148,163,184,0.22), inset 0 1.5px 0 rgba(255,255,255,0.96)' : '0 12px 30px rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ width: isMobile ? '100%' : 'auto', display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', gap: '12px', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}><span style={{ fontSize: '15px', fontWeight: 800, color: ui.textMain, letterSpacing: '-0.01em' }}>Share {selectedRegion.name.split(',')[0]} Telemetry</span>{isMobile && <button type="button" className="tnr-pill-btn" onClick={() => setShareOpen(false)} style={{ padding: '5px 14px', borderRadius: '999px', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', color: '#ffffff', fontSize: '12.5px', fontWeight: 800, cursor: 'pointer' }}>Close ▲</button>}</div>
              <div
                onMouseLeave={() => setShareHoverIdx(0)}
                style={{
                  position: 'relative',
                  width: isMobile ? '100%' : 'auto',
                  display: 'grid',
                  gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(6, minmax(108px, 1fr))',
                  gap: isMobile ? '9px' : '0px',
                  alignItems: 'center',
                  padding: isMobile ? '0px' : '4px',
                  borderRadius: isMobile ? '0px' : '999px',
                  background: isMobile ? 'transparent' : (isLight ? 'rgba(241,245,249,0.92)' : 'rgba(15, 23, 42, 0.88)'),
                  border: isMobile ? 'none' : `1px solid ${isLight ? 'rgba(203,213,225,0.9)' : ui.borderStrong}`,
                }}
              >
                {!isMobile && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      top: '4px',
                      bottom: '4px',
                      left: '4px',
                      width: 'calc((100% - 8px) / 6)',
                      borderRadius: '999px',
                      background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                      boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
                      transform: `translateX(${Math.min(shareHoverIdx, 5) * 100}%)`,
                      transition: 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: 'none',
                      zIndex: 0,
                    }}
                  />
                )}
                <button
                  type="button"
                  onMouseEnter={() => setShareHoverIdx(0)}
                  onClick={() => { handleCopyShareLink(); slowCloseShare() }}
                  className={isMobile ? 'tnr-pill-btn' : undefined}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: isMobile ? '9px 12px' : '6px 10px',
                    borderRadius: '999px',
                    border: isMobile ? '1.5px solid rgba(56,189,248,0.52)' : 'none',
                    background: isMobile ? (isLight ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : '#1e293b') : 'transparent',
                    color: isMobile ? (isLight ? '#0369a1' : '#f1f5f9') : (shareHoverIdx === 0 ? '#ffffff' : ui.textSub),
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'color 0.32s ease',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                  <span>{shareCopied ? 'Copied ✓' : 'Copy Link'}</span>
                </button>
                {sharePlatforms.map((n, pIdx) => {
                  const slot = pIdx + 1
                  const active = shareHoverIdx === slot
                  return (
                    <a
                      key={n.name}
                      href={n.href}
                      target={n.name === 'Email' ? undefined : '_blank'}
                      rel={n.name === 'Email' ? undefined : 'noopener noreferrer'}
                      onMouseEnter={() => setShareHoverIdx(slot)}
                      onClick={slowCloseShare}
                      className={isMobile ? 'tnr-pill-btn' : undefined}
                      style={{
                        position: 'relative',
                        zIndex: 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        padding: isMobile ? '9px 12px' : '6px 10px',
                        borderRadius: '999px',
                        border: isMobile ? '1.5px solid rgba(56,189,248,0.52)' : 'none',
                        background: isMobile ? (isLight ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : '#1e293b') : 'transparent',
                        color: isMobile ? (isLight ? '#0369a1' : '#f1f5f9') : (active ? '#ffffff' : ui.textSub),
                        fontSize: '13px',
                        fontWeight: 700,
                        textDecoration: 'none',
                        transition: 'color 0.32s ease',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {n.icon}
                      <span>{n.name}</span>
                    </a>
                  )
                })}
              </div>
            </div>
            {!isMobile && (<button
              type="button"
              className="tnr-pill-btn"
              onClick={() => setShareOpen(false)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                minHeight: '39px',
                padding: '6px 18px',
                borderRadius: '999px',
                border: '1.5px solid #0284c7',
                background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)',
                boxShadow: '0 8px 20px rgba(2,132,199,0.36), 0 3px 0 rgba(3,105,161,0.45), inset 0 2px 1px rgba(255,255,255,0.68)',
                color: '#ffffff',
                fontSize: '13.5px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <span>Close ▲</span>
            </button>)}
          </section>
        </div>
      </div>
    )
  })()}
  <div aria-hidden={!modalOpen} style={{ marginTop: modalOpen ? '0px' : '-12px', display: 'grid', gridTemplateRows: modalOpen ? '1fr' : '0fr', opacity: modalOpen ? 1 : 0, pointerEvents: modalOpen ? 'auto' : 'none', transition: 'margin-top 1.25s cubic-bezier(0.16, 1, 0.3, 1), grid-template-rows 1.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1)' }}>
    <div style={{ minHeight: 0, overflow: 'hidden' }}>
      <section aria-label="Situation Briefing Stage" style={{ background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.85) 55%, rgba(241,245,249,0.92) 100%)' : 'rgba(17,25,46,0.94)', borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderRight: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderBottom: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderLeft: `5px solid ${riskInfo.borderColor}`, borderRadius: '18px', padding: isMobile ? '16px' : '20px 22px', boxShadow: isLight ? '0 14px 32px rgba(15,23,42,0.07), 0 3px 0 rgba(148,163,184,0.25), inset 0 1.5px 0 rgba(255,255,255,0.96)' : '0 14px 32px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div><span style={{ fontSize: '11.5px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Regional Stability Index • {liveSelectedScore}/100 ({riskInfo.level})</span><p style={{ margin: '3px 0 0 0', fontSize: '14.5px', color: ui.textSub }}>{selectedRegion.briefingSummary || riskInfo.summary}</p></div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="tnr-pill-btn" data-active={shareCopied} onClick={handleCopyShareLink} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 15px', borderRadius: '999px', border: `1.5px solid ${shareCopied ? '#059669' : (isLight ? 'rgba(2,132,199,0.45)' : 'rgba(56,189,248,0.45)')}`, background: shareCopied ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(209,250,229,0.92) 55%, rgba(167,243,208,0.72) 100%)' : (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.88) 55%, rgba(186,230,253,0.6) 100%)' : 'linear-gradient(155deg, rgba(30,41,59,0.92) 0%, rgba(12,74,110,0.75) 100%)'), color: shareCopied ? '#065f46' : (isLight ? '#0369a1' : '#e0f2fe'), fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>{shareCopied ? 'Copied ✓' : 'Copy Brief Link'}</button>
            <button type="button" className="tnr-pill-btn" onClick={() => setModalOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '39px', padding: '6px 18px', borderRadius: '999px', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', boxShadow: '0 8px 20px rgba(2,132,199,0.36), 0 3px 0 rgba(3,105,161,0.45), inset 0 2px 1px rgba(255,255,255,0.68)', color: '#ffffff', fontSize: '13.5px', fontWeight: 800, cursor: 'pointer' }}><span>Close ▲</span></button>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          {[{ id: 'actions' as const, title: 'Recommended Citizen Actions & Official Portal', sub: 'Verified local steps & government portal', body: <div style={{ paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>{countryGuidance.steps.map((s) => <div key={s} style={{ padding: '8px 11px', borderRadius: '9px', background: ui.cardBg, border: `1px solid ${ui.border}`, fontSize: '13.5px', color: ui.textSub }}>{s}</div>)}</div> }, { id: 'scoring' as const, title: 'How 0–100 Infrastructure Scores Work', sub: 'Severity bands & sector weighting', body: <div style={{ paddingTop: '10px', fontSize: '13.5px', color: ui.textSub }}>0–30 Low Risk • 31–60 Moderate • 61–80 Elevated • 81–100 High Alert</div> }, {
  id: 'checklist' as const,
  title: `72-Hour Household Readiness Checklist (${checkedIds.length}/${READINESS_ITEMS.length} Ready • ${Math.round((checkedIds.length / READINESS_ITEMS.length) * 100)}%)`,
  sub: 'Interactive 0–100% completion tracker & printable emergency kit list',
  body: (() => {
    const pct = Math.round((checkedIds.length / READINESS_ITEMS.length) * 100)
    return (
      <div style={{ paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Top 0-100% Emerald Green Crystal Progress Bar + Print & Reset Actions */}
        <div style={{ padding: '12px 14px', borderRadius: '14px', background: isLight ? 'linear-gradient(155deg, #ffffff 0%, #ecfdf5 100%)' : 'rgba(6,78,59,0.28)', border: `1.5px solid ${pct === 100 ? '#10b981' : 'rgba(16,185,129,0.45)'}`, boxShadow: '0 6px 16px rgba(16,185,129,0.12), inset 0 1.5px 0 rgba(255,255,255,0.95)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '14.5px', fontWeight: 800, color: isLight ? '#065f46' : '#6ee7b7' }}>
                Readiness Completion: {pct}% ({checkedIds.length}/{READINESS_ITEMS.length})
              </span>
              {pct === 100 && <span style={{ padding: '2px 10px', borderRadius: '999px', background: '#10b981', color: '#ffffff', fontSize: '11.5px', fontWeight: 800 }}>72-Hour Ready ✓</span>}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="tnr-pill-btn"
                onClick={() => { if (typeof window !== 'undefined') window.print() }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 13px', borderRadius: '999px', border: '1.5px solid #059669', background: 'linear-gradient(155deg, #34d399 0%, #059669 100%)', color: '#ffffff', fontSize: '12.5px', fontWeight: 800, cursor: 'pointer' }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                <span>Print Checklist</span>
              </button>
              {checkedIds.length > 0 && (
                <button
                  type="button"
                  className="tnr-pill-btn"
                  onClick={resetChecklist}
                  style={{ padding: '5px 12px', borderRadius: '999px', border: `1px solid ${ui.borderStrong}`, background: ui.cardBg, color: ui.textMain, fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          {/* Sweeping 0-100% Green Crystal Bar */}
          <div style={{ position: 'relative', width: '100%', height: '15px', borderRadius: '999px', background: isLight ? 'rgba(209,250,229,0.75)' : 'rgba(15,23,42,0.85)', border: '1px solid rgba(16,185,129,0.45)', overflow: 'hidden', padding: '2px', boxShadow: 'inset 0 2px 5px rgba(6,78,59,0.18), inset 0 -1px 1px rgba(255,255,255,0.9)' }}>
            <div style={{ position: 'relative', overflow: 'hidden', width: `${pct}%`, height: '100%', borderRadius: '999px', background: 'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.08) 48%, rgba(0,0,0,0.12) 100%), linear-gradient(90deg, #34d399 0%, #10b981 52%, #059669 100%)', boxShadow: '0 2px 10px rgba(16,185,129,0.55), inset 0 1.5px 1px rgba(255,255,255,0.9)', transition: 'width 1.15s cubic-bezier(0.16, 1, 0.3, 1)' }}>
              {pct > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '40%', background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0) 100%)', animation: 'tnrCrystalShimmer 3.6s ease-in-out infinite', pointerEvents: 'none' }} />}
            </div>
          </div>
        </div>

        {/* All 11 Large Interactive Checklist Items with Soft Shake on Selection */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {READINESS_ITEMS.map((it) => {
            const isChecked = checkedIds.includes(it.id)
            const isShaking = lastCheckedPulse === it.id
            return (
              <label
                key={it.id}
                className={isShaking ? 'tnr-check-shake' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 15px',
                  borderRadius: '13px',
                  background: isChecked
                    ? (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(209,250,229,0.9) 100%)' : 'rgba(6,78,59,0.42)')
                    : (isLight ? 'rgba(255,255,255,0.95)' : ui.cardBg),
                  border: `1.5px solid ${isChecked ? '#10b981' : (isLight ? 'rgba(203,213,225,0.88)' : ui.border)}`,
                  boxShadow: isChecked ? '0 6px 16px rgba(16,185,129,0.16), inset 0 1.5px 0 rgba(255,255,255,0.98)' : '0 3px 10px rgba(15,23,42,0.04)',
                  cursor: 'pointer',
                  transition: 'background 0.75s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.65s ease, box-shadow 0.75s ease',
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleChecklistItem(it.id)}
                  style={{ width: '21px', height: '21px', accentColor: '#059669', cursor: 'pointer', flexShrink: 0 }}
                />
                <span style={{ fontSize: '15.5px', fontWeight: isChecked ? 700 : 600, color: isChecked ? (isLight ? '#065f46' : '#a7f3d0') : ui.textMain, lineHeight: 1.45, transition: 'color 0.55s ease' }}>
                  {it.label}
                </span>
              </label>
            )
          })}
        </div>
      </div>
    )
  })(),
}].map((acc) => {
            const isOpen = briefAccordion === acc.id
            return (
              <div key={acc.id} className="tnr-acc-item" style={{ background: isOpen ? (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.99) 0%, rgba(224,242,254,0.92) 48%, rgba(186,230,253,0.68) 100%)' : 'linear-gradient(155deg, rgba(30,41,59,0.94) 0%, rgba(12,74,110,0.78) 100%)') : (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(240,249,255,0.84) 52%, rgba(226,232,240,0.74) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.92) 0%, rgba(15,23,42,0.84) 100%)'), borderTop: `1.5px solid ${isOpen ? '#0284c7' : (isLight ? 'rgba(203,213,225,0.9)' : ui.border)}`, borderRight: `1.5px solid ${isOpen ? '#0284c7' : (isLight ? 'rgba(203,213,225,0.9)' : ui.border)}`, borderBottom: `1.5px solid ${isOpen ? '#0284c7' : (isLight ? 'rgba(203,213,225,0.9)' : ui.border)}`, borderLeft: '5px solid #0284c7', borderRadius: '15px', padding: '14px 16px' }}>
                <button type="button" aria-expanded={isOpen} onClick={() => setBriefAccordion(isOpen ? null : acc.id)} style={{ width: '100%', background: 'transparent', border: 'none', padding: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', color: ui.textMain, cursor: 'pointer', textAlign: 'left' }}>
                  <span><strong style={{ display: 'block', fontSize: '15px', fontWeight: 700 }}>{acc.title}</strong><span style={{ display: 'block', fontSize: '12.5px', color: ui.textMuted, marginTop: '2px' }}>{acc.sub}</span></span>
                  <span className="tnr-acc-cross-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', background: isOpen ? 'linear-gradient(145deg, #0284c7 0%, #2563eb 100%)' : (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.88) 100%)' : 'rgba(30,41,59,0.9)'), border: `1.5px solid ${isOpen ? '#0284c7' : 'rgba(56,189,248,0.45)'}`, color: isOpen ? '#ffffff' : '#0284c7' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)', transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                  </span>
                </button>
                <div style={{ display: 'grid', gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'auto' : 'none', transition: 'grid-template-rows 1.05s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.88s cubic-bezier(0.16, 1, 0.3, 1)' }}><div style={{ minHeight: 0, overflow: 'hidden' }}>{acc.body}</div></div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  </div>
  <section aria-label="Sector Indicators" style={{ display: 'grid', gridTemplateColumns: isMobile ? (isTabletPort ? 'repeat(4, 1fr)' : '1fr 1fr') : 'repeat(4, 1fr)', gap: '12px' }}>
    {[
      { tabId: 'telecom' as const, l: 'Telecom / Cyber', val: effectiveSectors.telecomScore, accent: '#0284c7' },
      { tabId: 'supply' as const, l: 'Supply Chain', val: effectiveSectors.supplyChainScore, accent: '#2563eb' },
      { tabId: 'power' as const, l: 'Power / Water / Weather', val: effectiveSectors.powerWaterScore, accent: '#d97706' },
      { tabId: 'health' as const, l: 'Healthcare', val: effectiveSectors.healthcareScore, accent: '#059669' },
    ].map((sec) => {
      const st = getCategoryStatusStyle(sec.val)
      return (
        <button key={sec.l} type="button" className="tnr-pill-btn" onClick={() => { setFeedTab(sec.tabId); setPulseDrawerOpen(false); setZoneMenuOpen(false); setFeedOpen(true); smoothScrollToCitizenPulse() }} style={{ textAlign: 'left', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(224,242,254,0.62) 52%, rgba(241,245,249,0.92) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.94) 0%, rgba(9,14,28,0.88) 100%)', borderTop: `1.5px solid ${isLight ? 'rgba(255,255,255,0.98)' : ui.border}`, borderRight: `1.5px solid ${isLight ? 'rgba(148,163,184,0.45)' : ui.border}`, borderBottom: `1.5px solid ${isLight ? 'rgba(148,163,184,0.5)' : ui.border}`, borderLeft: `5px solid ${st.border}`, borderRadius: '16px', padding: '13px 15px 11px', display: 'flex', flexDirection: 'column', gap: '9px', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', width: '100%' }}>
            <span style={{ fontSize: '15.5px', fontWeight: 700, color: isLight ? '#273548' : '#e2e8f0' }}>{sec.l}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: '54px', minHeight: '38px', padding: '6px 14px', borderRadius: '13px', background: `linear-gradient(155deg, rgba(255,255,255,0.78) 0%, ${st.pillBg} 46%, ${st.pillBorder}55 100%)`, border: `1.5px solid ${st.pillBorder}` }}>
              <span style={{ fontSize: '18px', fontWeight: 700, color: '#334155' }}><AnimatedScoreCounter value={sec.val} /></span>
            </span>
          </div>
          <AnimatedSectorBar regionKey={`${selectedRegion.regionCode}-${barResetKey}`} value={sec.val} color={st.border} trackBg={ui.tileBg} />
        </button>
      )
    })}
  </section>
  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '305px 1fr', gap: '12px', alignItems: 'stretch' }}>
    {isMobile && (
      <section
        aria-label="Mobile & Tablet Region Selector"
        style={{
          background: isLight
            ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(224,242,254,0.78) 52%, rgba(241,245,249,0.94) 100%)'
            : 'linear-gradient(155deg, rgba(17,25,46,0.95) 0%, rgba(9,14,28,0.92) 100%)',
          backdropFilter: 'blur(20px) saturate(170%)',
          WebkitBackdropFilter: 'blur(20px) saturate(170%)',
          border: `1.5px solid ${isLight ? 'rgba(56,189,248,0.45)' : ui.borderStrong}`,
          borderRadius: '18px',
          padding: isTabletPort ? '14px 16px' : '12px 14px',
          boxShadow: isLight
            ? '0 12px 28px rgba(2,132,199,0.10), 0 3px 0 rgba(148,163,184,0.24), inset 0 1.5px 0 rgba(255,255,255,0.98)'
            : '0 12px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'inline-grid', gridTemplateColumns: '1fr 1fr', background: isLight ? 'rgba(224,242,254,0.85)' : ui.tileBg, border: '1.5px solid rgba(56,189,248,0.45)', borderRadius: '999px', padding: '3px', minWidth: '175px' }}>
            <button type="button" onClick={() => { setViewScope('Canada'); setCanadaOverview(false); setGlobalOverview(false); if (!selectedRegion.regionCode.startsWith('CA-')) { const onReg = regions.find((r) => r.regionCode === 'CA-ON') || regions[0]; if (onReg) { setSelectedRegion(onReg); resetCamera('Canada', onReg) } } }} style={{ padding: '5px 12px', borderRadius: '999px', border: 'none', fontSize: '12.5px', fontWeight: 800, cursor: 'pointer', background: viewScope === 'Canada' ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'transparent', color: viewScope === 'Canada' ? '#ffffff' : ui.textMain }}>Canada</button>
            <button type="button" onClick={() => { setViewScope('Global'); setCanadaOverview(false); setGlobalOverview(false); if (selectedRegion.regionCode.startsWith('CA-')) { const usReg = regions.find((r) => r.regionCode === 'US') || regions.find((r) => !r.regionCode.startsWith('CA-')); if (usReg) { setSelectedRegion(usReg); resetCamera('Global', usReg) } } }} style={{ padding: '5px 12px', borderRadius: '999px', border: 'none', fontSize: '12.5px', fontWeight: 800, cursor: 'pointer', background: viewScope === 'Global' ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'transparent', color: viewScope === 'Global' ? '#ffffff' : ui.textMain }}>Global</button>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={viewScope === 'Canada' ? 'Filter province...' : 'Filter country...'}
            style={{
              width: isTabletPort ? '230px' : '100%',
              padding: '7px 12px',
              borderRadius: '11px',
              border: `1.5px solid ${isLight ? 'rgba(2,132,199,0.38)' : ui.borderStrong}`,
              background: isLight ? '#ffffff' : ui.innerBg,
              color: ui.textMain,
              fontSize: '14px',
              fontWeight: 600,
              outline: 'none',
            }}
          />
        </div>
        <div
          className={isTabletPort ? undefined : 'tnr-mobile-region-strip'}
          style={isTabletPort ? { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' } : undefined}
        >
          {sortedAllRegions
            .filter((r) => (viewScope === 'Canada' ? r.regionCode.startsWith('CA-') : !r.regionCode.startsWith('CA-')) && r.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
            .map((reg) => {
              const isAct = selectedRegion.regionCode === reg.regionCode
              const sc = getRegionLiveScore(reg)
              return (
                <button
                  key={reg.id}
                  type="button"
                  className="tnr-pill-btn tnr-mobile-region-pill"
                  data-active={isAct}
                  onClick={() => {
                    setSelectedRegion(reg)
                    resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global', reg)
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '9px',
                    padding: '9px 14px',
                    borderRadius: '14px',
                    border: `1.5px solid ${isAct ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.48)' : ui.border)}`,
                    background: isAct
                      ? 'linear-gradient(155deg, #ffffff 0%, #bae6fd 100%)'
                      : isLight
                        ? 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(241,245,249,0.88) 100%)'
                        : 'rgba(30,41,59,0.88)',
                    color: isAct ? '#0369a1' : ui.textMain,
                    fontSize: '14px',
                    fontWeight: isAct ? 800 : 700,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <RegionFlagBadge code={reg.regionCode} width={20} height={13} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span>
                  </span>
                  {renderStatusOrb(sc, 10)}
                </button>
              )
            })}
        </div>
      </section>
    )}
    {!isMobile && (
      <aside aria-label="Regions Selector" style={{ height: '385px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.68) 48%, rgba(241,245,249,0.9) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.94) 0%, rgba(9,14,28,0.88) 100%)', border: `1px solid ${ui.border}`, borderRadius: '18px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {(() => {
          const activeLeftScope = leftScopeHover ?? viewScope
          return (
            <div onMouseLeave={() => setLeftScopeHover(null)} style={{ position: 'relative', display: 'grid', gridTemplateColumns: '1fr 1fr', background: isLight ? 'rgba(226, 232, 240, 0.78)' : ui.tileBg, border: `1px solid ${ui.border}`, borderRadius: '999px', padding: '3px' }}>
              <div aria-hidden="true" style={{ position: 'absolute', top: '3px', bottom: '3px', left: '3px', width: 'calc(50% - 3px)', borderRadius: '999px', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', boxShadow: '0 4px 14px rgba(2,132,199,0.36), inset 0 1px 0 rgba(255,255,255,0.45)', transform: activeLeftScope === 'Global' ? 'translateX(100%)' : 'translateX(0%)', transition: 'transform 0.55s cubic-bezier(0.22,1,0.36,1)', pointerEvents: 'none' }} />
              <button
                type="button"
                onMouseEnter={() => setLeftScopeHover('Canada')}
                data-active={viewScope === 'Canada'}
                onClick={() => {
                  setViewScope('Canada')
                  setCanadaOverview(false)
                  setGlobalOverview(false)
                  if (!selectedRegion.regionCode.startsWith('CA-')) {
                    const detCa = resolveNearestSupportedRegion(regions.filter((r) => r.regionCode.startsWith('CA-')))
                    const onReg = detCa || regions.find((r) => r.regionCode === 'CA-ON') || regions[0]
                    if (onReg) { setSelectedRegion(onReg); resetCamera('Canada', onReg) }
                  } else {
                    resetCamera('Canada', selectedRegion)
                  }
                }}
                style={{ position: 'relative', zIndex: 1, padding: '6px 10px', borderRadius: '999px', border: 'none', fontSize: '13px', fontWeight: 700, cursor: 'pointer', background: 'transparent', color: activeLeftScope === 'Canada' ? '#ffffff' : ui.textMain, transition: 'color 0.35s ease' }}
              >
                Canada
              </button>
              <button
                type="button"
                onMouseEnter={() => setLeftScopeHover('Global')}
                data-active={viewScope === 'Global'}
                onClick={() => {
                  setViewScope('Global')
                  setCanadaOverview(false)
                  setGlobalOverview(false)
                  const det = resolveNearestSupportedRegion(regions.filter((r) => !r.regionCode.startsWith('CA-')))
                  const targetReg = det || regions.find((r) => r.regionCode === 'US') || regions.find((r) => !r.regionCode.startsWith('CA-'))
                  if (selectedRegion.regionCode.startsWith('CA-') && targetReg) {
                    setSelectedRegion(targetReg)
                    resetCamera('Global', targetReg)
                  } else {
                    resetCamera('Global', selectedRegion)
                  }
                }}
                style={{ position: 'relative', zIndex: 1, padding: '6px 10px', borderRadius: '999px', border: 'none', fontSize: '13px', fontWeight: 700, cursor: 'pointer', background: 'transparent', color: activeLeftScope === 'Global' ? '#ffffff' : ui.textMain, transition: 'color 0.35s ease' }}
              >
                Global
              </button>
            </div>
          )
        })()}
        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={viewScope === 'Canada' ? 'Filter province or territory...' : 'Filter country...'} style={{ width: '100%', padding: '7px 11px', borderRadius: '10px', border: `1px solid ${ui.borderStrong}`, background: isLight ? '#ffffff' : ui.innerBg, color: ui.textMain, fontSize: '13.5px' }} />
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', paddingRight: '8px' }}>
          {sortedAllRegions.filter((r) => (viewScope === 'Canada' ? r.regionCode.startsWith('CA-') : !r.regionCode.startsWith('CA-')) && r.name.toLowerCase().includes(searchQuery.trim().toLowerCase())).map((reg) => {
            const isAct = selectedRegion.regionCode === reg.regionCode
            const sc = getRegionLiveScore(reg)
            return (
              <button key={reg.id} type="button" className="tnr-region-row" onClick={() => { setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global', reg) }} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '7px 10px', borderRadius: '10px', border: `1px solid ${isAct ? '#0284c7' : ui.border}`, background: isAct ? '#e0f2fe' : '#ffffff', color: ui.textMain, fontSize: '13.5px', fontWeight: isAct ? 700 : 600, cursor: 'pointer', textAlign: 'left' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}><RegionFlagBadge code={reg.regionCode} width={18} height={11} /><span>{reg.name.replace(', Canada', '')}</span></span>
                {renderStatusOrb(sc, 10)}
              </button>
            )
          })}
        </div>
      </aside>
    )}
    <section ref={radarSectionRef} id="radar" aria-label="Interactive Radar Map" style={{ position: 'relative', width: '100%', height: isMobile ? '360px' : '385px', padding: '10px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.72) 52%, rgba(241,245,249,0.92) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.94) 0%, rgba(9,14,28,0.9) 100%)', backdropFilter: 'blur(18px)', border: `1px solid ${isLight ? 'rgba(186,230,253,0.9)' : ui.border}`, borderRadius: '18px', boxShadow: isLight ? '0 14px 30px rgba(2,132,199,0.08), 0 3px 0 rgba(148,163,184,0.25), inset 0 1.5px 0 rgba(255,255,255,0.98)' : '0 12px 30px rgba(0,0,0,0.45)', display: 'flex' }}><div style={{ position: 'relative', flex: 1, width: '100%', height: '100%', borderRadius: '13px', overflow: 'hidden', background: isLight ? 'radial-gradient(circle at 55% 45%, #f0f9ff 0%, #dbeafe 100%)' : '#060c1a', border: `1px solid ${isLight ? 'rgba(148,163,184,0.42)' : ui.borderStrong}` }}>
      <div style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 20, display: 'inline-flex', gap: '4px', background: ui.cardGlass, border: `1px solid ${ui.borderStrong}`, borderRadius: '10px', padding: '4px', boxShadow: '0 6px 16px rgba(15,23,42,0.12)' }}>
        <button type="button" aria-label="Zoom In" onClick={() => setZoomLevel((z) => Math.min(4.5, +(z + 0.4).toFixed(2)))} style={{ width: '28px', height: '28px', border: 'none', borderRadius: '7px', background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 800, cursor: 'pointer' }}>+</button>
        <button type="button" aria-label="Zoom Out" onClick={() => setZoomLevel((z) => Math.max(0.75, +(z - 0.4).toFixed(2)))} style={{ width: '28px', height: '28px', border: 'none', borderRadius: '7px', background: ui.tileBg, color: ui.textMain, fontSize: '16px', fontWeight: 800, cursor: 'pointer' }}>−</button>
        <button type="button" aria-label="Reset View" onClick={() => resetCamera(viewScope, selectedRegion)} style={{ width: '28px', height: '28px', border: 'none', borderRadius: '7px', background: ui.tileBg, color: ui.textMain, fontSize: '14px', fontWeight: 800, cursor: 'pointer' }}>↺</button>
      </div>
      <svg viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" onPointerDown={(e) => { pointerRef.current = { dragging: true, x: e.clientX, y: e.clientY } }} onPointerMove={(e) => { if (!pointerRef.current.dragging) return; const dx = e.clientX - pointerRef.current.x; const dy = e.clientY - pointerRef.current.y; pointerRef.current = { dragging: true, x: e.clientX, y: e.clientY }; if (mapMode === 'globe') { setGlobeYaw((prev) => (prev + dx * 0.35) % 360); setGlobePitch((prev) => Math.max(-80, Math.min(80, prev - dy * 0.35))) } else { setPanOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy })) } }} onPointerUp={() => { pointerRef.current.dragging = false }} onPointerLeave={() => { pointerRef.current.dragging = false }} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'grab' }}>
        <defs>
          <radialGradient id="tnrGlobe3DOcean" cx="34%" cy="28%" r="70%">
            <stop offset="0%" stopColor={isLight ? '#f8fafc' : '#1e3a8a'} />
            <stop offset="52%" stopColor={isLight ? '#bae6fd' : '#0f172a'} />
            <stop offset="88%" stopColor={isLight ? '#7dd3fc' : '#020617'} />
            <stop offset="100%" stopColor={isLight ? '#38bdf8' : '#020617'} />
          </radialGradient>
          <radialGradient id="tnrGlobe3DSpecular" cx="28%" cy="22%" r="55%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.68)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0.14)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
          <radialGradient id="tnrOrbGreen" cx="32%" cy="28%" r="68%"><stop offset="0%" stopColor="#a7f3d0" /><stop offset="55%" stopColor="#34d399" /><stop offset="100%" stopColor="#059669" /></radialGradient>
          <radialGradient id="tnrOrbAmber" cx="32%" cy="28%" r="68%"><stop offset="0%" stopColor="#fef08a" /><stop offset="55%" stopColor="#facc15" /><stop offset="100%" stopColor="#ca8a04" /></radialGradient>
          <radialGradient id="tnrOrbOrange" cx="32%" cy="28%" r="68%"><stop offset="0%" stopColor="#fed7aa" /><stop offset="55%" stopColor="#fb923c" /><stop offset="100%" stopColor="#ea580c" /></radialGradient>
          <radialGradient id="tnrOrbRed" cx="32%" cy="28%" r="68%"><stop offset="0%" stopColor="#fecaca" /><stop offset="55%" stopColor="#f87171" /><stop offset="100%" stopColor="#dc2626" /></radialGradient>
          <filter id="tnrGlobeDrop" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#0284c7" floodOpacity="0.28" /></filter>
          <filter id="tnrOrbShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.32" /></filter>
        </defs>
        {mapMode === 'globe' && (
          <g filter="url(#tnrGlobeDrop)">
            <circle cx={globeCenterX - (isMobile ? 0 : 95)} cy={globeCenterY} r={globeScale + 5} fill="none" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="3" />
            <circle cx={globeCenterX - (isMobile ? 0 : 95)} cy={globeCenterY} r={globeScale} fill="url(#tnrGlobe3DOcean)" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" />
          </g>
        )}
        {countries.map((feat, idx) => { const d = pathGenerator(feat as never); return d ? <path key={idx} d={d} transform={isMobile ? undefined : 'translate(-95, 0)'} fill={isLight ? '#f5f5f0' : '#1e293b'} stroke={isLight ? '#64748b' : '#38bdf8'} strokeOpacity={0.72} strokeWidth="0.95" /> : null })}
        <g transform={isMobile ? undefined : 'translate(-95, 0)'}>
          {renderWaves()}
          {regions.map((reg) => {
            const isCa = reg.regionCode.startsWith('CA-')
            if (viewScope === 'Canada' && !isCa) return null
            if (viewScope === 'Global' && isCa) return null
            const pt = projection([reg.lng, reg.lat])
            if (!pt) return null
            const scVal = getRegionLiveScore(reg)
            const col = getRiskDetails(scVal).borderColor
            const isSel = selectedRegion.regionCode === reg.regionCode
            const orbGrad = scVal <= 30 ? 'url(#tnrOrbGreen)' : scVal <= 60 ? 'url(#tnrOrbAmber)' : scVal <= 80 ? 'url(#tnrOrbOrange)' : 'url(#tnrOrbRed)'
            const rSize = isSel ? 9.5 : 6.2
            return (
              <g key={reg.regionCode} onClick={() => { setSelectedRegion(reg); resetCamera(isCa ? 'Canada' : 'Global', reg) }} style={{ cursor: 'pointer' }}>
                {isSel && <circle cx={pt[0]} cy={pt[1]} r={rSize + 5.5} fill={col} fillOpacity={0.22} stroke={col} strokeOpacity={0.6} strokeWidth="1.3" />}
                <circle cx={pt[0]} cy={pt[1]} r={rSize} fill={orbGrad} stroke="rgba(255,255,255,0.92)" strokeWidth="1.5" filter="url(#tnrOrbShadow)" />
                <ellipse cx={pt[0] - rSize * 0.28} cy={pt[1] - rSize * 0.32} rx={rSize * 0.34} ry={rSize * 0.2} fill="rgba(255,255,255,0.8)" />
                {isSel && <text x={pt[0] + 13} y={pt[1] + 4.5} fill={ui.textMain} fontSize="14px" fontWeight="800">{reg.name.split(',')[0]}</text>}
              </g>
            )
          })}
        </g>
        {mapMode === 'globe' && <circle cx={globeCenterX - (isMobile ? 0 : 95)} cy={globeCenterY} r={globeScale} fill="url(#tnrGlobe3DSpecular)" style={{ pointerEvents: 'none' }} />}
      </svg>
      </div>
    </section>
  </div>
  {(() => {
    const allRelevant = geoFilteredIncidents.filter((it) => !isSyntheticFallbackItem(it) && isSiteObjectiveRelevant(it))
    const regNameShort = selectedRegion.name.split(',')[0]
    const matchTelecom = (it: typeof allRelevant[number]) => it.primarySector === 'telecom'
    const matchPower = (it: typeof allRelevant[number]) => it.primarySector === 'power'
    const matchSupply = (it: typeof allRelevant[number]) => it.primarySector === 'supply'
    const matchHealth = (it: typeof allRelevant[number]) => it.primarySector === 'health'
    const isFed = (it: typeof allRelevant[number]) => it.govLevel === 'federal' && !it.isDevelopingPulse
    const sortedRelevant = [...allRelevant].sort((a, b) => getAdvisorySeverityScore(b) - getAdvisorySeverityScore(a))
    const getGlossyOrbBadge = (itemsInBucket: typeof allRelevant, fallbackScore = 20) => {
      const peak = itemsInBucket.length === 0 ? Math.min(28, fallbackScore) : Math.max(...itemsInBucket.map((x) => getAdvisorySeverityScore(x)))
      const st = getCategoryStatusStyle(peak)
      return { bg: `linear-gradient(155deg, rgba(255,255,255,0.92) 0%, ${st.pillBg} 52%, ${st.pillBorder}55 100%)`, ring: st.pillBorder, glow: `0 4px 10px ${st.pillBorder}28`, text: '#0f172a', textShadow: 'none' }
    }
    const tabs: Array<{ id: typeof feedTab; label: string; items: typeof allRelevant; fallbackScore?: number }> = [
      { id: 'all', label: 'All Bulletins', items: sortedRelevant, fallbackScore: liveSelectedScore },
      { id: 'developing', label: 'Developing / Live Pulse', items: sortedRelevant.filter((it) => Boolean(it.isDevelopingPulse)), fallbackScore: 20 },
      { id: 'regional', label: `${regNameShort} Local`, items: sortedRelevant.filter((it) => !isFed(it) && !it.isDevelopingPulse), fallbackScore: 20 },
      { id: 'federal', label: 'Federal / National', items: sortedRelevant.filter(isFed), fallbackScore: 20 },
      { id: 'telecom', label: 'Telecom / Cyber', items: sortedRelevant.filter(matchTelecom), fallbackScore: effectiveSectors.telecomScore },
      { id: 'supply', label: 'Supply Chain', items: sortedRelevant.filter(matchSupply), fallbackScore: effectiveSectors.supplyChainScore },
      { id: 'power', label: 'Power / Water / Weather', items: sortedRelevant.filter(matchPower), fallbackScore: effectiveSectors.powerWaterScore },
      { id: 'health', label: 'Healthcare', items: sortedRelevant.filter(matchHealth), fallbackScore: effectiveSectors.healthcareScore },
    ]
    const displayedItems = sortedRelevant.filter((it) => {
      if (feedTab === 'all') return true
      if (feedTab === 'developing') return Boolean(it.isDevelopingPulse)
      if (feedTab === 'regional') return !isFed(it) && !it.isDevelopingPulse
      if (feedTab === 'federal') return isFed(it)
      if (feedTab === 'telecom') return matchTelecom(it)
      if (feedTab === 'supply') return matchSupply(it)
      if (feedTab === 'power') return matchPower(it)
      if (feedTab === 'health') return matchHealth(it)
      return true
    }).slice(0, 16)
    const mainFeedOrb = getGlossyOrbBadge(sortedRelevant, liveSelectedScore)
    return (
      <>
      {/* SYMMETRICAL 2-TIER CRYSTAL FLOATING HEADER (Desktop only; Mobile uses innovative Floating 3D Quick-Switch Dock below) */}
      {!isMobile && (
      <div
        aria-hidden={!showBackToTop}
        style={{
          position: 'fixed',
          top: (showBackToTop || feedOpen) ? '0px' : '-150px',
          left: 0,
          right: 0,
          zIndex: 150,
          width: '100%',
          background: isLight
            ? 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.92) 55%, rgba(241,245,249,0.98) 100%)'
            : 'linear-gradient(180deg, rgba(17,25,46,0.97) 0%, rgba(9,14,28,0.96) 100%)',
          backdropFilter: 'blur(28px) saturate(190%)',
          WebkitBackdropFilter: 'blur(28px) saturate(190%)',
          borderBottom: `1.5px solid ${isLight ? 'rgba(56,189,248,0.55)' : ui.borderStrong}`,
          boxShadow: isLight
            ? '0 18px 42px rgba(15,23,42,0.16), 0 3px 0 rgba(148,163,184,0.35), inset 0 -1.5px 1px rgba(255,255,255,0.96)'
            : '0 20px 46px rgba(0,0,0,0.72)',
          padding: '11px 24px',
          opacity: (showBackToTop || feedOpen) ? 1 : 0,
          pointerEvents: (showBackToTop || feedOpen) ? 'auto' : 'none',
          transition: 'top 0.85s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.65s ease',
        }}
      >
        <div style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* TIER 1: Exact Mirror of Main Top Navigation Bar (Logo Left, Nav + Top ▲ Right) */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <Link href="/" style={{ textDecoration: 'none', color: ui.textMain, display: 'inline-flex', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', transform: isMobile ? 'scale(0.88)' : 'none', transformOrigin: 'left center' }}><BrandWordmark accentColor={ui.accentBlue} subColor={ui.textMuted} compact={isMobile} /></span>
            </Link>
            <nav aria-label="Floating Navigation" style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '7px' }}>
              {!isMobile && [{ href: '/guide', label: 'Score Guide' }, { href: '/checklist', label: 'Checklist' }, { href: '/sources', label: 'Sources' }, { href: '/about', label: 'About' }].map((nav) => (
                <Link key={nav.href} href={nav.href} className="tnr-pill-btn" style={{ padding: '6px 14px', borderRadius: '999px', whiteSpace: 'nowrap', border: `1px solid ${isLight ? 'rgba(148,163,184,0.5)' : ui.border}`, background: isLight ? 'linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(241,245,249,0.7) 100%)' : 'rgba(30,41,59,0.78)', color: ui.textMain, fontSize: '13px', fontWeight: 700, textDecoration: 'none' }}>{nav.label}</Link>
              ))}
              <button type="button" className="tnr-pill-btn" onClick={() => { setHudDropdownOpen(false); smoothGlideToY(() => 0, 1050) }} style={{ padding: '6px 15px', borderRadius: '999px', whiteSpace: 'nowrap', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', boxShadow: '0 6px 16px rgba(2,132,199,0.28), inset 0 1.5px 1px rgba(255,255,255,0.68)', color: '#ffffff', fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}>Top ▲</button>
            </nav>
          </div>

          {/* TIER 2: Landing-Hero Rhythm — Larger Location Selector + Inline Score Pills */} 
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'wrap', gap: '12px', paddingTop: '8px', borderTop: `1px solid ${isLight ? 'rgba(148,163,184,0.35)' : ui.border}` }}>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="tnr-pill-btn"
                aria-expanded={hudDropdownOpen}
                onClick={() => setHudDropdownOpen((o) => !o)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  minWidth: isMobile ? '220px' : '285px',
                  padding: '8px 18px',
                  borderRadius: '999px',
                  border: `1.5px solid ${hudDropdownOpen ? '#0284c7' : (isLight ? 'rgba(2,132,199,0.45)' : ui.borderStrong)}`,
                  background: isLight
                    ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.85) 100%)'
                    : 'rgba(30,41,59,0.88)',
                  color: ui.textMain,
                  fontSize: '15px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
                  <RegionFlagBadge code={selectedRegion.regionCode} width={24} height={15} />
                  <span style={{ whiteSpace: 'nowrap' }}>{selectedRegion.name.replace(', Canada', '')}</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  {renderStatusOrb(liveSelectedScore, 10)}
                  <span style={{ fontSize: '10px', color: '#0284c7', transform: hudDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)' }}>▼</span>
                </span>
              </button>
              <div
                aria-hidden={!hudDropdownOpen}
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 10px)',
                  left: 0,
                  width: 'min(92vw, 500px)',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  background: isLight ? 'rgba(255,255,255,0.99)' : 'rgba(15,23,42,0.98)',
                  backdropFilter: 'blur(22px)',
                  border: `1.5px solid ${isLight ? 'rgba(148,163,184,0.6)' : 'rgba(56,189,248,0.45)'}`,
                  boxShadow: '0 22px 48px rgba(15,23,42,0.18), inset 0 1.5px 1px #ffffff',
                  zIndex: 130,
                  opacity: hudDropdownOpen ? 1 : 0,
                  transform: hudDropdownOpen ? 'translateY(0px) scale(1)' : 'translateY(-12px) scale(0.96)',
                  pointerEvents: hudDropdownOpen ? 'auto' : 'none',
                  transition: 'opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1), transform 1.05s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ fontSize: '11.5px', fontWeight: 800, letterSpacing: '0.06em', color: ui.textMuted, textTransform: 'uppercase' }}>Canada — Provinces &amp; Territories</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {sortedAllRegions.filter((r) => r.regionCode.startsWith('CA-')).map((reg) => {
                      const sc = getRegionLiveScore(reg)
                      const act = selectedRegion.regionCode === reg.regionCode
                      return (
                        <button
                          key={reg.regionCode}
                          type="button"
                          className="tnr-pill-btn"
                          data-active={act}
                          onClick={() => {
                            setSelectedRegion(reg)
                            resetCamera('Canada', reg)
                            setHudDropdownOpen(false)
                          }}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '9px 13px', borderRadius: '12px', border: `1.5px solid ${act ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.45)' : ui.border)}`, background: act ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : (isLight ? '#f8fafc' : '#1e293b'), color: ui.textMain, fontSize: '13.5px', fontWeight: act ? 800 : 700, cursor: 'pointer', textAlign: 'left' }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <RegionFlagBadge code={reg.regionCode} width={18} height={11} />
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span>
                          </span>
                          {renderStatusOrb(sc, 10)}
                        </button>
                      )
                    })}
                  </div>
                  <div style={{ fontSize: '11.5px', fontWeight: 800, letterSpacing: '0.06em', color: ui.textMuted, textTransform: 'uppercase', marginTop: '4px' }}>Global — Monitored Countries</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {sortedAllRegions.filter((r) => !r.regionCode.startsWith('CA-')).map((reg) => {
                      const sc = getRegionLiveScore(reg)
                      const act = selectedRegion.regionCode === reg.regionCode
                      return (
                        <button
                          key={reg.regionCode}
                          type="button"
                          className="tnr-pill-btn"
                          data-active={act}
                          onClick={() => {
                            setSelectedRegion(reg)
                            resetCamera('Global', reg)
                            setHudDropdownOpen(false)
                          }}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '9px 13px', borderRadius: '12px', border: `1.5px solid ${act ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.45)' : ui.border)}`, background: act ? 'linear-gradient(155deg, #ffffff 0%, #e0f2fe 100%)' : (isLight ? '#f8fafc' : '#1e293b'), color: ui.textMain, fontSize: '13.5px', fontWeight: act ? 800 : 700, cursor: 'pointer', textAlign: 'left' }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <RegionFlagBadge code={reg.regionCode} width={18} height={11} />
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name}</span>
                          </span>
                          {renderStatusOrb(sc, 10)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {(() => {
              const brewInfo = brewingByRegion[selectedRegion.regionCode] || { score: 31, topic: 'Routine Grid & Cyber Watch' }
              const brewSc = brewInfo.score
              const brewBorder = brewSc > 80 ? '#ef4444' : brewSc > 60 ? '#fb923c' : brewSc > 30 ? '#f59e0b' : '#34d399'
              const brewDot = brewSc > 80 ? '#dc2626' : brewSc > 60 ? '#ea580c' : brewSc > 30 ? '#f59e0b' : '#10b981'
              const brewBg = brewSc > 30
                ? 'linear-gradient(160deg, rgba(255,255,255,0.92) 0%, rgba(254,243,199,0.92) 52%, rgba(245,158,11,0.28) 100%)'
                : 'linear-gradient(160deg, rgba(255,255,255,0.92) 0%, rgba(220,252,231,0.92) 52%, rgba(52,211,153,0.28) 100%)'
              return (
                <div style={{ width: isMobile ? '100%' : 'auto', display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', flexWrap: 'wrap', gap: '9px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '5px 13px', borderRadius: '999px', whiteSpace: 'nowrap', background: liveSelectedScore > 60 ? 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(255,237,213,0.92) 52%, rgba(251,146,60,0.32) 100%)' : liveSelectedScore > 30 ? 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(254,243,199,0.92) 52%, rgba(245,158,11,0.3) 100%)' : 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(220,252,231,0.92) 52%, rgba(52,211,153,0.3) 100%)', border: `1.5px solid ${riskInfo.borderColor}`, boxShadow: `0 6px 16px ${riskInfo.borderColor}2e, 0 2.5px 0 ${riskInfo.borderColor}77, inset 0 1.5px 1px rgba(255,255,255,0.96)`, color: '#0f172a', fontSize: '13px', fontWeight: 800 }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: liveSelectedScore > 60 ? '#ea580c' : liveSelectedScore > 30 ? '#f59e0b' : '#10b981' }} />
                    <span style={{ whiteSpace: 'nowrap' }}>{liveSelectedScore > 30 ? riskInfo.level : 'All Systems Normal'} {'\u2022'} <AnimatedScoreCounter value={liveSelectedScore} />/100</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '5px 13px', borderRadius: '999px', whiteSpace: 'nowrap', background: brewBg, border: `1.5px solid ${brewBorder}`, boxShadow: `0 6px 16px ${brewBorder}26, 0 2.5px 0 ${brewBorder}66, inset 0 1.5px 1px rgba(255,255,255,0.96)`, color: '#0f172a', fontSize: '13px', fontWeight: 800 }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: brewDot }} />
                    <span style={{ whiteSpace: 'nowrap' }}>Early Signal Radar {'\u2022'} <AnimatedScoreCounter value={brewSc} />/100</span>
                  </span>
                </div>
              )
            })()}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
              <button
                type="button"
                className="tnr-brief-cta"
                aria-expanded={floatingDrawer === 'brief'}
                onClick={() => {
                  setHudDropdownOpen(false)
                  setBriefAccordion(null)
                  setFloatingDrawer((d) => (d === 'brief' ? 'none' : 'brief'))
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '6px 15px',
                  borderRadius: '999px',
                  border: `1.5px solid ${floatingDrawer === 'brief' ? '#0284c7' : (isLight ? 'rgba(2,132,199,0.45)' : 'rgba(56,189,248,0.45)')}`,
                  background: isLight
                    ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.88) 52%, rgba(186,230,253,0.58) 100%)'
                    : 'rgba(12,74,110,0.75)',
                  color: isLight ? '#0369a1' : '#e0f2fe',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>{floatingDrawer === 'brief' ? 'Close Brief ▲' : 'Situation Brief'}</span>
              </button>
              <button
                type="button"
                className="tnr-pill-btn"
                aria-expanded={floatingDrawer === 'share'}
                onClick={() => {
                  setHudDropdownOpen(false)
                  setFloatingDrawer((d) => (d === 'share' ? 'none' : 'share'))
                }}
                style={{
                  padding: '6px 15px',
                  borderRadius: '999px',
                  border: `1.5px solid ${floatingDrawer === 'share' ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.5)' : ui.border)}`,
                  background: isLight
                    ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.75) 55%, rgba(241,245,249,0.85) 100%)'
                    : 'rgba(30,41,59,0.8)',
                  color: floatingDrawer === 'share' && isLight ? '#0369a1' : ui.textMain,
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>{floatingDrawer === 'share' ? 'Close Share ▲' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* SILKY SLOW-MOTION INLINE DRAWER INSIDE FLOATING HEADER (Exact Content, Style & Glider Effect as Main Header) */}
          <div
            aria-hidden={floatingDrawer === 'none'}
            style={{
              display: 'grid',
              gridTemplateRows: floatingDrawer !== 'none' ? '1fr' : '0fr',
              opacity: floatingDrawer !== 'none' ? 1 : 0,
              pointerEvents: floatingDrawer !== 'none' ? 'auto' : 'none',
              transition: 'grid-template-rows 1.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div style={{ minHeight: 0, overflow: 'hidden' }}>
              {(floatingDrawer === 'brief' || (floatingDrawer === 'none' && lastFloatingTab === 'brief')) && (
                <div style={{ marginTop: '8px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.85) 55%, rgba(241,245,249,0.92) 100%)' : 'rgba(17,25,46,0.94)', borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderRight: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderBottom: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderLeft: `5px solid ${riskInfo.borderColor}`, borderRadius: '18px', padding: isMobile ? '14px' : '18px 20px', boxShadow: isLight ? '0 14px 32px rgba(15,23,42,0.07), 0 3px 0 rgba(148,163,184,0.25), inset 0 1.5px 0 rgba(255,255,255,0.96)' : '0 14px 32px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '72vh', overflowY: 'auto' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div><span style={{ fontSize: '11.5px', fontWeight: 800, color: ui.accentBlue, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Regional Stability Index • {liveSelectedScore}/100 ({riskInfo.level})</span><p style={{ margin: '3px 0 0 0', fontSize: '14.5px', color: ui.textSub }}>{selectedRegion.briefingSummary || riskInfo.summary}</p></div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button type="button" className="tnr-pill-btn" data-active={shareCopied} onClick={handleCopyShareLink} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 15px', borderRadius: '999px', border: `1.5px solid ${shareCopied ? '#059669' : (isLight ? 'rgba(2,132,199,0.45)' : 'rgba(56,189,248,0.45)')}`, background: shareCopied ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(209,250,229,0.92) 55%, rgba(167,243,208,0.72) 100%)' : (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.88) 55%, rgba(186,230,253,0.6) 100%)' : 'linear-gradient(155deg, rgba(30,41,59,0.92) 0%, rgba(12,74,110,0.75) 100%)'), color: shareCopied ? '#065f46' : (isLight ? '#0369a1' : '#e0f2fe'), fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>{shareCopied ? 'Copied ✓' : 'Copy Brief Link'}</button>
                      <button type="button" className="tnr-pill-btn" onClick={() => setFloatingDrawer('none')} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '39px', padding: '6px 18px', borderRadius: '999px', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', boxShadow: '0 8px 20px rgba(2,132,199,0.36), 0 3px 0 rgba(3,105,161,0.45), inset 0 2px 1px rgba(255,255,255,0.68)', color: '#ffffff', fontSize: '13.5px', fontWeight: 800, cursor: 'pointer' }}><span>Close ▲</span></button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                    {[{ id: 'actions' as const, title: 'Recommended Citizen Actions & Official Portal', sub: 'Verified local steps & government portal', body: <div style={{ paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>{countryGuidance.steps.map((s) => <div key={s} style={{ padding: '8px 11px', borderRadius: '9px', background: ui.cardBg, border: `1px solid ${ui.border}`, fontSize: '13.5px', color: ui.textSub }}>{s}</div>)}</div> }, { id: 'scoring' as const, title: 'How 0–100 Infrastructure Scores Work', sub: 'Severity bands & sector weighting', body: <div style={{ paddingTop: '10px', fontSize: '13.5px', color: ui.textSub }}>0–30 Low Risk • 31–60 Moderate • 61–80 Elevated • 81–100 High Alert</div> }, {
  id: 'checklist' as const,
  title: `72-Hour Household Readiness Checklist (${checkedIds.length}/${READINESS_ITEMS.length} Ready • ${Math.round((checkedIds.length / READINESS_ITEMS.length) * 100)}%)`,
  sub: 'Interactive 0–100% completion tracker & printable emergency kit list',
  body: (() => {
    const pct = Math.round((checkedIds.length / READINESS_ITEMS.length) * 100)
    return (
      <div style={{ paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Top 0-100% Emerald Green Crystal Progress Bar + Print & Reset Actions */}
        <div style={{ padding: '12px 14px', borderRadius: '14px', background: isLight ? 'linear-gradient(155deg, #ffffff 0%, #ecfdf5 100%)' : 'rgba(6,78,59,0.28)', border: `1.5px solid ${pct === 100 ? '#10b981' : 'rgba(16,185,129,0.45)'}`, boxShadow: '0 6px 16px rgba(16,185,129,0.12), inset 0 1.5px 0 rgba(255,255,255,0.95)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '14.5px', fontWeight: 800, color: isLight ? '#065f46' : '#6ee7b7' }}>
                Readiness Completion: {pct}% ({checkedIds.length}/{READINESS_ITEMS.length})
              </span>
              {pct === 100 && <span style={{ padding: '2px 10px', borderRadius: '999px', background: '#10b981', color: '#ffffff', fontSize: '11.5px', fontWeight: 800 }}>72-Hour Ready ✓</span>}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="tnr-pill-btn"
                onClick={() => { if (typeof window !== 'undefined') window.print() }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 13px', borderRadius: '999px', border: '1.5px solid #059669', background: 'linear-gradient(155deg, #34d399 0%, #059669 100%)', color: '#ffffff', fontSize: '12.5px', fontWeight: 800, cursor: 'pointer' }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                <span>Print Checklist</span>
              </button>
              {checkedIds.length > 0 && (
                <button
                  type="button"
                  className="tnr-pill-btn"
                  onClick={resetChecklist}
                  style={{ padding: '5px 12px', borderRadius: '999px', border: `1px solid ${ui.borderStrong}`, background: ui.cardBg, color: ui.textMain, fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          {/* Sweeping 0-100% Green Crystal Bar */}
          <div style={{ position: 'relative', width: '100%', height: '15px', borderRadius: '999px', background: isLight ? 'rgba(209,250,229,0.75)' : 'rgba(15,23,42,0.85)', border: '1px solid rgba(16,185,129,0.45)', overflow: 'hidden', padding: '2px', boxShadow: 'inset 0 2px 5px rgba(6,78,59,0.18), inset 0 -1px 1px rgba(255,255,255,0.9)' }}>
            <div style={{ position: 'relative', overflow: 'hidden', width: `${pct}%`, height: '100%', borderRadius: '999px', background: 'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.08) 48%, rgba(0,0,0,0.12) 100%), linear-gradient(90deg, #34d399 0%, #10b981 52%, #059669 100%)', boxShadow: '0 2px 10px rgba(16,185,129,0.55), inset 0 1.5px 1px rgba(255,255,255,0.9)', transition: 'width 1.15s cubic-bezier(0.16, 1, 0.3, 1)' }}>
              {pct > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '40%', background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0) 100%)', animation: 'tnrCrystalShimmer 3.6s ease-in-out infinite', pointerEvents: 'none' }} />}
            </div>
          </div>
        </div>

        {/* All 11 Large Interactive Checklist Items with Soft Shake on Selection */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {READINESS_ITEMS.map((it) => {
            const isChecked = checkedIds.includes(it.id)
            const isShaking = lastCheckedPulse === it.id
            return (
              <label
                key={it.id}
                className={isShaking ? 'tnr-check-shake' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 15px',
                  borderRadius: '13px',
                  background: isChecked
                    ? (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(209,250,229,0.9) 100%)' : 'rgba(6,78,59,0.42)')
                    : (isLight ? 'rgba(255,255,255,0.95)' : ui.cardBg),
                  border: `1.5px solid ${isChecked ? '#10b981' : (isLight ? 'rgba(203,213,225,0.88)' : ui.border)}`,
                  boxShadow: isChecked ? '0 6px 16px rgba(16,185,129,0.16), inset 0 1.5px 0 rgba(255,255,255,0.98)' : '0 3px 10px rgba(15,23,42,0.04)',
                  cursor: 'pointer',
                  transition: 'background 0.75s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.65s ease, box-shadow 0.75s ease',
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleChecklistItem(it.id)}
                  style={{ width: '21px', height: '21px', accentColor: '#059669', cursor: 'pointer', flexShrink: 0 }}
                />
                <span style={{ fontSize: '15.5px', fontWeight: isChecked ? 700 : 600, color: isChecked ? (isLight ? '#065f46' : '#a7f3d0') : ui.textMain, lineHeight: 1.45, transition: 'color 0.55s ease' }}>
                  {it.label}
                </span>
              </label>
            )
          })}
        </div>
      </div>
    )
  })(),
}].map((acc) => {
                      const isOpen = briefAccordion === acc.id
                      return (
                        <div key={acc.id} className="tnr-acc-item" style={{ background: isOpen ? (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.99) 0%, rgba(224,242,254,0.92) 48%, rgba(186,230,253,0.68) 100%)' : 'linear-gradient(155deg, rgba(30,41,59,0.94) 0%, rgba(12,74,110,0.78) 100%)') : (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(240,249,255,0.84) 52%, rgba(226,232,240,0.74) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.92) 0%, rgba(15,23,42,0.84) 100%)'), borderTop: `1.5px solid ${isOpen ? '#0284c7' : (isLight ? 'rgba(203,213,225,0.9)' : ui.border)}`, borderRight: `1.5px solid ${isOpen ? '#0284c7' : (isLight ? 'rgba(203,213,225,0.9)' : ui.border)}`, borderBottom: `1.5px solid ${isOpen ? '#0284c7' : (isLight ? 'rgba(203,213,225,0.9)' : ui.border)}`, borderLeft: '5px solid #0284c7', borderRadius: '15px', padding: '14px 16px' }}>
                          <button type="button" aria-expanded={isOpen} onClick={() => setBriefAccordion(isOpen ? null : acc.id)} style={{ width: '100%', background: 'transparent', border: 'none', padding: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', color: ui.textMain, cursor: 'pointer', textAlign: 'left' }}>
                            <span><strong style={{ display: 'block', fontSize: '15px', fontWeight: 700 }}>{acc.title}</strong><span style={{ display: 'block', fontSize: '12.5px', color: ui.textMuted, marginTop: '2px' }}>{acc.sub}</span></span>
                            <span className="tnr-acc-cross-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', background: isOpen ? 'linear-gradient(145deg, #0284c7 0%, #2563eb 100%)' : (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.88) 100%)' : 'rgba(30,41,59,0.9)'), border: `1.5px solid ${isOpen ? '#0284c7' : 'rgba(56,189,248,0.45)'}`, color: isOpen ? '#ffffff' : '#0284c7' }}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)', transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                            </span>
                          </button>
                          <div style={{ display: 'grid', gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'auto' : 'none', transition: 'grid-template-rows 1.05s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.88s cubic-bezier(0.16, 1, 0.3, 1)' }}><div style={{ minHeight: 0, overflow: 'hidden' }}>{acc.body}</div></div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
              {(floatingDrawer === 'share' || (floatingDrawer === 'none' && lastFloatingTab === 'share')) && (() => {
                const p = getRegionSharePayload()
                const eu = encodeURIComponent(p.url), et = encodeURIComponent(p.text), es = encodeURIComponent(p.title)
                const slowCloseFloatingShare = () => window.setTimeout(() => setFloatingDrawer('none'), 1100)
                const sharePlatforms = [
                  { name: 'X / Twitter', href: `https://twitter.com{et}&url=${eu}`, icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg> },
                  { name: 'Facebook', href: `https://facebook.com{eu}`, icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/></svg> },
                  { name: 'LinkedIn', href: `https://linkedin.com{eu}`, icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg> },
                  { name: 'WhatsApp', href: `https://wa.me{et}%20${eu}`, icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2m5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.15.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.29 2.33 1.44.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.15.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.7-.17 1.38z"/></svg> },
                  { name: 'Email', href: `mailto:?subject=${es}&body=${et}%0A%0A${eu}`, icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg> },
                ]
                return (
                  <div style={{ marginTop: '8px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(241,245,249,0.92) 100%)' : 'rgba(17,25,46,0.94)', borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderRight: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderBottom: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderLeft: '5px solid #0284c7', borderRadius: '18px', padding: isMobile ? '14px 16px' : '15px 22px', boxShadow: isLight ? '0 12px 28px rgba(15,23,42,0.06), 0 3px 0 rgba(148,163,184,0.22), inset 0 1.5px 0 rgba(255,255,255,0.96)' : '0 12px 30px rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                      <span style={{ fontSize: '13.5px', fontWeight: 800, color: ui.textMain, letterSpacing: '-0.01em' }}>Share {selectedRegion.name.split(',')[0]}:</span>
                      <div onMouseLeave={() => setShareHoverIdx(0)} style={{ position: 'relative', display: 'inline-grid', width: isMobile ? '100%' : 'auto', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(6, minmax(108px, 1fr))', gap: isMobile ? '8px' : '0px', alignItems: 'center', padding: '4px', borderRadius: isMobile ? '16px' : '999px', background: isLight ? 'rgba(241,245,249,0.92)' : 'rgba(15, 23, 42, 0.88)', border: `1px solid ${isLight ? 'rgba(203,213,225,0.9)' : ui.borderStrong}`, boxShadow: 'inset 0 1px 2px rgba(15,23,42,0.06)' }}>
                        {isMobile && (
      <section
        aria-label="Mobile & Tablet Region Selector"
        style={{
          background: isLight
            ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(224,242,254,0.78) 52%, rgba(241,245,249,0.94) 100%)'
            : 'linear-gradient(155deg, rgba(17,25,46,0.95) 0%, rgba(9,14,28,0.92) 100%)',
          backdropFilter: 'blur(20px) saturate(170%)',
          WebkitBackdropFilter: 'blur(20px) saturate(170%)',
          border: `1.5px solid ${isLight ? 'rgba(56,189,248,0.45)' : ui.borderStrong}`,
          borderRadius: '18px',
          padding: isTabletPort ? '14px 16px' : '12px 14px',
          boxShadow: isLight
            ? '0 12px 28px rgba(2,132,199,0.10), 0 3px 0 rgba(148,163,184,0.24), inset 0 1.5px 0 rgba(255,255,255,0.98)'
            : '0 12px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'inline-grid', gridTemplateColumns: '1fr 1fr', background: isLight ? 'rgba(224,242,254,0.85)' : ui.tileBg, border: '1.5px solid rgba(56,189,248,0.45)', borderRadius: '999px', padding: '3px', minWidth: '175px' }}>
            <button type="button" onClick={() => { setViewScope('Canada'); setCanadaOverview(false); setGlobalOverview(false); if (!selectedRegion.regionCode.startsWith('CA-')) { const onReg = regions.find((r) => r.regionCode === 'CA-ON') || regions[0]; if (onReg) { setSelectedRegion(onReg); resetCamera('Canada', onReg) } } }} style={{ padding: '5px 12px', borderRadius: '999px', border: 'none', fontSize: '12.5px', fontWeight: 800, cursor: 'pointer', background: viewScope === 'Canada' ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'transparent', color: viewScope === 'Canada' ? '#ffffff' : ui.textMain }}>Canada</button>
            <button type="button" onClick={() => { setViewScope('Global'); setCanadaOverview(false); setGlobalOverview(false); if (selectedRegion.regionCode.startsWith('CA-')) { const usReg = regions.find((r) => r.regionCode === 'US') || regions.find((r) => !r.regionCode.startsWith('CA-')); if (usReg) { setSelectedRegion(usReg); resetCamera('Global', usReg) } } }} style={{ padding: '5px 12px', borderRadius: '999px', border: 'none', fontSize: '12.5px', fontWeight: 800, cursor: 'pointer', background: viewScope === 'Global' ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'transparent', color: viewScope === 'Global' ? '#ffffff' : ui.textMain }}>Global</button>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={viewScope === 'Canada' ? 'Filter province...' : 'Filter country...'}
            style={{
              width: isTabletPort ? '230px' : '100%',
              padding: '7px 12px',
              borderRadius: '11px',
              border: `1.5px solid ${isLight ? 'rgba(2,132,199,0.38)' : ui.borderStrong}`,
              background: isLight ? '#ffffff' : ui.innerBg,
              color: ui.textMain,
              fontSize: '14px',
              fontWeight: 600,
              outline: 'none',
            }}
          />
        </div>
        <div
          className={isTabletPort ? undefined : 'tnr-mobile-region-strip'}
          style={isTabletPort ? { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' } : undefined}
        >
          {sortedAllRegions
            .filter((r) => (viewScope === 'Canada' ? r.regionCode.startsWith('CA-') : !r.regionCode.startsWith('CA-')) && r.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
            .map((reg) => {
              const isAct = selectedRegion.regionCode === reg.regionCode
              const sc = getRegionLiveScore(reg)
              return (
                <button
                  key={reg.id}
                  type="button"
                  className="tnr-pill-btn tnr-mobile-region-pill"
                  data-active={isAct}
                  onClick={() => {
                    setSelectedRegion(reg)
                    resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global', reg)
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '9px',
                    padding: '9px 14px',
                    borderRadius: '14px',
                    border: `1.5px solid ${isAct ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.48)' : ui.border)}`,
                    background: isAct
                      ? 'linear-gradient(155deg, #ffffff 0%, #bae6fd 100%)'
                      : isLight
                        ? 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(241,245,249,0.88) 100%)'
                        : 'rgba(30,41,59,0.88)',
                    color: isAct ? '#0369a1' : ui.textMain,
                    fontSize: '14px',
                    fontWeight: isAct ? 800 : 700,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <RegionFlagBadge code={reg.regionCode} width={20} height={13} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span>
                  </span>
                  {renderStatusOrb(sc, 10)}
                </button>
              )
            })}
        </div>
      </section>
    )}
    {!isMobile && (
                          <div aria-hidden="true" style={{ position: 'absolute', top: '4px', bottom: '4px', left: '4px', width: 'calc((100% - 8px) / 6)', borderRadius: '999px', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.45)', transform: `translateX(${Math.min(shareHoverIdx, 5) * 100}%)`, transition: 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)', pointerEvents: 'none', zIndex: 0 }} />
                        )}
                        <button type="button" onMouseEnter={() => setShareHoverIdx(0)} onClick={() => { handleCopyShareLink(); slowCloseFloatingShare() }} style={{ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', padding: '6px 10px', borderRadius: '999px', border: 'none', background: isMobile && shareHoverIdx === 0 ? '#0284c7' : 'transparent', color: shareHoverIdx === 0 ? '#ffffff' : ui.textSub, fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', transition: 'color 0.32s ease', whiteSpace: 'nowrap' }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                          <span>{shareCopied ? 'Copied ✓' : 'Copy Link'}</span>
                        </button>
                        {sharePlatforms.map((n, pIdx) => {
                          const slot = pIdx + 1
                          const active = shareHoverIdx === slot
                          return (
                            <a key={n.name} href={n.href} target={n.name === 'Email' ? undefined : '_blank'} rel={n.name === 'Email' ? undefined : 'noopener noreferrer'} onMouseEnter={() => setShareHoverIdx(slot)} onClick={slowCloseFloatingShare} style={{ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', padding: '6px 10px', borderRadius: '999px', background: isMobile && active ? '#0284c7' : 'transparent', color: active ? '#ffffff' : ui.textSub, fontSize: '12.5px', fontWeight: 700, textDecoration: 'none', transition: 'color 0.32s ease', whiteSpace: 'nowrap' }}>
                              {n.icon}
                              <span>{n.name}</span>
                            </a>
                          )
                        })}
                      </div>
                    </div>
                    <button type="button" className="tnr-pill-btn" onClick={() => setFloatingDrawer('none')} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '39px', padding: '6px 18px', borderRadius: '999px', border: '1.5px solid #0284c7', background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)', boxShadow: '0 8px 20px rgba(2,132,199,0.36), 0 3px 0 rgba(3,105,161,0.45), inset 0 2px 1px rgba(255,255,255,0.68)', color: '#ffffff', fontSize: '13.5px', fontWeight: 800, cursor: 'pointer' }}><span>Close ▲</span></button>
                  </div>
                )
              })()}
            </div>
          </div>
        </div>
      </div>

      )}
      {isMobile && (
        <>
          {/* INNOVATIVE MOBILE FLOATING 3D GLASS QUICK-SWITCH DOCK (Bottom-Right Thumb Zone) */}
          <div
            aria-hidden={!showBackToTop}
            style={{
              position: 'fixed',
              bottom: showBackToTop ? 'calc(env(safe-area-inset-bottom, 12px) + 12px)' : '-84px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 110,
              width: 'min(92vw, 420px)',
              padding: '7px 10px',
              borderRadius: '999px',
              background: isLight
                ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.92) 52%, rgba(241,245,249,0.96) 100%)'
                : 'linear-gradient(155deg, rgba(15,23,42,0.96) 0%, rgba(7,11,22,0.98) 100%)',
              backdropFilter: 'blur(24px) saturate(185%)',
              WebkitBackdropFilter: 'blur(24px) saturate(185%)',
              border: '1.5px solid rgba(2,132,199,0.55)',
              boxShadow: '0 18px 40px rgba(15,23,42,0.28), 0 4px 0 rgba(2,132,199,0.28), inset 0 2px 1px rgba(255,255,255,1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              opacity: showBackToTop ? 1 : 0,
              pointerEvents: showBackToTop ? 'auto' : 'none',
              transition: 'bottom 0.72s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease',
            }}
          >
            <button
              type="button"
              className="tnr-pill-btn"
              onClick={() => setMobileSheetOpen(true)}
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '7px 14px',
                borderRadius: '999px',
                border: '1px solid rgba(2,132,199,0.35)',
                background: isLight ? 'linear-gradient(180deg, #ffffff 0%, #e0f2fe 100%)' : '#1e293b',
                color: ui.textMain,
                fontSize: '13.5px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <RegionFlagBadge code={selectedRegion.regionCode} width={20} height={13} />
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{selectedRegion.name.replace(', Canada', '')}</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                {renderStatusOrb(liveSelectedScore, 10)}
                <span style={{ fontSize: '12px', color: '#0284c7' }}>{liveSelectedScore}/100 ▲</span>
              </span>
            </button>
            <button
              type="button"
              className="tnr-pill-btn tnr-nav-active"
              aria-label="Scroll to top"
              onClick={() => { setMobileSheetOpen(false); smoothGlideToY(() => 0, 950) }}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '999px',
                border: '1.5px solid #0284c7',
                background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              ↑
            </button>
          </div>

          {/* SILKY 3D FROSTED-GLASS MOBILE BOTTOM SHEET REGION SWITCHER */}
          <div
            aria-hidden={!mobileSheetOpen}
            onClick={() => setMobileSheetOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 140,
              background: 'rgba(15, 23, 42, 0.45)',
              backdropFilter: 'blur(6px)',
              opacity: mobileSheetOpen ? 1 : 0,
              pointerEvents: mobileSheetOpen ? 'auto' : 'none',
              transition: 'opacity 0.55s ease',
              display: 'flex',
              alignItems: 'flex-end',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100vw',
                maxWidth: '100%',
                boxSizing: 'border-box',
                maxHeight: '78vh',
                overflowY: 'auto',
                borderTopLeftRadius: '24px',
                borderTopRightRadius: '24px',
                padding: '14px 16px calc(env(safe-area-inset-bottom, 16px) + 18px)',
                background: isLight
                  ? 'linear-gradient(165deg, rgba(255,255,255,0.99) 0%, rgba(240,249,255,0.97) 100%)'
                  : 'linear-gradient(165deg, rgba(15,23,42,0.99) 0%, rgba(7,11,22,0.99) 100%)',
                borderTop: '2px solid rgba(56,189,248,0.65)',
                boxShadow: '0 -20px 50px rgba(15,23,42,0.32)',
                transform: mobileSheetOpen ? 'translateY(0%)' : 'translateY(105%)',
                transition: 'transform 0.72s cubic-bezier(0.16, 1, 0.3, 1)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ width: '44px', height: '5px', borderRadius: '999px', background: 'rgba(148,163,184,0.55)', margin: '0 auto' }} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '17px', fontWeight: 800, color: ui.textMain }}>Switch Region</strong>
                <button type="button" className="tnr-pill-btn tnr-nav-active" onClick={() => setMobileSheetOpen(false)} style={{ padding: '6px 15px', borderRadius: '999px', border: '1.5px solid #0284c7', color: '#ffffff', fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}>Done ✓</button>
              </div>
              <div style={{ fontSize: '11.5px', fontWeight: 800, letterSpacing: '0.06em', color: '#0284c7', textTransform: 'uppercase' }}>Canada — Provinces &amp; Territories</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {sortedAllRegions.filter((r) => r.regionCode.startsWith('CA-')).map((reg) => {
                  const sc = getRegionLiveScore(reg)
                  const act = selectedRegion.regionCode === reg.regionCode
                  return (
                    <button key={reg.regionCode} type="button" className="tnr-pill-btn" data-active={act} onClick={() => { setSelectedRegion(reg); resetCamera('Canada', reg); setMobileSheetOpen(false) }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '7px', padding: '10px 12px', borderRadius: '14px', border: `1.5px solid ${act ? '#0284c7' : 'rgba(148,163,184,0.45)'}`, background: act ? 'linear-gradient(155deg, #ffffff 0%, #bae6fd 100%)' : (isLight ? '#ffffff' : '#1e293b'), color: ui.textMain, fontSize: '13.5px', fontWeight: act ? 800 : 700, cursor: 'pointer', textAlign: 'left' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0 }}><RegionFlagBadge code={reg.regionCode} width={18} height={11} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span></span>
                      {renderStatusOrb(sc, 10)}
                    </button>
                  )
                })}
              </div>
              <div style={{ fontSize: '11.5px', fontWeight: 800, letterSpacing: '0.06em', color: '#0284c7', textTransform: 'uppercase', marginTop: '4px' }}>Global — Monitored Countries</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {sortedAllRegions.filter((r) => !r.regionCode.startsWith('CA-')).map((reg) => {
                  const sc = getRegionLiveScore(reg)
                  const act = selectedRegion.regionCode === reg.regionCode
                  return (
                    <button key={reg.regionCode} type="button" className="tnr-pill-btn" data-active={act} onClick={() => { setSelectedRegion(reg); resetCamera('Global', reg); setMobileSheetOpen(false) }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '7px', padding: '10px 12px', borderRadius: '14px', border: `1.5px solid ${act ? '#0284c7' : 'rgba(148,163,184,0.45)'}`, background: act ? 'linear-gradient(155deg, #ffffff 0%, #bae6fd 100%)' : (isLight ? '#ffffff' : '#1e293b'), color: ui.textMain, fontSize: '13.5px', fontWeight: act ? 800 : 700, cursor: 'pointer', textAlign: 'left' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0 }}><RegionFlagBadge code={reg.regionCode} width={18} height={11} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name}</span></span>
                      {renderStatusOrb(sc, 10)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </>
      )}
      {/* CARD 1 (TOP): SEPARATE CITIZEN EARLY PULSE CARD (Auto-closed by default, Canada only) */}
      {selectedRegion.regionCode.startsWith('CA-') && (
        <section
          ref={citizenPulseRef}
          aria-label="Citizen Early Pulse"
          style={{
            position: 'relative',
            zIndex: 55,
            overflow: 'visible',
            scrollMarginTop: '92px',
            background: isLight
              ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(240,249,255,0.92) 55%, rgba(241,245,249,0.94) 100%)'
              : 'linear-gradient(155deg, rgba(17,25,46,0.95) 0%, rgba(9,14,28,0.92) 100%)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.9)' : ui.border}`,
            borderRight: `1px solid ${isLight ? 'rgba(203,213,225,0.9)' : ui.border}`,
            borderBottom: `1px solid ${isLight ? 'rgba(203,213,225,0.9)' : ui.border}`,
            borderLeft: '5px solid #1d4ed8',
            borderRadius: '18px',
            padding: isMobile ? '15px 16px' : '16px 22px',
            boxShadow: isLight
              ? '0 12px 28px rgba(15,23,42,0.06), 0 3px 0 rgba(148,163,184,0.22), inset 0 1.5px 0 rgba(255,255,255,0.98)'
              : '0 12px 30px rgba(0,0,0,0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 800, letterSpacing: '-0.02em', color: isLight ? '#1e293b' : '#f1f5f9', WebkitFontSmoothing: 'antialiased' }}>
                Citizen Early Pulse — {regNameShort}
              </h2>
              <p style={{ margin: '3px 0 0 0', fontSize: '13.5px', fontWeight: 500, color: isLight ? '#334155' : '#cbd5e1', WebkitFontSmoothing: 'antialiased' }}>
                {selectedSubZone ? <>Selected area: <strong style={{ color: isLight ? '#0369a1' : '#7dd3fc' }}>{selectedSubZone}</strong> — tap a signal below to alert Early Radar.</> : 'Choose your local area below, then tap a signal to alert Early Radar.'}
              </p>
            </div>
            <button
              type="button"
              className="tnr-pill-btn"
              aria-expanded={pulseDrawerOpen}
              onClick={() => {
                const next = !pulseDrawerOpen
                setPulseDrawerOpen(next)
                setZoneMenuOpen(false)
                if (next) setFeedOpen(false)
              }}
              style={{
                marginLeft: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '9px',
                minHeight: '39px',
                padding: '6px 18px',
                borderRadius: '999px',
                border: '1.5px solid #0284c7',
                background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 48%, #1d4ed8 100%)',
                boxShadow: '0 8px 20px rgba(2,132,199,0.36), 0 3px 0 rgba(3,105,161,0.45), inset 0 2px 1px rgba(255,255,255,0.68)',
                color: '#ffffff',
                fontSize: '13.5px',
                fontWeight: 800,
                letterSpacing: '-0.01em',
                cursor: 'pointer',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#7dd3fc', boxShadow: '0 0 8px #7dd3fc' }} />
              <span>{pulseDrawerOpen ? 'Close Report ▲' : 'Report Issue +'}</span>
            </button>
          </div>

          <div
            aria-hidden={!pulseDrawerOpen}
            style={{
              display: 'grid',
              gridTemplateRows: pulseDrawerOpen ? '1fr' : '0fr',
              opacity: pulseDrawerOpen ? 1 : 0,
              pointerEvents: pulseDrawerOpen ? 'auto' : 'none',
              transition: 'grid-template-rows 1.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div style={{ minHeight: 0, overflow: pulseDrawerOpen ? 'visible' : 'hidden' }}>
              <div style={{ paddingTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.75)' : ui.border}` }}>
                {/* Innovative Glassmorphic Metro Zone Selector */}
                <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: '6px', position: 'relative' }}>
                  {REGION_SUBZONES[selectedRegion.regionCode] && (
                    <div style={{ position: 'relative', display: 'block', width: isMobile ? '100%' : 'fit-content' }}>
                      <button
                        type="button"
                        className="tnr-pill-btn"
                        aria-expanded={zoneMenuOpen}
                        onClick={() => setZoneMenuOpen((z) => !z)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          textAlign: 'left',
                          width: isMobile ? '100%' : '265px',
                          gap: '12px',
                          padding: '9px 16px',
                          borderRadius: '14px',
                          border: '1.5px solid #0284c7',
                          background: isLight
                            ? 'linear-gradient(155deg, rgba(255,255,255,0.99) 0%, rgba(224,242,254,0.94) 52%, rgba(186,230,253,0.78) 100%)'
                            : 'linear-gradient(155deg, rgba(30,58,138,0.88) 0%, rgba(15,23,42,0.94) 100%)',
                          boxShadow: isLight
                            ? '0 8px 20px rgba(2,132,199,0.22), 0 3px 0 rgba(2,132,199,0.34), inset 0 2px 1px rgba(255,255,255,1)'
                            : '0 8px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
                          color: isLight ? '#0c4a6e' : '#f1f5f9',
                          fontSize: '14px',
                          fontWeight: 800,
                          letterSpacing: '-0.01em',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px', textAlign: 'left' }}>
                          <span style={{ width: '8.5px', height: '8.5px', borderRadius: '50%', background: '#0284c7', boxShadow: '0 0 8px rgba(2,132,199,0.65)', flexShrink: 0 }} />
                          <span>{selectedSubZone || 'Select Area'}</span>
                        </span>
                        <span style={{ fontSize: '11px', color: '#0284c7', transform: zoneMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>▼</span>
                      </button>

                      <div
                        aria-hidden={!zoneMenuOpen}
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 8px)',
                          left: 0,
                          width: isMobile ? '100%' : '430px',
                          borderRadius: '16px',
                          overflow: 'hidden',
                          background: isLight
                            ? 'linear-gradient(155deg, rgba(255,255,255,0.99) 0%, rgba(240,249,255,0.97) 100%)'
                            : 'rgba(15,23,42,0.98)',
                          backdropFilter: 'blur(22px)',
                          border: `1.5px solid ${isLight ? 'rgba(2,132,199,0.45)' : 'rgba(56,189,248,0.45)'}`,
                          boxShadow: '0 20px 44px rgba(15,23,42,0.2), inset 0 1.5px 1px #ffffff',
                          zIndex: 110,
                          opacity: zoneMenuOpen ? 1 : 0,
                          transform: zoneMenuOpen ? 'translateY(0px) scale(1)' : 'translateY(-10px) scale(0.96)',
                          pointerEvents: zoneMenuOpen ? 'auto' : 'none',
                          transition: 'opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1), transform 1.05s cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                      >
                        <div style={{ padding: '12px', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '7px' }}>
                          {REGION_SUBZONES[selectedRegion.regionCode].map((z) => {
                            const act = selectedSubZone === z
                            return (
                              <button
                                key={z}
                                type="button"
                                className="tnr-pill-btn"
                                data-active={act}
                                onClick={() => {
                                  setSelectedSubZone(z)
                                  setZoneMenuOpen(false)
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  padding: '8px 12px',
                                  borderRadius: '11px',
                                  border: `1.5px solid ${act ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.4)' : ui.border)}`,
                                  background: act ? 'linear-gradient(155deg, #ffffff 0%, #bae6fd 100%)' : (isLight ? '#ffffff' : '#1e293b'),
                                  color: isLight ? '#1e293b' : '#f1f5f9',
                                  fontSize: '13px',
                                  fontWeight: act ? 800 : 600,
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                }}
                              >
                                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: act ? '#0284c7' : '#94a3b8', flexShrink: 0 }} />
                                <span>{z}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                  
                </div>

                {/* 6 Color-Coded Disruption Buttons */}
                <div style={{ flex: '1 1 420px', display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'flex-start' : 'flex-end', flexWrap: 'wrap', gap: '8px' }}>
                  {[
                    { id: 'power' as const, label: 'Power Out', dot: '#f59e0b' },
                    { id: 'telecom' as const, label: 'Internet / Cell Down', dot: '#0284c7' },
                    { id: 'water' as const, label: 'Water / Boil Notice', dot: '#0d9488' },
                    { id: 'transit' as const, label: 'Transit / Road Blocked', dot: '#4f46e5' },
                    { id: 'weather' as const, label: 'Severe Storm / Ice', dot: '#7c3aed' },
                    { id: 'health' as const, label: 'Hospital / ER Strain', dot: '#e11d48' },
                  ].map((btn) => {
                    const sent = Boolean(crowdReported[`${selectedRegion.regionCode}:${selectedSubZone}:${btn.id}`])
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        className="tnr-pill-btn"
                        data-active={sent}
                        onClick={() => { if (!selectedSubZone && REGION_SUBZONES[selectedRegion.regionCode]) { setZoneMenuOpen(true); return } submitCrowdPulse(btn.id, btn.label) }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 14px',
                          borderRadius: '999px',
                          border: `1.5px solid ${sent ? '#10b981' : (isLight ? 'rgba(148,163,184,0.5)' : ui.borderStrong)}`,
                          background: sent
                            ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(209,250,229,0.95) 100%)'
                            : isLight
                              ? 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(241,245,249,0.88) 100%)'
                              : 'rgba(30,41,59,0.88)',
                          color: sent ? '#065f46' : (isLight ? '#1e293b' : '#f1f5f9'),
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: sent ? 'default' : 'pointer',
                        }}
                      >
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: sent ? '#10b981' : btn.dot }} />
                        <span>{sent ? `${btn.label} Sent ✓` : btn.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CARD 2 (BELOW): SEPARATE LIVE TELEMETRY FEED CARD (Stays in place when hiding feed) */}
      <section ref={feedSectionRef} aria-label="Telemetry Advisories" style={{ scrollMarginTop: '88px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(241,245,249,0.9) 100%)' : 'linear-gradient(155deg, rgba(17,25,46,0.94) 0%, rgba(9,14,28,0.88) 100%)', backdropFilter: 'blur(18px)', border: `1px solid ${isLight ? 'rgba(203,213,225,0.88)' : ui.border}`, borderRadius: '18px', padding: isMobile ? '16px' : '16px 22px', boxShadow: isLight ? '0 12px 28px rgba(15,23,42,0.06), 0 3px 0 rgba(148,163,184,0.22), inset 0 1.5px 0 rgba(255,255,255,0.98)' : '0 12px 30px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 800, letterSpacing: '-0.02em', color: isLight ? '#1e293b' : '#f1f5f9', WebkitFontSmoothing: 'antialiased' }}>Live Telemetry Feed — {regNameShort}</h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '13.5px', fontWeight: 500, color: isLight ? '#475569' : '#94a3b8', WebkitFontSmoothing: 'antialiased' }}>Verified regional &amp; federal infrastructure bulletins</p>
          </div>
          <button
            type="button"
            className="tnr-pill-btn"
            aria-expanded={feedOpen}
            onClick={() => {
              const next = !feedOpen
              setFeedOpen(next)
              if (next) {
                setPulseDrawerOpen(false)
                setZoneMenuOpen(false)
                smoothScrollToFeed()
              }
            }}
            style={{
              marginLeft: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '9px',
              minHeight: '39px',
              padding: '6px 15px 6px 17px',
              borderRadius: '999px',
              border: `1.5px solid ${ui.borderStrong}`,
              background: isLight ? 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)' : ui.cardBg,
              color: isLight ? '#1e293b' : '#f1f5f9',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span>{feedOpen ? 'Hide Feed' : 'Show Feed'}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: '25px', height: '25px', padding: '0 6px', borderRadius: '999px', background: mainFeedOrb.bg, border: `1.5px solid ${mainFeedOrb.ring}`, boxShadow: mainFeedOrb.glow, color: '#1e293b', fontSize: '11.5px', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{allRelevant.length}</span>
            <span style={{ fontSize: '11px', opacity: 0.8 }}>{feedOpen ? '▲' : '▼'}</span>
          </button>
        </div>
        <div aria-hidden={!feedOpen} style={{ display: 'grid', gridTemplateRows: feedOpen ? '1fr' : '0fr', opacity: feedOpen ? 1 : 0, transform: feedOpen ? 'translateY(0px)' : 'translateY(-6px)', pointerEvents: feedOpen ? 'auto' : 'none', transition: 'grid-template-rows 1.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 1.05s cubic-bezier(0.16, 1, 0.3, 1), transform 1.15s cubic-bezier(0.16, 1, 0.3, 1)' }}>
          <div style={{ minHeight: 0, overflow: 'hidden' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '6px' }}>
              <div role="tablist" aria-label="Filter telemetry feed" style={{ display: isMobile ? 'grid' : 'flex', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : undefined, alignItems: 'center', flexWrap: 'wrap', gap: '8px', paddingBottom: '4px' }}>
                {tabs.map((t, tabIdx) => {
                  const active = feedTab === t.id
                  const orb = getGlossyOrbBadge(t.items, t.fallbackScore ?? 20)
                  return (
                    <button key={t.id} type="button" role="tab" aria-selected={active} data-active={active} className="tnr-pill-btn" onClick={() => setFeedTab(t.id)} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: isMobile ? 'space-between' : 'flex-start', width: isMobile ? '100%' : 'auto', gap: '8px', padding: isMobile ? '7px 10px 7px 12px' : '5px 10px 5px 13px', borderRadius: '999px', border: `1.5px solid ${active ? '#0284c7' : (isLight ? 'rgba(148,163,184,0.45)' : ui.border)}`, background: active ? (isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.98) 0%, rgba(224,242,254,0.92) 55%, rgba(186,230,253,0.72) 100%)' : 'rgba(14,116,144,0.65)') : (isLight ? 'linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(241,245,249,0.72) 100%)' : 'rgba(30,41,59,0.78)'), backdropFilter: 'blur(14px)', color: active ? (isLight ? '#0369a1' : '#ffffff') : ui.textMain, fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', opacity: feedOpen ? 1 : 0, transform: feedOpen ? 'translateX(0px)' : 'translateX(34px)', transition: `opacity 1.25s cubic-bezier(0.22, 1, 0.36, 1) ${40 + tabIdx * 75}ms, transform 1.25s cubic-bezier(0.22, 1, 0.36, 1) ${40 + tabIdx * 75}ms, border-color 0.3s ease, box-shadow 0.35s ease` }}>
                      <span>{t.label}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: '23px', height: '23px', padding: '0 6px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 800, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', background: orb.bg, border: `1.5px solid ${orb.ring}`, boxShadow: orb.glow, color: orb.text, textShadow: orb.textShadow }}>{t.items.length}</span>
                    </button>
                  )
                })}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', minHeight: '96px', transition: 'min-height 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}>
                {displayedItems.length === 0 ? (
                  <AnimatedFeedRow key={`empty-${feedTab}`} index={0} isOpen={feedOpen}><div style={{ padding: '18px 20px', borderRadius: '14px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(241,245,249,0.88) 100%)' : ui.innerBg, border: `1px solid ${ui.border}`, fontSize: '14px', fontWeight: 600, color: ui.textMuted }}>No active advisories in this category right now.</div></AnimatedFeedRow>
                ) : (
                  displayedItems.map((adv, idx) => {
                    const itemSev = getAdvisorySeverityScore(adv)
                    const itemSt = getCategoryStatusStyle(itemSev)
                    const relAge = formatRelativeAge(adv.createdAt)
                    return (
                      <AnimatedFeedRow key={`${feedTab}-${adv.id}`} index={idx} isOpen={feedOpen}>
                        <article style={{ background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(241,245,249,0.88) 100%)' : 'rgba(17,25,46,0.9)', borderTop: `1px solid ${isLight ? 'rgba(203,213,225,0.85)' : ui.border}`, borderRight: `1px solid ${isLight ? 'rgba(203,213,225,0.85)' : ui.border}`, borderBottom: `1px solid ${isLight ? 'rgba(203,213,225,0.85)' : ui.border}`, borderLeft: `4px solid ${itemSt.border}`, borderRadius: '14px', padding: '12px 15px', boxShadow: isLight ? '0 6px 16px rgba(15,23,42,0.05), inset 0 1px 0 rgba(255,255,255,0.95)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                          <div style={{ flex: '1 1 420px', minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '12px', fontWeight: 700, color: ui.textMuted }}>
                              <span>{adv.sourceFeed}</span>
                              <span>•</span>
                              {(() => {
                                const ageStyle = getAgeBadgeStyle(adv.createdAt, itemSev, isLight)
                                return (
                                  <span title={ageStyle.fresh ? 'Fresh bulletin (within 3 hours) — colored by advisory severity' : 'Bulletin age'} style={{ padding: '2px 9px', borderRadius: '999px', background: ageStyle.bg, border: `1px solid ${ageStyle.border}`, color: ageStyle.color, fontSize: '11.5px', fontWeight: 800 }}>
                                    {relAge}
                                  </span>
                                )
                              })()}
                            </div>
                            <div style={{ fontSize: '15px', fontWeight: 700, color: ui.textMain, marginTop: '4px' }}>{plainEnglishHeadline(adv.title)}</div>
                          </div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ padding: '4px 10px', borderRadius: '999px', background: `linear-gradient(155deg, rgba(255,255,255,0.85) 0%, ${itemSt.pillBg} 100%)`, border: `1.5px solid ${itemSt.pillBorder}`, color: '#334155', fontSize: '12px', fontWeight: 800 }}>{itemSev}/100</span>
                            {adv.externalUrl ? (<a href={resolveSafeAdvisoryUrl(adv.externalUrl, countryGuidance.portalUrl)} target="_blank" rel="noopener noreferrer" className="tnr-pill-btn" style={{ padding: '6px 13px', borderRadius: '999px', border: `1px solid ${ui.borderStrong}`, background: ui.cardBg, color: ui.textMain, fontSize: '13px', fontWeight: 700, textDecoration: 'none' }}>Read Notice</a>) : (<span style={{ padding: '5px 11px', borderRadius: '999px', border: `1px solid ${ui.border}`, background: ui.innerBg, color: ui.textMuted, fontSize: '11.5px', fontWeight: 700 }}>Developing Signal</span>)}
                          </div>
                        </article>
                      </AnimatedFeedRow>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      </>
    )
  })()}
</main>
<footer style={{ position: 'relative', width: '100%', boxSizing: 'border-box', borderTop: `1px solid ${ui.border}`, background: isLight ? 'linear-gradient(180deg, rgba(255,255,255,0.94) 0%, #eef2f6 100%)' : 'linear-gradient(180deg, rgba(12,18,34,0.94) 0%, #050811 100%)', padding: '20px 24px', fontSize: '13.5px', color: ui.textMuted }}>
  <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
      <Link href="/" style={{ textDecoration: 'none', color: ui.textMain }}><BrandWordmark accentColor={ui.accentBlue} subColor={ui.textMuted} compact /></Link>
      <span style={{ color: ui.textMuted, fontSize: '13px' }}>2026 TrueNorthRadar — Real-Time Infrastructure &amp; Public Safety Telemetry. Contains information licensed under the Open Government Licence – Canada • Weather &amp; Alert Data: Environment and Climate Change Canada / Alert Ready.</span>
    </div>
    <nav aria-label="Footer Navigation" onMouseLeave={() => setFooterHoverIdx(0)} style={{ position: 'relative', overflow: 'hidden', boxSizing: 'border-box', marginLeft: isMobile ? '0px' : 'auto', display: 'grid', width: isMobile ? '100%' : 'auto', gridTemplateColumns: 'repeat(4, 1fr)', alignItems: 'center', padding: '4px', borderRadius: '999px', background: isLight ? 'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.84) 50%, rgba(241,245,249,0.95) 100%)' : 'rgba(15, 23, 42, 0.88)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', border: `1.5px solid ${isLight ? 'rgba(56,189,248,0.55)' : ui.borderStrong}`, boxShadow: isLight ? '0 10px 26px rgba(2,132,199,0.16), 0 3px 0 rgba(148,163,184,0.28), inset 0 2px 1px rgba(255,255,255,0.98)' : '0 10px 26px rgba(0,0,0,0.45)' }}>
      <div aria-hidden="true" style={{ position: 'absolute', top: '4px', bottom: '4px', left: '4px', width: 'calc((100% - 8px) / 4)', borderRadius: '999px', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', boxShadow: '0 6px 16px rgba(2, 132, 199, 0.38), inset 0 1.5px 1px rgba(255, 255, 255, 0.45)', transform: `translateX(${Math.min(footerHoverIdx, 3) * 100}%)`, transition: 'transform 0.58s cubic-bezier(0.22, 1, 0.36, 1)', pointerEvents: 'none', zIndex: 0 }} />
      {[{ href: '/', label: 'Live Radar' }, { href: '/sources', label: 'Sources' }, { href: '/about', label: 'About' }, { href: '/contact', label: 'Contact Us' }].map((item, idx) => {
        const highlighted = Math.min(footerHoverIdx, 3) === idx
        return (
          <Link key={item.href} href={item.href} onMouseEnter={() => setFooterHoverIdx(idx)} onClick={() => { if (item.href !== '/') { document.documentElement.classList.add('tnr-page-leaving'); window.setTimeout(() => document.documentElement.classList.remove('tnr-page-leaving'), 1600) } }} style={{ position: 'relative', zIndex: 1, padding: isMobile ? '7px 2px' : '7px 14px', borderRadius: '999px', color: highlighted ? '#ffffff' : ui.textSub, fontFamily: 'var(--font-cyber), "Rambla", sans-serif', fontSize: isMobile ? '11px' : '13.5px', fontWeight: 700, textAlign: 'center', textDecoration: 'none', transition: 'color 0.4s ease', whiteSpace: 'nowrap' }}>{item.label}</Link>
        )
      })}
    </nav>
  </div>
</footer>
</div>
)
}
