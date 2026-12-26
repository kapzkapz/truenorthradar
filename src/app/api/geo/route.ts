import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const country = req.headers.get('x-vercel-ip-country') || 'CA'
  const region = req.headers.get('x-vercel-ip-country-region') || 'ON'
  const regionCode = country === 'CA' ? `CA-${region}` : country
  return NextResponse.json({ country, region, regionCode })
}