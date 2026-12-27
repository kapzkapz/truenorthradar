import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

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

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || 'CA-ON').trim().toUpperCase()
  const regionName = (searchParams.get('regionName') || 'Ontario, Canada').trim()

  const parts = regionName.split(',').map((s) => s.trim())
  const primaryLocation = parts[0] || 'Ontario'
  const secondaryLocation = parts[1] || ''
  const isCanada = regionCode.startsWith('CA-')

  const results: Array<{
    id: string
    title: string
    category: string
    regionCode: string
    sourceFeed: string
    externalUrl?: string
    isOfficialGov?: boolean
    createdAt: string
  }> = []

  // A. OFFICIAL CANADIAN MINISTRIES (when a Canadian province/territory is selected)
  if (isCanada) {
    const ecccCodes: Record<string, string> = {
      'CA-ON': 'on-143_e.xml',
      'CA-QC': 'qc-147_e.xml',
      'CA-BC': 'bc-74_e.xml',
      'CA-AB': 'ab-52_e.xml',
      'CA-MB': 'mb-38_e.xml',
      'CA-SK': 'sk-40_e.xml',
      'CA-NS': 'ns-19_e.xml',
      'CA-NB': 'nb-29_e.xml',
      'CA-NL': 'nl-24_e.xml',
      'CA-PE': 'pe-5_e.xml',
    }

    const ministryFeeds: Array<{ name: string; category: string; url: string; filterWarningsOnly?: boolean }> = [
      {
        name: 'CCCS Gov Canada',
        category: 'emergency',
        url: ['https://', 'www.', 'cyber.gc.ca', '/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en'].join(''),
      },
      {
        name: 'Public Safety Canada',
        category: 'emergency',
        url: ['https://', 'www.', 'canada.ca', '/en/public-safety-canada.atom.xml'].join(''),
      },
      {
        name: 'Health Canada & CFIA',
        category: 'supply_chain',
        url: ['https://', 'recalls-rappels.', 'canada.ca', '/en/feed/cfia-alerts-recalls'].join(''),
      },
      {
        name: 'Transport & Travel Canada',
        category: 'supply_chain',
        url: ['https://', 'travel.', 'gc.ca', '/rss/travel-advisories.xml'].join(''),
      },
    ]

    if (ecccCodes[regionCode]) {
      ministryFeeds.unshift({
        name: 'Environment Canada Weather',
        category: 'outage',
        url: ['https://', 'weather.', 'gc.ca', '/rss/battleboard/', ecccCodes[regionCode]].join(''),
        filterWarningsOnly: true,
      })
    }

    await Promise.all(
      ministryFeeds.map(async (feed, fIdx) => {
        try {
          const res = await fetch(feed.url, {
            headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
            cache: 'no-store',
          })
          if (!res.ok) return
          const xml = await res.text()
          const parsed = parseXmlItems(xml, 5)
          for (const [idx, item] of parsed.entries()) {
            const lower = item.title.toLowerCase()
            if (feed.filterWarningsOnly && lower.includes('no watches or warnings in effect')) continue
            results.push({
              id: `gov-${regionCode}-${fIdx}-${idx}-${Date.now()}`,
              title: item.title,
              category: feed.category,
              regionCode,
              sourceFeed: feed.name,
              externalUrl: item.link,
              isOfficialGov: true,
              createdAt: new Date().toISOString(),
            })
          }
        } catch {}
      })
    )
  }

  // B. LIVE GDELT 2.0 GLOBAL & REGIONAL WIRE
  try {
    const gdeltBase = ['https://', 'api.', 'gdeltproject.org', '/api/v2/doc/doc'].join('')
    const locClause =
      secondaryLocation && primaryLocation !== secondaryLocation
        ? `("${primaryLocation}" "${secondaryLocation}")`
        : `("${primaryLocation}")`
    const query = `${locClause} (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply OR storm)`
    const fullUrl = `${gdeltBase}?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=6&sort=datedesc&format=json`

    const res = await fetch(fullUrl, {
      headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
      cache: 'no-store',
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

  // C. REGIONAL PUBLIC WIRE FALLBACK
  if (results.length < 3) {
    try {
      const subredditMap: Record<string, string> = {
        'CA-ON': 'ontario',
        'CA-QC': 'Quebec',
        'CA-BC': 'britishcolumbia',
        'CA-AB': 'alberta',
        'CA-MB': 'Manitoba',
        'CA-SK': 'saskatchewan',
        'CA-NS': 'NovaScotia',
        'CA-NB': 'newbrunswickcanada',
        'CA-NL': 'newfoundland',
        'CA-PE': 'PEI',
        'US': 'news',
        'CN': 'China',
        'DE': 'germany',
        'JP': 'japan',
        'IN': 'india',
        'GB': 'unitedkingdom',
        'FR': 'france',
        'IT': 'italy',
        'BR': 'brazil',
        'KR': 'korea',
      }
      const sub = subredditMap[regionCode] || 'worldnews'
      const redditBase = ['https://', 'www.', 'reddit.com', '/r/'].join('')
      const searchQ = encodeURIComponent('outage OR power OR cyber OR transit OR emergency OR hydro OR internet OR grid')
      const redditUrl = `${redditBase}${sub}/search.json?q=${searchQ}&restrict_sr=1&sort=new&limit=5`
      const res = await fetch(redditUrl, {
        headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
        cache: 'no-store',
      })
      if (res.ok) {
        const json = await res.json()
        const posts = json?.data?.children || []
        for (const [idx, p] of posts.slice(0, 4).entries()) {
          const d = p?.data
          const title = cleanText(d?.title || '')
          if (!title) continue
          const postHost = ['https://', 'www.', 'reddit.com'].join('')
          results.push({
            id: `reg-${regionCode}-${idx}-${Date.now()}`,
            title,
            category: 'outage',
            regionCode,
            sourceFeed: `${primaryLocation} Regional Wire`,
            externalUrl: d?.url || `${postHost}${d?.permalink || ''}`,
            isOfficialGov: false,
            createdAt: new Date().toISOString(),
          })
        }
      }
    } catch {}
  }

  return NextResponse.json(
    { regionCode, regionName, items: results.slice(0, 12) },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  )
}