import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import RadarClient, { RegionItem, IncidentItem } from '@/components/RadarClient'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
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

  return (
    <RadarClient
      cmsRegions={regionsRes.docs as unknown as RegionItem[]}
      cmsIncidents={incidentsRes.docs as unknown as IncidentItem[]}
    />
  )
}
