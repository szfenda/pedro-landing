import { NextResponse } from 'next/server'
import { isCronAuthorized } from '@/lib/cronAuth'
import { odswiezStrone, zadaniaWTle } from '@/lib/odswiezanie'

/**
 * T-089 (D-057): raz na dobę, 1–2 h po porannym Weryfikatorze (~7:12), `vercel.json` crons.
 * Od T-172 tylko zapas: strona i aplikacja odświeżają się po każdym zapisie automatu (/api/paczka/odswiez/).
 */
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    if (!isCronAuthorized(request)) return NextResponse.json({ ok: false }, { status: 401 })
    odswiezStrone({ dane: true })
    zadaniaWTle('rano')
    return NextResponse.json({ ok: true, tryb: 'dane', at: new Date().toISOString() })
}
