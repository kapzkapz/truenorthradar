import { NextResponse } from 'next/server'

const GDELT_DOC_URL = ['https://', 'api.gdeltproject.org/api/v2/doc/doc'].join('')
const CBC_TORONTO_URL = ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-toronto'].join('')
const CBC_BC_URL = ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-britishcolumbia'].join('')
const CBC_QC_URL = ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-montreal'].join('')
const BBC_WORLD_URL = ['https://', 'feeds.bbci.co.uk/news/world/rss.xml'].join('')

function cleanHeadline(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
    .slice(0, 150)
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || 'CA-ON').toUpperCase()
  const regionName = searchParams.get('regionName') || 'Ontario, Canada'
  const locationTerm = regionName.split(',')[0].trim()

  const results: Array<{
    id: string
    title: string
    category: string
    regionCode: string
    sourceFeed: string
    externalUrl?: string
    createdAt: string
  }> = []

  // 1. Pull regional RSS where applicable
  const rssMap: Record<string, { name: string; url: string }> = {
    'CA-ON': { name: 'CBC Ontario / Toronto', url: CBC_TORONTO_URL },
    'CA-BC': { name: 'CBC British Columbia', url: CBC_BC_URL },
    'CA-QC': { name: 'CBC Quebec / Montreal', url: CBC_QC_URL },
    'GB': { name: 'BBC World UK', url: BBC_WORLD_URL },
  }

  if (rssMap[regionCode]) {
    try {
      const res = await fetch(rssMap[regionCode].url, {
        headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
        next: { revalidate: 300 },
      })
      const xml = await res.text()
      const items = [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 8)
      items.forEach((m, idx) => {
        const title = cleanHeadline(m[1])
        if (title) {
          results.push({
            id: `rss-${regionCode}-${idx}-${Date.now()}`,
            title,
            category: 'outage',
            regionCode,
            sourceFeed: rssMap[regionCode].name,
            externalUrl: m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim(),
            createdAt: new Date().toISOString(),
          })
        }
      })
    } catch {}
  }

  // 2. Query GDELT Live Global Wire specifically for the selected region/province/country
  try {
    const query = `("${locationTerm}") (cyber OR outage OR power OR grid OR telecom OR transit OR emergency OR infrastructure OR supply)`
    const url = `${GDELT_DOC_URL}?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=8&format=json`
    const res = await fetch(url, { next: { revalidate: 300 } })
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

  return NextResponse.json({ regionCode, items: results.slice(0, 10) })
}