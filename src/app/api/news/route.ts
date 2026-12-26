import { NextResponse } from 'next/server'

function cleanHeadline(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
    .slice(0, 145)
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || 'CA-ON').toUpperCase()
  const regionName = searchParams.get('regionName') || 'Ontario, Canada'
  const primaryLocation = regionName.split(',')[0].trim() || 'Ontario'

  const results: Array<{
    id: string
    title: string
    category: string
    regionCode: string
    sourceFeed: string
    externalUrl?: string
    createdAt: string
  }> = []

  const regionalRss: Record<string, { name: string; url: string }> = {
    'CA-ON': { name: 'CBC Ontario / Toronto', url: 'https://www.cbc.ca/webfeed/rss/rss-canada-toronto' },
    'CA-BC': { name: 'CBC British Columbia', url: 'https://www.cbc.ca/webfeed/rss/rss-canada-britishcolumbia' },
    'CA-QC': { name: 'CBC Quebec / Montreal', url: 'https://www.cbc.ca/webfeed/rss/rss-canada-montreal' },
    'CA-AB': { name: 'CTV News Canada', url: 'https://www.ctvnews.ca/rss/ctvnews-ca-top-stories-public-rss-1.822009' },
    'US': { name: 'NPR US & World', url: 'https://feeds.npr.org/1004/rss.xml' },
    'GB': { name: 'BBC World News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    'DE': { name: 'DW Europe / Germany', url: 'https://dw.com' },
    'JP': { name: 'NHK World Japan', url: 'https://www3.nhk.or.jp/rss/news/cat0.xml' },
  }

  // 1. Pull direct regional RSS feed if available for this region
  const feed = regionalRss[regionCode]
  if (feed) {
    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
        cache: 'no-store',
      })
      const xml = await res.text()
      const items = [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 8)
      items.forEach((m, idx) => {
        const title = cleanHeadline(m[1])
        const link = m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim()
        if (!title) return
        results.push({
          id: `rss-${regionCode}-${idx}-${Date.now()}`,
          title,
          category: 'outage',
          regionCode,
          sourceFeed: feed.name,
          externalUrl: link,
          createdAt: new Date().toISOString(),
        })
      })
    } catch {}
  }

  // 2. Always query GDELT Global Wire specifically for the selected location (works for US-GA Georgia, CA-MB, AU, etc.)
  try {
    const query = `("${primaryLocation}") (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply OR storm)`
    const url = `=${encodeURIComponent(query)}&mode=artlist&maxrecords=8&format=json`
    const res = await fetch(url, { cache: 'no-store' })
    const json = await res.json()
    for (const [idx, art] of (json?.articles || []).slice(0, 6).entries()) {
      const title = cleanHeadline(art.title || '')
      if (!title) continue
      results.push({
        id: `gdelt-${regionCode}-${idx}-${Date.now()}`,
        title,
        category: 'supply_chain',
        regionCode,
        sourceFeed: art.domain || 'Global News Wire',
        externalUrl: art.url,
        createdAt: new Date().toISOString(),
      })
    }
  } catch {}

  return NextResponse.json({ regionCode, regionName, items: results.slice(0, 10) })
}