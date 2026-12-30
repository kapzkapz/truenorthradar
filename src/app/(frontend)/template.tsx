'use client'

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

export default function FrontendTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    document.documentElement.classList.remove('tnr-page-leaving')
    setEntered(false)
    let r2 = 0
    const r1 = window.requestAnimationFrame(() => {
      r2 = window.requestAnimationFrame(() => setEntered(true))
    })
    return () => {
      window.cancelAnimationFrame(r1)
      if (r2) window.cancelAnimationFrame(r2)
    }
  }, [pathname])

  return (
    <>
      <style>{`
        html, body {
          margin: 0;
          padding: 0;
          background-color: #f4f7fb !important;
          background-image: radial-gradient(circle at 18% 12%, rgba(56,189,248,0.12) 0%, transparent 45%), radial-gradient(circle at 84% 22%, rgba(14,165,233,0.09) 0%, transparent 48%), linear-gradient(180deg, #f4f7fb 0%, #e9eef5 100%) !important;
        }
        .tnr-route-stage {
          opacity: 0.04;
          transition: opacity 4.6s cubic-bezier(0.16, 1, 0.3, 1);
          will-change: opacity;
        }
        .tnr-route-stage[data-entered='true'] {
          opacity: 1;
        }
        html.tnr-page-leaving .tnr-route-stage {
          opacity: 0.22 !important;
          transition: opacity 1.4s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }
      `}</style>
      <div className="tnr-route-stage" data-entered={entered}>
        {children}
      </div>
    </>
  )
}
