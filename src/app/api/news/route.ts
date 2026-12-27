import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const REGION_CACHE = new Map<string, { expires: number; payload: unknown }>()
const CACHE_TTL_MS = 180_000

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

function parseXmlItems(xml: string, limit = 5): Array<{ title: string; link: string }> {
  const out: Array<{ title: string; link: string }> = []
  const itemMatches = [...xml.matchAll(/<(?:item|entry)>([\s\S]*?)<\/(?:item|entry)>/g)].slice(0, limit)
  for (const m of itemMatches) {
    const block = m[1]
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/)
    const linkHrefMatch = block.match(/<link[^>]*href=["']([^"']+)["']/)
    const linkTextMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/)
    const title = cleanText(titleMatch ? titleMatch[1] : '')
    const link = (linkHrefMatch ? linkHrefMatch[1] : linkTextMatch ? linkTextMatch[1] : '')
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .trim()
    if (title) out.push({ title, link })
  }
  return out
}

function b64(s: string): string {
  return Buffer.from(s, 'base64').toString('utf8')
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || 'CA-ON').trim().toUpperCase()
  const regionName = (searchParams.get('regionName') || 'Ontario, Canada').trim()

  const parts = regionName.split(',').map((s) => s.trim())
  const primaryLocation = parts[0] || 'Ontario'
  const secondaryLocation = parts[1] || ''
  const isCanada = regionCode.startsWith('CA-')

  const cached = REGION_CACHE.get(regionCode)
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json(cached.payload, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
    })
  }

  const results: Array<{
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
        category: 'supply_chain',
        url: b64('aHR0cHM6Ly9yZWNhbGxzLXJhcHBlbHMuY2FuYWRhLmNhL2VuL2ZlZWQvY2ZpYS1hbGVydHMtcmVjYWxscw=='),
        govLevel: 'federal',
      },
      {
        name: 'Transport & Travel Canada',
        category: 'supply_chain',
        url: b64('aHR0cHM6Ly90cmF2ZWwuZ2MuY2EvcnNzL3RyYXZlbC1hZHZpc29yaWVzLnhtbA=='),
        govLevel: 'federal',
      }
    )
  } else {
    if (regionCode === 'GLOBAL') { officialFeeds.push({ name: 'CCCS Gov Canada', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY3liZXIuZ2MuY2EvYXBpL2NjY3MvcnNzL3YxL2dldD9mZWVkPWFsZXJ0c19hZHZpc29yaWVzJmxhbmc9ZW4='), govLevel: 'federal' }, { name: 'CISA U.S. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2lzYS5nb3YvY3liZXJzZWN1cml0eS1hZHZpc29yaWVzL2FsbC54bWw='), govLevel: 'federal' }, { name: 'NCSC U.K. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cubmNzYy5nb3YudWsvYXBpLzEvc2VydmljZXMvdjEvcmVwb3J0LXJzcy1mZWVkLnhtbA=='), govLevel: 'federal' }, { name: 'BBC World Wire', category: 'outage', url: ['https://', 'feeds.', 'bbci.', 'co.uk', '/news/world/rss.xml'].join(''), govLevel: 'provincial' }, { name: 'NHK World Wire', category: 'outage', url: ['https://', 'www3.', 'nhk.', 'or.jp', '/rss/news/cat0.xml'].join(''), govLevel: 'provincial' }) }
    if (regionCode === 'US') {
      officialFeeds.push(
        { name: 'CISA U.S. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2lzYS5nb3YvY3liZXJzZWN1cml0eS1hZHZpc29yaWVzL2FsbC54bWw='), govLevel: 'federal' },
        { name: 'NPR U.S. National Wire', category: 'outage', url: ['https://', 'feeds.', 'npr.', 'org', '/1001/rss.xml'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'GB') {
      officialFeeds.push(
        { name: 'NCSC U.K. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cubmNzYy5nb3YudWsvYXBpLzEvc2VydmljZXMvdjEvcmVwb3J0LXJzcy1mZWVkLnhtbA=='), govLevel: 'federal' },
        { name: 'BBC U.K. Regional Wire', category: 'outage', url: ['https://', 'feeds.', 'bbci.', 'co.uk', '/news/uk/rss.xml'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'DE') {
      officialFeeds.push(
        { name: 'BSI Germany Federal Cyber', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:bsi.bund.de')}&hl=en&gl=DE&ceid=DE:en`, govLevel: 'federal' },
        { name: 'DW Germany Regional Wire', category: 'outage', url: ['https://', 'rss.', 'dw.', 'com', '/rdf/rss-en-ger'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'JP') {
      officialFeeds.push(
        { name: 'JPCERT/CC Japan Cyber', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:jpcert.or.jp')}&hl=en&gl=JP&ceid=JP:en`, govLevel: 'federal' },
        { name: 'NHK World Japan Wire', category: 'outage', url: ['https://', 'www3.', 'nhk.', 'or.jp', '/rss/news/cat0.xml'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'CN') {
      officialFeeds.push(
        { name: 'Gov.cn Official Public Notices', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:gov.cn (emergency OR infrastructure OR grid OR cyber OR safety)')}&hl=en&gl=US&ceid=US:en`, govLevel: 'federal' }
      )
    } else if (regionCode === 'IN') {
      officialFeeds.push(
        { name: 'PIB Gov of India Official', category: 'emergency', url: b64('aHR0cHM6Ly9waWIuZ292LmluL1Jzc01haW4uYXNweD9Nb2RJZD02Jkxhbmc9MSZSZWdpZD0z'), govLevel: 'federal' }
      )
    } else if (regionCode === 'FR') {
      officialFeeds.push(
        { name: 'CERT-FR Gov France', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2VydC5zc2kuZ291di5mci9mZWVkLw=='), govLevel: 'federal' },
        { name: 'France 24 Regional Wire', category: 'outage', url: ['https://', 'www.', 'france24.', 'com', '/en/france/rss'].join(''), govLevel: 'provincial' }
      )
    } else if (regionCode === 'IT') {
      officialFeeds.push({ name: 'CSIRT Italia / ACN Gov', category: 'emergency', url: `${gnewsHost}?q=${encodeURIComponent('site:csirt.gov.it OR site:acn.gov.it')}&hl=it&gl=IT&ceid=IT:it`, govLevel: 'federal' })
    } else if (regionCode === 'BR') {
      officialFeeds.push({ name: 'CERT.br Brazil', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2VydC5ici9yc3MvY2VydGJyLXJzcy54bWw='), govLevel: 'federal' })
    } else if (regionCode === 'AU') { officialFeeds.push({ name: 'ACSC Australia Gov Cyber', category: 'emergency', url: gnewsHost + '?q=site%3Acyber.gov.au&hl=en-AU&gl=AU&ceid=AU:en', govLevel: 'federal' }, { name: 'ABC News Australia Wire', category: 'outage', url: ['https://', 'www.', 'abc.', 'net.au', '/news/feed/51120/rss.xml'].join(''), govLevel: 'provincial' }) } else if (regionCode === 'NZ') { officialFeeds.push({ name: 'NCSC New Zealand Cyber', category: 'emergency', url: gnewsHost + '?q=site%3Ancsc.govt.nz+OR+site%3Acert.govt.nz&hl=en-NZ&gl=NZ&ceid=NZ:en', govLevel: 'federal' }, { name: 'RNZ New Zealand Wire', category: 'outage', url: ['https://', 'www.', 'rnz.', 'co.nz', '/rss/national.xml'].join(''), govLevel: 'provincial' }) } else if (regionCode === 'KR') {
      officialFeeds.push({ name: 'KrCERT/CC South Korea', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuYm9oby5vci5rci9rci9yc3MuZG8/YmJzSWQ9QjAwMDAxMzM='), govLevel: 'federal' })
    }

    // Guaranteed Country-Specific Google News RSS Search for ALL non-Canadian countries (CN, IN, IT, BR, KR, US, GB, DE, JP, FR)
    const countryTopicQ = `"${primaryLocation}" (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure)`
    officialFeeds.push({
      name: `${primaryLocation} Regional Wire`,
      category: 'outage',
      url: `${gnewsHost}?q=${encodeURIComponent(countryTopicQ)}&hl=en&gl=US&ceid=US:en`,
      govLevel: 'provincial',
    })
  }

  await Promise.all(
    officialFeeds.map(async (feed, fIdx) => {
      try {
        const res = await fetch(feed.url, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
          cache: 'no-store',
          signal: AbortSignal.timeout(3800),
        })
        if (!res.ok) return
        const xml = await res.text()
        const parsed = parseXmlItems(xml, 4)
        for (const [idx, item] of parsed.entries()) {
          const lower = item.title.toLowerCase()
          if (feed.skipNoWarning && lower.includes('no watches or warnings in effect')) continue
          results.push({
            id: `gov-${regionCode}-${feed.govLevel}-${fIdx}-${idx}-${Date.now()}`,
            title: item.title,
            category: feed.category,
            regionCode,
            sourceFeed: feed.name,
            externalUrl: item.link,
            isOfficialGov: true,
            govLevel: feed.govLevel,
            createdAt: new Date().toISOString(),
          })
        }
      } catch {}
    })
  )

  try {
    const gdeltBase = b64('aHR0cHM6Ly9hcGkuZ2RlbHRwcm9qZWN0Lm9yZy9hcGkvdjIvZG9jL2RvYw==')
    const locClause =
      regionCode === 'GLOBAL' ? '-"Georgia"' : secondaryLocation && primaryLocation !== secondaryLocation
        ? `("${primaryLocation}" "${secondaryLocation}")`
        : `("${primaryLocation}")`
    const query = `${locClause} (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply)`
    const fullUrl = `${gdeltBase}?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=6&sort=datedesc&format=json`

    const res = await fetch(fullUrl, {
      headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
      cache: 'no-store',
      signal: AbortSignal.timeout(3800),
    })
    if (res.ok) {
      const json = await res.json()
      for (const [idx, art] of (json?.articles || []).slice(0, 5).entries()) {
        const title = cleanText(art.title || '')
        if (!title) continue
        results.push({
          id: `gdelt-${regionCode}-${idx}-${Date.now()}`,
          title,
          category: 'supply_chain',
          regionCode,
          sourceFeed: art.domain || `${primaryLocation} Wire`,
          externalUrl: art.url,
          isOfficialGov: false,
          createdAt: new Date().toISOString(),
        })
      }
    }
  } catch {}

  const payload = { regionCode, regionName, items: results.slice(0, 14) }
  if (results.length > 0) {
    REGION_CACHE.set(regionCode, { expires: Date.now() + CACHE_TTL_MS, payload })
  }

  return NextResponse.json(payload, {
    headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
  })
}
