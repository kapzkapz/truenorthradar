import React from 'react'
import { Outfit, DM_Sans, Rambla } from 'next/font/google'
const outfit = Outfit({ subsets: ['latin'], variable: '--font-display', display: 'swap' })
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
import type { Metadata } from 'next'
import Script from 'next/script'
import { GoogleAnalytics } from '@next/third-parties/google'

const SITE_URL = 'https://www.' + 'truenorthradar.ca'

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'TrueNorthRadar — Live Canadian & Global Cyber, Outage & Infrastructure Radar',
    template: '%s | TrueNorthRadar',
  },
  description:
    'Real-time Canadian and global infrastructure monitor tracking official cybersecurity advisories, internet & power outages, severe weather warnings, supply chain disruptions, and government emergency alerts.',
  keywords: [
    'Canada cyber threat map',
    'Ontario internet outage monitor',
    'CCCS cyber alerts',
    'Canada power outage radar',
    'Environment Canada weather alerts',
    'infrastructure disruption monitor',
    'supply chain disruption tracker',
  ],
  authors: [{ name: 'Kapil Mehta' }, { name: 'TrueNorthRadar' }],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_CA',
    url: SITE_URL,
    siteName: 'TrueNorthRadar',
    title: 'TrueNorthRadar — Live Canadian & Global Cyber, Outage & Infrastructure Radar',
    description:
      'Live telemetry on Canadian provincial & global cybersecurity advisories, internet/power outages, severe weather warnings, and government emergency alerts.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'TrueNorthRadar — Live Canadian & Global Cyber, Outage & Infrastructure Radar',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TrueNorthRadar — Live Canadian & Global Infrastructure Radar',
    description:
      'Real-time tracking of Canadian & global cybersecurity advisories, ISP/power outages, severe weather, and critical infrastructure alerts.',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' },
  },
}

const rambla = Rambla({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-cyber' })

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_ID
  const gaId = process.env.NEXT_PUBLIC_GA_ID

  return (
    <html lang="en" className={`${`${outfit.variable} ${rambla.variable}`} ${dmSans.variable}`}>
      <head>
        {adsenseClient && (
          <Script
            id="google-adsense"
            async
            strategy="afterInteractive"
            src={`https://googlesyndication.com{adsenseClient}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className={`${dmSans.className} ${rambla.variable}`} style={{ margin: 0, padding: 0, backgroundColor: '#090d16' }}>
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
                <Script src={`https://googletagmanager.com{process.env.NEXT_PUBLIC_GA_ID || 'G-TRUENORTH01'}`} strategy="afterInteractive" />
        <Script id="tnr-ga-init" strategy="afterInteractive">{`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${process.env.NEXT_PUBLIC_GA_ID || 'G-TRUENORTH01'}', { send_page_view: true });`}</Script>
        {children}
      </body>
      {gaId && <GoogleAnalytics gaId={gaId} />}
    </html>
  )
}