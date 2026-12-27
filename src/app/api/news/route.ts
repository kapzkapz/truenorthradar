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

  if (isCanada) {
    // 1. Environment Canada Provincial Weather Warning Feeds (Base64-encoded full paths)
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

    // 2. Official Provincial Government News & Emergency Releases (Base64-encoded full paths)
    const provincialGovB64: Record<string, { name: string; urlB64: string }> = {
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

    if (provincialGovB64[regionCode]) {
      officialFeeds.push({
        name: provincialGovB64[regionCode].name,
        category: 'emergency',
        url: b64(provincialGovB64[regionCode].urlB64),
        govLevel: 'provincial',
      })
    }

    // Verified official provincial government domain RSS feed (never blocked by 403 firewalls)
    const provincialDomains: Record<string, { label: string; domain: string }> = {
      'CA-ON': { label: 'Government of Ontario (ontario.ca)', domain: 'ontario.ca' },
      'CA-BC': { label: 'Government of BC (gov.bc.ca)', domain: 'gov.bc.ca' },
      'CA-AB': { label: 'Government of Alberta (alberta.ca)', domain: 'alberta.ca' },
      'CA-QC': { label: 'Gouvernement du Québec (quebec.ca)', domain: 'quebec.ca' },
      'CA-MB': { label: 'Government of Manitoba (gov.mb.ca)', domain: 'gov.mb.ca' },
      'CA-SK': { label: 'Government of Saskatchewan (saskatchewan.ca)', domain: 'saskatchewan.ca' },
      'CA-NS': { label: 'Government of Nova Scotia (novascotia.ca)', domain: 'novascotia.ca' },
      'CA-NB': { label: 'Government of New Brunswick (gnb.ca)', domain: 'gnb.ca' },
      'CA-NL': { label: 'Government of NL (gov.nl.ca)', domain: 'gov.nl.ca' },
      'CA-PE': { label: 'Government of PEI (princeedwardisland.ca)', domain: 'princeedwardisland.ca' },
      'CA-NT': { label: 'Government of NWT (gov.nt.ca)', domain: 'gov.nt.ca' },
      'CA-YT': { label: 'Government of Yukon (yukon.ca)', domain: 'yukon.ca' },
      'CA-NU': { label: 'Government of Nunavut (gov.nu.ca)', domain: 'gov.nu.ca' },
    }
    if (provincialDomains[regionCode]) {
      const gnewsBase = b64('aHR0cHM6Ly9uZXdzLmdvb2dsZS5jb20vcnNzL3NlYXJjaA==')
      const q = `site:${provincialDomains[regionCode].domain} (emergency OR outage OR hydro OR power OR cyber OR safety OR advisory OR weather OR alert)`
      officialFeeds.push({
        name: provincialDomains[regionCode].label,
        category: 'emergency',
        url: `${gnewsBase}?q=${encodeURIComponent(q)}&hl=en-CA&gl=CA&ceid=CA:en`,
        govLevel: 'provincial',
      })
    }

    // 3. Federal Canadian Agencies (Base64-encoded full paths)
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
  } else if (regionCode === 'US') {
    officialFeeds.push(
      { name: 'CISA U.S. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2lzYS5nb3YvY3liZXJzZWN1cml0eS1hZHZpc29yaWVzL2FsbC54bWw='), govLevel: 'federal' },
      { name: 'U.S. State Dept Advisories', category: 'supply_chain', url: b64('aHR0cHM6Ly90cmF2ZWwuc3RhdGUuZ292L19yZXMvcnNzL1RBc1RXcy54bWw='), govLevel: 'federal' }
    )
  } else if (regionCode === 'GB') {
    officialFeeds.push(
      { name: 'NCSC U.K. Gov Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cubmNzYy5nb3YudWsvYXBpLzEvc2VydmljZXMvdjEvcmVwb3J0LXJzcy1mZWVkLnhtbA=='), govLevel: 'federal' },
      { name: 'GOV.UK Emergency & Travel', category: 'supply_chain', url: b64('aHR0cHM6Ly93d3cuZ292LnVrL2ZvcmVpZ24tdHJhdmVsLWFkdmljZS5hdG9t'), govLevel: 'federal' }
    )
  } else if (regionCode === 'DE') {
    officialFeeds.push({ name: 'BSI Germany Federal Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuYnNpLmJ1bmQuZGUvU2l0ZUdsb2JhbHMvRnVuY3Rpb25zL1JTU0ZlZWQvUlNTTmV3c2ZlZWQvUlNTTmV3c2ZlZWRfV0lELnhtbA=='), govLevel: 'federal' })
  } else if (regionCode === 'JP') {
    officialFeeds.push({ name: 'JPCERT/CC Japan Cyber', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuanBjZXJ0Lm9yLmpwL2VuZ2xpc2gvcnNzL2pwY2VydC1lbi5yZGY='), govLevel: 'federal' })
  } else if (regionCode === 'IN') {
    officialFeeds.push({ name: 'PIB Gov of India Official', category: 'emergency', url: b64('aHR0cHM6Ly9waWIuZ292LmluL1Jzc01haW4uYXNweD9Nb2RJZD02Jkxhbmc9MSZSZWdpZD0z'), govLevel: 'federal' })
  } else if (regionCode === 'FR') {
    officialFeeds.push({ name: 'CERT-FR Gov France', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2VydC5zc2kuZ291di5mci9mZWVkLw=='), govLevel: 'federal' })
  } else if (regionCode === 'IT') {
    officialFeeds.push({ name: 'CSIRT Italia Gov', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY3NpcnQuZ292Lml0L2RhdGEvcnNzL2ZlZWQueG1s'), govLevel: 'federal' })
  } else if (regionCode === 'BR') {
    officialFeeds.push({ name: 'CERT.br Brazil', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuY2VydC5ici9yc3MvY2VydGJyLXJzcy54bWw='), govLevel: 'federal' })
  } else if (regionCode === 'KR') {
    officialFeeds.push({ name: 'KrCERT/CC South Korea', category: 'emergency', url: b64('aHR0cHM6Ly93d3cuYm9oby5vci5rci9rci9yc3MuZG8/YmJzSWQ9QjAwMDAxMzM='), govLevel: 'federal' })
  }

  await Promise.all(
    officialFeeds.map(async (feed, fIdx) => {
      try {
        const res = await fetch(feed.url, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
          cache: 'no-store',
          signal: AbortSignal.timeout(2200),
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

  // Live GDELT 2.0 Regional News Wire
  try {
    const gdeltBase = b64('aHR0cHM6Ly9hcGkuZ2RlbHRwcm9qZWN0Lm9yZy9hcGkvdjIvZG9jL2RvYw==')
    const locClause =
      secondaryLocation && primaryLocation !== secondaryLocation
        ? `("${primaryLocation}" "${secondaryLocation}")`
        : `("${primaryLocation}")`
    const query = `${locClause} (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply)`
    const fullUrl = `${gdeltBase}?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=6&sort=datedesc&format=json`

    const res = await fetch(fullUrl, {
      headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
      cache: 'no-store',
      signal: AbortSignal.timeout(2200),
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