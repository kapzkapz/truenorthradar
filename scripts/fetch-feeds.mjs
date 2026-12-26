const SITE_URL = process.env.SITE_URL || ['https://', 'truenorthradar.vercel.app'].join('')
const SECRET = process.env.PAYLOAD_SECRET || 'local-dev-secret-key'

const FEEDS = [
  { name: 'CCCS Gov Canada', url: ['https://', 'www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en'].join(''), region: 'CA-ON', cat: 'emergency' },
  { name: 'CBC Toronto / GTA', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-canada-toronto'].join(''), region: 'CA-ON', cat: 'outage' },
  { name: 'CBC News Canada', url: ['https://', 'www.cbc.ca/webfeed/rss/rss-topstories'].join(''), region: 'CA-ON', cat: 'supply_chain' },
  { name: 'CTV News Canada', url: ['https://', 'www.ctvnews.ca/rss/ctvnews-ca-top-stories-public-rss-1.822009'].join(''), region: 'CA-ON', cat: 'supply_chain' },
  { name: 'Global News', url: ['https://', 'globalnews.ca/feed/'].join(''), region: 'CA-ON', cat: 'outage' },
  { name: 'BBC News World', url: ['https://', 'feeds.bbci.co.uk/news/world/rss.xml'].join(''), region: 'GB', cat: 'emergency' }
]

const IODA_URL = ['https://', 'api.ioda.inetintel.cc.gatech.edu/v2/outages/alerts'].join('')
const TOPIC_FILTER = /cyber|hack|ransomware|outage|blackout|power|grid|internet|telecom|rogers|bell|telus|hydro|supply|fuel|food|emergency|transit|port|airport|water|boil|breach|network|service|disruption|storm|freeze/i

function toPlainEnglish(rawTitle) {
  return rawTitle
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\(bgp\)/gi, '(Internet Routing Disruption)')
    .replace(/\(ping-slash24\)/gi, '(Local Network Outage)')
    .replace(/AS\d+\s*/g, '')
    .trim()
}

async function run() {
  const incidents = []

  for (const feed of FEEDS) {
    try {
      const res = await fetch(feed.url, { headers: { 'User-Agent': 'TrueNorthRadar/1.0' } })
      const xml = await res.text()
      const items = [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 12)
      let added = 0
      for (const m of items) {
        const cleanTitle = toPlainEnglish(m[1])
        const cleanLink = m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim()
        if (!TOPIC_FILTER.test(cleanTitle) && feed.name !== 'CCCS Gov Canada') continue
        incidents.push({
          title: cleanTitle.slice(0, 140),
          category: feed.cat,
          regionCode: feed.region,
          sourceFeed: feed.name,
          sourceLat: feed.region === 'GB' ? 51.5 : 45.42,
          sourceLng: feed.region === 'GB' ? -0.12 : -75.69,
          targetLat: 43.6532,
          targetLng: -79.3832,
          externalUrl: cleanLink
        })
        added++
        if (added >= 3) break
      }
    } catch (e) {
      console.log(feed.name, 'skip:', e.message)
    }
  }

  try {
    const now = Math.floor(Date.now() / 1000)
    const from = now - 3600
    const res = await fetch(`${IODA_URL}?from=${from}&until=${now}&limit=4`)
    const json = await res.json()
    for (const a of (json?.data || []).slice(0, 3)) {
      const entityName = a?.entity?.name || 'Regional ISP'
      const code = a?.entity?.code || 'GLOBAL'
      const isCA = code.startsWith('CA')
      incidents.push({
        title: toPlainEnglish(`Internet Connectivity Drop Detected: ${entityName}`),
        category: 'outage',
        regionCode: isCA ? code : 'US',
        sourceFeed: 'Georgia Tech IODA',
        sourceLat: 33.749,
        sourceLng: -84.388,
        targetLat: isCA ? 43.6532 : 40.7128,
        targetLng: isCA ? -79.3832 : -74.006
      })
    }
  } catch (e) {
    console.log('IODA skip:', e.message)
  }

  const resp = await fetch(`${SITE_URL}/api/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SECRET}` },
    body: JSON.stringify({ incidents })
  })
  console.log('Ingest response:', await resp.text())
}

run()