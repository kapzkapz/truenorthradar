const SITE_URL = process.env.SITE_URL || ['https://', 'truenorthradar.vercel.app'].join('')
const SECRET = process.env.PAYLOAD_SECRET || 'local-dev-secret-key'

const FEEDS = [
  { name: 'CCCS Gov Canada', url: ['https://', 'www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en'].join(''), region: 'CA-ON', cat: 'emergency' },
  { name: 'CBC Toronto & Ontario', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-toronto'].join(''), region: 'CA-ON', cat: 'outage' },
  { name: 'CBC BC & Pacific', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-britishcolumbia'].join(''), region: 'CA-BC', cat: 'supply_chain' },
  { name: 'CBC Montreal & Quebec', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-montreal'].join(''), region: 'CA-QC', cat: 'outage' },
  { name: 'CTV News Canada', url: ['https://', 'www.ctvnews.ca/rss/ctvnews-ca-top-stories-public-rss-1.822009'].join(''), region: 'CA-AB', cat: 'supply_chain' },
  { name: 'Global News Canada', url: ['https://', 'globalnews.ca/feed/'].join(''), region: 'CA-ON', cat: 'outage' },
  { name: 'BBC World News', url: ['https://', 'feeds.bbci.co.uk/news/world/rss.xml'].join(''), region: 'GB', cat: 'emergency' },
  { name: 'NPR World & US', url: ['https://', 'feeds.npr.org/1004/rss.xml'].join(''), region: 'US', cat: 'supply_chain' },
]

const TOPIC_WORDS = ['cyber', 'hack', 'ransomware', 'outage', 'blackout', 'power', 'grid', 'internet', 'telecom', 'rogers', 'bell', 'telus', 'hydro', 'supply', 'fuel', 'gas', 'food', 'emergency', 'transit', 'airport', 'port', 'hospital', 'water', 'storm', 'infrastructure']

function cleanText(raw) {
  return raw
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
      const items = [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 15)
      let count = 0
      for (const m of items) {
        if (count >= 3) break
        const title = cleanText(m[1])
        const lower = title.toLowerCase()
        if (!TOPIC_WORDS.some((w) => lower.includes(w))) continue

        let region = feed.region
        if (lower.includes('germany') || lower.includes('berlin') || lower.includes('europe')) region = 'DE'
        else if (lower.includes('japan') || lower.includes('tokyo') || lower.includes('asia')) region = 'JP'
        else if (lower.includes('alberta') || lower.includes('calgary') || lower.includes('edmonton')) region = 'CA-AB'
        else if (lower.includes('vancouver') || lower.includes('british columbia')) region = 'CA-BC'
        else if (lower.includes('montreal') || lower.includes('quebec')) region = 'CA-QC'

        incidents.push({
          title,
          category: feed.cat,
          regionCode: region,
          sourceFeed: feed.name,
          sourceLat: region === 'GB' ? 51.5 : region === 'DE' ? 52.52 : region === 'JP' ? 35.67 : 40.71,
          sourceLng: region === 'GB' ? -0.12 : region === 'DE' ? 13.4 : region === 'JP' ? 139.65 : -74.0,
          targetLat: 43.6532,
          targetLng: -79.3832,
          externalUrl: m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim(),
        })
        count++
      }
    } catch (e) {
      console.log(feed.name, 'skip:', e.message)
    }
  }

  // Cap Georgia Tech IODA to 2 major alerts so it never floods global news
  try {
    const now = Math.floor(Date.now() / 1000)
    const iodaUrl = ['https://', 'api.ioda.inetintel.cc.gatech.edu/v2/outages/alerts'].join('')
    const res = await fetch(`${iodaUrl}?from=${now - 3600}&until=${now}&limit=3`)
    const json = await res.json()
    for (const a of (json?.data || []).slice(0, 2)) {
      const entityName = a?.entity?.name || 'Regional Network'
      const code = a?.entity?.code || 'GLOBAL'
      incidents.push({
        title: `Network Connectivity Alert: ${entityName}`,
        category: 'outage',
        regionCode: code.startsWith('CA') ? code : code.slice(0, 2),
        sourceFeed: 'Georgia Tech IODA',
        sourceLat: 33.749,
        sourceLng: -84.388,
        targetLat: 43.6532,
        targetLng: -79.3832,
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