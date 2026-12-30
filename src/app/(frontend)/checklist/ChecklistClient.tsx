'use client'
import React, { useEffect, useState } from 'react'
import { SiteChrome } from '@/components/SiteChrome'
const ITEMS = [
  'Keep – in small bills in case debit/credit terminals go offline.',
  'Store a 72-hour supply of water (2L/person/day) and non-perishable food.',
  'Keep portable power banks and car chargers topped up.',
  'Maintain a battery-powered or hand-crank radio for emergency broadcasts.',
  'Keep printed emergency contacts, prescriptions, and key account numbers.',
  'Stock flashlights, spare batteries, and a household first-aid kit.',
  'Save local utility outage numbers offline and set a family meeting plan.',
  'Label main water, electrical breaker, and natural gas shut-off valves.',
  'Download offline provincial maps and nearby warming/cooling shelter locations.',
  'Keep vehicle fuel above half-full with a winter roadside emergency kit.',
  'Store waterproof and encrypted digital copies of IDs and insurance records.'
]
export default function ChecklistPage() {
  const [done, setDone] = useState<string[]>([])
  useEffect(() => { try { const s = localStorage.getItem('tnr_readiness_checklist_v1'); if (s) setDone(JSON.parse(s)) } catch {} }, [])
  const toggle = (item: string) => { setDone((p) => { const n = p.includes(item) ? p.filter((x) => x !== item) : [...p, item]; try { localStorage.setItem('tnr_readiness_checklist_v1', JSON.stringify(n)) } catch {}; return n }) }
  const pct = Math.round((done.length / ITEMS.length) * 100)
  return (
    <SiteChrome>
      <main style={{ maxWidth: '880px', margin: '0 auto', padding: '32px 20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>72-Hour Citizen Readiness Checklist</h1>
            <p style={{ color: '#475569', fontSize: '15px', marginTop: '6px' }}>Progress saves automatically on your device.</p>
          </div>
          <span style={{ fontFamily: 'var(--font-mono), monospace', fontWeight: 800, fontSize: '15px', background: '#dcfce7', border: '1px solid #22c55e', padding: '6px 12px', borderRadius: '999px' }}>{done.length}/{ITEMS.length} Ready ({pct}%)</span>
        </div>
        <div style={{ width: '100%', height: '10px', background: '#cbd5e1', borderRadius: '999px', overflow: 'hidden' }}>
          <div style={{ width: pct + '%', height: '100%', background: 'linear-gradient(90deg, #0284c7, #10b981)', transition: 'width 0.25s ease' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {ITEMS.map((item) => {
            const checked = done.includes(item)
            return (
              <label key={item} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#ffffff', border: '1px solid ' + (checked ? '#10b981' : '#cbd5e1'), borderRadius: '12px', padding: '14px 16px', cursor: 'pointer', boxShadow: '0 4px 14px rgba(15,23,42,0.04)' }}>
                <input type='checkbox' checked={checked} onChange={() => toggle(item)} style={{ width: '18px', height: '18px' }} />
                <span style={{ fontSize: '15px', fontWeight: checked ? 600 : 500, color: checked ? '#065f46' : '#0f172a', textDecoration: checked ? 'line-through' : 'none' }}>{item}</span>
              </label>
            )
          })}
        </div>
      </main>
    </SiteChrome>
  )
}