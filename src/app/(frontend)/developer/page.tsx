import React from 'react'
import SiteChrome from '@/components/SiteChrome'
import DeveloperClient from './DeveloperClient'

export const metadata = {
  title: 'About the Developer — Kapil Mehta | TrueNorthRadar',
  description: 'Meet Kapil Mehta, founder and technology leader behind TrueNorthRadar — real-time Canadian & global infrastructure and public safety telemetry.',
  alternates: { canonical: 'https://truenorthradar.ca' },
}

export default function DeveloperPage() {
  return (
    <SiteChrome>
      <DeveloperClient />
    </SiteChrome>
  )
}