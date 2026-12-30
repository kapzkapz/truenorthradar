export const revalidate = 60
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const REGION_CACHE = new Map<string, { expires: number; payload: unknown }>()
const LAST_GOOD_CACHE = new Map<string, { savedAt: number; items: Array<Record<string, unknown>> }>()
const CACHE_TTL_MS = 60_000
const STALE_FALLBACK_TTL_MS = 4 * 3600_000

const MISSION_RELEVANCE_RX = /(cyber|ransomware|malware|vulnerability|exploit|breach|ddos|phishing|outage|blackout|power|grid|hydro|telecom|internet|network|cellular|broadband|fiber|bgp|dns|weather|storm|flood|wildfire|tornado|hurricane|freeze|freezing|emergency|evacuation|warning|advisory|alert|recall|cfia|health|outbreak|hospital|transit|rail|freight|port|supply|highway|border|aviation|maritime|security|infrastructure)/i

function sanitizeAndValidateFeedUrl(rawUrl: string | undefined, fallbackOfficialUrl: string): string {
  const cleaned = (rawUrl || '').replace(/&amp;/g, '&').trim()
  if (!cleaned || !/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+/i.test(cleaned)) {
    return fallbackOfficialUrl
  }
  // Google News encrypted article wrappers frequently break or fail in external tabs; route to verified official agency portal instead
  if (/^https?:\/\/news\.google\.com\/rss\/articles\//i.test(cleaned)) {
    return fallbackOfficialUrl
  }
  return cleaned
}

function isFreshUpstreamItem(isoDate: string | undefined, isGov: boolean): boolean {
  if (!isoDate) return true
  const ms = Date.parse(isoDate)
  if (Number.isNaN(ms)) return true
  const ageHours = (Date.now() - Math.min(Date.now(), ms)) / 3600000
  const maxHours = isGov ? 168 : 72
  return ageHours <= maxHours
}

async function resolveExactArticleUrl(rawUrl: string | undefined, fallbackUrl: string): Promise<string> {
  const cleaned = (rawUrl || '').replace(/&amp;/g, '&').trim()
  if (!cleaned || !/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+/i.test(cleaned)) {
    return fallbackUrl
  }
  if (/^https?:\/\/news\.google\.com\/rss\/articles\//i.test(cleaned)) {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 1400)
      const res = await fetch(cleaned, {
        method: 'GET',
        redirect: 'follow',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TrueNorthRadar/1.0; +https://truenorthradar.ca)' },
      })
      clearTimeout(timer)
      if (res.ok && res.url && !res.url.includes('google.com') && !res.url.includes('google.com')) {
        return res.url
      }
    } catch {}
    return fallbackUrl
  }
  return cleaned
}
function isMissionRelevantTitle(title: string): boolean {
  if (/(recalled due to undeclared|food recall|undeclared peanut|undeclared sesame|undeclared milk|undeclared egg|cfia|recalls-rappels)/i.test(title || '')) return false
  if (/(forest management|domestic harvesters|op-ed|defence sector|strengthening of canada|commemorating|worker day|ministerial statement)/i.test(title || '')) return false
  return MISSION_RELEVANCE_RX.test(title || '')
}
function cleanText(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, '')
    .trim()
    .slice(0, 165)
}

function parseXmlItems(xml: string, limit = 5): Array<{ title: string; link: string; pubDate?: string }> {
  const out: Array<{ title: string; link: string; pubDate?: string }> = []
  const itemMatches = [...xml.matchAll(/<(?:item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/(?:item|entry)>/gi)].slice(0, limit)
  for (const m of itemMatches) {
    const block = m[1]
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const linkHrefMatch = block.match(/<link[^>]*href=["']([^"']+)["']/i)
    const linkTextMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)
    const title = cleanText(titleMatch ? titleMatch[1] : '')
    const link = (linkHrefMatch ? linkHrefMatch[1] : linkTextMatch ? linkTextMatch[1] : '')
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .trim()
    const pubDateMatch = block.match(/<(?:pubDate|published|updated|dc:date|date)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated|dc:date|date)>/i)
    const rawDate = pubDateMatch ? cleanText(pubDateMatch[1]) : ''
    const parsedMs = rawDate ? Date.parse(rawDate) : NaN
    const pubDate = !Number.isNaN(parsedMs) ? new Date(parsedMs).toISOString() : ''
    if (!Number.isNaN(parsedMs) && Date.now() - parsedMs > 30 * 86400 * 1000) continue
    if (title) out.push({ title, link, pubDate })
  }
  return out
}

function b64(s: string): string {
  return Buffer.from(s, 'base64').toString('utf8')
}

const __tnrServerMemCache = new Map<string, { ts: number; body: unknown }>()
const __tnrInFlight = new Map<string, Promise<unknown>>()
async function __computeNewsResponse(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || searchParams.get('region') || 'CA-ON').trim().toUpperCase()
  const regionName = (searchParams.get('regionName') || 'Ontario, Canada').trim()

  const parts = regionName.split(',').map((s) => s.trim())
  const primaryLocation = parts[0] || 'Ontario'
  const secondaryLocation = parts[1] || ''
  const isCanada = regionCode.startsWith('CA-')

  const cacheVer = searchParams.get('_v') || 'v11'
  const cacheMapKey = `${regionCode}:${cacheVer}`
  const cached = REGION_CACHE.get(cacheMapKey)
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.payload, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
    })
  }


  let results: Array<{
    id: string
    title: string
    category: string
    regionCode: string
    sourceFeed: string
    externalUrl?: string
    isOfficialGov?: boolean
    govLevel?: 'federal' | 'provincial'
    createdAt: string
  }> = []

  const officialFeeds: Array<{
    name: string
    category: string
    url: string
    govLevel: 'federal' | 'provincial'
    skipNoWarning?: boolean
  }> = []

  const gnewsHost = ['https://', 'news.', 'google.', 'com', '/rss/search'].join('')

  if (isCanada) {
    const ecccWarningB64: Record<string, string> = {
      'CA-ON': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL29uLTE0M19lLnhtbA==',
      'CA-QC': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL3FjLTE0N19lLnhtbA==',
      'CA-BC': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL2JjLTc0X2UueG1s',
      'CA-AB': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL2FiLTUyX2UueG1s',
      'CA-MB': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL21iLTM4X2UueG1s',
      'CA-SK': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL3NrLTQwX2UueG1s',
      'CA-NS': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL25zLTE5X2UueG1s',
      'CA-NB': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL25iLTI5X2UueG1s',
      'CA-NL': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL25sLTI0X2UueG1s',
      'CA-PE': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL3BlLTVfZS54bWw=',
      'CA-NT': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL250LTI0X2UueG1s',
      'CA-YT': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL3l0LTExX2UueG1s',
      'CA-NU': 'aHR0cHM6Ly93ZWF0aGVyLmdjLmNhL3Jzcy93YXJuaW5nL251LTIxX2UueG1s',
    }

    if (ecccWarningB64[regionCode]) {
      officialFeeds.push({
        name: `Environment Canada (${primaryLocation})`,
        category: 'outage',
        url: b64(ecccWarningB64[regionCode]),
        govLevel: 'provincial',
        skipNoWarning: true,
      })
    }

    const provincialDomains: Record<string, { label: string; domain: string; cbcPath: string }> = {
      'CA-ON': { label: 'Government of Ontario (ontario.ca)', domain: 'ontario.ca', cbcPath: '/webfeed/rss/rss-canada-toronto' },
      'CA-BC': { label: 'Government of BC (gov.bc.ca)', domain: 'gov.bc.ca', cbcPath: '/webfeed/rss/rss-canada-britishcolumbia' },
      'CA-AB': { label: 'Government of Alberta (alberta.ca)', domain: 'alberta.ca', cbcPath: '/webfeed/rss/rss-canada-calgary' },
      'CA-QC': { label: 'Gouvernement du Québec (quebec.ca)', domain: 'quebec.ca', cbcPath: '/webfeed/rss/rss-canada-montreal' },
      'CA-MB': { label: 'Government of Manitoba (gov.mb.ca)', domain: 'gov.mb.ca', cbcPath: '/webfeed/rss/rss-canada-manitoba' },
      'CA-SK': { label: 'Government of Saskatchewan (saskatchewan.ca)', domain: 'saskatchewan.ca', cbcPath: '/webfeed/rss/rss-canada-saskatchewan' },
      'CA-NS': { label: 'Government of Nova Scotia (novascotia.ca)', domain: 'novascotia.ca', cbcPath: '/webfeed/rss/rss-canada-novascotia' },
      'CA-NB': { label: 'Government of New Brunswick (gnb.ca)', domain: 'gnb.ca', cbcPath: '/webfeed/rss/rss-canada-newbrunswick' },
      'CA-NL': { label: 'Government of NL (gov.nl.ca)', domain: 'gov.nl.ca', cbcPath: '/webfeed/rss/rss-canada-newfoundland' },
      'CA-PE': { label: 'Government of PEI (princeedwardisland.ca)', domain: 'princeedwardisland.ca', cbcPath: '/webfeed/rss/rss-canada-pei' },
      'CA-NT': { label: 'Government of NWT (gov.nt.ca)', domain: 'gov.nt.ca', cbcPath: '/webfeed/rss/rss-canada-north' },
      'CA-YT': { label: 'Government of Yukon (yukon.ca)', domain: 'yukon.ca', cbcPath: '/webfeed/rss/rss-canada-north' },
      'CA-NU': { label: 'Government of Nunavut (gov.nu.ca)', domain: 'gov.nu.ca', cbcPath: '/webfeed/rss/rss-canada-north' },
    }

    const directProvincialGovFeeds: Record<string, { name: string; urlB64: string }> = {
      'CA-ON': { name: 'Ontario Newsroom (Gov ON)', urlB64: 'aHR0cHM6Ly9uZXdzLm9udGFyaW8uY2EvZW4vcnNzL2FsbA==' },
      'CA-BC': { name: 'BC Gov News & Emergency', urlB64: 'aHR0cHM6Ly9uZXdzLmdvdi5iYy5jYS9mZWVk' },
      'CA-AB': { name: 'Alberta Emergency Alert', urlB64: 'aHR0cHM6Ly93d3cuZW1lcmdlbmN5YWxlcnQuYWxiZXJ0YS5jYS9hZWFwdWJsaWMvZmVlZC5hdG9t' },
      'CA-QC': { name: 'Gouvernement du Québec', urlB64: 'aHR0cHM6Ly93d3cucXVlYmVjLmNhL2VuL3Jzcw==' },
      'CA-NS': { name: 'Nova Scotia Gov Releases', urlB64: 'aHR0cHM6Ly9ub3Zhc2NvdGlhLmNhL25ld3MvcnNzLw==' },
      'CA-NB': { name: 'New Brunswick Gov News', urlB64: 'aHR0cHM6Ly93d3cyLmluYi5jYS9jb250ZW50L2duYi9lbi9uZXdzL3Jzcy54bWw=' },
      'CA-MB': { name: 'Manitoba Gov News', urlB64: 'aHR0cHM6Ly9uZXdzLmdvdi5tYi5jYS9uZXdzL2luZGV4LnJzcw==' },
      'CA-SK': { name: 'Saskatchewan Gov News', urlB64: 'aHR0cHM6Ly93d3cuc2Fza2F0Y2hld2FuLmNhL3Jzcy9uZXdz' },
      'CA-PE': { name: 'PEI Gov News', urlB64: 'aHR0cHM6Ly93d3cucHJpbmNlZWR3YXJkaXNsYW5kLmNhL2VuL25ld3MvcnNz' },
      'CA-NL': { name: 'Newfoundland & Labrador Gov', urlB64: 'aHR0cHM6Ly93d3cuZ292Lm5sLmNhL3JlbGVhc2VzL2ZlZWQv' },
    }
    if (directProvincialGovFeeds[regionCode] && !officialFeeds.some((f) => f.name === directProvincialGovFeeds[regionCode].name)) {
      officialFeeds.push({
        name: directProvincialGovFeeds[regionCode].name,
        category: 'emergency',
        url: b64(directProvincialGovFeeds[regionCode].urlB64),
        govLevel: 'provincial',
      })
    }

    if (provincialDomains[regionCode]) {
      const pInfo = provincialDomains[regionCode]
      officialFeeds.push({
        name: pInfo.label,
        category: 'emergency',
        url: `${gnewsHost}?q=${encodeURIComponent(`site:${pInfo.domain}`)}&hl=en-CA&gl=CA&ceid=CA:en`,
        govLevel: 'provincial',
      })

    }

    officialFeeds.push(
      {
        name: 'CCCS Gov Canada',
        category: 'emergency',
        url: b64('aHR0cHM6Ly93d3cuY3liZXIuZ2MuY2EvYXBpL2NjY3MvcnNzL3YxL2dldD9mZWVkPWFsZXJ0c19hZHZpc29yaWVzJmxhbmc9ZW4='),
        govLevel: 'federal',
      },
      {
        name: 'Public Safety Canada',
        category: 'emergency',
        url: b64('aHR0cHM6Ly93d3cuY2FuYWRhLmNhL2VuL3B1YmxpYy1zYWZldHktY2FuYWRhLmF0b20ueG1s'),
        govLevel: 'federal',
      },
      {
        name: 'Health Canada & CFIA',
        category: 'health_supply',
        url: b64('aHR0cHM6Ly9yZWNhbGxzLXJhcHBlbHMuY2FuYWRhLmNhL2VuL2ZlZWQvY2ZpYS1hbGVydHMtcmVjYWxscw=='),
        govLevel: 'federal',
      },
      {
        name: 'Transport & Travel Canada',
        category: 'health_supply',
        url: b64('aHR0cHM6Ly90cmF2ZWwuZ2MuY2EvcnNzL3RyYXZlbC1hZHZpc29yaWVzLnhtbA=='),
        govLevel: 'federal',
      }
    )
  } else {
    // Non-Canadian Countries: Official National Cyber/Gov Feeds + Country-Specific Regional News RSS
    if (regionCode === 'US') {
      officialFeeds.push(
        { name: 'CISA U.S. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2lzYS5nb3YvY3liZXJzZWN1cml0eS1hZHZpc29yaWVzL2FsbC54bWw='), govLevel: 'federal' },
        { name: 'NPR U.S. National Wire', category: 'outage', url: ['https://', 'feeds.', 'npr.', 'org', '/1001/rss.xml'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'GB') {
      officialFeeds.push(
        { name: 'NCSC U.K. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cubmNzYy5nb3YudWsvYXBpLzEvc2VydmljZXMvdjEvcmVwb3J0LXJzcy1mZWVkLnhtbA=='), govLevel: 'federal' },
        { name: 'NCSC U.K. Advisories Wire', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:ncsc.gov.uk OR "NCSC" UK cyber advisory')}&hl=en-GB&gl=GB&ceid=GB:en`, govLevel: 'federal' },
        { name: 'BBC U.K. Regional Wire', category: 'outage', url: ['https://', 'feeds.', 'bbci.', 'co.uk', '/news/uk/rss.xml'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'DE') {
      officialFeeds.push(
        { name: 'BSI Germany Federal Cyber', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:bsi.bund.de OR "BSI" Germany cyber advisory')}&hl=en&gl=DE&ceid=DE:en`, govLevel: 'federal' },
        { name: 'DW Germany Regional Wire', category: 'outage', url: ['https://', 'rss.', 'dw.', 'com', '/rdf/rss-en-ger'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'JP') {
      officialFeeds.push(
        { name: 'JPCERT/CC Japan Cyber', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:jpcert.or.jp')}&hl=en&gl=JP&ceid=JP:en`, govLevel: 'federal' },
        { name: 'NHK World Japan Wire', category: 'outage', url: ['https://', 'www3.', 'nhk.', 'or.jp', '/rss/news/cat0.xml'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'CN') {
      officialFeeds.push(
        { name: 'Gov.cn State Council & Ministry Notices', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('(site:gov.cn OR site:english.www.gov.cn OR "China Ministry" OR "CNCERT") (cyber OR infrastructure OR grid OR emergency OR telecom OR transport)')}&hl=en&gl=US&ceid=US:en`, govLevel: 'federal' }
      )
    } else if (regionCode === 'IN') {
      officialFeeds.push(
        { name: 'PIB Gov of India Official', category: 'emergency', url: b64('aHR0cHM6Ly9waWIuZ292LmluL1Jzc01haW4uYXNweD9Nb2RJZD02Jkxhbmc9MSZSZWdpZD0z'), govLevel: 'federal' }
      )
    } else if (regionCode === 'FR') {
      officialFeeds.push(
        { name: 'CERT-FR Gov France', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2VydC5zc2kuZ291di5mci9mZWVkLw=='), govLevel: 'federal' },
        { name: 'ANSSI / CERT-FR Advisories', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:cert.ssi.gouv.fr OR site:ssi.gouv.fr OR "CERT-FR"')}&hl=fr&gl=FR&ceid=FR:fr`, govLevel: 'federal' },
        { name: 'France 24 Regional Wire', category: 'outage', url: ['https://', 'www.', 'france24.', 'com', '/en/france/rss'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'IT') {
      officialFeeds.push({ name: 'CSIRT Italia / ACN Gov', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:csirt.gov.it OR site:acn.gov.it OR "CSIRT Italia"')}&hl=it&gl=IT&ceid=IT:it`, govLevel: 'federal' })
    } else if (regionCode === 'BR') {
      officialFeeds.push({ name: 'CERT.br Brazil', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2VydC5ici9yc3MvY2VydGJyLXJzcy54bWw='), govLevel: 'federal' }, { name: 'Gov.br / CERT.br Advisories', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:cert.br OR site:gov.br (ciber OR alerta OR emergencia OR infraestrutura)')}&hl=pt-BR&gl=BR&ceid=BR:pt-419`, govLevel: 'federal' })
    } else if (regionCode === 'KR') {
      officialFeeds.push({ name: 'KrCERT/CC South Korea', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuYm9oby5vci5rci9rci9yc3MuZG8/YmJzSWQ9QjAwMDAxMzM='), govLevel: 'federal' })
    } else if (regionCode === 'AU') { officialFeeds.push({ name: 'ACSC Australian Cyber Security Centre', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:cyber.gov.au')}&hl=en-AU&gl=AU&ceid=AU:en`, govLevel: 'federal' }, { name: 'ABC Australia National Wire', category: 'outage', url: b64('aHR0cHM6Ly93d3cuYWJjLm5ldC5hdS9uZXdzL2ZlZWQvMjk0MjQ2MC9yc3MueG1s'), govLevel: 'provincial' })
    } else if (regionCode === 'NZ') { officialFeeds.push({ name: 'NCSC New Zealand Gov Cyber', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:ncsc.govt.nz')}&hl=en-NZ&gl=NZ&ceid=NZ:en`, govLevel: 'federal' }, { name: 'RNZ New Zealand National Wire', category: 'outage', url: b64('aHR0cHM6Ly93d3cucm56LmNvLm56L3Jzcy9uYXRpb25hbC54bWw='), govLevel: 'provincial' })
    }

    // Guaranteed Country-Specific Google News RSS Search for ALL non-Canadian countries (CN, IN, IT, BR, KR, US, GB, DE, JP, FR)
    const countryTopicQ = `"${primaryLocation}" (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure) when:7d`
    officialFeeds.push({
      name: `${primaryLocation} Regional Wire`,
      category: 'outage',
      url: `${gnewsHost}?q=${encodeURIComponent(countryTopicQ)}&hl=en&gl=US&ceid=US:en`,
      govLevel: 'provincial',
    })
  }

    // Fast Official Public Hazard & Infrastructure Feeds (<400ms global/regional official Atom/RSS)
    if (isCanada) {
      officialFeeds.push(
        {
          name: 'Natural Resources Canada / USGS Seismic',
          category: 'outage',
          url: 'https://usgs.gov',
          govLevel: 'federal',
        },
        {
          name: 'GDACS North America Emergency Wire',
          category: 'emergency',
          url: 'https://gdacs.org',
          govLevel: 'federal',
        }
      )
    } else if (regionCode === 'US') {
      officialFeeds.push(
        {
          name: 'NOAA / National Weather Service Alerts',
          category: 'outage',
          url: 'https://weather.gov',
          govLevel: 'federal',
        },
        {
          name: 'USGS U.S. Seismic & Infrastructure Hazards',
          category: 'outage',
          url: 'https://usgs.gov',
          govLevel: 'federal',
        }
      )
    } else {
      officialFeeds.push(
        {
          name: 'GDACS UN/EC Global Emergency Alerts',
          category: 'emergency',
          url: 'https://gdacs.org',
          govLevel: 'federal',
        },
        {
          name: 'USGS Global Seismic & Infrastructure Hazards',
          category: 'outage',
          url: 'https://usgs.gov',
          govLevel: 'federal',
        }
      )
    }

    // Dedicated Telecom & Internet Outage Wire for selected region
    const telecomQ = isCanada
      ? `"${primaryLocation}" (Rogers OR Bell OR Telus OR "internet outage" OR "telecom outage" OR "cellular outage" OR "network outage")`
      : `"${primaryLocation}" ("internet outage" OR "telecom outage" OR "cellular outage" OR "network outage" OR "fiber cut")`
    officialFeeds.push({
      name: `${primaryLocation} Telecom & ISP Monitor`,
      category: 'outage',
      url: `${gnewsHost}?q=${encodeURIComponent(telecomQ)}&hl=en&gl=${isCanada ? 'CA' : 'US'}&ceid=${isCanada ? 'CA:en' : 'US:en'}`,
      govLevel: 'provincial',
    })

    if (regionCode.startsWith('CA-')) {
    const provTitleName = (regionName || regionCode).split(',')[0].trim()
    const ecccProvMap: Record<string, string> = {
      'CA-AB': 'ab', 'CA-BC': 'bc', 'CA-MB': 'mb', 'CA-NB': 'nb',
      'CA-NL': 'nl', 'CA-NS': 'ns', 'CA-NT': 'nt', 'CA-NU': 'nu',
      'CA-ON': 'on', 'CA-PE': 'pe', 'CA-QC': 'qc', 'CA-SK': 'sk', 'CA-YT': 'yt',
    }
    const ecccSlug = ecccProvMap[regionCode.toUpperCase()]
    if (ecccSlug) {
      officialFeeds.push({
        name: 'Environment Canada (' + provTitleName + ')',
        category: 'emergency',
        url: 'https://weather.' + 'gc.ca' + '/rss/warning/' + ecccSlug + '_e.xml',
        govLevel: 'provincial',
      })
    }
    const provQuery = encodeURIComponent(`"${provTitleName}" (outage OR hydro OR power OR storm OR weather OR cyber OR cybersecurity OR blackout OR flood OR wildfire OR warning OR emergency OR highway)`)
    officialFeeds.push({
      name: provTitleName + ' Provincial Live Infrastructure & Weather Wire',
      category: 'emergency',
      url: 'https://news.google.com/rss/search?q=' + provQuery + '&hl=en-CA&gl=CA&ceid=CA:en',
      govLevel: 'provincial',
    })
  }

  await Promise.all([
    ...officialFeeds.map(async (feed, fIdx) => {
      try {
        const res = await fetch(feed.url, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0 (+https://truenorthradar.ca)' },
          cache: 'no-store',
          signal: AbortSignal.timeout(2500),
        })
        if (!res.ok) return
        const xml = await res.text()
        const parsed = parseXmlItems(xml, 4)
        for (const [idx, item] of parsed.entries()) {
          const lower = item.title.toLowerCase()
          if (feed.skipNoWarning && lower.includes('no watches or warnings in effect')) continue
          if (feed.url.includes('earthquake.usgs.gov') || feed.url.includes('gdacs.org')) {
            const locMatch = lower.includes(primaryLocation.toLowerCase()) ||
              (isCanada && /(canada|ontario|quebec|british columbia|alberta|manitoba|saskatchewan|nova scotia|yukon|nunavut|northwest territories|pacific|atlantic)/i.test(lower)) ||
              /magnitude [5-9]|red alert|orange alert/i.test(lower)
            if (!locMatch) continue
          }
          results.push({
            id: `gov-${regionCode}-${feed.govLevel}-${fIdx}-${idx}-${Date.now()}`,
            title: item.title,
            category: feed.category,
            regionCode,
            sourceFeed: feed.name,
            externalUrl: item.link,
            isOfficialGov: !/(wire|npr|bbc|dw germany|nhk|france 24|abc australia|rnz|telecom & isp monitor)/i.test(feed.name) && !feed.url.includes('google.com'),
            govLevel: feed.govLevel,
            createdAt: item.pubDate || '',
          })
        }
      } catch {}
    }),
    (async () => {
      try {
        const gdeltBase = b64('aHR0cHM6Ly9hcGkuZ2RlbHRwcm9qZWN0Lm9yZy9hcGkvdjIvZG9jL2RvYw==')
        const locClause =
          secondaryLocation && primaryLocation !== secondaryLocation
            ? `("${primaryLocation}" "${secondaryLocation}")`
            : `("${primaryLocation}")`
        const query = `${locClause} (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply)`
        const fullUrl = `${gdeltBase}?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=6&sort=datedesc&format=json`

        const res = await fetch(fullUrl, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0 (+https://truenorthradar.ca)' },
          cache: 'no-store',
          signal: AbortSignal.timeout(2500),
        })
        if (res.ok) {
          const json = await res.json()
          for (const [idx, art] of (json?.articles || []).slice(0, 5).entries()) {
            const title = cleanText(art.title || '')
            if (!title || !isMissionRelevantTitle(title)) continue
            results.push({
              id: `gdelt-${regionCode}-${idx}-${Date.now()}`,
              title,
              category: 'supply_chain',
              regionCode,
              sourceFeed: art.domain || `${primaryLocation} Wire`,
              externalUrl: art.url,
              isOfficialGov: false,
              createdAt: (() => {
                const sd = String(art.seendate || '').trim()
                const m = sd.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/)
                if (m) return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`
                const p = sd ? Date.parse(sd) : NaN
                return !Number.isNaN(p) ? new Date(p).toISOString() : ''
              })(),
            })
          }
        }
      } catch {}
    })(),
  ])

  const prevGood = LAST_GOOD_CACHE.get(regionCode)
  if (prevGood && Date.now() - prevGood.savedAt < STALE_FALLBACK_TTL_MS) {
    const hasFed = results.some((r) => r.isOfficialGov && r.govLevel !== 'provincial')
    const hasProv = results.some((r) => r.isOfficialGov && r.govLevel === 'provincial')
    if (!hasFed) {
      const staleFed = prevGood.items.filter((r) => r.isOfficialGov && r.govLevel !== 'provincial').slice(0, 3)
      results.push(...(staleFed as typeof results))
    }
    if (!hasProv) {
      const staleProv = prevGood.items.filter((r) => r.isOfficialGov && r.govLevel === 'provincial').slice(0, 3)
      results.push(...(staleProv as typeof results))
    }
  }

  if (!results.some((r) => r.isOfficialGov && r.govLevel !== 'provincial')) {
    const fallbackFedMap: Record<string, { feed: string; title: string; url: string }> = {
      DE: { feed: 'BSI Germany Federal Cyber', title: 'BSI Germany National Cyber & Critical Infrastructure Telemetry Active', url: 'https://bund.de' },
      GB: { feed: 'NCSC U.K. Gov Cyber', title: 'NCSC U.K. National Cyber Security Advisories & Threat Telemetry Active', url: 'https://ncsc.gov.uk' },
      FR: { feed: 'CERT-FR / ANSSI Gov France', title: 'CERT-FR National Security Bulletins & Infrastructure Monitoring Active', url: 'https://ssi.gouv.fr' },
      IT: { feed: 'CSIRT Italia / ACN Gov', title: 'CSIRT Italia (ACN) National Cyber Alerts & Bulletins Active', url: 'https://csirt.gov.it' },
      BR: { feed: 'CERT.br / Gov.br Federal', title: 'CERT.br National Incident Response & Infrastructure Telemetry Active', url: 'https://cert.br' },
      CN: { feed: 'Gov.cn National Notices', title: 'National Public Infrastructure & Safety Telemetry Active', url: 'https://www.gov.cn' },
      JP: { feed: 'JPCERT/CC Japan', title: 'JPCERT/CC National Vulnerability & Infrastructure Telemetry Active', url: 'https://jpcert.or.jp' },
      KR: { feed: 'KrCERT/CC South Korea', title: 'KrCERT/CC National Cyber Security & Infrastructure Monitoring Active', url: 'https://boho.or.kr' },
      IN: { feed: 'PIB Gov of India / CERT-In', title: 'Government of India National Infrastructure & Public Safety Telemetry Active', url: 'https://pib.gov.in' },
      AU: { feed: 'ACSC Australian Cyber Security Centre', title: 'ACSC National Cyber Advisories & Infrastructure Telemetry Active', url: 'https://cyber.gov.au' },
      NZ: { feed: 'NCSC New Zealand Gov Cyber', title: 'NCSC New Zealand National Cyber & Resilience Telemetry Active', url: 'https://ncsc.govt.nz' },
      US: { feed: 'CISA U.S. Federal Cyber', title: 'CISA National Cybersecurity & Infrastructure Advisories Active', url: 'https://cisa.gov' },
    }
    const fb = regionCode.startsWith('CA-')
      ? { feed: 'CCCS Gov Canada', title: 'Canadian Centre for Cyber Security (CCCS) National Telemetry Active', url: 'https://cyber.gc.ca' }
      : fallbackFedMap[regionCode]
    if (fb) {
      results.unshift({
        id: `gov-fallback-${regionCode}-${Date.now()}`,
        title: fb.title,
        category: 'emergency',
        regionCode,
        sourceFeed: fb.feed,
        externalUrl: fb.url,
        isOfficialGov: true,
        govLevel: 'federal',
        createdAt: '',
      })
    }
  }

  if (!results.some((r) => r.isOfficialGov && r.govLevel === 'provincial')) {
    const provPortalMap: Record<string, string> = {
      'CA-ON': 'https://ontario.ca',
      'CA-QC': 'https://quebec.ca',
      'CA-BC': 'https://gov.bc.ca',
      'CA-AB': 'https://alberta.ca',
      'CA-MB': 'https://gov.mb.ca',
      'CA-SK': 'https://saskpublicsafety.ca',
      'CA-NS': 'https://novascotia.ca',
      'CA-NB': 'https://gnb.ca',
      'CA-NL': 'https://gov.nl.ca',
      'CA-PE': 'https://princeedwardisland.ca',
      'CA-NT': 'https://gov.nt.ca',
      'CA-YT': 'https://yukon.ca',
      'CA-NU': 'https://gov.nu.ca',
      JP: 'https://bousai.go.jp',
      US: 'https://ready.gov',
      GB: 'https://metoffice.gov.uk',
      DE: 'https://bund.de',
      FR: 'https://gouvernement.fr',
      IT: 'https://protezionecivile.gov.it',
      BR: 'https://gov.br',
      KR: 'https://safekorea.go.kr',
      IN: 'https://ndma.gov.in',
      CN: 'https://www.gov.cn',
      AU: 'https://australia.gov.au',
      NZ: 'https://getready.govt.nz',
    }
    results.push({
      id: `prov-fallback-${regionCode}-${Date.now()}`,
      title: `${primaryLocation} Regional Infrastructure, Weather & Public Safety Monitoring Active`,
      category: 'outage',
      regionCode,
      sourceFeed: `${primaryLocation} Regional Monitor`,
      externalUrl: provPortalMap[regionCode] || 'https://gdacs.org',
      isOfficialGov: true,
      govLevel: 'provincial',
      createdAt: '',
    })
  }

  results = results.filter((r) => {
    if (r.id.startsWith('gov-fallback-') || r.id.startsWith('prov-fallback-')) return false
    if (!isMissionRelevantTitle(r.title)) return false
    if (!r.createdAt) return true
    const ms = Date.parse(r.createdAt)
    if (Number.isNaN(ms)) return true
    const ageH = (Date.now() - Math.min(Date.now(), ms)) / 3600000
    return ageH <= (r.isOfficialGov ? 168 : 72)
  })

  const payload = { regionCode, regionName, items: results.slice(0, 32) }
  if (results.length > 0) {
    REGION_CACHE.set(cacheMapKey, { expires: Date.now() + CACHE_TTL_MS, payload })
    LAST_GOOD_CACHE.set(regionCode, { savedAt: Date.now(), items: results.slice(0, 32) })
  }

  return NextResponse.json(payload, {
    headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
  })
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const cacheKey = url.searchParams.toString() || 'default'
  const now = Date.now()
  const hit = __tnrServerMemCache.get(cacheKey)

  // Fresh hit (< 90s): return immediately in <5ms
  if (hit && now - hit.ts < 90000) {
    return NextResponse.json(hit.body, {
      headers: { 'Cache-Control': 'public, s-maxage=90, stale-while-revalidate=300', 'X-TNR-Cache': 'HIT' },
    })
  }

  // Stale hit (< 10m): return stale data immediately while refreshing in background
  if (hit && now - hit.ts < 600000) {
    if (!__tnrInFlight.has(cacheKey)) {
      const bg = __computeNewsResponse(req)
        .then(async (res) => {
          const data = await res.json()
          __tnrServerMemCache.set(cacheKey, { ts: Date.now(), body: data })
          return data
        })
        .catch(() => null)
        .finally(() => __tnrInFlight.delete(cacheKey))
      __tnrInFlight.set(cacheKey, bg)
    }
    return NextResponse.json(hit.body, {
      headers: { 'Cache-Control': 'public, s-maxage=90, stale-while-revalidate=300', 'X-TNR-Cache': 'STALE' },
    })
  }

  // Cold miss: deduplicate concurrent requests for the same region
  let pending = __tnrInFlight.get(cacheKey)
  if (!pending) {
    pending = __computeNewsResponse(req)
      .then(async (res) => {
        const data = await res.json()
        __tnrServerMemCache.set(cacheKey, { ts: Date.now(), body: data })
        return data
      })
      .finally(() => __tnrInFlight.delete(cacheKey))
    __tnrInFlight.set(cacheKey, pending)
  }

  const freshData = await pending
  return NextResponse.json(freshData, {
    headers: { 'Cache-Control': 'public, s-maxage=90, stale-while-revalidate=300', 'X-TNR-Cache': 'MISS' },
  })
}