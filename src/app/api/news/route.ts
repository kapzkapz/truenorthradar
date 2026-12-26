import { NextResponse } from 'next/server'

function cleanHeadline(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+-\s+[^-]+$/, '')
    .trim()
    .slice(0, 145)
}

function extractSource(rawTitle: string): string {
  const match = rawTitle.replace(/<!\[CDATA\[|\]\]>/g, '').match(/\s+-\s+([^-]+)$/)
  return match ? match[1].trim() : 'Regional News Wire'
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const regionCode = (searchParams.get('regionCode') || 'CA-ON').toUpperCase()
  const regionName = searchParams.get('regionName') || 'Ontario, Canada'
  const parts = regionName.split(',').map((s) => s.trim())
  const primaryLocation = parts[0] || 'Ontario'
  const countryContext = parts[1] || ''

  const locationQuery =
    countryContext && primaryLocation !== countryContext
      ? `"${primaryLocation}" "${countryContext}"`
      : `"${primaryLocation}"`

  const topicQuery = ` (cyber OR cyberattack OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply)`
  const rssUrl = `=${encodeURIComponent(topicQuery)}&hl=en&gl=CA&ceid=CA:en`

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
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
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
        id: `gnews-${regionCode}-${idx}-${Date.now()}`,
        title,
        category,
        regionCode,
        sourceFeed,
        externalUrl: link,
        createdAt: new Date().toISOString(),
      })
    })
  } catch (err) {
    console.error('Google News RSS error:', err)
  }

  // Fallback regional RSS feeds if needed
  if (results.length === 0) {
    const fallbackMap: Record<string, { name: string; url: string }> = {
      'CA-ON': { name: 'CBC Ontario / Toronto', url: 'https://www.cbc.ca/webfeed/rss/rss-canada-toronto' },
      'CA-BC': { name: 'CBC British Columbia', url: 'https://www.cbc.ca/webfeed/rss/rss-canada-britishcolumbia' },
      'CA-QC': { name: 'CBC Quebec / Montreal', url: 'https://www.cbc.ca/webfeed/rss/rss-canada-montreal' },
      'GB': { name: 'BBC World News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    }
    const fb = fallbackMap[regionCode]
    if (fb) {
      try {
        const res = await fetch(fb.url, { cache: 'no-store' })
        const xml = await res.text()
        const items = [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 6)
        items.forEach((m, idx) => {
          const title = cleanHeadline(m[1])
          if (title) {
            results.push({
              id: `fb-${regionCode}-${idx}-${Date.now()}`,
              title,
              category: 'outage',
              regionCode,
              sourceFeed: fb.name,
              externalUrl: m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim(),
              createdAt: new Date().toISOString(),
            })
          }
        })
      } catch {}
    }
  }

  return NextResponse.json({ regionCode, regionName, items: results })
}