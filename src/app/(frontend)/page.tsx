import React from 'react'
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