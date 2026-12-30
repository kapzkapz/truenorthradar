import React from 'react'

export const metadata = {
  title: 'TrueNorthRadar — Live Canadian & Global Infrastructure & Public Safety Telemetry',
  description: 'Real-time 0–100 stability scores, verified federal and provincial alerts, power grid status, telecom outage tracking, and severe weather telemetry across all 13 Canadian provinces/territories and 12 global economies.',
  alternates: { canonical: 'https://truenorthradar.ca' },
  openGraph: {
    title: 'TrueNorthRadar — Live Infrastructure & Public Safety Radar',
    description: 'Monitor real-time Canadian & global infrastructure resilience across Telecom/Cyber, Supply Chain, Power/Weather, and Healthcare.',
    url: 'https://truenorthradar.ca',
    siteName: 'TrueNorthRadar',
    type: 'website',
    images: [{ url: 'https://truenorthradar.ca', width: 1200, height: 630, alt: 'TrueNorthRadar Live Infrastructure Telemetry' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TrueNorthRadar — Live Infrastructure & Public Safety Telemetry',
    description: 'Real-time 0–100 infrastructure stability scores & verified emergency advisories across Canada and 12 global economies.',
  },
}
import RadarClient, { RegionItem, IncidentItem } from '@/components/RadarClient'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  let cmsRegions: RegionItem[] = []
  let cmsIncidents: IncidentItem[] = []

  if (process.env.DATABASE_URI && process.env.PAYLOAD_SECRET) {
    try {
      const { getPayload } = await import('payload')
      const { default: config } = await import('@payload-config')
      const snapshot = await Promise.race([
        (async () => {
          const payload = await getPayload({ config })
          const [regionsRes, incidentsRes] = await Promise.all([
            payload.find({ collection: 'regions', limit: 100 }),
            payload.find({ collection: 'incidents', sort: '-createdAt', limit: 100 }),
          ])
          return {
            regions: regionsRes.docs as unknown as RegionItem[],
            incidents: incidentsRes.docs as unknown as IncidentItem[],
          }
        })(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
      ])
      if (snapshot) {
        cmsRegions = snapshot.regions
        cmsIncidents = snapshot.incidents
      }
    } catch (err) {
      console.error('CMS fallback active:', err)
    }
  }

  return <RadarClient cmsRegions={cmsRegions} cmsIncidents={cmsIncidents} />
}