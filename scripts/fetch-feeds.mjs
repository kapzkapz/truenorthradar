const SITE_URL = process.env.SITE_URL || ['https://', 'truenorthradar.vercel.app'].join('')
const SECRET = process.env.PAYLOAD_SECRET || 'local-dev-secret-key'

const CCCS_URL = ['https://', 'www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en'].join('')
const IODA_URL = ['https://', 'api.ioda.inetintel.cc.gatech.edu/v2/outages/alerts'].join('')
const URLHAUS_URL = ['https://', 'urlhaus-api.abuse.ch/v1/urls/recent/limit/5/'].join('')
const GDELT_URL = ['https://', 'api.gdeltproject.org/api/v2/doc/doc'].join('')

const BASELINE_REGIONS = [
  { regionCode: 'CA-ON', name: 'Ontario, Canada', regionGroup: 'Canada', lat: 43.6532, lng: -79.3832, threatScore: 42, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Monitoring Ontario municipal, transit, and financial infrastructure.' },
  { regionCode: 'CA-QC', name: 'Quebec, Canada', regionGroup: 'Canada', lat: 45.5017, lng: -73.5673, threatScore: 38, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Hydro-Quebec and Montreal telecom networks within normal baseline.' },
  { regionCode: 'CA-BC', name: 'British Columbia, Canada', regionGroup: 'Canada', lat: 49.2827, lng: -123.1207, threatScore: 35, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Pacific port logistics and provincial grids operating normally.' },
  { regionCode: 'CA-AB', name: 'Alberta, Canada', regionGroup: 'Canada', lat: 51.0447, lng: -114.0719, threatScore: 25, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Energy sector and provincial utilities operating normally.' },
  { regionCode: 'CA-MB', name: 'Manitoba, Canada', regionGroup: 'Canada', lat: 49.8951, lng: -97.1384, threatScore: 20, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Central rail and grid telemetry normal.' },
  { regionCode: 'CA-SK', name: 'Saskatchewan, Canada', regionGroup: 'Canada', lat: 50.4452, lng: -104.6189, threatScore: 19, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Prairie grain, potash logistics, and SaskPower grids normal.' },
  { regionCode: 'CA-NS', name: 'Nova Scotia, Canada', regionGroup: 'Canada', lat: 44.6488, lng: -63.5752, threatScore: 24, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Atlantic subsea cable landing points and port operations normal.' },
  { regionCode: 'CA-NB', name: 'New Brunswick, Canada', regionGroup: 'Canada', lat: 45.9636, lng: -66.6431, threatScore: 21, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Maritime refining, rail, and NB Power infrastructure normal.' },
  { regionCode: 'CA-NL', name: 'Newfoundland & Labrador, Canada', regionGroup: 'Canada', lat: 47.5615, lng: -52.7126, threatScore: 22, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Offshore energy and Atlantic marine links operating normally.' },
  { regionCode: 'CA-PE', name: 'Prince Edward Island, Canada', regionGroup: 'Canada', lat: 46.2382, lng: -63.1311, threatScore: 18, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Provincial utilities and Confederation Bridge corridor normal.' },
  { regionCode: 'CA-NT', name: 'Northwest Territories, Canada', regionGroup: 'Canada', lat: 62.454, lng: -114.3718, threatScore: 17, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Northern telecom backbone and supply routes normal.' },
  { regionCode: 'CA-YT', name: 'Yukon, Canada', regionGroup: 'Canada', lat: 60.7212, lng: -135.0568, threatScore: 16, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Whitehorse and Alaska Highway corridor infrastructure normal.' },
  { regionCode: 'CA-NU', name: 'Nunavut, Canada', regionGroup: 'Canada', lat: 63.7467, lng: -68.517, threatScore: 17, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Satellite links and Arctic community utilities normal.' },
  { regionCode: 'US', name: 'United States', regionGroup: 'North America', lat: 40.7128, lng: -74.006, threatScore: 52, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'CISA monitoring active botnet and ransomware campaigns.' },
  { regionCode: 'GB', name: 'United Kingdom', regionGroup: 'Europe', lat: 51.5074, lng: -0.1278, threatScore: 44, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'NCSC UK baseline cyber threat monitoring active.' },
  { regionCode: 'DE', name: 'Germany', regionGroup: 'Europe', lat: 52.52, lng: 13.405, threatScore: 46, emergencyStatus: 'advisory', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Central European industrial and logistics networks monitored.' },
  { regionCode: 'JP', name: 'Japan', regionGroup: 'Asia-Pacific', lat: 35.6762, lng: 139.6503, threatScore: 31, emergencyStatus: 'normal', telecomStatus: 'normal', supplyChainStatus: 'normal', powerWaterStatus: 'normal', healthcareStatus: 'normal', briefingSummary: 'Asia-Pacific edge networks stable.' }
]

async function run() {
  const incidents = []

  // 1. Canadian Centre for Cyber Security (CCCS) Alerts RSS
  try {
    const res = await fetch(CCCS_URL)
    const xml = await res.text()
    const items = [...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>[\s\S]*?<link>(.*?)<\/link>/g)].slice(0, 4)
    for (const m of items) {
      incidents.push({
        title: `[CCCS Canada] ${m[1].trim()}`,
        category: 'emergency',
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

  // 2. Georgia Tech IODA Global & Canadian Internet/Power Outage Alerts
  try {
    const now = Math.floor(Date.now() / 1000)
    const from = now - 3600
    const res = await fetch(`${IODA_URL}?from=${from}&until=${now}&limit=6`)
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

  // 3. abuse.ch URLhaus Live Compromised / Hacked Websites
  try {
    const res = await fetch(URLHAUS_URL)
    const json = await res.json()
    for (const u of (json?.urls || []).slice(0, 4)) {
      incidents.push({
        title: `Hacked Site / Malware Host: ${u.host || 'Compromised Domain'}`,
        category: 'hacked_site',
        regionCode: u.country || 'GLOBAL',
        sourceFeed: 'abuse.ch URLhaus',
        sourceLat: 52.37,
        sourceLng: 4.89,
        targetLat: u.country === 'CA' ? 43.6532 : 40.7128,
        targetLng: u.country === 'CA' ? -79.3832 : -74.006,
        externalUrl: u.urlhaus_reference
      })
    }
  } catch (e) {
    console.log('URLhaus skip:', e.message)
  }

  // 4. GDELT Live News for Cyberattacks Affecting Food, Fuel, Power & Emergencies
  try {
    const q = encodeURIComponent('(cyberattack OR ransomware) ("power outage" OR "food supply" OR "fuel shortage" OR "state of emergency")')
    const res = await fetch(`${GDELT_URL}?query=${q}&mode=artlist&maxrecords=5&format=json`)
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