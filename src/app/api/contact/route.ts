import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
        const body = await req.json()
    if (body && typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({ ok: true })
    }
    const name = String(body?.name || '').trim().slice(0, 120)
    const email = String(body?.email || '').trim().slice(0, 160)
    const message = String(body?.message || '').trim().slice(0, 3000)
    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ ok: false, error: 'Please enter a valid name, email address, and message.' }, { status: 400 })
    }
    const recipient = process.env.CONTACT_RECIPIENT_EMAIL || ''
    const resendKey = process.env.RESEND_API_KEY || ''
    if (recipient && resendKey && resendKey !== 're_your_api_key') {
      const res = await fetch('https://resend.com', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'TrueNorthRadar Feedback <onboarding@resend.dev>',
          to: [recipient],
          reply_to: email,
          subject: `[TrueNorthRadar Feedback] From ${name}`,
          text: `Name: ${name}\nReply-To: ${email}\n\nMessage:\n${message}`,
        }),
      })
      if (!res.ok) return NextResponse.json({ ok: false, error: 'Unable to relay message right now.' }, { status: 502 })
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 })
  }
}
