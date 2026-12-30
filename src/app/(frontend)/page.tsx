import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import RadarClient, { RegionItem, IncidentItem } from '@/components/RadarClient'

export const dynamic = 'force-dynamic'

async function loadCmsSnapshot(): Promise<{ regions: RegionItem[]; incidents: IncidentItem[] }> {
  const payload = await getPayload({ config })
  const [regionsRes, incidentsRes] = await Promise.all([
    payload.find({ collection: 'regions', limit: 100 }),
    payload.find({ collection: 'incidents', sort: '-createdAt', limit: 100 }),
  ])
  return {
    regions: regionsRes.docs as unknown as RegionItem[],
    incidents: incidentsRes.docs as unknown as IncidentItem[],
  }
}

export default async function HomePage() {
  let cmsRegions: RegionItem[] = []
  let cmsIncidents: IncidentItem[] = []

  try {
    const snapshot = await Promise.race([
      loadCmsSnapshot(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
    ])
    if (snapshot) {
      cmsRegions = snapshot.regions
      cmsIncidents = snapshot.incidents
    }
  } catch (err) {
    console.error('Database fallback active:', err)
  }

  return <RadarClient cmsRegions={cmsRegions} cmsIncidents={cmsIncidents} />
}