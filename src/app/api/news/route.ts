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

  const officialFeeds: Array<{ name: string; category: string; url: string; filterWarningsOnly?: boolean }> = []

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
    if (ecccCodes[regionCode]) {
      officialFeeds.push({
        name: 'Environment Canada Weather',
        category: 'outage',
        url: ['https://', 'weather.', 'gc.ca', '/rss/battleboard/', ecccCodes[regionCode]].join(''),
        filterWarningsOnly: true,
      })
    }
    officialFeeds.push(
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
      }
    )
  } else if (regionCode === 'US') {
    officialFeeds.push(
      {
        name: 'CISA U.S. Gov Cyber',
        category: 'emergency',
        url: ['https://', 'www.', 'cisa.gov', '/cybersecurity-advisories/all.xml'].join(''),
      },
      {
        name: 'U.S. State Dept Advisories',
        category: 'supply_chain',
        url: ['https://', 'travel.', 'state.gov', '/_res/rss/TAsTWs.xml'].join(''),
      }
    )
  } else if (regionCode === 'GB') {
    officialFeeds.push(
      {
        name: 'NCSC U.K. Gov Cyber',
        category: 'emergency',
        url: ['https://', 'www.', 'ncsc.gov.uk', '/api/1/services/v1/report-rss-feed.xml'].join(''),
      },
      {
        name: 'GOV.UK Emergency & Travel',
        category: 'supply_chain',
        url: ['https://', 'www.', 'gov.uk', '/foreign-travel-advice.atom'].join(''),
      }
    )
  } else if (regionCode === 'DE') {
    officialFeeds.push({
      name: 'BSI Germany Federal Cyber',
      category: 'emergency',
      url: ['https://', 'www.', 'bsi.bund.de', '/SiteGlobals/Functions/RSSFeed/RSSNewsfeed/RSSNewsfeed_WID.xml'].join(''),
    })
  } else if (regionCode === 'JP') {
    officialFeeds.push({
      name: 'JPCERT/CC Japan Cyber',
      category: 'emergency',
      url: ['https://', 'www.', 'jpcert.or.jp', '/english/rss/jpcert-en.rdf'].join(''),
    })
  } else if (regionCode === 'IN') {
    officialFeeds.push({
      name: 'PIB Gov of India Official',
      category: 'emergency',
      url: ['https://', 'pib.', 'gov.in', '/RssMain.aspx?ModId=6&Lang=1&Regid=3'].join(''),
    })
  } else if (regionCode === 'FR') {
    officialFeeds.push({
      name: 'CERT-FR Gov France',
      category: 'emergency',
      url: ['https://', 'www.', 'cert.ssi.gouv.fr', '/feed/'].join(''),
    })
  } else if (regionCode === 'IT') {
    officialFeeds.push({
      name: 'CSIRT Italia Gov',
      category: 'emergency',
      url: ['https://', 'www.', 'csirt.gov.it', '/data/rss/feed.xml'].join(''),
    })
  } else if (regionCode === 'BR') {
    officialFeeds.push({
      name: 'CERT.br Brazil',
      category: 'emergency',
      url: ['https://', 'www.', 'cert.br', '/rss/certbr-rss.xml'].join(''),
    })
  } else if (regionCode === 'KR') {
    officialFeeds.push({
      name: 'KrCERT/CC South Korea',
      category: 'emergency',
      url: ['https://', 'www.', 'boho.or.kr', '/kr/rss.do?bbsId=B0000133'].join(''),
    })
  }

  await Promise.all(
    officialFeeds.map(async (feed, fIdx) => {
      try {
        const res = await fetch(feed.url, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
          cache: 'no-store',
          signal: AbortSignal.timeout(4500),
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

  // Live GDELT 2.0 Regional News Wire (for supplemental context alongside official agency alerts)
  try {
    const gdeltBase = ['https://', 'api.', 'gdeltproject.org', '/api/v2/doc/doc'].join('')
    const locClause =
      secondaryLocation && primaryLocation !== secondaryLocation
        ? `("${primaryLocation}" "${secondaryLocation}")`
        : `("${primaryLocation}")`
    const query = `${locClause} (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply)`
    const fullUrl = `${gdeltBase}?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=6&sort=datedesc&format=json`

    const res = await fetch(fullUrl, {
      headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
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

  return NextResponse.json(
    { regionCode, regionName, items: results.slice(0, 12) },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  )
}