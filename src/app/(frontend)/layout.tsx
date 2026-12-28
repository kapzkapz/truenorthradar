import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import { GoogleAnalytics } from '@next/third-parties/google'

const SITE_URL = 'https://truenorthradar.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'TrueNorthRadar — Live Canadian & Global Cyber Attack, Outage & Infrastructure Radar',
    template: '%s | TrueNorthRadar',
  },
  description:
    'Real-time Canadian and global cyberattack monitor tracking DDoS waves, hacked websites, internet & power outages, food & fuel supply chain disruptions, and government emergency declarations.',
  keywords: [
    'Canada cyber attack map',
    'live cyber threat map Canada',
    'Ontario internet outage map',
    'CCCS cyber alerts',
    'Canada power outage radar',
    'global DDoS map',
    'infrastructure disruption monitor',
    'supply chain cyberattack tracker',
  ],
  authors: [{ name: 'Kapil Mehta' }, { name: 'TrueNorthRadar Intelligence' }],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_CA',
    url: SITE_URL,
    siteName: 'TrueNorthRadar',
    title: 'TrueNorthRadar — Live Canadian & Global Cyber & Outage Radar',
    description:
      'Live telemetry on Canadian provincial & global cyberattacks, internet/power outages, hacked sites, and emergency declarations.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TrueNorthRadar — Live Canadian & Global Cyber Radar',
    description:
      'Real-time tracking of Canadian & global cyberattacks, ISP/power outages, and critical infrastructure alerts.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' },
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_ID
  const gaId = process.env.NEXT_PUBLIC_GA_ID

  return (
    <html lang="en">
      <head>
        {adsenseClient && (
          <Script
            id="google-adsense"
            async
            strategy="afterInteractive"
            src={`https://googlesyndication.com${adsenseClient}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body style={{ margin: 0, padding: 0, backgroundColor: '#090d16' }}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebApplication',
              name: 'TrueNorthRadar',
              url: SITE_URL,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'Web',
              inLanguage: 'en-CA',
              creator: { '@type': 'Person', name: 'Kapil Mehta' },
              description:
                'Real-time Canadian and global cyberattack, internet outage, power grid, supply chain, and government emergency advisory radar across all 13 Canadian provinces/territories and 12 global economies.',
            }),
          }}
        />
        {children}
      </body>
      {gaId && <GoogleAnalytics gaId={gaId} />}
    </html>
  )
}