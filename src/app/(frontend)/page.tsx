import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import RadarClient, { RegionItem, IncidentItem } from '@/components/RadarClient'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  let cmsRegions: RegionItem[] = []
  let cmsIncidents: IncidentItem[] = []

  try {
    const payload = await getPayload({ config })
    const regionsRes = await payload.find({
      collection: 'regions',
      limit: 100,
    })
    const incidentsRes = await payload.find({
      collection: 'incidents',
      sort: '-createdAt',
      limit: 100,
    })
    cmsRegions = regionsRes.docs as unknown as RegionItem[]
    cmsIncidents = incidentsRes.docs as unknown as IncidentItem[]
  } catch (err) {
    console.error('Database initializing or fallback active:', err)
  }

  return <RadarClient cmsRegions={cmsRegions} cmsIncidents={cmsIncidents} />
}
