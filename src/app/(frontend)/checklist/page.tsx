import React from 'react'
import type { Metadata } from 'next'
import ChecklistClient from './ChecklistClient'

export const metadata: Metadata = {
  title: '72-Hour Emergency Readiness Checklist | TrueNorthRadar',
  description: 'Interactive 72-hour household preparedness checklist for power outages, severe winter storms, telecom blackouts, and supply disruptions across Canada.',
  keywords: ['72 hour emergency kit checklist', 'Canada emergency preparedness', 'power outage readiness list', 'TrueNorthRadar checklist'],
  alternates: { canonical: '/checklist' },
  openGraph: {
    title: '72-Hour Emergency Readiness Checklist | TrueNorthRadar',
    description: 'Interactive household readiness tracker for power, water, telecom, and severe weather disruptions.',
    url: 'https://truenorthradar.ca',
    type: 'website',
  },
}

export default function ChecklistPage() {
  return <ChecklistClient />
}
