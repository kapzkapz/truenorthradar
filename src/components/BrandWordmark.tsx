'use client'

import React from 'react'

export function BrandWordmark({
  accentColor = '#0284c7',
  subColor = '#475569',
  compact = false,
}: {
  accentColor?: string
  subColor?: string
  compact?: boolean
}) {
  const boxSize = compact ? 34 : 44
  const titleSize = compact ? '20px' : '26.5px'
  const isDarkText = accentColor === '#38bdf8'

  return (
    <span
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        userSelect: 'none',
      }}
    >
      {/* Top Row: Clean High-Clarity 3D Glass Radar Icon + Bold Glossy Wordmark */}
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: compact ? '10px' : '12px',
        }}
      >
        {/* Easy-to-Read 3D Glassy Radar Emblem */}
        <span
          style={{
            position: 'relative',
            width: `${boxSize}px`,
            height: `${boxSize}px`,
            borderRadius: compact ? '10px' : '13px',
            background: 'linear-gradient(145deg, #bae6fd 0%, #0284c7 48%, #0c4a6e 100%)',
            padding: '2px',
            boxShadow:
              '0 8px 20px rgba(2, 132, 199, 0.34), 0 3px 0 rgba(3, 105, 161, 0.5), inset 0 1.5px 1px rgba(255, 255, 255, 0.9)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: '100%',
              height: '100%',
              borderRadius: compact ? '8px' : '11px',
              background: 'radial-gradient(circle at 30% 25%, #0284c7 0%, #0c4a6e 52%, #041527 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.5)',
            }}
          >
            {/* Curved 3D Glass Specular Dome Highlight */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '-36%',
                left: '-20%',
                width: '130%',
                height: '76%',
                borderRadius: '50%',
                background: 'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.06) 78%, rgba(255,255,255,0) 100%)',
                pointerEvents: 'none',
              }}
            />

            <svg
              width={compact ? 24 : 32}
              height={compact ? 24 : 32}
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="tnrCleanSweep" x1="16" y1="16" x2="27" y2="7" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Two Bold, Easy-to-See Concentric Radar Circles */}
              <circle cx="16" cy="16" r="12" stroke="#bae6fd" strokeOpacity="0.7" strokeWidth="1.6" />
              <circle cx="16" cy="16" r="6.5" stroke="#7dd3fc" strokeOpacity="0.6" strokeWidth="1.4" />

              {/* Rotating Luminous Radar Sweep Beam */}
              <g className="tnr-logo-spin">
                <path d="M16 16L25 7.8A12 12 0 0 1 28 16Z" fill="url(#tnrCleanSweep)" />
                <line x1="16" y1="16" x2="25" y2="7.8" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
              </g>

              {/* Crisp North Arrowhead + Center Radar Core */}
              <polygon points="16,3.2 13.4,7.6 18.6,7.6" fill="#ffffff" />
              <circle cx="16" cy="16" r="2.8" fill="#ffffff" stroke="#0284c7" strokeWidth="1.3" />
              <circle cx="22.5" cy="10.5" r="2" fill="#34d399" stroke="#ffffff" strokeWidth="0.9" />
            </svg>
          </span>
        </span>

        {/* Bold Glossy Black TrueNorth + 3D Frosted Glass Radar Pill */}
        <span
          style={{
            fontSize: titleSize,
            fontWeight: 950,
            letterSpacing: '-0.038em',
            lineHeight: 1.05,
            display: 'inline-flex',
            alignItems: 'center',
            gap: compact ? '4px' : '6px',
          }}
        >
          <span
            style={{
              fontWeight: 950,
              backgroundImage: isDarkText
                ? 'linear-gradient(180deg, #ffffff 0%, #e2e8f0 48%, #94a3b8 53%, #f8fafc 100%)'
                : 'linear-gradient(180deg, #475569 0%, #0f172a 46%, #000000 52%, #1e293b 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: isDarkText
                ? 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.55))'
                : 'drop-shadow(0 1.5px 0 rgba(255, 255, 255, 0.9)) drop-shadow(0 3px 6px rgba(15, 23, 42, 0.16))',
            }}
          >
            TrueNorth
          </span>

          <span
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              padding: compact ? '1px 8px 2px' : '1px 11px 3px',
              borderRadius: compact ? '8px' : '10px',
              background: isDarkText
                ? 'linear-gradient(145deg, rgba(56, 189, 248, 0.22) 0%, rgba(2, 132, 199, 0.34) 100%)'
                : 'linear-gradient(145deg, rgba(224, 242, 254, 0.92) 0%, rgba(186, 230, 253, 0.78) 100%)',
              border: isDarkText
                ? '1px solid rgba(125, 211, 252, 0.48)'
                : '1px solid rgba(2, 132, 199, 0.36)',
              boxShadow: isDarkText
                ? '0 4px 14px rgba(2, 132, 199, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.32)'
                : '0 4px 12px rgba(2, 132, 199, 0.14), inset 0 1.5px 0 rgba(255, 255, 255, 0.95)',
              color: isDarkText ? '#7dd3fc' : '#0369a1',
              letterSpacing: '-0.03em',
            }}
          >
            Radar
          </span>
        </span>
      </span>

      {/* Tagline Starting Directly Underneath the Left Edge of the Icon */}
      {!compact && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            marginTop: '5px',
            paddingLeft: '2px',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                background: '#0ea5e9',
                boxShadow: '0 0 7px #38bdf8',
              }}
            />
            <span
              style={{
                width: '18px',
                height: '1.5px',
                background: `linear-gradient(90deg, ${accentColor} 0%, rgba(56, 189, 248, 0.15) 100%)`,
              }}
            />
          </span>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: subColor,
            }}
          >
            Cyber • Infrastructure • Global Risk
          </span>
        </span>
      )}
    </span>
  )
}

export default BrandWordmark