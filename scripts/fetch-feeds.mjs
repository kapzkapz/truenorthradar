const SITE_URL = process.env.SITE_URL || ['https://', 'truenorthradar.vercel.app'].join('')
const SECRET = process.env.PAYLOAD_SECRET || 'local-dev-secret-key'

const FEEDS = [
  { name: 'CCCS Gov Canada', url: ['https://', 'www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en'].join(''), region: 'CA-ON', cat: 'emergency' },
  { name: 'CBC News Top Stories', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-topstories'].join(''), region: 'CA-ON', cat: 'supply_chain' },
  { name: 'CBC Toronto / GTA', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-toronto'].join(''), region: 'CA-ON', cat: 'outage' },
  { name: 'CTV News Canada', url: ['https://', 'www.ctvnews.ca/rss/ctvnews-ca-top-stories-public-rss-1.822009'].join(''), region: 'CA-ON', cat: 'supply_chain' },
  { name: 'Global News Canada', url: ['https://', 'globalnews.ca/feed/'].join(''), region: 'CA-ON', cat: 'outage' },
  { name: 'BBC World News', url: ['https://', 'feeds.bbci.co.uk/news/world/rss.xml'].join(''), region: 'GB', cat: 'emergency' },
]

const TOPIC_WORDS = ['cyber', 'hack', 'ransomware', 'outage', 'blackout', 'power', 'grid', 'internet', 'telecom', 'rogers', 'bell', 'telus', 'hydro', 'supply', 'fuel', 'gas', 'food', 'emergency', 'transit', 'airport', 'port', 'hospital', 'water']

function simplifyTitle(title) {
  return title
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
    .slice(0, 140)
}

async function run() {
  const incidents = []

  for (const feed of FEEDS) {
    try {
      const res = await fetch(feed.url, { headers: { 'User-Agent': 'TrueNorthRadar/1.0' } })
      const xml = await res.text()
      const matches = [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 12)
      let added = 0
      for (const m of matches) {
        if (added >= 3) break
        const cleanTitle = simplifyTitle(m[1])
        const lower = cleanTitle.toLowerCase()
        if (!TOPIC_WORDS.some((w) => lower.includes(w))) continue
        incidents.push({
          title: cleanTitle,
          category: feed.cat,
          regionCode: feed.region,
          sourceFeed: feed.name,
          sourceLat: feed.region === 'GB' ? 51.5 : 45.42,
          sourceLng: feed.region === 'GB' ? -0.12 : -75.69,
          targetLat: 43.6532,
          targetLng: -79.3832,
          externalUrl: m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim(),
        })
        added++
      }
    } catch (e) {
      console.log(feed.name, 'skip:', e.message)
    }
  }

  try {
    const now = Math.floor(Date.now() / 1000)
    const from = now - 3600
    const iodaUrl = ['https://', 'api.ioda.inetintel.cc.gatech.edu/v2/outages/alerts'].join('')
    const res = await fetch(`${iodaUrl}?from=${from}&until=${now}&limit=5`)
    const json = await res.json()
    for (const a of (json?.data || []).slice(0, 4)) {
      const entityName = a?.entity?.name || 'Regional Network'
      const code = a?.entity?.code || 'GLOBAL'
      const isCA = code.startsWith('CA')
      incidents.push({
        title: `Internet or Power Slowdown: ${entityName}`,
        category: 'outage',
        regionCode: isCA ? code : code.slice(0, 2),
        sourceFeed: 'Georgia Tech IODA',
        sourceLat: 33.749,
        sourceLng: -84.388,
        targetLat: isCA ? 43.6532 : 51.5074,
        targetLng: isCA ? -79.3832 : -0.1278,
      })
    }
  } catch (e) {
    console.log('IODA skip:', e.message)
  }

  const resp = await fetch(`${SITE_URL}/api/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SECRET}` },
    body: JSON.stringify({ incidents }),
  })
  console.log('Ingest response:', await resp.text())
}

run()