import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'

export const runtime = 'edge'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const region = (searchParams.get('region') || 'Ontario, Canada').slice(0, 42)
  const rawScore = Number(searchParams.get('score') || '24')
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 24

  const status =
    score > 80
      ? { label: 'HIGH ALERT', accent: '#ef4444', pillBg: '#fee2e2', text: '#991b1b' }
      : score > 60
        ? { label: 'ELEVATED RISK', accent: '#f97316', pillBg: '#ffedd5', text: '#9a3412' }
        : score > 30
          ? { label: 'MODERATE ADVISORY', accent: '#eab308', pillBg: '#fef3c7', text: '#854d0e' }
          : { label: 'ALL SYSTEMS NORMAL', accent: '#10b981', pillBg: '#dcfce7', text: '#065f46' }

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '54px 64px',
          background: 'linear-gradient(145deg, #061024 0%, #0c1d3d 55%, #082f49 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '26px',
                fontWeight: 900,
                color: '#ffffff',
              }}
            >
              ◎
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '30px', fontWeight: 900, letterSpacing: '-0.03em' }}>
                TrueNorthRadar
              </span>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#7dd3fc', letterSpacing: '0.12em' }}>
                CYBER • INFRASTRUCTURE • GLOBAL RISK
              </span>
            </div>
          </div>

          <div
            style={{
              padding: '10px 22px',
              borderRadius: '999px',
              background: status.pillBg,
              color: status.text,
              fontSize: '18px',
              fontWeight: 800,
              border: `2px solid ${status.accent}`,
            }}
          >
            {status.label}
          </div>
        </div>

        {/* Center Region & Score Spotlight */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '36px 44px',
            borderRadius: '28px',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1.5px solid rgba(125, 211, 252, 0.35)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '720px' }}>
            <span style={{ fontSize: '18px', fontWeight: 700, color: '#93c5fd', letterSpacing: '0.06em' }}>
              LIVE REGIONAL TELEMETRY SNAPSHOT
            </span>
            <span style={{ fontSize: '54px', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.08 }}>
              {region}
            </span>
            <span style={{ fontSize: '22px', color: '#cbd5e1' }}>
              Telecom / Cyber • Supply Chain • Power &amp; Weather • Healthcare
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: '190px',
              height: '190px',
              borderRadius: '32px',
              background: 'rgba(15, 23, 42, 0.75)',
              border: `3px solid ${status.accent}`,
            }}
          >
            <span style={{ fontSize: '72px', fontWeight: 900, lineHeight: 1, color: '#ffffff' }}>
              {score}
            </span>
            <span style={{ fontSize: '18px', fontWeight: 700, color: '#94a3b8', marginTop: '6px' }}>
              OUT OF 100
            </span>
          </div>
        </div>

        {/* Bottom Domain Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '18px', color: '#94a3b8' }}>
          <span>truenorthradar.ca</span>
          <span>Real-Time Canadian &amp; Global Infrastructure Radar</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  )
}