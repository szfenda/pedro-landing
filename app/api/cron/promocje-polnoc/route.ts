import { NextResponse } from 'next/server'
import { isCronAuthorized } from '@/lib/cronAuth'
import { odswiezStrone, zadaniaWTle } from '@/lib/odswiezanie'

/**
 * T-089, T-172: tuż po północy (czas PL) strony liczą się od nowa z tej samej kopii danych, BEZ odczytu bazy:
 * znikają promocje „do wczoraj”, a góra strony dostaje zestaw na nowy dzień (lib/rotacja.ts).
 */
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    if (!isCronAuthorized(request)) return NextResponse.json({ ok: false }, { status: 401 })
    odswiezStrone({ dane: false })
    zadaniaWTle('noc')
    return NextResponse.json({ ok: true, tryb: 'polnoc', at: new Date().toISOString() })
}
