import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

function cleanText(raw: string): string {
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
  const regionCode = (searchParams.get('regionCode') || '').trim().toUpperCase()
  const regionName = (searchParams.get('regionName') || '').trim()

  if (!regionCode || !regionName) {
    return NextResponse.json({ regionCode: '', regionName: '', items: [] })
  }

  const parts = regionName.split(',').map((s) => s.trim())
  const primaryLocation = parts[0]
  const secondaryLocation = parts[1] || ''

  const results: Array<{
    id: string
    title: string
    category: string
    regionCode: string
    sourceFeed: string
    externalUrl?: string
    createdAt: string
  }> = []

  // 1. Live GDELT 2.0 Query scoped strictly to the selected region name
  try {
    const gdeltBase = ['https://', 'api.', 'gdeltproject.org', '/api/v2/doc/doc'].join('')
    const locClause =
      secondaryLocation && primaryLocation !== secondaryLocation
        ? `("${primaryLocation}" "${secondaryLocation}")`
        : `("${primaryLocation}")`
    const query = `${locClause} (cyber OR outage OR power OR grid OR internet OR telecom OR transit OR emergency OR infrastructure OR supply OR weather)`
    const fullUrl = `${gdeltBase}?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=8&sort=datedesc&format=json`

    const res = await fetch(fullUrl, {
      headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
      cache: 'no-store',
    })
    if (res.ok) {
      const json = await res.json()
      for (const [idx, art] of (json?.articles || []).slice(0, 6).entries()) {
        const title = cleanText(art.title || '')
        if (!title) continue
        results.push({
          id: `gdelt-${regionCode}-${idx}-${Date.now()}`,
          title,
          category: 'supply_chain',
          regionCode,
          sourceFeed: art.domain || `${primaryLocation} Wire`,
          externalUrl: art.url,
          createdAt: new Date().toISOString(),
        })
      }
    }
  } catch {}

  // 2. Regional Public Wire fallback strictly keyed by selected regionCode
  if (results.length < 2) {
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
        'US-GA': 'Georgia',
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
      const sub = subredditMap[regionCode]
      if (sub) {
        const redditBase = ['https://', 'www.', 'reddit.com', '/r/'].join('')
        const searchQ = encodeURIComponent('outage OR power OR cyber OR transit OR emergency OR hydro OR internet')
        const redditUrl = `${redditBase}${sub}/search.json?q=${searchQ}&restrict_sr=1&sort=new&limit=6`
        const res = await fetch(redditUrl, {
          headers: { 'User-Agent': 'TrueNorthRadar/1.0' },
          cache: 'no-store',
        })
        if (res.ok) {
          const json = await res.json()
          const posts = json?.data?.children || []
          for (const [idx, p] of posts.slice(0, 5).entries()) {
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
              createdAt: new Date().toISOString(),
            })
          }
        }
      }
    } catch {}
  }

  return NextResponse.json(
    { regionCode, regionName, items: results.slice(0, 8) },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  )
}