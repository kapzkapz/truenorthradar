const SITE_URL = process.env.SITE_URL || ['https://', 'truenorthradar.vercel.app'].join('')
const SECRET = process.env.INGEST_TOKEN
if (!SECRET || !SECRET.trim()) {
  console.error('Error: INGEST_TOKEN environment variable is required.')
  process.exit(1)
}

const FEEDS = [
  { name: 'CCCS Gov Canada', url: ['https://', 'www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en'].join(''), region: 'CA-ON', cat: 'emergency', lat: 45.42, lng: -75.69 },
  { name: 'CBC Toronto & Ontario', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-toronto'].join(''), region: 'CA-ON', cat: 'outage', lat: 43.65, lng: -79.38 },
  { name: 'CBC BC & Pacific', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-britishcolumbia'].join(''), region: 'CA-BC', cat: 'supply_chain', lat: 49.28, lng: -123.12 },
  { name: 'CBC Montreal & Quebec', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-montreal'].join(''), region: 'CA-QC', cat: 'outage', lat: 45.50, lng: -73.56 },
  { name: 'CTV News Canada', url: ['https://', 'www.ctvnews.ca/rss/ctvnews-ca-top-stories-public-rss-1.822009'].join(''), region: 'CA-AB', cat: 'supply_chain', lat: 51.04, lng: -114.07 },
  { name: 'Global News Canada', url: ['https://', 'globalnews.ca/feed/'].join(''), region: 'CA-MB', cat: 'outage', lat: 49.89, lng: -97.13 },
  { name: 'NPR US & National', url: ['https://', 'feeds.npr.org/1004/rss.xml'].join(''), region: 'US', cat: 'supply_chain', lat: 40.71, lng: -74.00 },
  { name: 'BBC World News', url: ['https://', 'feeds.bbci.co.uk/news/world/rss.xml'].join(''), region: 'GB', cat: 'emergency', lat: 51.50, lng: -0.12 },
  { name: 'NHK World Japan', url: ['https://', 'www3.nhk.or.jp/rss/news/cat0.xml'].join(''), region: 'JP', cat: 'outage', lat: 35.67, lng: 139.65 },
]

const TOPIC_WORDS = ['cyber', 'hack', 'ransomware', 'outage', 'blackout', 'power', 'grid', 'internet', 'telecom', 'rogers', 'bell', 'telus', 'hydro', 'supply', 'fuel', 'gas', 'food', 'emergency', 'transit', 'airport', 'port', 'hospital', 'water', 'storm', 'infrastructure', 'energy', 'railway', 'flight']

function cleanText(raw) {
  return raw.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim().slice(0, 140)
}

function mapExactRegion(lower, fallback) {
  if (lower.includes('georgia') || lower.includes('atlanta')) return { code: 'US-GA', lat: 33.749, lng: -84.388 }
  if (lower.includes('ontario') || lower.includes('toronto') || lower.includes('ottawa') || lower.includes('pickering')) return { code: 'CA-ON', lat: 43.65, lng: -79.38 }
  if (lower.includes('quebec') || lower.includes('montreal')) return { code: 'CA-QC', lat: 45.50, lng: -73.56 }
  if (lower.includes('british columbia') || lower.includes('vancouver')) return { code: 'CA-BC', lat: 49.28, lng: -123.12 }
  if (lower.includes('alberta') || lower.includes('calgary') || lower.includes('edmonton')) return { code: 'CA-AB', lat: 51.04, lng: -114.07 }
  if (lower.includes('manitoba') || lower.includes('winnipeg')) return { code: 'CA-MB', lat: 49.89, lng: -97.13 }
  if (lower.includes('nova scotia') || lower.includes('halifax')) return { code: 'CA-NS', lat: 44.64, lng: -63.57 }
  if (lower.includes('germany') || lower.includes('berlin')) return { code: 'DE', lat: 52.52, lng: 13.40 }
  if (lower.includes('japan') || lower.includes('tokyo')) return { code: 'JP', lat: 35.67, lng: 139.65 }
  if (lower.includes('uk') || lower.includes('britain') || lower.includes('london')) return { code: 'GB', lat: 51.50, lng: -0.12 }
  return fallback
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
        const loc = mapExactRegion(lower, { code: feed.region, lat: feed.lat, lng: feed.lng })
        incidents.push({
          title,
          category: feed.cat,
          regionCode: loc.code,
          sourceFeed: feed.name,
          sourceLat: loc.lat,
          sourceLng: loc.lng,
          targetLat: loc.lat,
          targetLng: loc.lng,
          externalUrl: m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim(),
        })
        count++
      }
    } catch (e) { console.log(feed.name, 'skip:', e.message) }
  }

  // GDELT Worldwide & Georgia-specific queries so every selected region has real regional coverage
  const gdeltQueries = [
    { q: '(cyberattack OR "power outage" OR transit OR airport) (Ontario OR Toronto)', code: 'CA-ON', lat: 43.65, lng: -79.38 },
    { q: '(cyberattack OR "power outage" OR transit OR airport) (Georgia OR Atlanta)', code: 'US-GA', lat: 33.749, lng: -84.388 },
    { q: '(cyberattack OR ransomware OR "power outage") (Germany OR Berlin)', code: 'DE', lat: 52.52, lng: 13.40 },
    { q: '(cyberattack OR ransomware OR "power outage") (Japan OR Tokyo)', code: 'JP', lat: 35.67, lng: 139.65 },
  ]
  const gdeltBase = ['https://', 'api.gdeltproject.org/api/v2/doc/doc'].join('')
  for (const g of gdeltQueries) {
    try {
      const res = await fetch(`${gdeltBase}?query=${encodeURIComponent(g.q)}&mode=artlist&maxrecords=3&format=json`)
      const json = await res.json()
      for (const art of (json?.articles || []).slice(0, 2)) {
        const title = cleanText(art.title || '')
        if (!title) continue
        incidents.push({
          title,
          category: 'supply_chain',
          regionCode: g.code,
          sourceFeed: 'GDELT Global Wire',
          sourceLat: g.lat,
          sourceLng: g.lng,
          targetLat: g.lat,
          targetLng: g.lng,
          externalUrl: art.url,
        })
      }
    } catch (e) { console.log('GDELT skip:', e.message) }
  }

  const resp = await fetch(`${SITE_URL}/api/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SECRET}` },
    body: JSON.stringify({ incidents }),
  })
  console.log('Ingest response:', await resp.text())
}

run()