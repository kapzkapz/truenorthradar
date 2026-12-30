import React from 'react'
import type { Metadata } from 'next'
import { SiteChrome } from '@/components/SiteChrome'
import { ContactForm } from './ContactForm'

export const metadata: Metadata = {
  title: 'Contact Us | TrueNorthRadar Feedback & Data Tips',
  description: 'Send direct feedback, infrastructure source suggestions, or regional telemetry tips to TrueNorthRadar. Zero email storage.',
  keywords: ['contact TrueNorthRadar', 'submit infrastructure tip', 'Canada emergency radar feedback', 'TrueNorthRadar contact'],
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact Us | TrueNorthRadar',
    description: 'Send direct feedback or verified infrastructure source suggestions to TrueNorthRadar.',
    url: 'https://truenorthradar.ca',
    type: 'website',
  },
}

export default function ContactPage() {
  return (
    <SiteChrome activeHref="/contact" maxWidth="760px">
      <article style={{ background: 'linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(224,242,254,0.84) 52%, rgba(241,245,249,0.94) 100%)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', border: '1.5px solid rgba(186,230,253,0.92)', borderRadius: '22px', padding: '28px 30px', boxShadow: '0 16px 38px rgba(2,132,199,0.12), 0 4px 0 rgba(148,163,184,0.25), inset 0 2px 1px rgba(255,255,255,0.98)', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <header>
          <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#0284c7' }}>Direct Feedback Channel</span>
          <h1 style={{ margin: '4px 0 6px 0', fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>Contact TrueNorthRadar</h1>
          <p style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.55, color: '#475569' }}>
            Share a verified provincial feed, grid operator page, or site suggestion below. Messages relay directly without storing your email.
          </p>
        </header>
        <ContactForm />
      </article>
    </SiteChrome>
  )
}
