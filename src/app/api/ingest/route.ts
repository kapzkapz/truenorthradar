import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization')
  const expected = `Bearer ${process.env.PAYLOAD_SECRET || 'local-dev-secret-key'}`

  if (authHeader !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const payload = await getPayload({ config })

    // Seed or update regions if provided
    if (Array.isArray(body.regions)) {
      for (const reg of body.regions) {
        const existing = await payload.find({
          collection: 'regions',
          where: { regionCode: { equals: reg.regionCode } },
          limit: 1,
        })
        if (existing.docs.length === 0) {
          await payload.create({ collection: 'regions', data: reg })
        }
      }
    }

    // Insert new unique incidents
    let createdCount = 0
    if (Array.isArray(body.incidents)) {
      for (const inc of body.incidents) {
        const dup = await payload.find({
          collection: 'incidents',
          where: { title: { equals: inc.title } },
          limit: 1,
        })
        if (dup.docs.length === 0) {
          await payload.create({ collection: 'incidents', data: inc })
          createdCount++
        }
      }
    }

    return NextResponse.json({ ok: true, created: createdCount })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Ingest failed' }, { status: 500 })
  }
}