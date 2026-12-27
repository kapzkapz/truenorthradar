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
  { id: 'au', regionCode: 'AU', name: 'Australia', regionGroup: 'Oceania', lat: -33.8688, lng: 151.2093, threatScore: 34, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Australian national telecom networks, energy grids, and Indo-Pacific submarine cables.' },
  { id: 'nz', regionCode: 'NZ', name: 'New Zealand', regionGroup: 'Oceania', lat: -41.2865, lng: 174.7762, threatScore: 28, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring New Zealand national power transmission, fiber links, and emergency civil defence.' },
  { id: 'au', regionCode: 'AU', name: 'Australia', regionGroup: 'Oceania', lat: -33.8688, lng: 151.2093, threatScore: 34, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Australian national telecom networks, energy grids, and Indo-Pacific submarine cables.' },
  { id: 'nz', regionCode: 'NZ', name: 'New Zealand', regionGroup: 'Oceania', lat: -41.2865, lng: 174.7762, threatScore: 28, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring New Zealand national power transmission, fiber links, and emergency civil defence.' },
]

const FALLBACK_REGIONS: RegionItem[] = [
  { id: 'on', regionCode: 'CA-ON', name: 'Ontario, Canada', regionGroup: 'Canada', lat: 43.65, lng: -79.38, threatScore: 42, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Regional telecom, transit, and utility grids monitored.' },
]

const FALLBACK_EVENTS: IncidentItem[] = [
  { id: 'e1', title: 'CCCS & Global Infrastructure Telemetry Stream Active', category: 'emergency', regionCode: 'CA-ON', sourceFeed: 'CCCS Gov Canada', sourceLat: 55.75, sourceLng: 37.61, targetLat: 43.65, targetLng: -79.38, createdAt: '2026-12-26T00:00:00Z' },
]

const TOPIC_KEYWORDS = ['cyber', 'ransomware', 'ddos', 'outage', 'bgp', 'power', 'grid', 'telecom', 'supply', 'fuel', 'food', 'emergency', 'advisory', 'malware', 'hacked', 'connectivity', 'infrastructure', 'port', 'transit']
const TRUSTED_SOURCES = ['cccs', 'gov', 'ioda', 'gatech', 'cisa', 'ncsc', 'cert', 'gdelt', 'reuters', 'ap', 'cbc', 'ctv', 'global', 'bbc', 'abuse.ch']

function plainEnglishHeadline(raw: string): string {
  return raw
    .replace(/\[CCCS Canada\]\s*/gi, '')
    .replace(/\(ping-slash24\)/gi, '(local network check)')
    .replace(/\(bgp\)/gi, '(internet routing)')
    .replace(/Connectivity Drop:/gi, 'Internet or Power Slowdown:')
    .replace(/Hacked Site \/ Malware Host:/gi, 'Compromised Website Alert:')
    .trim()
}

function getRiskDetails(score: number) {
  if (score <= 30) {
    return { level: 'Low Risk', color: '#10b981', summary: 'Normal operations. No widespread outages or cyber disruptions reported.' }
  }
  if (score <= 60) {
    return { level: 'Moderate Risk', color: '#eab308', summary: 'Routine monitoring or isolated local alerts. Essential everyday services remain normal.' }
  }
  if (score <= 80) {
    return { level: 'Elevated Risk', color: '#f97316', summary: 'Active regional cyber or utility advisories. Possible slowdowns in telecom or local services.' }
  }
  return { level: 'High Alert', color: '#ef4444', summary: 'Major disruption or government emergency active. Follow official provincial guidance.' }
}

const READINESS_ITEMS = [
  { id: 'cash', label: 'Small backup cash ($100–$200 in small bills) in case debit/credit terminals go offline.' },
  { id: 'water_food', label: '72-hour supply of water (2L per person/day) and non-perishable food.' },
  { id: 'power_bank', label: 'Fully charged portable power banks and vehicle phone charging cables.' },
  { id: 'radio', label: 'Battery-powered or hand-crank radio for emergency broadcasts during internet/cell drops.' },
  { id: 'contacts_meds', label: 'Printed list of emergency contacts, prescriptions, and key account numbers.' },
  { id: 'flashlight', label: 'Flashlights, extra batteries, and a stocked household first-aid kit.' },
  { id: 'offline_plan', label: 'Local utility outage phone numbers saved offline and a family meeting plan.' },
]

const PROVINCIAL_GUIDES: Record<string, { label: string; url: string }> = {
  'CA-ON': { label: 'Ontario Emergency Preparedness Guide', url: ['https://', 'www.', 'ontario.ca', '/page/be-prepared-emergency'].join('') },
  'CA-QC': { label: 'Québec Sécurité Publique — Emergency Kit', url: 'https://quebec.ca' },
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
    FR: { summary: 'French National Cybersecurity Agency (ANSSI / CERT-FR) and Ministère de l’Intérieur', label: '🇫🇷 Gouvernement.fr Risques', url: ['https://', 'www.', 'gouvernement.fr', '/risques'].join(''), secLabel: '🛡️ CERT-FR Advisories', secUrl: ['https://', 'www.', 'cert.ssi.gouv.fr'].join('') },
    IT: { summary: 'CSIRT Italia (National Cybersecurity Agency) and Dipartimento della Protezione Civile', label: '🇮🇹 Protezione Civile Italia', url: ['https://', 'www.', 'protezionecivile.gov.it'].join(''), secLabel: '🛡️ CSIRT Italia Alerts', secUrl: ['https://', 'www.', 'csirt.gov.it'].join('') },
    BR: { summary: 'CERT.br (Brazilian National Computer Emergency Response Team) and Defesa Civil Nacional', label: '🇧🇷 Gov.br Defesa Civil', url: ['https://', 'www.', 'gov.br'].join(''), secLabel: '🛡️ CERT.br Advisories', secUrl: ['https://', 'www.', 'cert.br'].join('') },
    KR: { summary: 'KrCERT/CC (Korea Internet & Security Agency) and Ministry of the Interior and Safety', label: '🇰🇷 Korea Safety Portal', url: ['https://', 'www.', 'safekorea.go.kr'].join(''), secLabel: '🛡️ KrCERT/CC Alerts', secUrl: ['https://', 'www.', 'boho.or.kr'].join('') },
    AU: { summary: 'Australian Signals Directorate ACSC (cyber.gov.au) and National Emergency Management Agency (NEMA)', label: '🇦🇺 Australia Emergency Preparedness', url: ['https://', 'www.', 'nema.gov.au'].join(''), secLabel: '🛡️ ACSC Cyber Alerts', secUrl: ['https://', 'www.', 'cyber.gov.au'].join('') },
    NZ: { summary: 'New Zealand National Cyber Security Centre (NCSC / CERT NZ) and National Emergency Management Agency (NEMA)', label: '🇳🇿 Get Ready New Zealand', url: ['https://', 'getready.', 'govt.nz'].join(''), secLabel: '🛡️ NCSC New Zealand Alerts', secUrl: ['https://', 'www.', 'ncsc.govt.nz'].join('') },
    CN: { summary: 'National Emergency Management & Public Infrastructure Telemetry Monitoring', label: '🇨🇳 Gov.cn Public Notices', url: ['https://', 'english.', 'www.gov.cn'].join(''), secLabel: '🌐 Global Infrastructure Wire', secUrl: ['https://', 'www.', 'gdacs.org'].join('') },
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
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="United States Flag">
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
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="United Kingdom Flag">
          <rect width="24" height="15" fill="#012169" />
          <path d="M0 0L24 15M24 0L0 15" stroke="#ffffff" strokeWidth="2.6" />
          <path d="M0 0L24 15M24 0L0 15" stroke="#c8102e" strokeWidth="1.4" />
          <path d="M12 0V15M0 7.5H24" stroke="#ffffff" strokeWidth="4.2" />
          <path d="M12 0V15M0 7.5H24" stroke="#c8102e" strokeWidth="2.4" />
        </svg>
      )
    case 'DE':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Germany Flag">
          <rect width="24" height="5" fill="#000000" />
          <rect y="5" width="24" height="5" fill="#dd0000" />
          <rect y="10" width="24" height="5" fill="#ffce00" />
        </svg>
      )
    case 'JP':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Japan Flag">
          <rect width="24" height="15" fill="#ffffff" />
          <circle cx="12" cy="7.5" r="4.2" fill="#bc002d" />
        </svg>
      )
    case 'IN':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="India Flag">
          <rect width="24" height="5" fill="#ff9933" />
          <rect y="5" width="24" height="5" fill="#ffffff" />
          <rect y="10" width="24" height="5" fill="#138808" />
          <circle cx="12" cy="7.5" r="2" fill="none" stroke="#000080" strokeWidth="0.9" />
        </svg>
      )
    case 'CN':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="China Flag">
          <rect width="24" height="15" fill="#de2910" />
          <polygon points="4.5,2.2 5.2,4.2 7.3,4.2 5.6,5.4 6.2,7.4 4.5,6.2 2.8,7.4 3.4,5.4 1.7,4.2 3.8,4.2" fill="#ffde00" />
          <circle cx="8.8" cy="2.3" r="0.6" fill="#ffde00" /><circle cx="10.2" cy="3.8" r="0.6" fill="#ffde00" />
          <circle cx="10.2" cy="5.8" r="0.6" fill="#ffde00" /><circle cx="8.8" cy="7.3" r="0.6" fill="#ffde00" />
        </svg>
      )
    case 'FR':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="France Flag">
          <rect width="8" height="15" fill="#002395" />
          <rect x="8" width="8" height="15" fill="#ffffff" />
          <rect x="16" width="8" height="15" fill="#ed2939" />
        </svg>
      )
    case 'IT':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Italy Flag">
          <rect width="8" height="15" fill="#009246" />
          <rect x="8" width="8" height="15" fill="#ffffff" />
          <rect x="16" width="8" height="15" fill="#ce2b37" />
        </svg>
      )
    case 'BR':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Brazil Flag">
          <rect width="24" height="15" fill="#009c3b" />
          <polygon points="12,1.8 21.5,7.5 12,13.2 2.5,7.5" fill="#ffdf00" />
          <circle cx="12" cy="7.5" r="3.2" fill="#002776" />
        </svg>
      )
    case 'KR':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="South Korea Flag">
          <rect width="24" height="15" fill="#ffffff" />
          <circle cx="12" cy="7.5" r="3.5" fill="#cd2e3a" />
          <path d="M8.5 7.5A3.5 3.5 0 0 0 15.5 7.5A1.75 1.75 0 0 1 12 7.5A1.75 1.75 0 0 0 8.5 7.5Z" fill="#0047a0" />
          <path d="M5 3.5L7 5.5M19 3.5L17 5.5M5 11.5L7 9.5M19 11.5L17 9.5" stroke="#000000" strokeWidth="1.2" />
        </svg>
      )
    case 'AU':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Australia Flag">
          <rect width="24" height="15" fill="#00008b" />
          <rect width="11" height="7.5" fill="#012169" />
          <path d="M0 0L11 7.5M11 0L0 7.5" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#ffffff" strokeWidth="2.2" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#c8102e" strokeWidth="1.2" />
          <circle cx="5.5" cy="11.2" r="1.4" fill="#ffffff" />
          <circle cx="17.5" cy="3.2" r="0.9" fill="#ffffff" />
          <circle cx="15" cy="6.8" r="0.9" fill="#ffffff" />
          <circle cx="20" cy="6.2" r="0.9" fill="#ffffff" />
          <circle cx="17.5" cy="11.5" r="0.9" fill="#ffffff" />
        </svg>
      )
    case 'NZ':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="New Zealand Flag">
          <rect width="24" height="15" fill="#00247d" />
          <rect width="11" height="7.5" fill="#012169" />
          <path d="M0 0L11 7.5M11 0L0 7.5" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#ffffff" strokeWidth="2.2" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#cc142b" strokeWidth="1.2" />
          <circle cx="17.5" cy="3.2" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
          <circle cx="15" cy="6.8" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
          <circle cx="20" cy="6.2" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
          <circle cx="17.5" cy="11.5" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
        </svg>
      )
    default:
      return <span style={{ fontSize: '14px' }}>🌐</span>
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
    case 'CA-QC': // Quebec Fleurdelisé (Blue with white cross & 4 fleurs-de-lis)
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
    case 'AU':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="Australia Flag">
          <rect width="24" height="15" fill="#00008b" />
          <rect width="11" height="7.5" fill="#012169" />
          <path d="M0 0L11 7.5M11 0L0 7.5" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#ffffff" strokeWidth="2.2" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#c8102e" strokeWidth="1.2" />
          <circle cx="5.5" cy="11.2" r="1.4" fill="#ffffff" />
          <circle cx="17.5" cy="3.2" r="0.9" fill="#ffffff" />
          <circle cx="15" cy="6.8" r="0.9" fill="#ffffff" />
          <circle cx="20" cy="6.2" r="0.9" fill="#ffffff" />
          <circle cx="17.5" cy="11.5" r="0.9" fill="#ffffff" />
        </svg>
      )
    case 'NZ':
      return (
        <svg width="24" height="15" viewBox="0 0 24 15" style={s} aria-label="New Zealand Flag">
          <rect width="24" height="15" fill="#00247d" />
          <rect width="11" height="7.5" fill="#012169" />
          <path d="M0 0L11 7.5M11 0L0 7.5" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#ffffff" strokeWidth="2.2" />
          <path d="M5.5 0V7.5M0 3.75H11" stroke="#cc142b" strokeWidth="1.2" />
          <circle cx="17.5" cy="3.2" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
          <circle cx="15" cy="6.8" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
          <circle cx="20" cy="6.2" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
          <circle cx="17.5" cy="11.5" r="1.05" fill="#cc142b" stroke="#ffffff" strokeWidth="0.45" />
        </svg>
      )
    default:
      return null
  }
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
export default function RadarClient({ cmsRegions, cmsIncidents }: { cmsRegions: RegionItem[]; cmsIncidents: IncidentItem[] }) {
  const baseRegions = cmsRegions?.length ? cmsRegions : FALLBACK_REGIONS; const regions = useMemo(() => { const codes = new Set(baseRegions.map((r) => r.regionCode)); return [...baseRegions, ...EXTRA_REGION_PRESETS.filter((p) => !codes.has(p.regionCode))] }, [baseRegions])
  const incidents = cmsIncidents?.length ? cmsIncidents : FALLBACK_EVENTS

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(regions.find((r) => r.regionCode === 'CA-ON') || regions[0])
  const [autoDetected, setAutoDetected] = useState<boolean>(false)
  const [mapMode, setMapMode] = useState<'vector' | 'globe' | 'street'>('vector')
  const [viewScope, setViewScope] = useState<'Canada' | 'Global'>('Canada')
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [trustedOnly, setTrustedOnly] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [showMoreRegions, setShowMoreRegions] = useState<boolean>(false)
  const [modalOpen, setModalOpen] = useState<boolean>(false)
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)

  const [leftPanel, setLeftPanel] = useState<'open' | 'minimized' | 'closed'>('open')
  const [rightPanel, setRightPanel] = useState<'open' | 'minimized' | 'closed'>('open')

  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [globeYaw, setGlobeYaw] = useState<number>(85)
  const [globePitch, setGlobePitch] = useState<number>(-45)
  const [isHovered, setIsHovered] = useState<boolean>(false)

  const pointerRef = useRef<{ dragging: boolean; x: number; y: number }>({ dragging: false, x: 0, y: 0 })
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
        }
      })
      .catch(() => {})
  }, [regions])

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
    const centerX = isMobile ? 500 : 585
    if (mapMode === 'globe') {
      const mobileGlobeScale = viewScope === 'Canada' ? 375 : 310
      const desktopGlobeScale = viewScope === 'Canada' ? 255 : 210
      return geoOrthographic()
        .scale((isMobile ? mobileGlobeScale : desktopGlobeScale) * zoomLevel)
        .translate([centerX + panOffset.x, 260 + panOffset.y])
        .rotate([globeYaw, globePitch])
        .clipAngle(90)
    }
    const mobile2DScale = viewScope === 'Canada' ? 680 : 250
    const desktop2DScale = viewScope === 'Canada' ? 470 : 175
    return geoNaturalEarth1()
      .scale((isMobile ? mobile2DScale : desktop2DScale) * zoomLevel)
      .translate([
        (viewScope === 'Canada' ? (isMobile ? 1120 : centerX + 430) : centerX) + panOffset.x,
        (viewScope === 'Canada' ? (isMobile ? 740 : 585) : 260) + panOffset.y,
      ])
  }, [mapMode, viewScope, zoomLevel, panOffset, globeYaw, globePitch, isMobile])

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection])

  const streetTileZoom = useMemo(() => {
    return Math.max(2, Math.min(12, Math.round(1.5 + zoomLevel * 1.4)))
  }, [zoomLevel])

  const streetProjection = useMemo(() => {
    const centerX = isMobile ? 500 : 620
    const mercatorScale = (256 * Math.pow(2, streetTileZoom)) / (2 * Math.PI)
    const centerLng = streetTileZoom <= 2 ? 0 : selectedRegion.lng
    const centerLat = streetTileZoom <= 2 ? 20 : selectedRegion.lat
    return geoMercator()
      .center([centerLng, centerLat])
      .scale(mercatorScale)
      .translate([centerX + panOffset.x, 260 + panOffset.y])
  }, [selectedRegion.lng, selectedRegion.lat, streetTileZoom, panOffset.x, panOffset.y, isMobile])

  const streetTiles = useMemo(() => {
    if (mapMode !== 'street') return []
    const z = streetTileZoom
    const n = Math.pow(2, z)
    const tileHost = ['https://', 'tile.', 'openstreetmap.', 'org'].join('')
    const centerX = isMobile ? 500 : 620
    const centerLng = z <= 2 ? 0 : selectedRegion.lng
    const centerLat = z <= 2 ? 20 : selectedRegion.lat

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
    const radiusX = 3
    const radiusY = 2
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
    if (status === 'emergency' || status === 'blackout' || status === 'shortage') return '#ef4444'
    if (status === 'disruption' || status === 'delayed' || status === 'degraded') return '#f97316'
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
  const [loadingRegionalNews, setLoadingRegionalNews] = useState<boolean>(false)
  const [tickerIdx, setTickerIdx] = useState<number>(0)

  useEffect(() => {
    let cancelled = false
    setLoadingRegionalNews(true)
    setTickerIdx(0)
    const isGlobalScope = viewScope === 'Global'; const params = new URLSearchParams({ regionCode: isGlobalScope ? 'GLOBAL' : selectedRegion.regionCode, regionName: isGlobalScope ? 'Global' : selectedRegion.name, _t: String(Date.now()) })
    fetch(`/api/news?${params.toString()}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { items?: IncidentItem[] }) => {
        if (!cancelled) {
          setLiveRegionalItems(Array.isArray(data?.items) ? data.items : [])
          setLoadingRegionalNews(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveRegionalItems([])
          setLoadingRegionalNews(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [selectedRegion.regionCode, selectedRegion.name, viewScope])
  const [tickerPaused, setTickerPaused] = useState<boolean>(false)

  const geoFilteredIncidents = useMemo(() => {
    const isGlobalMode = viewScope === 'Global'; const countryPrefix = selectedRegion.regionCode.includes('-') ? selectedRegion.regionCode.split('-')[0] : selectedRegion.regionCode; const topicMatch = (inc: IncidentItem) => { if (activeFilter === 'all') return true; const t = (inc.title + ' ' + inc.category + ' ' + (inc.sourceFeed || '')).toLowerCase(); if (activeFilter === 'cyber') return inc.category === 'ddos' || t.includes('cyber') || t.includes('ransomware') || t.includes('malware'); if (activeFilter === 'outage') return inc.category === 'outage' || t.includes('outage') || t.includes('power') || t.includes('grid') || t.includes('internet'); if (activeFilter === 'emergency') return inc.category === 'emergency' || Boolean(inc.isOfficialGov); if (activeFilter === 'supply_chain') return inc.category === 'supply_chain' || t.includes('supply') || t.includes('port') || t.includes('transit'); return inc.category === activeFilter; }; const combined = [...liveRegionalItems, ...relevantIncidents].filter((inc) => { if (!topicMatch(inc)) return false; if (isGlobalMode) return true; if (selectedRegion.regionCode.includes('-')) return inc.regionCode === selectedRegion.regionCode || inc.regionCode === countryPrefix || inc.regionCode.startsWith(countryPrefix + '-'); return inc.regionCode === selectedRegion.regionCode || inc.regionCode.startsWith(selectedRegion.regionCode + '-'); })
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
  }, [liveRegionalItems, relevantIncidents, activeFilter, selectedRegion.regionCode])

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

  const keyCodes = ['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'US']
  const visibleCanadianRegions = searchQuery.trim()
    ? sortedAllRegions
    : sortedAllRegions.filter((r) => keyCodes.includes(r.regionCode))
  const extraRegions = searchQuery.trim()
    ? []
    : sortedAllRegions.filter((r) => !keyCodes.includes(r.regionCode))

  const riskInfo = getRiskDetails(selectedRegion.threatScore)
  const countryGuidance = getCountryGuidance(selectedRegion.regionCode, selectedRegion.name)
  const regionFlags = getRegionFlags(selectedRegion.regionCode)


  const streetZoomDelta = Math.max(0.03, 0.18 / zoomLevel)
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(selectedRegion.lng - streetZoomDelta * 1.5).toFixed(4)},${(selectedRegion.lat - streetZoomDelta).toFixed(4)},${(selectedRegion.lng + streetZoomDelta * 1.5).toFixed(4)},${(selectedRegion.lat + streetZoomDelta).toFixed(4)}&layer=mapnik&marker=${selectedRegion.lat},${selectedRegion.lng}`

  const tickerItems = useMemo(() => {
    const items: Array<{ id: string; tag: string; text: string; url: string }> = []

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
  }, [selectedRegion, geoFilteredIncidents])

  useEffect(() => {
    setTickerIdx(0)
  }, [selectedRegion, viewScope, activeFilter])

  useEffect(() => {
    if (tickerItems.length <= 1) return
    const timer = setTimeout(() => {
      setTickerIdx((prev) => (prev + 1) % tickerItems.length)
    }, tickerPaused ? 15000 : 9500)
    return () => clearTimeout(timer)
  }, [tickerIdx, tickerPaused, tickerItems.length])

  const renderWaves = () => {
    if (mapMode === 'street') {
      const peerHubs = regions
        .filter((r) => r.regionCode !== selectedRegion.regionCode && ['US', 'GB', 'DE', 'JP', 'IN', 'CN', 'BR', 'CA-BC', 'CA-QC'].includes(r.regionCode))
        .slice(0, 6)
      const sPt = streetProjection([selectedRegion.lng, selectedRegion.lat])
      if (!sPt) return null
      const [x1, y1] = sPt

      return peerHubs.map((hub, idx) => {
        const tPt = streetProjection([hub.lng, hub.lat])
        if (!tPt) return null
        const [x2, y2] = tPt
        const c = idx === 0 ? '#ef4444' : idx % 2 === 1 ? '#f97316' : '#38bdf8'
        const arcLift = Math.max(24, Math.abs(x2 - x1) * 0.16)
        return (
          <g key={`street-wave-${selectedRegion.regionCode}-${hub.regionCode}`}>
            <path
              d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - arcLift} ${x2} ${y2}`}
              fill="none"
              stroke={c}
              strokeWidth="2.1"
              className="tnr-wave-arc"
            >
              <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.1s" repeatCount="indefinite" />
            </path>
            <circle cx={x1} cy={y1} r="4.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx={x2} cy={y2} r="4" fill={c} stroke="#ffffff" strokeWidth="1">
              <animate attributeName="opacity" values="1;0.35;1" dur="1.4s" repeatCount="indefinite" />
            </circle>
          </g>
        )
      })
    }

    // 6 omni-directional radar origins surrounding the selected location (NW, N, NE, SE, S, SW)
    const directionalOffsets: Array<{ dLng: number; dLat: number; cat: string }> = [
      { dLng: -38, dLat: 16, cat: 'ddos' },
      { dLng: 0, dLat: 24, cat: 'emergency' },
      { dLng: 42, dLat: 15, cat: 'outage' },
      { dLng: 46, dLat: -16, cat: 'supply_chain' },
      { dLng: -6, dLat: -26, cat: 'outage' },
      { dLng: -44, dLat: -14, cat: 'ddos' },
    ]

    const wrapLng = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180
    const clampLat = (lat: number) => Math.max(-75, Math.min(78, lat))

    const directionalSources = directionalOffsets.map((off, idx) => {
      const inc = filteredIncidents[idx]
      const sLng = wrapLng(selectedRegion.lng + off.dLng)
      const sLat = clampLat(selectedRegion.lat + off.dLat)
      return {
        id: inc ? `${inc.id}-dir-${idx}` : `dir-${selectedRegion.regionCode}-${idx}`,
        sLng,
        sLat,
        tLng: selectedRegion.lng,
        tLat: selectedRegion.lat,
        category: inc?.category || off.cat,
      }
    })

    return directionalSources.map((w) => {
      const c = w.category === 'emergency' ? '#ef4444' : w.category === 'outage' ? '#f97316' : '#38bdf8'

      if (mapMode === 'globe') {
        const interp = geoInterpolate([w.sLng, w.sLat], [w.tLng, w.tLat])
        const coords = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => interp(t))
        const pathD = pathGenerator({ type: 'LineString', coordinates: coords } as never)
        const sPt = projection([w.sLng, w.sLat])
        const tPt = projection([w.tLng, w.tLat])
        if (!pathD) return null
        return (
          <g key={w.id}>
            <path d={pathD} fill="none" stroke={c} strokeWidth="2.1" className="tnr-wave-arc">
              <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.1s" repeatCount="indefinite" />
            </path>
            {sPt && <circle cx={sPt[0]} cy={sPt[1]} r="3" fill="#94a3b8" stroke="#ffffff" strokeWidth="0.8" />}
            {tPt && (
              <circle cx={tPt[0]} cy={tPt[1]} r="4.5" fill={c}>
                <animate attributeName="opacity" values="1;0.25;1" dur="1.3s" repeatCount="indefinite" />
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
      const lift = Math.max(24, Math.abs(x2 - x1) * 0.18)
      return (
        <g key={w.id}>
          <path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`} fill="none" stroke={c} strokeWidth="2.1" className="tnr-wave-arc">
            <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.1s" repeatCount="indefinite" />
          </path>
          <circle cx={x1} cy={y1} r="3" fill="#94a3b8" stroke="#ffffff" strokeWidth="0.8" />
          <circle cx={x2} cy={y2} r="4.5" fill={c}>
            <animate attributeName="opacity" values="1;0.25;1" dur="1.3s" repeatCount="indefinite" />
          </circle>
        </g>
      )
    })
  }

  return (
    <div style={{ background: '#090d16', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif', minHeight: '100vh', width: '100%', maxWidth: '100vw', overflowX: 'hidden' }}>
      <style>{`
        @keyframes tnrDash {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes tnrPulseLoad { 0%, 100% { opacity: 0; } 50% { opacity: 0.45; } }
        .tnr-loading-pill { animation: tnrPulseLoad 1.2s ease-in-out infinite; }
        @keyframes tnrSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes tnrSlideCenterPause {
          0% { opacity: 0; transform: translateY(5px); }
          10% { opacity: 0; transform: translateX(0px); }
          90% { opacity: 0; transform: translateX(0px); }
          100% { opacity: 0; transform: translateY(-5px); }
        }
        .tnr-headline-stage {
          animation: tnrSlideCenterPause 9.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          -webkit-animation: tnrSlideCenterPause 9.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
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
      `}</style>

      {/* TOP BAR WITH TIGHT, ZERO-GAP LOGO & NATURAL MAPLE LEAF */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: '#0f172a', borderBottom: '1px solid #1e293b', padding: isMobile ? '10px 16px' : '12px 24px', minHeight: isMobile ? 'auto' : '66px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <a href="#radar" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: isMobile ? '8px' : '12px' }}>
            <svg width={isMobile ? '30' : '48'} height={isMobile ? '30' : '48'} viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
              <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
              <g className="tnr-logo-spin">
                <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="22.5" cy="10.5" r="2.2" fill="#ef4444" />
              </g>
              <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
            </svg>
            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0px', fontSize: isMobile ? '19px' : '30px', fontWeight: 800, letterSpacing: '-0.03em', color: '#f8fafc', lineHeight: 1 }}>
                <span>TrueNorth</span>
                <span style={{ fontSize: isMobile ? '22px' : '33px', lineHeight: 1, margin: '0 1px' }} role="img" aria-label="Maple Leaf">&#x1F341;</span>
                <span style={{ color: '#38bdf8' }}>Radar</span>
              </span>
              <span style={{ fontSize: isMobile ? '10.5px' : '13px', fontWeight: 600, color: '#cbd5e1', letterSpacing: '0.01em', lineHeight: 1.2, marginTop: isMobile ? '0px' : '3px', whiteSpace: isMobile ? 'normal' : 'nowrap' }}>
                Real-Time Cyber, Outage &amp; Infrastructure Radar
              </span>
            </span>
          </a>

          {isMobile ? (
            <button onClick={() => setMobileMenuOpen((v) => !v)} style={{ padding: '7px 12px', borderRadius: '6px', border: '1px solid #334155', background: '#1e293b', color: '#f8fafc', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
              {mobileMenuOpen ? '✕ Close' : '☰ Menu'}
            </button>
          ) : (
            <>
              <nav style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
                <a href="#radar" style={{ color: '#e2e8f0', textDecoration: 'none' }}>📡 Live Radar</a>
                <a href="#index-guide" style={{ color: '#94a3b8', textDecoration: 'none' }}>📊 Index Guide</a>
                <a href="#about" style={{ color: '#94a3b8', textDecoration: 'none' }}>💡 About &amp; Benefits</a>
                <a href="#preparedness" style={{ color: '#94a3b8', textDecoration: 'none' }}>🛡️ Citizen Guide</a>
                <a href="/about" style={{ color: '#38bdf8', textDecoration: 'none' }}>👤 Founder &amp; Creator</a>
              </nav>
              <div style={{ display: 'flex', gap: '7px', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
                <button onClick={() => resetCamera('Canada')} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Canada' ? '#0284c7' : '#1e293b', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><CanadaFlagIcon width={18} height={12} /><span>Canada</span></span></button>
                <button onClick={() => resetCamera('Global')} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Global' ? '#0284c7' : '#1e293b', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>🌍 Global</button>
                <a href="/admin" style={{ padding: '6px 11px', fontSize: '12px', color: '#cbd5e1', textDecoration: 'none', border: '1px solid #334155', borderRadius: '6px', background: '#1e293b' }}>Admin ↗</a>
              </div>
            </>
          )}
        </div>

        {isMobile && mobileMenuOpen && (
          <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #1e293b', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
            <a href="#radar" onClick={() => setMobileMenuOpen(false)} style={{ color: '#e2e8f0', textDecoration: 'none' }}>📡 Live Radar</a>
            <a href="#index-guide" onClick={() => setMobileMenuOpen(false)} style={{ color: '#94a3b8', textDecoration: 'none' }}>📊 Index Guide</a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)} style={{ color: '#94a3b8', textDecoration: 'none' }}>💡 About &amp; Benefits</a>
            <a href="#preparedness" onClick={() => setMobileMenuOpen(false)} style={{ color: '#94a3b8', textDecoration: 'none' }}>🛡️ Citizen Guide</a>
            <a href="/about" style={{ color: '#38bdf8', textDecoration: 'none' }}>👤 Founder &amp; Creator</a>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button onClick={() => { resetCamera('Canada'); setMobileMenuOpen(false) }} style={{ flex: 1, padding: '7px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Canada' ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '12px', fontWeight: 600 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><CanadaFlagIcon width={18} height={12} /><span>Canada</span></span></button>
              <button onClick={() => { resetCamera('Global'); setMobileMenuOpen(false) }} style={{ flex: 1, padding: '7px', borderRadius: '6px', border: '1px solid #334155', background: viewScope === 'Global' ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '12px', fontWeight: 600 }}>🌍 Global</button>
              <a href="/admin" style={{ padding: '7px 12px', fontSize: '12px', color: '#cbd5e1', textDecoration: 'none', border: '1px solid #334155', borderRadius: '6px', background: '#1e293b' }}>Admin ↗</a>
            </div>
          </div>
        )}
      </header>

      {/* BOLD, HIGH-VISIBILITY LIVE ALERTS & PLAIN-ENGLISH TICKER */}
      <div
        onMouseEnter={() => setTickerPaused(true)}
        onMouseLeave={() => setTickerPaused(false)}
        style={{ display: 'flex', alignItems: 'stretch', background: '#0c1322', borderBottom: '1px solid #1e293b', minHeight: isMobile ? '50px' : '40px', maxHeight: isMobile ? '60px' : '40px', height: isMobile ? 'auto' : '40px', overflow: 'hidden', fontSize: isMobile ? '12px' : '13px', padding: 0, margin: 0 }}
      >
        <div style={{ background: 'rgba(239, 68, 68, 0.16)', borderRight: '1px solid rgba(239, 68, 68, 0.35)', borderLeft: '3px solid #ef4444', color: '#fecaca', fontWeight: 700, padding: isMobile ? '8px 12px' : '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', letterSpacing: '0.04em', flexShrink: 0 }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444' }} />
          <span>LIVE ALERT</span>
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: isMobile ? '8px 14px' : '0 18px', overflow: 'hidden', textAlign: 'center', minHeight: '24px', color: '#f8fafc' }}>
          {tickerItems.length > 0 && (() => {
            const current = tickerItems[tickerIdx % tickerItems.length]
            return (
              <div key={current.id + '-' + tickerIdx} className="tnr-headline-stage" style={{ display: isMobile ? '-webkit-box' : 'inline-flex', WebkitLineClamp: isMobile ? 2 : undefined, WebkitBoxOrient: isMobile ? 'vertical' : undefined, alignItems: 'center', gap: '8px', width: '100%', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isMobile ? 'normal' : 'nowrap', wordBreak: 'break-word', lineHeight: isMobile ? 1.3 : 1.2 }}>
                <span style={{ color: '#38bdf8', fontWeight: 700, fontSize: '11.5px', flexShrink: 0 }}>[{current.tag}]</span>
                {current.url ? (
                  <a href={current.url} target="_blank" rel="noopener noreferrer" style={{ color: '#f1f5f9', textDecoration: 'none', fontWeight: 500, overflow: isMobile ? 'visible' : 'hidden', textOverflow: isMobile ? 'clip' : 'ellipsis', whiteSpace: isMobile ? 'normal' : 'nowrap', wordBreak: 'break-word' }}>
                    {current.text} ↗
                  </a>
                ) : (
                  <span style={{ color: '#f1f5f9', fontWeight: 500, overflow: isMobile ? 'visible' : 'hidden', textOverflow: isMobile ? 'clip' : 'ellipsis', whiteSpace: isMobile ? 'normal' : 'nowrap', wordBreak: 'break-word' }}>{current.text}</span>
                )}
              </div>
            )
          })()}
        </div>
      </div>

      {/* MOBILE STACKED DROPDOWNS */}
      {isMobile && (
        <div style={{ padding: '10px 12px', background: '#0b1120', borderBottom: '1px solid #1e293b', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '10px' }}>
            <div onClick={() => setLeftPanel(leftPanel === 'open' ? 'minimized' : 'open')} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><CanadaFlagIcon /><span>REGIONS</span></span> ({selectedRegion.name}) {autoDetected ? '• Auto-Detected' : ''}</span>
              <span style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 700 }}>{leftPanel === 'open' ? '▲ Hide' : '▼ Select'}</span>
            </div>
            {leftPanel === 'open' && (
              <div style={{ marginTop: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="🔍 Search province or country..." style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: '5px', border: '1px solid #334155', background: '#090d16', color: '#f8fafc', fontSize: '12px', marginBottom: '8px' }} />
                {visibleCanadianRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera('Canada') }} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderRadius: '5px', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', fontSize: '13px' }}>
                    <span>{reg.name.replace(', Canada', '')}</span>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getRiskDetails(reg.threatScore).color }} />
                  </div>
                ))}
                {extraRegions.length > 0 && (
                  <button onClick={() => setShowMoreRegions((v) => !v)} style={{ width: '100%', marginTop: '6px', padding: '6px', borderRadius: '5px', border: '1px solid #334155', background: '#1e293b', color: '#38bdf8', fontSize: '12px', fontWeight: 700 }}>
                    {showMoreRegions ? '▲ Less Regions' : `▼ More Regions (${extraRegions.length})`}
                  </button>
                )}
                {showMoreRegions && extraRegions.map((reg) => (
                  <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global') }} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderRadius: '5px', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'transparent', fontSize: '13px' }}>
                    <span>{reg.name.replace(', Canada', '')}</span>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getRiskDetails(reg.threatScore).color }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '10px' }}>
            <div onClick={() => setRightPanel(rightPanel === 'open' ? 'minimized' : 'open')} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#38bdf8' }}>📍 REGIONAL INFRASTRUCTURE STATUS ({riskInfo.level})</span>
              <span style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 700 }}>{rightPanel === 'open' ? '▲ Hide' : '▼ Details'}</span>
            </div>
            {rightPanel === 'open' && (
              <div style={{ marginTop: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                <div style={{ background: '#1e293b', padding: '10px', borderRadius: '8px', border: '1px solid #334155', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '6px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#f8fafc' }}>REGIONAL INFRASTRUCTURE STATUS</span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '13px', fontWeight: 800, padding: '6px 10px', borderRadius: '4px', background: riskInfo.color, color: '#090d16', whiteSpace: 'nowrap' }}>{riskInfo.level}</span>
                      <a
                        href="#index-guide"
                        onClick={(e) => {
                          e.preventDefault()
                          document.getElementById('index-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }}
                        title="Jump to How This Score Works"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', fontWeight: 700, padding: '2px 7px', borderRadius: '4px', background: '#090d16', border: '1px solid #38bdf8', color: '#38bdf8', textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' }}
                      >
                        How This Score Works ↓
                      </a>
                    </div>
                  </div>
                  {[{ l: 'Telecom', v: selectedRegion.telecomStatus }, { l: 'Supply Chain', v: selectedRegion.supplyChainStatus }, { l: 'Power/Water', v: selectedRegion.powerWaterStatus }, { l: 'Healthcare', v: selectedRegion.healthcareStatus }].map((r) => (
                    <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px solid #334155', fontSize: '11.5px' }}>
                      <span>{r.l}</span><strong style={{ color: statusColor(r.v), textTransform: 'uppercase' }}>{r.v}</strong>
                    </div>
                  ))}
                  <p style={{ fontSize: '12px', color: '#e2e8f0', margin: '8px 0', lineHeight: 1.45 }}>{selectedRegion.briefingSummary}</p>
                  <button onClick={() => setModalOpen(true)} style={{ width: '100%', padding: '7px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '5px', fontWeight: 700, cursor: 'pointer', fontSize: '12px' }}>Full Briefing &amp; Guidance ↗</button>
                </div>
                {loadingRegionalNews && filteredIncidents.length === 0 && (
                  <div style={{ padding: '10px', fontSize: '13px', color: '#94a3b8' }}>Loading latest reports for {selectedRegion.name}...</div>
                )}
                {filteredIncidents.map((item) => (
                  <div key={item.id} style={{ padding: '10px 11px', background: '#090d16', border: '1px solid #1e293b', borderRadius: '7px', marginBottom: '8px' }}>
                    <div style={{ color: '#38bdf8', fontSize: '11px', fontWeight: 700, marginBottom: '4px', wordBreak: 'break-word' }}>{item.isOfficialGov ? `🏛️ OFFICIAL GOV • ${item.sourceFeed}` : `[${item.regionCode}] • ${item.sourceFeed}`}</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9', lineHeight: 1.45, wordBreak: 'break-word' }}>{plainEnglishHeadline(item.title)}</div>
                    {item.externalUrl && (
                      <a href={item.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '5px', fontSize: '12px', color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}>Read Official Report ↗</a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CENTERED FULL-VIEWPORT INTERACTIVE MAP */}
      <section id="radar" style={{ position: 'relative', width: '100%', height: isMobile ? '460px' : (showMoreRegions ? '850px' : 'calc(100vh - 96px)'), minHeight: isMobile ? '460px' : (showMoreRegions ? '850px' : '460px'), overflow: 'hidden', background: '#060911', borderBottom: '1px solid #1e293b' }}>
        <div style={{ position: 'absolute', top: '12px', left: isMobile ? '50%' : 'calc(50% + 120px)', transform: 'translateX(-50%)', zIndex: 30, display: 'flex', gap: '4px', background: 'rgba(15, 23, 42, 0.94)', padding: '4px', borderRadius: '8px', border: '1px solid #334155', whiteSpace: 'nowrap' }}>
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

        {/* CENTERED BOTTOM ZOOM CONTROLS + STATUS LEGEND */}
        <div style={{ position: 'absolute', bottom: '14px', left: isMobile ? '50%' : 'calc(50% + 120px)', transform: 'translateX(-50%)', zIndex: 35, display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #334155', padding: '6px 14px', borderRadius: '24px', fontSize: '11.5px', whiteSpace: 'nowrap', boxShadow: '0 4px 20px rgba(0,0,0,0.45)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', paddingRight: isMobile ? 0 : '10px', borderRight: isMobile ? 'none' : '1px solid #334155' }}>
            <button onClick={() => setZoomLevel((z) => Math.min(4.5, Number((z + 0.35).toFixed(2))))} title="Zoom In" style={{ width: '26px', height: '26px', borderRadius: '5px', border: '1px solid #334155', background: '#1e293b', color: '#f8fafc', fontSize: '15px', fontWeight: 700, cursor: 'pointer' }}>+</button>
            <button onClick={() => setZoomLevel((z) => Math.max(0.6, Number((z - 0.35).toFixed(2))))} title="Zoom Out" style={{ width: '26px', height: '26px', borderRadius: '5px', border: '1px solid #334155', background: '#1e293b', color: '#f8fafc', fontSize: '15px', fontWeight: 700, cursor: 'pointer' }}>−</button>
            <button onClick={() => resetCamera(viewScope)} title="Reset View" style={{ padding: '0 7px', height: '26px', borderRadius: '5px', border: '1px solid #334155', background: '#090d16', color: '#38bdf8', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>1x</button>
          </div>
          {!isMobile && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <span>🟢 Low (0–30)</span><span>🟡 Moderate (31–60)</span><span>🟠 Elevated (61–80)</span><span>🔴 High Alert (81–100)</span>
            </div>
          )}
        </div>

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
              <filter id="tnrDarkOsm">
                <feColorMatrix type="matrix" values="-0.85 0 0 0 0.92  0 -0.82 0 0 0.94  0 0 -0.72 0 0.98  0 0 0 1 0" />
              </filter>
              <pattern id="streetTacticalGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#132036" strokeWidth="0.7" />
                <path d="M 18 0 L 18 36 M 0 18 L 36 18" fill="none" stroke="#0d1729" strokeWidth="0.4" />
              </pattern>
            </defs>
            <rect width="1000" height="520" fill="#090d16" />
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
              const color = statusColor(reg.emergencyStatus)
              const isSel = selectedRegion.regionCode === reg.regionCode
              return (
                <g key={reg.id} onClick={() => setSelectedRegion(reg)} style={{ cursor: 'pointer' }}>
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
                  <circle cx={cx} cy={cy} r={isSel ? 7 : 4.5} fill={isSel ? '#38bdf8' : color} stroke="#ffffff" strokeWidth={isSel ? 2 : 1} />
                  <text x={cx + 9} y={cy + 3} fill={isSel ? '#38bdf8' : '#e2e8f0'} fontSize={isSel ? '10.5' : '8.5'} fontWeight="800">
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
            <rect width="1000" height="520" fill="#060911" />
            {mapMode === 'globe' && <circle cx={(isMobile ? 500 : 585) + panOffset.x} cy={260 + panOffset.y} r={(isMobile ? (viewScope === 'Canada' ? 375 : 310) : (viewScope === 'Canada' ? 255 : 210)) * zoomLevel} fill="#0b1324" stroke="#1e293b" strokeWidth="1.5" />}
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

        {/* BOTH FLOATING MENUS STACKED VERTICALLY ON LEFT SIDE OF DESKTOP */}
        {!isMobile && (
          <div style={{ position: 'absolute', top: '14px', left: '14px', zIndex: 35, width: '345px', maxHeight: 'calc(100% - 28px)', display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px' }}>
            {/* TOP LEFT FLOATING CARD: COMPACT REGIONS + MORE REGIONS EXPANDER */}
            {leftPanel === 'closed' ? (
              <button onClick={() => setLeftPanel('open')} style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #38bdf8', color: '#f8fafc', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>☰ Open Regions Menu</button>
            ) : (
              <aside style={{ background: 'rgba(15, 23, 42, 0.93)', backdropFilter: 'blur(8px)', border: '1px solid #334155', borderRadius: '10px', padding: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: leftPanel === 'open' ? '8px' : 0 }}>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#38bdf8' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><CanadaFlagIcon /><span>REGIONS</span></span> {autoDetected ? '(AUTO-DETECTED)' : ''}</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button onClick={() => setLeftPanel(leftPanel === 'minimized' ? 'open' : 'minimized')} title="Minimize" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer' }}>{leftPanel === 'minimized' ? '+' : '−'}</button>
                    <button onClick={() => setLeftPanel('closed')} title="Close" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                  </div>
                </div>
                {leftPanel === 'open' && (
                  <div>
                    <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="🔍 Search province or country..." style={{ width: '100%', boxSizing: 'border-box', padding: '6px 9px', borderRadius: '5px', border: '1px solid #334155', background: '#090d16', color: '#f8fafc', fontSize: '13.5px', marginBottom: '7px' }} />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px' }}>
                      {visibleCanadianRegions.map((reg) => (
                        <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global') }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', padding: '4px 7px', borderRadius: '4px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'rgba(9, 13, 22, 0.45)', border: selectedRegion.regionCode === reg.regionCode ? '1px solid #38bdf8' : '1px solid transparent', fontSize: '13.5px', overflow: 'hidden' }}>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span>
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', flexShrink: 0, backgroundColor: getRiskDetails(reg.threatScore).color }} />
                        </div>
                      ))}
                    </div>
                    {extraRegions.length > 0 && (
                      <button onClick={() => setShowMoreRegions((v) => !v)} style={{ width: '100%', marginTop: '5px', padding: '5px 8px', borderRadius: '5px', border: '1px solid #334155', background: '#1e293b', color: '#38bdf8', fontSize: '14px', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
                        {showMoreRegions ? '▲ Hide Additional Regions' : `▼ More Regions (${extraRegions.length})`}
                      </button>
                    )}
                    {showMoreRegions && (
                      <div style={{ maxHeight: '180px', overflowY: 'auto', overflowX: 'hidden', marginTop: '6px', paddingRight: '4px', borderTop: '1px solid #1e293b', paddingTop: '4px' }}>
                        {extraRegions.map((reg) => (
                          <div key={reg.id} onClick={() => { setSelectedRegion(reg); resetCamera(reg.regionCode.startsWith('CA-') ? 'Canada' : 'Global') }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '3px', padding: '3px 5px', borderRadius: '4px', cursor: 'pointer', background: selectedRegion.regionCode === reg.regionCode ? '#1e293b' : 'rgba(9, 13, 22, 0.55)', border: selectedRegion.regionCode === reg.regionCode ? '1px solid #38bdf8' : '1px solid transparent', fontSize: '14px', overflow: 'hidden' }}>
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{reg.name.replace(', Canada', '')}</span>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', flexShrink: 0, backgroundColor: getRiskDetails(reg.threatScore).color }} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </aside>
            )}

            {/* BOTTOM LEFT FLOATING CARD: REGIONAL DOSSIER + PLAIN-ENGLISH INDEX + LIVE TOPIC FEED */}
            {rightPanel === 'closed' ? (
              <button onClick={() => setRightPanel('open')} style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid #38bdf8', color: '#f8fafc', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>📊 Open Regional Briefing &amp; Feed</button>
            ) : (
              <aside style={{ background: 'rgba(15, 23, 42, 0.93)', backdropFilter: 'blur(8px)', border: '1px solid #334155', borderRadius: '10px', padding: '8px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: rightPanel === 'open' ? '8px' : 0 }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 800, color: '#38bdf8' }}>📍 {selectedRegion.name}</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button onClick={() => setRightPanel(rightPanel === 'minimized' ? 'open' : 'minimized')} title="Minimize" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer' }}>{rightPanel === 'minimized' ? '+' : '−'}</button>
                    <button onClick={() => setRightPanel('closed')} title="Close" style={{ background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                  </div>
                </div>
                {rightPanel === 'open' && (
                  <div style={{ overflowY: 'visible', overflowX: 'hidden', paddingRight: '2px' }}>
                    <div style={{ background: '#1e293b', padding: '5px 8px', borderRadius: '7px', border: '1px solid #334155', marginBottom: '5px' }}>
                      <div style={{ marginBottom: '8px' }}>
                        <div style={{ fontSize: '14px', fontWeight: 800, letterSpacing: '0.02em', color: '#f8fafc', whiteSpace: 'nowrap', marginBottom: '6px', WebkitFontSmoothing: 'antialiased' }}>
                          REGIONAL INFRASTRUCTURE STATUS
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: '6px', width: '100%', boxSizing: 'border-box' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '6px 10px', borderRadius: '5px', background: riskInfo.color, color: '#090d16', fontSize: '13px', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.2 }}>
                            {riskInfo.level} • {selectedRegion.threatScore}/100
                          </span>
                          <a
                            href="#index-guide"
                            onClick={(e) => {
                              e.preventDefault()
                              document.getElementById('index-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                            }}
                            title="Jump to Score Guide"
                            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '6px 10px', borderRadius: '5px', background: '#0284c7', color: '#ffffff', border: 'none', fontSize: '13px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap', lineHeight: 1.2, cursor: 'pointer' }}
                          >
                            Score Guide ↓
                          </a>
                        </div>
                      </div>
                      {[{ l: 'Telecom', v: selectedRegion.telecomStatus }, { l: 'Supply Chain', v: selectedRegion.supplyChainStatus }, { l: 'Power/Water', v: selectedRegion.powerWaterStatus }, { l: 'Healthcare', v: selectedRegion.healthcareStatus }].map((r) => (
                        <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px solid #334155', fontSize: '14px' }}>
                          <span>{r.l}</span><strong style={{ color: statusColor(r.v), textTransform: 'uppercase' }}>{r.v}</strong>
                        </div>
                      ))}
                      <button onClick={() => setModalOpen(true)} style={{ marginTop: '8px', width: '100%', padding: '6px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '5px', fontWeight: 700, cursor: 'pointer', fontSize: '14px' }}>Full Briefing &amp; Guidance ↗</button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}><div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>{['all','cyber','outage','emergency','supply_chain'].map((t) => (<button key={t} onClick={() => setActiveFilter(t)} style={{ padding: '2px 6px', borderRadius: '4px', border: '1px solid #334155', background: activeFilter === t ? '#0284c7' : '#090d16', color: '#fff', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer' }}>{t === 'all' ? 'All' : t === 'supply_chain' ? 'Supply' : t[0].toUpperCase() + t.slice(1)}</button>))}</div><span style={{ fontSize: '11.5px', fontWeight: 700, color: '#94a3b8' }}>{viewScope === 'Global' ? 'GLOBAL ALERTS' : 'REGIONAL FEED'} ({filteredIncidents.length})</span></div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button onClick={() => setTrustedOnly(true)} style={{ padding: '2px 6px', borderRadius: '4px', border: '1px solid #334155', background: trustedOnly ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '10px', cursor: 'pointer' }}>🛡️ Trusted</button>
                        <button onClick={() => setTrustedOnly(false)} style={{ padding: '2px 6px', borderRadius: '4px', border: '1px solid #334155', background: !trustedOnly ? '#0284c7' : '#1e293b', color: '#fff', fontSize: '10px', cursor: 'pointer' }}>All</button>
                      </div>
                    </div>

                    {loadingRegionalNews && filteredIncidents.length === 0 && (
                      <div style={{ padding: '8px', fontSize: '14px', color: '#94a3b8' }}>Loading latest reports for {selectedRegion.name}...</div>
                    )}
                    {filteredIncidents.map((item) => (
                      <div key={item.id} style={{ padding: '9px 10px', background: '#090d16', border: '1px solid #1e293b', borderRadius: '7px', marginBottom: '7px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', fontSize: '14px', color: '#38bdf8', fontWeight: 700, marginBottom: '4px' }}>
                          <span>{item.isOfficialGov ? '🏛️ GOV' : `[${item.regionCode}]`}</span><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.sourceFeed}</span>
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9', lineHeight: 1.45, wordBreak: 'break-word' }}>{plainEnglishHeadline(item.title)}</div>
                        {item.externalUrl && <a href={item.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '4px', fontSize: '14px', color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}>Read Official Report ↗</a>}
                      </div>
                    ))}
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </section>

      {/* OFFICIAL NATIONAL & REGIONAL AGENCY TELEMETRY (DIRECTLY BELOW MAP, ABOVE STATUS GUIDE) */}
      <section style={{ maxWidth: '1140px', margin: '0 auto', padding: '20px 20px 0 20px' }}>
        {/* DEDICATED OFFICIAL GOVERNMENT & MINISTRY ALERTS CARD (DIRECTLY AFTER 4 BENEFIT CARDS) */}
        
      </section>

      {/* COMPACT REGIONAL INFRASTRUCTURE STATUS EXPLANATION */}
      <section style={{ maxWidth: '1140px', margin: '0 auto', padding: '20px 20px 0 20px' }}>
        <div
          id="ministry-alerts"
          style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderLeft: '4px solid #ef4444',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '0px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#fca5a5', letterSpacing: '0.07em' }}>
                OFFICIAL NATIONAL &amp; PROVINCIAL AGENCY TELEMETRY
              </span>
              <h2 style={{ fontSize: '21px', fontWeight: 800, color: '#f8fafc', margin: '4px 0 0 0' }}>
                🏛️ Official Government &amp; Ministry Alerts
              </h2>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              style={{
                padding: '7px 14px',
                borderRadius: '6px',
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Open Full Briefing &amp; Guidance ↗
            </button>
          </div>

          <p style={{ fontSize: '14.5px', color: '#cbd5e1', margin: 0, lineHeight: 1.6 }}>
            Live official advisories aggregated directly from federal cybersecurity, public safety, meteorological, and provincial emergency channels.
          </p>

          {loadingRegionalNews ? (
            <div
              className="tnr-loading-pill"
              style={{
                background: '#090d16',
                border: '1px solid #38bdf8',
                borderRadius: '8px',
                padding: '14px 16px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#38bdf8',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span>⏳</span>
              <span>Fetching live federal &amp; provincial ministry advisories for {selectedRegion.name}...</span>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
              {/* CATEGORY 1: FEDERAL ADVISORIES */}
              <div style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#38bdf8', letterSpacing: '0.04em', borderBottom: '1px solid #1e293b', paddingBottom: '8px' }}>
                  {regionFlags.isCanadianProvince ? <CanadaFlagIcon width={22} height={14} /> : regionFlags.countryFlag} {regionFlags.countryLabel} ADVISORIES
                </div>
                {filteredIncidents.filter((i) => i.isOfficialGov && i.govLevel !== 'provincial').length > 0 ? (
                  filteredIncidents
                    .filter((i) => i.isOfficialGov && i.govLevel !== 'provincial')
                    .slice(0, 4)
                    .map((gov) => (
                      <div key={`fed-${gov.id}`} style={{ padding: '10px', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '7px' }}>
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#38bdf8', marginBottom: '3px' }}>🏛️ {gov.sourceFeed}</div>
                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#f1f5f9', lineHeight: 1.45 }}>{plainEnglishHeadline(gov.title)}</div>
                        {gov.externalUrl && (
                          <a href={gov.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '4px', fontSize: '12px', fontWeight: 700, color: '#38bdf8', textDecoration: 'none' }}>
                            Read Official Notice ↗
                          </a>
                        )}
                      </div>
                    ))
                ) : (
                  <p style={{ fontSize: '13.5px', color: '#94a3b8', margin: 0, lineHeight: 1.5 }}>
                    No urgent federal emergency warnings active right now. Routine national monitoring continues.
                  </p>
                )}
              </div>

              {/* CATEGORY 2: PROVINCIAL / REGIONAL ADVISORIES */}
              <div style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#34d399', letterSpacing: '0.04em', borderBottom: '1px solid #1e293b', paddingBottom: '8px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                    {regionFlags.isCanadianProvince ? (
                      <>
                        <CanadaFlagIcon width={22} height={14} />
                        <ProvincialFlagIcon code={selectedRegion.regionCode} />
                      </>
                    ) : (
                      <CountryFlagIcon code={selectedRegion.regionCode} width={22} height={14} />
                    )}
                    <span>PROVINCIAL &amp; REGIONAL ADVISORIES ({selectedRegion.name.split(',')[0].toUpperCase()})</span>
                  </span>
                </div>
                {filteredIncidents.filter((i) => i.isOfficialGov && i.govLevel === 'provincial').length > 0 ? (
                  filteredIncidents
                    .filter((i) => i.isOfficialGov && i.govLevel === 'provincial')
                    .slice(0, 4)
                    .map((prov) => (
                      <div key={`prov-${prov.id}`} style={{ padding: '10px', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '7px' }}>
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#34d399', marginBottom: '3px' }}>📍 {prov.sourceFeed}</div>
                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#f1f5f9', lineHeight: 1.45 }}>{plainEnglishHeadline(prov.title)}</div>
                        {prov.externalUrl && (
                          <a href={prov.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '4px', fontSize: '12px', fontWeight: 700, color: '#38bdf8', textDecoration: 'none' }}>
                            Read Provincial Notice ↗
                          </a>
                        )}
                      </div>
                    ))
                ) : (
                  <p style={{ fontSize: '13.5px', color: '#94a3b8', margin: 0, lineHeight: 1.5 }}>
                    No urgent provincial weather or emergency warnings active for <strong style={{ color: '#e2e8f0' }}>{selectedRegion.name}</strong>.
                  </p>
                )}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', paddingTop: '8px', borderTop: '1px solid #1e293b', fontSize: '13.5px' }}>
            <a href={countryGuidance.portalUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#38bdf8', fontWeight: 700, textDecoration: 'none' }}>
              {countryGuidance.portalLabel} ↗
            </a>
            <a href={countryGuidance.secondaryUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#38bdf8', fontWeight: 700, textDecoration: 'none' }}>
              {countryGuidance.secondaryLabel} ↗
            </a>
          </div>

          <div style={{ background: '#090d16', border: '1px solid #1e293b', borderLeft: '3px solid #38bdf8', borderRadius: '6px', padding: '10px 12px', fontSize: '12.5px', color: '#94a3b8', lineHeight: 1.55 }}>
            <strong style={{ color: '#e2e8f0' }}>Official Source Disclaimer:</strong> All government alerts shown above are retrieved directly from each country&apos;s official federal ministry, cybersecurity centre, or provincial meteorological/emergency agency public feeds without editorial alteration. Always verify local emergency orders on the linked official government portal.
          </div>
        </div>
      </section>

      <section id="index-guide" style={{ maxWidth: '1140px', margin: '0 auto', padding: '20px 20px 0 20px', scrollMarginTop: '72px' }}>
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px 20px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 800, margin: 0, color: '#f8fafc', fontFamily: 'inherit' }}>
              What Does Regional Infrastructure Status Mean?
            </h2>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.06em' }}>STATUS SCALE GUIDE</span>
          </div>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 12px 0', lineHeight: 1.5 }}>
            Measures how likely cyberattacks, internet drops, or utility issues are to impact everyday services (internet, banking, transit, power) across your selected province, state, or country.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
            {[
              { range: '0–30 • Low Risk', color: '#10b981', desc: 'Normal daily operations; no widespread disruptions.' },
              { range: '31–60 • Moderate', color: '#eab308', desc: 'Routine monitoring or minor localized alerts; services normal.' },
              { range: '61–80 • Elevated', color: '#f97316', desc: 'Active regional outages, cyber incidents, or supply delays.' },
              { range: '81–100 • High Alert', color: '#ef4444', desc: 'Major disruption or government emergency declaration.' },
            ].map((tier) => (
              <div key={tier.range} style={{ background: '#090d16', border: '1px solid #1e293b', borderLeft: `3px solid ${tier.color}`, borderRadius: '6px', padding: '9px 11px' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: tier.color, marginBottom: '2px' }}>{tier.range}</div>
                <p style={{ fontSize: '12px', color: '#cbd5e1', margin: 0, lineHeight: 1.4 }}>{tier.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" style={{ maxWidth: '1140px', margin: '0 auto', padding: '44px 20px', lineHeight: 1.7 }}>
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 36px auto' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em' }}>ABOUT TRUENORTHRADAR</span>
          <h2 style={{ fontSize: '26px', fontWeight: 800, margin: '8px 0 12px 0', color: '#f8fafc' }}>Real-Time Cyber &amp; Infrastructure Awareness for Canadians</h2>
          <p style={{ fontSize: '15px', color: '#cbd5e1', margin: 0 }}>
            TrueNorthRadar translates complex cyberattacks, internet routing drops, and utility outages into plain-English regional briefings—helping Canadians see how digital events impact everyday life, power grids, banking, and supply chains.
          </p>
        </div>

        {/* 4 KEY BENEFITS CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px', marginBottom: '36px' }}>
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
            <div key={card.title} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '20px' }}>
              <div style={{ fontSize: '26px', marginBottom: '8px' }}>{card.icon}</div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px 0', color: '#f8fafc' }}>{card.title}</h3>
              <p style={{ fontSize: '13.5px', color: '#cbd5e1', margin: 0, lineHeight: 1.6 }}>{card.desc}</p>
            </div>
          ))}
        </div>

                {/* CITIZEN GUIDE & UPDATED VERIFIED REPUTABLE SOURCES */}
        <div id="preparedness" style={{ display: 'grid', gridTemplateColumns: selectedRegion.regionCode.startsWith('CA-') ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr', gap: '20px' }}>
          {selectedRegion.regionCode.startsWith('CA-') && (
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 800, color: '#38bdf8', margin: 0 }}>🛡️ Interactive Citizen Readiness Checklist</h2>
              <span style={{ fontSize: '12px', fontWeight: 700, padding: '3px 9px', borderRadius: '12px', background: checkedIds.length === READINESS_ITEMS.length ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.15)', color: checkedIds.length === READINESS_ITEMS.length ? '#34d399' : '#38bdf8' }}>
                {checkedIds.length}/{READINESS_ITEMS.length} Ready ({Math.round((checkedIds.length / READINESS_ITEMS.length) * 100)}%)
              </span>
            </div>

            <div style={{ width: '100%', height: '6px', background: '#090d16', borderRadius: '4px', overflow: 'hidden', border: '1px solid #1e293b' }}>
              <div style={{ width: `${(checkedIds.length / READINESS_ITEMS.length) * 100}%`, height: '100%', background: checkedIds.length === READINESS_ITEMS.length ? '#10b981' : '#38bdf8', transition: 'width 0.25s ease' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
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
                      background: isChecked ? 'rgba(16, 185, 129, 0.08)' : '#090d16',
                      border: isChecked ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid #1e293b',
                      cursor: 'pointer',
                      fontSize: '13.5px',
                      color: isChecked ? '#94a3b8' : '#e2e8f0',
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

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', paddingTop: '6px', borderTop: '1px solid #1e293b', fontSize: '14px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                {PROVINCIAL_GUIDES[selectedRegion.regionCode] && (
                  <a
                    href={PROVINCIAL_GUIDES[selectedRegion.regionCode].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#38bdf8', fontWeight: 700, fontSize: '14px', textDecoration: 'none' }}
                  >
                    📋 {PROVINCIAL_GUIDES[selectedRegion.regionCode].label} ↗
                  </a>
                )}
                <a
                  href={countryGuidance.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#cbd5e1', fontWeight: 600, fontSize: '14px', textDecoration: 'none' }}
                >
                  {countryGuidance.portalLabel} ↗
                </a>
              </div>
              {checkedIds.length > 0 && (
                <button
                  onClick={resetChecklist}
                  style={{ background: 'transparent', border: '1px solid #334155', color: '#94a3b8', borderRadius: '5px', padding: '3px 8px', fontSize: '12px', cursor: 'pointer' }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          )}

          <div id="sources" style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
            <div>
              <h2 style={{ fontSize: '19px', fontWeight: 800, color: '#38bdf8', margin: '0 0 12px 0' }}>📊 Verified Reputable Sources</h2>
              <ul style={{ margin: 0, paddingLeft: '18px', color: '#cbd5e1', fontSize: '14px', lineHeight: 1.8 }}>
                <li><strong>Government of Canada (CCCS):</strong> Official federal cyber alerts &amp; public safety advisories.</li>
                <li><strong>CISA (U.S.) &amp; NCSC (U.K.):</strong> Official cyber and critical infrastructure advisories when viewing the United States or United Kingdom (plus BSI Germany, JPCERT Japan, CERT-FR &amp; PIB India).</li>
                <li><strong>CBC News, CTV News &amp; Global News:</strong> Canadian &amp; GTA regional breaking infrastructure reports.</li>
                <li><strong>BBC News &amp; Georgia Tech IODA:</strong> Global breaking alerts &amp; internet outage telemetry.</li>
                <li><strong>Environment &amp; Climate Change Canada:</strong> Provincial severe weather &amp; grid warning feeds.</li>
                <li><strong>Health Canada &amp; Transport Canada:</strong> National safety recalls, supply chain &amp; travel advisories.</li>
              </ul>
            </div>
            <div style={{ background: '#090d16', border: '1px solid #1e293b', borderLeft: '3px solid #38bdf8', borderRadius: '6px', padding: '10px 12px', fontSize: '12.5px', color: '#94a3b8', lineHeight: 1.55 }}>
              <strong style={{ color: '#e2e8f0' }}>Direct-From-Ministry Verification:</strong> Official government advisories are pulled directly from published government and ministry feeds for situational awareness only. TrueNorthRadar is independent and not affiliated with any government agency.
            </div>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid #1e293b', background: '#0f172a', padding: '20px', textAlign: 'center', fontSize: '13px', color: '#94a3b8' }}>
        TrueNorthRadar — Real-Time Cyber, Outage &amp; Infrastructure Radar • Created by Kapil Mehta
      </footer>

      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '16px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', width: '100%', maxWidth: '640px', maxHeight: '88vh', overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#38bdf8', letterSpacing: '0.06em' }}>REGIONAL SITUATION &amp; MINISTRY GUIDANCE</div>
                <h2 style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: 800 }}>📍 {selectedRegion.name}</h2>
              </div>
              <button onClick={() => setModalOpen(false)} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#e2e8f0', width: '32px', height: '32px', fontSize: '16px', cursor: 'pointer' }}>✕</button>
            </div>

            {/* Section A: Situation Overview */}
            <div style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', padding: '14px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8', marginBottom: '6px' }}>1. REGIONAL OVERVIEW &amp; SECTOR STATUS</div>
              <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: '#e2e8f0', margin: '0 0 10px 0' }}>{selectedRegion.briefingSummary}</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', fontSize: '13px' }}>
                <div>Telecom: <strong style={{ color: statusColor(selectedRegion.telecomStatus), textTransform: 'uppercase' }}>{selectedRegion.telecomStatus}</strong></div>
                <div>Supply Chain: <strong style={{ color: statusColor(selectedRegion.supplyChainStatus), textTransform: 'uppercase' }}>{selectedRegion.supplyChainStatus}</strong></div>
                <div>Power/Water: <strong style={{ color: statusColor(selectedRegion.powerWaterStatus), textTransform: 'uppercase' }}>{selectedRegion.powerWaterStatus}</strong></div>
                <div>Healthcare: <strong style={{ color: statusColor(selectedRegion.healthcareStatus), textTransform: 'uppercase' }}>{selectedRegion.healthcareStatus}</strong></div>
              </div>
            </div>

            {/* Section B: Active Official Ministry Advisories */}
            <div style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', padding: '14px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#fca5a5', marginBottom: '8px' }}>2. ACTIVE OFFICIAL MINISTRY &amp; WEATHER ADVISORIES</div>
              {filteredIncidents.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {filteredIncidents.slice(0, 6).map((item) => (
                    <div key={`modal-inc-${item.id}`} style={{ padding: '10px', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '6px' }}>
                      <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#38bdf8', marginBottom: '3px' }}>
                        {item.isOfficialGov ? `🏛️ ${item.sourceFeed}` : `📰 ${item.sourceFeed}`}
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#f1f5f9', lineHeight: 1.45 }}>{plainEnglishHeadline(item.title)}</div>
                      {item.externalUrl && (
                        <a href={item.externalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '4px', fontSize: '12px', color: '#38bdf8', textDecoration: 'none', fontWeight: 700 }}>
                          Verify Official Source ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : loadingRegionalNews ? (
                <div className="tnr-loading-pill" style={{ padding: '12px', borderRadius: '6px', background: '#0f172a', border: '1px solid #38bdf8', color: '#38bdf8', fontSize: '13.5px', fontWeight: 600 }}>
                  ⏳ Fetching live official agency &amp; regional advisories for {selectedRegion.name}...
                </div>
              ) : (
                <p style={{ fontSize: '13.5px', color: '#94a3b8', margin: 0 }}>No urgent active warnings reported for this region.</p>
              )}
            </div>

            {/* Section C: Country-Specific Citizen Action Guidance */}
            <div style={{ background: '#090d16', border: '1px solid #1e293b', borderLeft: '3px solid #10b981', borderRadius: '8px', padding: '14px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#34d399', marginBottom: '6px' }}>3. RECOMMENDED CITIZEN ACTION STEPS ({selectedRegion.name.toUpperCase()})</div>
              <ul style={{ margin: '0 0 10px 0', paddingLeft: '18px', fontSize: '13.5px', color: '#cbd5e1', lineHeight: 1.7 }}>
                {countryGuidance.steps.map((step, sIdx) => (
                  <li key={sIdx}>{step}</li>
                ))}
              </ul>
              <a href={countryGuidance.portalUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '13px', fontWeight: 700, color: '#38bdf8', textDecoration: 'none' }}>
                {countryGuidance.portalLabel} ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
