import { NextResponse } from 'next/server'

const GNEWS_RSS_BASE = ['https://', 'google.com'].join('')

function cleanHeadline(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+-\s+[^-]+$/, '')
    .trim()
    .slice(0, 150)
}

function extractSource(rawTitle: string): string {
  const match = rawTitle.replace(/<!\[CDATA\[|\]\]>/g, '').match(/\s+-\s+([^-]+)$/)
  return match ? match[1].trim() : 'Verified News Wire'
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || 'CA-ON').toUpperCase()
  const regionName = searchParams.get('regionName') || 'Ontario, Canada'
  const parts = regionName.split(',').map((s) => s.trim())
  const primaryLocation = parts[0] || 'Ontario'
  const countryContext = parts[1] || ''

  const locationQuery = countryContext && primaryLocation !== countryContext
    ? `"${primaryLocation}" "${countryContext}"`
    : `"${primaryLocation}"`

  const topicQuery = `${locationQuery} (cyber OR cyberattack OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply)`
  const rssUrl = `${GNEWS_RSS_BASE}?q=${encodeURIComponent(topicQuery)}&hl=en&gl=CA&ceid=CA:en`

  const results: Array<{
    id: string
    title: string
    category: string
    regionCode: string
    sourceFeed: string
    externalUrl?: string
    createdAt: string
  }> = []

  try {
    const res = await fetch(rssUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TrueNorthRadar/1.0)' },
      cache: 'no-store',
    })
    const xml = await res.text()
    const items = [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 10)

    items.forEach((m, idx) => {
      const rawTitle = m[1]
      const title = cleanHeadline(rawTitle)
      const sourceFeed = extractSource(rawTitle)
      const link = m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim()
      if (!title) return

      const lower = title.toLowerCase()
      let category = 'supply_chain'
      if (lower.includes('cyber') || lower.includes('hack') || lower.includes('ransomware')) category = 'ddos'
      else if (lower.includes('outage') || lower.includes('power') || lower.includes('internet') || lower.includes('grid')) category = 'outage'
      else if (lower.includes('emergency') || lower.includes('alert') || lower.includes('warning')) category = 'emergency'

      results.push({
        id: `news-${regionCode}-${idx}-${Date.now()}`,
        title,
        category,
        regionCode,
        sourceFeed,
        externalUrl: link,
        createdAt: new Date().toISOString(),
      })
    })
  } catch (err) {
    console.error('Regional news fetch error:', err)
  }

  return NextResponse.json({ regionCode, regionName, items: results })
}