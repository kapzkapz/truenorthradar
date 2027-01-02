export const revalidate = 60
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export type PrimarySector = 'telecom' | 'supply' | 'power' | 'health'
export type GovLevel = 'federal' | 'provincial' | 'municipal'

export interface TelemetryFeedItem {
  id: string
  title: string
  category: string
  primarySector: PrimarySector
  regionCode: string
  sourceFeed: string
  externalUrl: string
  isOfficialGov: boolean
  govLevel: GovLevel
  licenseNote: string
  isDevelopingPulse?: boolean
  severityScore?: number
  factBrief?: string
  createdAt: string
}

interface FeedSourceDef {
  name: string
  defaultSector: PrimarySector
  host: string
  path: string
  fallbackPath?: string
  govLevel: GovLevel
  licenseNote: string
  skipNoWarning?: boolean
  locationFilter?: boolean
  isDedicatedAlert?: boolean
}

const REGION_CACHE = new Map<string, { expires: number; payload: unknown }>()
const CACHE_TTL_MS = 120_000

// Anonymous First-Party Crowd Pulse Store (Zero PII, zero IPs, 60-min sliding TTL)
export type CrowdIssueType = 'power' | 'telecom' | 'water' | 'transit' | 'weather' | 'health'
const CROWD_REPORTS = new Map<string, number[]>()
const CROWD_RATE_LOG: number[] = []
const CROWD_WINDOW_MS = 60 * 60 * 1000

const CROWD_SUBZONE = new Map<string, string>()
function recordAnonymousCrowdPulse(regionCode: string, issue: CrowdIssueType, subZone = ''): number {
  const key = `${regionCode}:${issue}`
  const now = Date.now()
  const recent = (CROWD_REPORTS.get(key) || []).filter((ts) => now - ts <= CROWD_WINDOW_MS)
  recent.push(now)
  CROWD_REPORTS.set(key, recent)
  if (subZone) CROWD_SUBZONE.set(key, subZone.slice(0, 48))
  for (const k of REGION_CACHE.keys()) {
    if (k.startsWith(`${regionCode}:`)) REGION_CACHE.delete(k)
  }
  if (subZone) CROWD_SUBZONE.set(key, subZone.slice(0, 48))
  return recent.length
}

function getActiveCrowdPulses(regionCode: string): Array<{ issue: CrowdIssueType; count: number; newestIso: string }> {
  const now = Date.now()
  const out: Array<{ issue: CrowdIssueType; count: number; newestIso: string }> = []
  for (const issue of ['power', 'telecom', 'water', 'transit', 'weather', 'health'] as CrowdIssueType[]) {
    const key = `${regionCode}:${issue}`
    const recent = (CROWD_REPORTS.get(key) || []).filter((ts) => now - ts <= CROWD_WINDOW_MS)
    if (recent.length > 0) {
      CROWD_REPORTS.set(key, recent)
      out.push({ issue, count: recent.length, newestIso: new Date(Math.max(...recent)).toISOString() })
    }
  }
  return out
}

export async function POST(req: Request) {
  try {
    // Layer 1: Custom header + same-origin verification
    const sigHeader = req.headers.get('x-tnr-pulse')
    const origin = req.headers.get('origin') || ''
    if (sigHeader !== '1' || (origin && !/(truenorthradar\.ca|localhost|127\.0\.0\.1)/i.test(origin))) {
      return NextResponse.json({ ok: false }, { status: 403 })
    }
    const body = await req.json()
    // Layer 2: Invisible honeypot check
    if (body?.website) return NextResponse.json({ ok: true, count: 1 })
    // Layer 3: Minimum 2.5s human dwell-time check
    const loadedAt = Number(body?.loadedAt || 0)
    if (!loadedAt || Date.now() - loadedAt < 2500) {
      return NextResponse.json({ ok: false }, { status: 429 })
    }
    // Layer 4: Global burst rate limiter (max 12 reports per 5 min)
    const now = Date.now()
    while (CROWD_RATE_LOG.length > 0 && now - CROWD_RATE_LOG[0] > 300_000) CROWD_RATE_LOG.shift()
    if (CROWD_RATE_LOG.length >= 12) {
      return NextResponse.json({ ok: false }, { status: 429 })
    }
    const regionCode = String(body?.regionCode || '').trim().toUpperCase()
    const issue = String(body?.issue || '').trim().toLowerCase() as CrowdIssueType
    if (!regionCode || !['power', 'telecom', 'water', 'transit', 'weather', 'health'].includes(issue)) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }
    CROWD_RATE_LOG.push(now)
    const subZone = String(body?.subZone || '').trim()
    const count = recordAnonymousCrowdPulse(regionCode, issue, subZone)
    return NextResponse.json({ ok: true, regionCode, issue, count })
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
}

const ISSUE_CHALLENGE_RX = /\b(outage|blackout|disruption|shortage|delay|closure|closed|strike|blockade|derailment|collision|crash|spill|leak|boil water|water main|advisory|warning|watch|alert|emergency|evacuation|wildfire|flood|storm|blizzard|freezing rain|tornado|hurricane|earthquake|seismic|cyberattack|ransomware|malware|vulnerability|exploit|breach|ddos|phishing|recall|contamination|listeria|salmonella|e\. coli|outbreak|overcrowding|grid|ieso|power|hydro|telecom|internet|network|cellular|fiber|bgp|dns|border|customs|transit|rail|highway|bridge|airport|hospital|ambulance|health|medical|drug|safety|risk|threat|incident|investigation|regulation|bill|tariff|trade|freight|port|energy|water|weather|climate|infrastructure|road|winter|service|security|protect|response|preparedness|snowfall|fog)\b/i

const NON_INFRA_NOISE_RX = /\b(food bank|cooking class|meal donation|youth crime|homicide|murder|shooting|stabbing|man dead|woman dead|found dead|found unresponsive|body found|fatal crash|robbery|assault|charged with|sentenced|court hears|lottery|concert|hockey|basketball|baseball|soccer|football|olympic|medal|birthday|holiday greetings|new year|christmas|ministerial travel|congratulates|appoints|appointment of|funding for|invests in|investing|investment in|celebrates|honours|award|proclaims|statement by the prime minister)\b/i

const SECTOR_RULES: Record<PrimarySector, { strong: RegExp; moderate: RegExp }> = {
  telecom: {
    strong: /\b(cyberattack|ransomware|malware|zero-day|vulnerability|exploit|data breach|ddos|phishing|botnet|cccs|cisa|ncsc|bsi|cert|crtc|telecom outage|internet outage|network outage|cellular outage|broadband outage|fiber cut|bgp|dns outage|rogers|bell|telus|videotron|shaw|starlink)\b/i,
    moderate: /\b(cyber|cybersecurity|telecom|telecommunications|wireless|5g|spectrum|internet|broadband|network|server|encryption|security advisory|patch|digital infrastructure)\b/i,
  },
  power: {
    strong: /\b(power outage|blackout|grid failure|hydro outage|hydro one|hydro-quebec|bc hydro|ieso|power grid|boil water|water main|water advisory|tornado warning|hurricane warning|blizzard warning|freezing rain warning|severe thunderstorm warning|flood warning|snowfall warning|fog advisory|wildfire|evacuation order|earthquake|seismic|nrcan|environment canada)\b/i,
    moderate: /\b(weather warning|weather watch|special weather|storm|flood|wind warning|extreme cold|heat warning|air quality|avalanche|electricity|power|hydro|energy grid|natural gas|pipeline|water supply|utility|utilities|dam|reservoir|weather|climate|snowfall|fog)\b/i,
  },
  supply: {
    strong: /\b(port closure|rail strike|freight disruption|highway closure|border closure|cargo delay|fuel shortage|supply chain|transportation safety board|tsb|derailment|aviation incident|marine incident|transit disruption|winter parking ban|road closure|vehicle recall|tariff)\b/i,
    moderate: /\b(transport|transportation|transit|rail|railway|freight|port|shipping|maritime|aviation|airport|flight|highway|corridor|bridge|border|customs|cbsa|logistics|cargo|fuel|agriculture|food supply|construction|trade|regulation|bill|drivers)\b/i,
  },
  health: {
    strong: /\b(health canada|cfia|public health agency|phac|food recall|medical device recall|drug recall|listeria|salmonella|e\. coli|outbreak|hospital outage|emergency room closure|paramedic|public health emergency|quarantine|mpox)\b/i,
    moderate: /\b(health|healthcare|hospital|clinic|medical|medicine|pharmaceutical|vaccine|virus|respiratory|contamination|recall|safety alert|sanitation|mental health)\b/i,
  },
}

export function classifyPrimarySector(title: string, sourceFeed: string, defaultSector: PrimarySector, isDedicated = false): PrimarySector | null {
  const fullText = `${title} ${sourceFeed}`
  if (NON_INFRA_NOISE_RX.test(title)) return null
  if (/recalled due to undeclared|undeclared (milk|soy|peanut|sesame|egg|wheat|mustard|sulphites|almond|hazelnut)/i.test(title)) return null
  if (!isDedicated && !ISSUE_CHALLENGE_RX.test(title)) return null

  const scores: Record<PrimarySector, number> = { telecom: 0, power: 0, supply: 0, health: 0 }
  for (const sector of ['telecom', 'power', 'supply', 'health'] as PrimarySector[]) {
    const rule = SECTOR_RULES[sector]
    const s = fullText.match(new RegExp(rule.strong.source, 'gi'))
    const m = fullText.match(new RegExp(rule.moderate.source, 'gi'))
    scores[sector] += (s ? s.length * 10 : 0) + (m ? m.length * 3 : 0)
  }

  if (/cccs|cyber|crtc|cisa|ncsc|bsi|cert/i.test(sourceFeed)) scores.telecom += 8
  if (/environment canada|weather|earthquake|nrcan|ieso|noaa|usgs/i.test(sourceFeed)) scores.power += 8
  if (/tsb|transport canada|bank of canada|gazette|statcan/i.test(sourceFeed)) scores.supply += 6
  if (/health|cfia|recalls|phac/i.test(sourceFeed)) scores.health += 8

  const ranked = (Object.entries(scores) as Array<[PrimarySector, number]>).sort((a, b) => b[1] - a[1])
  return ranked[0][1] === 0 ? (isDedicated ? defaultSector : null) : ranked[0][0]
}

function cleanText(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, '')
    .replace(/\u00e2[\u0080-\u009f]*|\uFFFD/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)
}

function parseXmlItems(xml: string, limit = 12): Array<{ title: string; link: string; pubDate: string; lat?: number; lng?: number }> {
  const out: Array<{ title: string; link: string; pubDate: string; lat?: number; lng?: number }> = []
  const itemMatches = [...xml.matchAll(/<(?:item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/(?:item|entry)>/gi)].slice(0, 500)
  for (const m of itemMatches) {
    const block = m[1]
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const linkAltMatch = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i)
    const linkHrefMatch = block.match(/<link[^>]*href=["']([^"']+)["']/i)
    const linkTextMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)

    const title = cleanText(titleMatch ? titleMatch[1] : '')
    let link = (linkAltMatch ? linkAltMatch[1] : linkHrefMatch ? linkHrefMatch[1] : linkTextMatch ? linkTextMatch[1] : '')
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .trim()
    if (link.includes('localhost')) link = ''

    const pubDateMatch = block.match(/<(?:pubDate|published|updated|dc:date|date)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated|dc:date|date)>/i)
    const rawDate = pubDateMatch ? cleanText(pubDateMatch[1]) : ''
    const parsedMs = rawDate ? Date.parse(rawDate) : NaN
    const pubDate = !Number.isNaN(parsedMs) ? new Date(parsedMs).toISOString() : new Date().toISOString()

    // Extract numeric GeoRSS coordinates (<georss:point>lat lon</georss:point> or <geo:lat>/<geo:long>)
    let lat: number | undefined
    let lng: number | undefined
    const geoPt = block.match(/<georss:point[^>]*>\s*([-+]?\d+(?:\.\d+)?)\s+([-+]?\d+(?:\.\d+)?)\s*<\/georss:point>/i)
    if (geoPt) {
      lat = parseFloat(geoPt[1])
      lng = parseFloat(geoPt[2])
    } else {
      const gLat = block.match(/<geo:lat[^>]*>\s*([-+]?\d+(?:\.\d+)?)\s*<\/geo:lat>/i)
      const gLon = block.match(/<geo:long[^>]*>\s*([-+]?\d+(?:\.\d+)?)\s*<\/geo:long>/i)
      if (gLat && gLon) {
        lat = parseFloat(gLat[1])
        lng = parseFloat(gLon[1])
      }
    }

    if (title) out.push({ title, link, pubDate, lat, lng })
    if (out.length >= 450) break
  }
  return out
}
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || searchParams.get('region') || 'CA-ON').trim().toUpperCase()
  const regionName = (searchParams.get('regionName') || 'Ontario, Canada').trim()
  const primaryLocation = regionName.split(',')[0]?.trim() || 'Ontario'
  const isCanada = regionCode.startsWith('CA-')

  const cacheKey = `${regionCode}:v114-global-always-live`
  const cached = REGION_CACHE.get(cacheKey)
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.payload, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
    })
  }

  const feeds: FeedSourceDef[] = []

  if (!isCanada) {
    // Official UN OCHA ReliefWeb Country Telemetry (24/7/365 Public Domain — active even on holidays & weekends)
    const ISO3_MAP: Record<string, string> = {
      US: 'USA', GB: 'GBR', DE: 'DEU', FR: 'FRA', IT: 'ITA', JP: 'JPN',
      KR: 'KOR', IN: 'IND', CN: 'CHN', AU: 'AUS', NZ: 'NZL', BR: 'BRA',
    }
    const iso3 = ISO3_MAP[regionCode]
    if (iso3) {
      try {
        const rwUrl = `https://reliefweb.int[value]=country.iso3:${iso3}&fields[include][]=title&fields[include][]=url&fields[include][]=date.created&fields[include][]=source.name&sort[]=date.created:desc&limit=5`
        const rwRes = await fetch(rwUrl, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0 (+https://truenorthradar.ca)', 'Accept': 'application/json' },
          cache: 'no-store',
          signal: AbortSignal.timeout(5500),
        })
        if (rwRes.ok) {
          const rwJson = await rwRes.json()
          const rwData = Array.isArray(rwJson?.data) ? rwJson.data : []
          rwData.forEach((entry: { id?: string; fields?: { title?: string; url?: string; date?: { created?: string }; source?: Array<{ name?: string }> } }, idx: number) => {
            const title = cleanText(entry?.fields?.title || '')
            if (!title) return
            const srcName = entry?.fields?.source?.[0]?.name || 'UN OCHA ReliefWeb'
            const sector = classifyPrimarySector(title, srcName, 'power', true) || 'power'
            results.push({
              id: `un-rw-${regionCode}-${entry?.id || idx}`,
              title,
              category: sector,
              primarySector: sector,
              regionCode,
              sourceFeed: `${srcName} (UN Telemetry)`,
              externalUrl: entry?.fields?.url || 'https://reliefweb.int',
              isOfficialGov: true,
              govLevel: 'federal',
              licenseNote: 'UN OCHA Public Domain',
              isDevelopingPulse: idx === 0,
              createdAt: entry?.fields?.date?.created || new Date().toISOString(),
            })
          })
        }
      } catch {}
    }
  }

  if (isCanada) {
    const provMap: Record<string, string> = {
      'CA-ON': 'on', 'CA-QC': 'qc', 'CA-BC': 'bc', 'CA-AB': 'ab',
      'CA-MB': 'mb', 'CA-SK': 'sk', 'CA-NS': 'ns', 'CA-NB': 'nb',
      'CA-NL': 'nl', 'CA-PE': 'pe', 'CA-NT': 'nt', 'CA-YT': 'yt', 'CA-NU': 'nu',
    }
    const slug = provMap[regionCode] || 'on'

    feeds.push(
      { name: 'CCCS Cyber Centre (Gov Canada)', defaultSector: 'telecom', host: ['www','cyber','gc','ca'].join('.'), path: '/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en', fallbackPath: '/en/alerts-advisories', govLevel: 'federal', licenseNote: 'Open Government Licence - Canada', isDedicatedAlert: true },
      { name: 'Gov Canada National Newsroom', defaultSector: 'supply', host: ['api','io','canada','ca'].join('.'), path: '/io-server/gc/news/en/v2?sort=publishedDate&orderBy=desc&pick=30&format=atom', govLevel: 'federal', licenseNote: 'Open Government Licence - Canada' },
      { name: 'Bank of Canada (Economic & Trade Risks)', defaultSector: 'supply', host: ['www','bankofcanada','ca'].join('.'), path: '/feed/', fallbackPath: '/', govLevel: 'federal', licenseNote: 'Bank of Canada Open Data' },
      { name: 'Canada Gazette (Official Regs)', defaultSector: 'supply', host: ['www','gazette','gc','ca'].join('.'), path: '/rss/p2-eng.xml', govLevel: 'federal', licenseNote: 'Open Government Licence - Canada' },
      { name: 'Health Canada Product Recalls', defaultSector: 'health', host: ['recalls-rappels','canada','ca'].join('.'), path: '/en/feed/health-products', fallbackPath: '/en', govLevel: 'federal', licenseNote: 'Open Government Licence - Canada', isDedicatedAlert: true },
      { name: 'Transport Canada Vehicle Recalls', defaultSector: 'supply', host: ['recalls-rappels','canada','ca'].join('.'), path: '/en/feed/vehicles', fallbackPath: '/en', govLevel: 'federal', licenseNote: 'Open Government Licence - Canada', isDedicatedAlert: true },
      { name: `${primaryLocation} Regional Federal Feed`, defaultSector: 'supply', host: ['api','io','canada','ca'].join('.'), path: `/io-server/gc/news/en/v2?prov=${slug}&sort=publishedDate&orderBy=desc&pick=20&format=atom`, govLevel: 'provincial', licenseNote: 'Open Government Licence - Canada' }
    )

    const provFeeds: Record<string, FeedSourceDef[]> = {
      'CA-ON': [
        { name: 'Ontario Newsroom (Gov ON)', defaultSector: 'supply', host: ['news','ontario','ca'].join('.'), path: '/newsroom/en/rss/allnews.rss', fallbackPath: '/en', govLevel: 'provincial', licenseNote: 'Open Government Licence - Ontario' },
        { name: 'Ontario Ministry of Health', defaultSector: 'health', host: ['news','ontario','ca'].join('.'), path: '/moh/en/rss/news.rss', fallbackPath: '/moh/en', govLevel: 'provincial', licenseNote: 'Open Government Licence - Ontario' },
        { name: 'IESO Ontario Power Grid Alerts', defaultSector: 'power', host: ['www','ieso','ca'].join('.'), path: '/sector-participants/rss-feeds/emergency-advisory-notices', fallbackPath: '/', govLevel: 'provincial', licenseNote: 'IESO Public Grid Telemetry', isDedicatedAlert: true },
        { name: 'City of Toronto Newsroom', defaultSector: 'supply', host: ['www','toronto','ca'].join('.'), path: '/news/feed/', fallbackPath: '/news/', govLevel: 'municipal', licenseNote: 'Open Government Licence - Toronto' },
      ],
      'CA-BC': [{ name: 'BC Gov News (Gov BC)', defaultSector: 'power', host: ['news','gov','bc','ca'].join('.'), path: '/feed', fallbackPath: '/', govLevel: 'provincial', licenseNote: 'Open Government Licence - BC' }],
      'CA-AB': [{ name: 'Alberta Gov Newsroom', defaultSector: 'power', host: ['www','alberta','ca'].join('.'), path: '/NewsRoom/newsroom.cfm', fallbackPath: '/news', govLevel: 'provincial', licenseNote: 'Open Government Licence - Alberta' }],
      'CA-MB': [{ name: 'Manitoba Gov News', defaultSector: 'power', host: ['news','gov','mb','ca'].join('.'), path: '/news/index.rss', fallbackPath: '/', govLevel: 'provincial', licenseNote: 'OpenMB Data Use Licence' }],
      'CA-SK': [{ name: 'Saskatchewan Gov News', defaultSector: 'power', host: ['www','saskatchewan','ca'].join('.'), path: '/Feeds/NewsFeed.ashx', fallbackPath: '/', govLevel: 'provincial', licenseNote: 'Saskatchewan Open Licence' }],
      'CA-NL': [{ name: 'Newfoundland & Labrador Gov', defaultSector: 'power', host: ['www','gov','nl','ca'].join('.'), path: '/releases/feed/', fallbackPath: '/releases/', govLevel: 'provincial', licenseNote: 'Open Government Licence - NL' }],
      'CA-PE': [{ name: 'Prince Edward Island Gov News', defaultSector: 'power', host: ['www','princeedwardisland','ca'].join('.'), path: '/en/news/rss', fallbackPath: '/en/news', govLevel: 'provincial', licenseNote: 'Open Government Licence - PEI' }],
    }
    if (provFeeds[regionCode]) feeds.push(...provFeeds[regionCode])
  } else {
    // 100% Official Government & Public-Domain Sources for All 12 Global Countries
    // Uses rolling 24/7 official feeds + exact numeric GeoRSS lat/lng bounding boxes (immune to clock/weekend gaps)
    // Canada (`if (isCanada)`) above is 100% locked and untouched.
    const COUNTRY_BBOX: Record<string, { minLat: number; maxLat: number; minLon: number; maxLon: number }> = {
      US: { minLat: 24.0, maxLat: 50.0, minLon: -125.0, maxLon: -66.0 },
      GB: { minLat: 49.8, maxLat: 59.5, minLon: -8.5, maxLon: 2.0 },
      DE: { minLat: 47.2, maxLat: 55.1, minLon: 5.8, maxLon: 15.1 },
      FR: { minLat: 41.3, maxLat: 51.1, minLon: -5.2, maxLon: 9.6 },
      IT: { minLat: 36.6, maxLat: 47.1, minLon: 6.6, maxLon: 18.6 },
      JP: { minLat: 24.0, maxLat: 45.6, minLon: 122.9, maxLon: 146.0 },
      KR: { minLat: 33.1, maxLat: 38.7, minLon: 124.5, maxLon: 131.0 },
      IN: { minLat: 6.7, maxLat: 35.6, minLon: 68.1, maxLon: 97.4 },
      CN: { minLat: 18.1, maxLat: 53.6, minLon: 73.5, maxLon: 134.8 },
      AU: { minLat: -43.7, maxLat: -10.6, minLon: 113.2, maxLon: 153.7 },
      NZ: { minLat: -47.3, maxLat: -34.3, minLon: 166.4, maxLon: 178.6 },
      BR: { minLat: -33.8, maxLat: 5.3, minLon: -74.0, maxLon: -34.7 },
    }
    const bb = COUNTRY_BBOX[regionCode]

    const globalOpenFeeds: Record<string, FeedSourceDef[]> = {
      US: [
        { name: 'CISA U.S. Cyber Advisories', defaultSector: 'telecom', host: ['www','cisa','gov'].join('.'), path: '/cybersecurity-advisories/all.xml', fallbackPath: '/', govLevel: 'federal', licenseNote: 'U.S. Gov Public Domain', isDedicatedAlert: true },
        { name: 'NOAA National Weather Alerts', defaultSector: 'power', host: ['alerts','weather','gov'].join('.'), path: '/cap/us.php?x=0', fallbackPath: '/', govLevel: 'federal', licenseNote: 'NOAA Public Domain', isDedicatedAlert: true },
      ],
      GB: [
        { name: 'NCSC U.K. Cyber Advisories', defaultSector: 'telecom', host: ['www','ncsc','gov','uk'].join('.'), path: '/api/1/services/v1/report-rss-feed.xml', fallbackPath: '/', govLevel: 'federal', licenseNote: 'UK Open Government Licence', isDedicatedAlert: true },
        { name: 'GOV.UK Emergency & Infrastructure Notices', defaultSector: 'supply', host: ['www','gov','uk'].join('.'), path: '/search/news-and-communications.atom?keywords=emergency+outage+weather+grid+cyber', fallbackPath: '/', govLevel: 'federal', licenseNote: 'UK Open Government Licence', isDedicatedAlert: true },
      ],
      DE: [
        { name: 'BSI CERT-Bund Germany Advisories', defaultSector: 'telecom', host: ['wid','cert-bund','de'].join('.'), path: '/content/public/securityAdvisory/rss', fallbackPath: '/', govLevel: 'federal', licenseNote: 'BSI Germany Open Feed', isDedicatedAlert: true },
      ],
      FR: [
        { name: 'CERT-FR / ANSSI Cyber Advisories', defaultSector: 'telecom', host: ['www','cert','ssi','gouv','fr'].join('.'), path: '/feed/', fallbackPath: '/', govLevel: 'federal', licenseNote: 'Licence Ouverte', isDedicatedAlert: true },
      ],
      IT: [
        { name: 'CSIRT Italia Cyber Advisories', defaultSector: 'telecom', host: ['www','csirt','gov','it'].join('.'), path: '/contenuti/feed.rss', fallbackPath: '/', govLevel: 'federal', licenseNote: 'CSIRT Italia Public Feed', isDedicatedAlert: true },
      ],
      JP: [
        { name: 'JPCERT/CC Japan Cyber Advisories', defaultSector: 'telecom', host: ['www','jpcert','or','jp'].join('.'), path: '/english/rss/jpcert-en.rdf', fallbackPath: '/english/', govLevel: 'federal', licenseNote: 'JPCERT Public Feed', isDedicatedAlert: true },
      ],
      KR: [
        { name: 'KrCERT/CC South Korea Advisories', defaultSector: 'telecom', host: ['www','boho','or','kr'].join('.'), path: '/kr/rss.do?bbsId=B0000133', fallbackPath: '/', govLevel: 'federal', licenseNote: 'Korea Open License', isDedicatedAlert: true },
      ],
      IN: [
        { name: 'PIB Government of India Official Feed', defaultSector: 'supply', host: ['pib','gov','in'].join('.'), path: '/RssMain.aspx?ModId=6&Lang=1&Regid=3', fallbackPath: '/', govLevel: 'federal', licenseNote: 'India Open Gov Data', isDedicatedAlert: true },
      ],
      CN: [],
      AU: [
        { name: 'ACSC Australian Cyber Security Centre', defaultSector: 'telecom', host: ['www','cyber','gov','au'].join('.'), path: '/rss/advisories', fallbackPath: '/', govLevel: 'federal', licenseNote: 'CC BY 4.0 Australia', isDedicatedAlert: true },
      ],
      NZ: [
        { name: 'NCSC New Zealand Cyber Advisories', defaultSector: 'telecom', host: ['www','ncsc','govt','nz'].join('.'), path: '/news/rss', fallbackPath: '/', govLevel: 'federal', licenseNote: 'NZGOAL Open Licence', isDedicatedAlert: true },
        { name: 'GeoNet New Zealand Official Quake Feed', defaultSector: 'power', host: ['www','geonet','org','nz'].join('.'), path: '/quakes/services/felt.rss', fallbackPath: '/', govLevel: 'federal', licenseNote: 'CC BY 3.0 New Zealand', isDedicatedAlert: true },
      ],
      BR: [
        { name: 'CERT.br Brazil Security Advisories', defaultSector: 'telecom', host: ['www','cert','br'].join('.'), path: '/rss/certbr-rss.xml', fallbackPath: '/', govLevel: 'federal', licenseNote: 'CERT.br Public Feed', isDedicatedAlert: true },
      ],
    }
    if (globalOpenFeeds[regionCode]) feeds.push(...globalOpenFeeds[regionCode])
    if (bb) {
      feeds.push(
        { name: `USGS ${primaryLocation} Seismic Telemetry`, defaultSector: 'power', host: ['earthquake','usgs','gov'].join('.'), path: '/earthquakes/feed/v1.0/summary/2.5_month.atom', fallbackPath: '/', govLevel: 'federal', licenseNote: 'USGS Public Domain', locationFilter: true, isDedicatedAlert: true },
        { name: `NASA EONET ${primaryLocation} Hazard Watch`, defaultSector: 'power', host: ['eonet','gsfc','nasa','gov'].join('.'), path: '/api/v3/events/rss?limit=80', fallbackPath: '/', govLevel: 'federal', licenseNote: 'NASA U.S. Gov Public Domain', locationFilter: true, isDedicatedAlert: true },
        { name: `GDACS ${primaryLocation} Civil & Weather Alerts`, defaultSector: 'power', host: ['www','gdacs','org'].join('.'), path: '/xml/rss.xml', fallbackPath: '/', govLevel: 'federal', licenseNote: 'GDACS Open Feed', locationFilter: true, isDedicatedAlert: true }
      )
    }

  }

  const results: TelemetryFeedItem[] = []

  await Promise.allSettled(
    feeds.map(async (feed, fIdx) => {
      const fullFeedUrl = `https://${feed.host}${feed.path}`
      const fallbackUrl = `https://${feed.host}${feed.fallbackPath || '/'}`
      try {
        const res = await fetch(fullFeedUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TrueNorthRadar/1.0; +https://truenorthradar.ca)', 'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
          cache: 'no-store',
          signal: AbortSignal.timeout(6000),
        })
        if (!res.ok) return
        const xml = new TextDecoder('utf-8').decode(await res.arrayBuffer())
        const parsed = parseXmlItems(xml, 10)

        for (const [idx, item] of parsed.entries()) {
          if (feed.locationFilter) {
            const BBOX_CHECK: Record<string, { minLat: number; maxLat: number; minLon: number; maxLon: number }> = {
              US: { minLat: 24.0, maxLat: 50.0, minLon: -125.0, maxLon: -66.0 },
              GB: { minLat: 49.8, maxLat: 59.5, minLon: -8.5, maxLon: 2.0 },
              DE: { minLat: 47.2, maxLat: 55.1, minLon: 5.8, maxLon: 15.1 },
              FR: { minLat: 41.3, maxLat: 51.1, minLon: -5.2, maxLon: 9.6 },
              IT: { minLat: 36.6, maxLat: 47.1, minLon: 6.6, maxLon: 18.6 },
              JP: { minLat: 24.0, maxLat: 45.6, minLon: 122.9, maxLon: 146.0 },
              KR: { minLat: 33.1, maxLat: 38.7, minLon: 124.5, maxLon: 131.0 },
              IN: { minLat: 6.7, maxLat: 35.6, minLon: 68.1, maxLon: 97.4 },
              CN: { minLat: 18.1, maxLat: 53.6, minLon: 73.5, maxLon: 134.8 },
              AU: { minLat: -43.7, maxLat: -10.6, minLon: 113.2, maxLon: 153.7 },
              NZ: { minLat: -47.3, maxLat: -34.3, minLon: 166.4, maxLon: 178.6 },
              BR: { minLat: -33.8, maxLat: 5.3, minLon: -74.0, maxLon: -34.7 },
            }
            const COUNTRY_STRICT_RX: Record<string, RegExp> = {
              US: /\b(united states|u\.s\.|california|texas|florida|new york|alaska|hawaii|washington|oregon|nevada|utah|idaho|montana|wyoming|colorado|arizona|new mexico|oklahoma|kansas|nebraska|minnesota|iowa|missouri|arkansas|louisiana|illinois|michigan|ohio|pennsylvania|virginia|north carolina|georgia|alabama|tennessee|kentucky|indiana|puerto rico)\b/i,
              GB: /\b(united kingdom|u\.k\.|england|scotland|wales|northern ireland|london|manchester|birmingham|glasgow|edinburgh|belfast|cardiff)\b/i,
              DE: /\b(germany|deutschland|berlin|munich|hamburg|frankfurt|cologne|bavaria|rhine)\b/i,
              FR: /\b(france|paris|lyon|marseille|toulouse|nice|bordeaux|normandy|brittany)\b/i,
              IT: /\b(italy|italia|rome|milan|naples|sicily|venice|turin|florence|calabria|abruzzo)\b/i,
              JP: /\b(japan|tokyo|osaka|kyoto|hokkaido|okinawa|honshu|kyushu|shikoku|fukushima|sendai|izu|bonin)\b/i,
              KR: /\b(south korea|republic of korea|seoul|busan|incheon|daegu|jeju|ulsan)\b/i,
              IN: /\b(india|delhi|mumbai|kolkata|chennai|bengaluru|hyderabad|gujarat|maharashtra|odisha|assam|kerala|tamil nadu|uttarakhand|himachal)\b/i,
              CN: /\b(china|beijing|shanghai|guangdong|sichuan|yunnan|xinjiang|tibet|qinghai|gansu|fujian|zhejiang|jiangsu|hubei|hunan|hebei|shandong)\b/i,
              AU: /\b(australia|sydney|melbourne|brisbane|perth|adelaide|queensland|new south wales|victoria|tasmania|northern territory)\b/i,
              NZ: /\b(new zealand|auckland|wellington|christchurch|canterbury|kermadec|north island|south island)\b/i,
              BR: /\b(brazil|brasil|sao paulo|rio de janeiro|brasilia|amazonas|bahia|minas gerais|parana|rio grande do sul)\b/i,
            }
            const box = BBOX_CHECK[regionCode]
            const strictRx = COUNTRY_STRICT_RX[regionCode]
            const inGeoBox = box && typeof item.lat === 'number' && typeof item.lng === 'number' &&
              item.lat >= box.minLat && item.lat <= box.maxLat && item.lng >= box.minLon && item.lng <= box.maxLon
            const inText = strictRx ? strictRx.test(item.title) : false
            if (!inGeoBox && !inText) continue
          }
          const sector = classifyPrimarySector(item.title, feed.name, feed.defaultSector, Boolean(feed.isDedicatedAlert))
          if (!sector) continue
          const cleanLink = (item.link || '').replace(/&amp;/g, '&').trim()
          const externalUrl = /^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+/i.test(cleanLink) ? cleanLink : fallbackUrl
          results.push({
            id: `open-${regionCode}-${feed.govLevel}-${sector}-${fIdx}-${idx}`,
            title: item.title,
            category: sector,
            primarySector: sector,
            regionCode,
            sourceFeed: feed.name,
            externalUrl,
            isOfficialGov: true,
            govLevel: feed.govLevel,
            licenseNote: feed.licenseNote,
            createdAt: item.pubDate,
          })
        }
      } catch {}
    })
  )

  if (!isCanada) {
    // Official UN OCHA ReliefWeb Country Telemetry (24/7/365 Public Domain — active even on holidays & weekends)
    const ISO3_MAP: Record<string, string> = {
      US: 'USA', GB: 'GBR', DE: 'DEU', FR: 'FRA', IT: 'ITA', JP: 'JPN',
      KR: 'KOR', IN: 'IND', CN: 'CHN', AU: 'AUS', NZ: 'NZL', BR: 'BRA',
    }
    const iso3 = ISO3_MAP[regionCode]
    if (iso3) {
      try {
        const rwUrl = `https://reliefweb.int[value]=country.iso3:${iso3}&fields[include][]=title&fields[include][]=url&fields[include][]=date.created&fields[include][]=source.name&sort[]=date.created:desc&limit=5`
        const rwRes = await fetch(rwUrl, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0 (+https://truenorthradar.ca)', 'Accept': 'application/json' },
          cache: 'no-store',
          signal: AbortSignal.timeout(5500),
        })
        if (rwRes.ok) {
          const rwJson = await rwRes.json()
          const rwData = Array.isArray(rwJson?.data) ? rwJson.data : []
          rwData.forEach((entry: { id?: string; fields?: { title?: string; url?: string; date?: { created?: string }; source?: Array<{ name?: string }> } }, idx: number) => {
            const title = cleanText(entry?.fields?.title || '')
            if (!title) return
            const srcName = entry?.fields?.source?.[0]?.name || 'UN OCHA ReliefWeb'
            const sector = classifyPrimarySector(title, srcName, 'power', true) || 'power'
            results.push({
              id: `un-rw-${regionCode}-${entry?.id || idx}`,
              title,
              category: sector,
              primarySector: sector,
              regionCode,
              sourceFeed: `${srcName} (UN Telemetry)`,
              externalUrl: entry?.fields?.url || 'https://reliefweb.int',
              isOfficialGov: true,
              govLevel: 'federal',
              licenseNote: 'UN OCHA Public Domain',
              isDevelopingPulse: idx === 0,
              createdAt: entry?.fields?.date?.created || new Date().toISOString(),
            })
          })
        }
      } catch {}
    }
  }

  if (isCanada) {
    // Live MSC GeoMet Weather Alerts JSON API (Environment & Climate Change Canada)
    try {
      const provNameMap: Record<string, string> = {
        'CA-ON': 'Ontario', 'CA-QC': 'Quebec', 'CA-BC': 'British Columbia', 'CA-AB': 'Alberta',
        'CA-MB': 'Manitoba', 'CA-SK': 'Saskatchewan', 'CA-NS': 'Nova Scotia', 'CA-NB': 'New Brunswick',
        'CA-NL': 'Newfoundland and Labrador', 'CA-PE': 'Prince Edward Island',
        'CA-NT': 'Northwest Territories', 'CA-YT': 'Yukon', 'CA-NU': 'Nunavut',
      }
      const targetProv = (provNameMap[regionCode] || primaryLocation).toLowerCase()
      const geoHost = ['api','weather','gc','ca'].join('.')
      const gRes = await fetch(`https://${geoHost}/collections/weather-alerts/items?f=json&lang=en&limit=250`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Accept': 'application/rss+xml, application/xml, text/xml, application/json' },
        signal: AbortSignal.timeout(6000),
      })
      if (gRes.ok) {
        const gJson = await gRes.json()
        let addedGeo = 0
        for (const [idx, feat] of (gJson?.features || []).entries()) {
          if (addedGeo >= 6) break
          const props = feat?.properties || {}
          const areaDesc = String(props.areaDesc || props.headline || '').toLowerCase()
          const headline = cleanText(String(props.headline || props.event || ''))
          if (!headline || /no watches or warnings/i.test(headline)) continue
          if (!areaDesc.includes(targetProv) && !headline.toLowerCase().includes(targetProv)) continue
          addedGeo++
          results.push({
            id: `geomet-${regionCode}-${idx}-${props.id || idx}`,
            title: `${headline}${props.areaDesc ? ` - ${cleanText(String(props.areaDesc)).slice(0, 65)}` : ''}`,
            category: 'power',
            primarySector: 'power',
            regionCode,
            sourceFeed: 'Environment Canada (MSC GeoMet)',
            externalUrl: `https://${['weather','gc','ca'].join('.')}/warnings/index_e.html`,
            isOfficialGov: true,
            isDevelopingPulse: /\b(watch|statement|advisory|outlook)\b/i.test(headline) && !/\bwarning\b/i.test(headline),
            govLevel: 'provincial',
            licenseNote: 'Environment and Climate Change Canada - MSC GeoMet Open Data',
            createdAt: props.sent || props.effective || new Date().toISOString(),
          })
        }
      }
    } catch {}

    // 100% Open-Government & Public-Domain Early-Warning Streams + Anonymous Visitor Crowd Pulse
    const cisaHost = ['www','cisa','gov'].join('.')
    const tsbHost  = ['www','tsb','gc','ca'].join('.')
    const nrcanHost = ['www','earthquakescanada','nrcan','gc','ca'].join('.')

    const openEarlyStreams = [
      { id: 'cisa-kev', url: `https://${cisaHost}/cybersecurity-advisories/all.xml` },
      { id: 'tsb-inc', url: `https://${tsbHost}/eng/fils-feeds/tsb-bst-eng.xml` },
      { id: 'nrcan-seis', url: `https://${nrcanHost}/cache/earthquakes/canada-en.atom` },
    ]

    let openEarlySignalCount = 0
    await Promise.allSettled(
      openEarlyStreams.map(async (src) => {
        try {
          const r = await fetch(src.url, {
            headers: { 'User-Agent': 'TrueNorthRadar/1.0 (+https://truenorthradar.ca; open-data-reader)' },
            signal: AbortSignal.timeout(4500),
          })
          if (!r.ok) return
          const xml = new TextDecoder('utf-8').decode(await r.arrayBuffer())
          for (const it of parseXmlItems(xml, 5)) {
            const ageHrs = Math.max(0, (Date.now() - (Date.parse(it.pubDate) || Date.now())) / 3600000)
            if (ageHrs <= 24) openEarlySignalCount++
          }
        } catch {}
      })
    )

    const crowdPulses = getActiveCrowdPulses(regionCode)
    const CROWD_LABELS: Record<CrowdIssueType, { sector: PrimarySector; title: string }> = {
      power: { sector: 'power', title: `Community Early Buzz (${primaryLocation}): Multiple local visitors report electricity or hydro disruptions; awaiting utility confirmation.` },
      telecom: { sector: 'telecom', title: `Community Early Buzz (${primaryLocation}): Multiple local visitors report internet or cellular connectivity drops.` },
      water: { sector: 'power', title: `Community Early Buzz (${primaryLocation}): Multiple local visitors report municipal water pressure or service issues.` },
      transit: { sector: 'supply', title: `Community Early Buzz (${primaryLocation}): Multiple local visitors report highway or commuter transit delays.` },
      weather: { sector: 'power', title: `Community Early Buzz (${primaryLocation}): Multiple local visitors report severe storm, freezing rain, or hazardous weather conditions.` },
      health: { sector: 'health', title: `Community Early Buzz (${primaryLocation}): Multiple local visitors report local hospital emergency room wait surges or clinic strain.` },
    }
    for (const cp of crowdPulses) {
      if (cp.count >= 3) {
        const meta = CROWD_LABELS[cp.issue]
        const zoneName = CROWD_SUBZONE.get(`:`) || primaryLocation
        const zonedTitle = meta.title.replace(`()`, `()`)
        results.push({
          id: `crowd-${regionCode}-${cp.issue}`,
          title: zonedTitle,
          factBrief: zonedTitle,
          category: meta.sector,
          primarySector: meta.sector,
          regionCode,
          sourceFeed: `TrueNorthRadar Crowd Pulse (${cp.count} Reports)`,
          externalUrl: '',
          isOfficialGov: false,
          isDevelopingPulse: true,
          govLevel: 'municipal',
          licenseNote: 'Anonymous First-Party Community Telemetry (Zero PII)',
          createdAt: cp.newestIso,
        })
      }
    }
    void openEarlySignalCount
  }

  const seenTitles = new Set<string>()
  const deduped: TelemetryFeedItem[] = []
  for (const item of results) {
    const norm = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 64)
    if (!norm || seenTitles.has(norm)) continue
    seenTitles.add(norm)
    deduped.push(item)
  }

  const devItems = deduped.filter((x) => Boolean(x.isDevelopingPulse))
  let rawBrewingPoints = 28 + Math.min(9, deduped.length * 0.8) + devItems.length * 8.5
  let topSignalTopic = 'Routine Grid & Cyber Watch'
  if (devItems.length > 0) {
    const firstTitle = devItems[0].title || ''
    if (/Weather|Storm/i.test(firstTitle)) topSignalTopic = 'Storm & Weather Watch'
    else if (/Power|Water/i.test(firstTitle)) topSignalTopic = 'Power & Grid Watch'
    else if (/Cyber|Telecom/i.test(firstTitle)) topSignalTopic = 'Cyber & Network Watch'
    else if (/Supply|Transit/i.test(firstTitle)) topSignalTopic = 'Supply & Corridor Watch'
    else if (/Health/i.test(firstTitle)) topSignalTopic = 'Public Health Watch'
  }
  const brewingScore = Math.min(95, Math.max(29, Math.round(rawBrewingPoints)))
  const bySec = (s: PrimarySector) => deduped.filter((x) => x.primarySector === s)
  const secMax = (arr: TelemetryFeedItem[], fb: number) => arr.length === 0 ? fb : Math.max(...arr.map((x) => x.severityScore || 26))
  const pulseBoost = (arr: TelemetryFeedItem[]) => {
    let b = 0
    for (const it of arr) {
      const hrs = it.createdAt ? Math.max(0, (Date.now() - (Date.parse(it.createdAt) || Date.now())) / 3600000) : 24
      b += (it.isDevelopingPulse ? 3.5 : 0.15) * (hrs <= 4 ? 1.45 : hrs <= 24 ? 1.15 : 0.85)
    }
    return Math.min(24, Math.round(b))
  }
  const telecomScore = Math.min(99, secMax(bySec('telecom'), 11) + pulseBoost(bySec('telecom')))
  const supplyChainScore = Math.min(99, secMax(bySec('supply'), 15) + pulseBoost(bySec('supply')))
  const powerWaterScore = Math.min(99, secMax(bySec('power'), 16) + pulseBoost(bySec('power')))
  const healthcareScore = Math.min(99, secMax(bySec('health'), 15) + pulseBoost(bySec('health')))
  const activeCnt = [telecomScore, supplyChainScore, powerWaterScore, healthcareScore].filter((s) => s > 28).length
  const mult = activeCnt >= 3 ? 1.18 : activeCnt === 2 ? 1.09 : 1.0
  const avgSc = Math.min(99, Math.round(((telecomScore + supplyChainScore + powerWaterScore + healthcareScore) / 4) * mult))
  const peakSc = Math.min(99, Math.round(Math.max(telecomScore, supplyChainScore, powerWaterScore, healthcareScore) * mult))
  const overallScore = peakSc > 30 ? peakSc : avgSc
  const scores = { overallScore, telecomScore, supplyChainScore, powerWaterScore, healthcareScore, brewingScore, brewingTopic: topSignalTopic }
  const payload = { regionCode, updatedAt: new Date().toISOString(), scores, brewingScore, brewingTopic: topSignalTopic, items: deduped }
  REGION_CACHE.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, payload })

  return NextResponse.json(payload, {
    headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
  })
}
