import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const country = req.headers.get('x-vercel-ip-country') || 'CA'
  const region = req.headers.get('x-vercel-ip-country-region') || 'ON'

  let regionCode = 'CA-ON'
  if (country === 'CA' && region) {
    regionCode = `CA-${region.toUpperCase()}`
  } else if (country && country !== 'CA') {
    regionCode = country.toUpperCase()
  }

  return NextResponse.json({ country, region, regionCode })
}