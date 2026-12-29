import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'TrueNorthRadar — Live Canadian & Global Cyber, Outage & Grid Radar'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: 'linear-gradient(135deg, #060b16 0%, #0f172a 55%, #0c1d36 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
          border: '2px solid #1e293b',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: '#ef4444',
              boxShadow: '0 0 20px #ef4444',
            }}
          />
          <span style={{ fontSize: '24px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em' }}>
            LIVE CANADIAN &amp; GLOBAL TELEMETRY
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: '64px', fontWeight: 900, lineHeight: 1.1, color: '#ffffff' }}>
            TrueNorth🍁Radar
          </div>
          <div style={{ fontSize: '34px', fontWeight: 700, lineHeight: 1.3, color: '#cbd5e1' }}>
            Canadian Cyber, Outage &amp; Infrastructure Grid Radar
          </div>
          <div style={{ fontSize: '24px', color: '#94a3b8', lineHeight: 1.4 }}>
            Real-time regional briefings across all 13 Canadian provinces &amp; territories plus 12 global economies.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', fontSize: '22px', fontWeight: 700 }}>
          <span style={{ padding: '10px 20px', borderRadius: '10px', background: '#a7f3d0', color: '#0f172a' }}>
            🟢 Low (0–30)
          </span>
          <span style={{ padding: '10px 20px', borderRadius: '10px', background: '#fde68a', color: '#0f172a' }}>
            🟡 Moderate (31–60)
          </span>
          <span style={{ padding: '10px 20px', borderRadius: '10px', background: '#fed7aa', color: '#0f172a' }}>
            🟠 Elevated (61–80)
          </span>
          <span style={{ padding: '10px 20px', borderRadius: '10px', background: '#fecaca', color: '#0f172a' }}>
            🔴 High Alert (81–100)
          </span>
        </div>
      </div>
    ),
    { ...size }
  )
}