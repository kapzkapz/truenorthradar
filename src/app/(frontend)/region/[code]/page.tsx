import type { Metadata } from 'next'
import HomePage from '../../page'

const REGION_META: Record<string, { name: string; desc: string }> = {
  'ca-on': { name: 'Ontario, Canada', desc: 'Live Ontario power grid outages, telecom drops, weather warnings, and official emergency advisories.' },
  'ca-qc': { name: 'Quebec, Canada', desc: 'Live Quebec Hydro-Québec grid status, telecom stability, weather alerts, and official provincial advisories.' },
  'ca-bc': { name: 'British Columbia, Canada', desc: 'Live British Columbia power outages, cyber incidents, severe weather alerts, and emergency telemetry.' },
  'ca-ab': { name: 'Alberta, Canada', desc: 'Live Alberta grid alerts, telecom outages, emergency bulletins, and cyber threat briefings.' },
  'ca-mb': { name: 'Manitoba, Canada', desc: 'Live Manitoba infrastructure status, utility outages, weather warnings, and official safety alerts.' },
  'ca-sk': { name: 'Saskatchewan, Canada', desc: 'Live Saskatchewan grid telemetry, telecom alerts, severe weather, and emergency advisories.' },
  'ca-ns': { name: 'Nova Scotia, Canada', desc: 'Live Nova Scotia power outages, storm warnings, telecom status, and official emergency bulletins.' },
  'ca-nb': { name: 'New Brunswick, Canada', desc: 'Live New Brunswick grid stability, weather alerts, telecom status, and provincial advisories.' },
  'ca-nl': { name: 'Newfoundland & Labrador, Canada', desc: 'Live Newfoundland & Labrador utility outages, severe weather, and official safety alerts.' },
  'ca-pe': { name: 'Prince Edward Island, Canada', desc: 'Live Prince Edward Island infrastructure status, storm alerts, and provincial emergency notices.' },
  'ca-nt': { name: 'Northwest Territories, Canada', desc: 'Live Northwest Territories telecom, power grid, wildfire/weather, and territorial emergency alerts.' },
  'ca-yt': { name: 'Yukon, Canada', desc: 'Live Yukon infrastructure telemetry, power/telecom status, and territorial safety advisories.' },
  'ca-nu': { name: 'Nunavut, Canada', desc: 'Live Nunavut satellite/telecom stability, power grid, and territorial emergency advisories.' },
  us: { name: 'United States', desc: 'Live U.S. CISA cyber advisories, NOAA weather alerts, and critical infrastructure status.' },
  gb: { name: 'United Kingdom', desc: 'Live U.K. NCSC cyber bulletins, grid status, and national infrastructure advisories.' },
  de: { name: 'Germany', desc: 'Live Germany BSI cyber telemetry, utility stability, and national infrastructure alerts.' },
  jp: { name: 'Japan', desc: 'Live Japan JPCERT/CC cyber advisories, seismic/weather alerts, and infrastructure status.' },
  in: { name: 'India', desc: 'Live India national infrastructure telemetry, cyber advisories, and public safety alerts.' },
  cn: { name: 'China', desc: 'Live China infrastructure telemetry, grid/telecom status, and national safety notices.' },
  fr: { name: 'France', desc: 'Live France CERT-FR cyber advisories, utility stability, and national infrastructure telemetry.' },
  it: { name: 'Italy', desc: 'Live Italy CSIRT Italia cyber bulletins, civil protection alerts, and infrastructure status.' },
  br: { name: 'Brazil', desc: 'Live Brazil CERT.br cyber advisories, grid/telecom status, and national safety alerts.' },
  kr: { name: 'South Korea', desc: 'Live South Korea KrCERT/CC cyber telemetry and national infrastructure status.' },
  au: { name: 'Australia', desc: 'Live Australia ACSC cyber advisories, severe weather warnings, and infrastructure status.' },
  nz: { name: 'New Zealand', desc: 'Live New Zealand NCSC cyber bulletins, emergency alerts, and infrastructure telemetry.' },
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params
  const slug = (code || '').toLowerCase()
  const info = REGION_META[slug] || {
    name: slug.toUpperCase(),
    desc: 'Real-time cyberattack, power outage, and infrastructure risk briefings.',
  }
  const title = `${info.name} Cyber, Outage & Grid Radar | TrueNorthRadar`
  const canonicalUrl = `https://truenorthradar.ca{slug}`

  return {
    title,
    description: info.desc,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description: info.desc,
      url: canonicalUrl,
      siteName: 'TrueNorthRadar',
      locale: 'en_CA',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: info.desc,
    },
  }
}

export default async function RegionLandingPage() {
  return <HomePage />
}