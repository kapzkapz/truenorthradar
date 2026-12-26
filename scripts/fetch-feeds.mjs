const SITE_URL = process.env.SITE_URL || 'https://vercel.app'
const SECRET = process.env.PAYLOAD_SECRET || 'local-dev-secret-key'

const BASELINE_REGIONS = [
  { regionCode: 'CA-ON', name: 'Ontario, Canada', regionGroup: 'Canada', lat: 43.6532, lng: -79.3832, threatScore: 42, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Ontario municipal, transit, and financial infrastructure.' },
  { regionCode: 'CA-BC', name: 'British Columbia, Canada', regionGroup: 'Canada', lat: 49.2827, lng: -123.1207, threatScore: 35, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Pacific port logistics and provincial grids operating normally.' },
  { regionCode: 'CA-QC', name: 'Quebec, Canada', regionGroup: 'Canada', lat: 45.5017, lng: -73.5673, threatScore: 38, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Hydro-Quebec and Montreal telecom networks within normal baseline.' },
  { regionCode: 'CA-AB', name: 'Alberta, Canada', regionGroup: 'Canada', lat: 51.0447, lng: -114.0719, threatScore: 25, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Energy sector and provincial utilities operating normally.' },
  { regionCode: 'CA-MB', name: 'Manitoba, Canada', regionGroup: 'Canada', lat: 49.8951, lng: -97.1384, threatScore: 20, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Central rail and grid telemetry normal.' },
  { regionCode: 'CA-NS', name: 'Nova Scotia, Canada', regionGroup: 'Canada', lat: 44.6488, lng: -63.5752, threatScore: 24, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Atlantic subsea cable landing points and port operations normal.' },
  { regionCode: 'US', name: 'United States', regionGroup: 'North America', lat: 40.7128, lng: -74.006, threatScore: 52, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'CISA monitoring active botnet and ransomware campaigns.' },
  { regionCode: 'GB', name: 'United Kingdom', regionGroup: 'Europe', lat: 51.5074, lng: -0.1278, threatScore: 44, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'NCSC UK baseline cyber threat monitoring active.' },
  { regionCode: 'DE', name: 'Germany', regionGroup: 'Europe', lat: 52.52, lng: 13.405, threatScore: 46, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Central European industrial and logistics networks monitored.' },
  { regionCode: 'JP', name: 'Japan', regionGroup: 'Asia-Pacific', lat: 35.6762, lng: 139.6503, threatScore: 31, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Asia-Pacific edge networks stable.' }
]

async function run() {
  const incidents = []

  // 1. Fetch Canadian Centre for Cyber Security (CCCS) Alerts RSS
  try {
    const res = await fetch('https://cyber.gc.ca')
    const xml = await res.text()
    const items = [...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>[\s\S]*?<link>(.*?)<\/link>/g)].slice(0, 4)
    for (const m of items) {
      incidents.push({
        title: `[CCCS Canada] ${m[1].trim()}`,
        category: 'advisory' === 'advisory' ? 'emergency' : 'ddos',
        regionCode: 'CA-ON',
        sourceFeed: 'CCCS Gov Canada',
        sourceLat: 55.75,
        sourceLng: 37.61,
        targetLat: 45.4215,
        targetLng: -75.6972,
        externalUrl: m[2].trim()
      })
    }
  } catch (e) {
    console.log('CCCS skip:', e.message)
  }

  // 2. Fetch Georgia Tech IODA Global & Canadian Internet/Power Outage Alerts
  try {
    const now = Math.floor(Date.now() / 1000)
    const from = now - 3600
    const res = await fetch(`https://gatech.edu{from}&until=${now}&limit=6`)
    const json = await res.json()
    const alerts = json?.data || []
    for (const a of alerts.slice(0, 5)) {
      const entityName = a?.entity?.name || 'Global Network'
      const code = a?.entity?.code || 'GLOBAL'
      incidents.push({
        title: `Internet / Power Connectivity Drop: ${entityName} (${a.datasource || 'IODA'})`,
        category: 'outage',
        regionCode: code.startsWith('CA') ? code : code.slice(0, 2),
        sourceFeed: 'Georgia Tech IODA',
        targetLat: code.startsWith('CA') ? 43.6532 : 40.7128,
        targetLng: code.startsWith('CA') ? -79.3832 : -74.006
      })
    }
  } catch (e) {
    console.log('IODA skip:', e.message)
  }

  // 3. Fetch GDELT Live News for Cyberattacks Affecting Food, Fuel, Power & Emergencies
  try {
    const q = encodeURIComponent('(cyberattack OR ransomware) ("power outage" OR "food supply" OR "fuel shortage" OR "state of emergency")')
    const res = await fetch(`https://gdeltproject.org{q}&mode=artlist&maxrecords=5&format=json`)
    const json = await res.json()
    for (const art of (json?.articles || []).slice(0, 4)) {
      incidents.push({
        title: art.title.slice(0, 140),
        category: 'supply_chain',
        regionCode: art.sourcecountry === 'Canada' ? 'CA-ON' : 'US',
        sourceFeed: 'GDELT Global Wire',
        sourceLat: 39.9,
        sourceLng: 116.4,
        targetLat: art.sourcecountry === 'Canada' ? 43.6532 : 40.7128,
        targetLng: art.sourcecountry === 'Canada' ? -79.3832 : -74.006,
        externalUrl: art.url
      })
    }
  } catch (e) {
    console.log('GDELT skip:', e.message)
  }

  const resp = await fetch(`${SITE_URL}/api/ingest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SECRET}`
    },
    body: JSON.stringify({ regions: BASELINE_REGIONS, incidents })
  })
  console.log('Ingest response:', await resp.text())
}

run()