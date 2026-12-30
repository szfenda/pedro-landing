import { NextResponse } from 'next/server'
import { isCronAuthorized } from '@/lib/cronAuth'
import { odswiezStrone } from '@/lib/odswiezanie'

/**
 * T-092: POST /api/paczka/odswiez/ — wywołuje Łowca/Weryfikator po każdym zapisie do bazy
 * (nagłówek `Authorization: Bearer <CRON_SECRET>`). Unieważnia paczkę aplikacji, a od T-172 także strony:
 * nowa kopia powstaje przy następnym pobraniu lub wejściu (1 odczyt kolekcji); CDN podmienia paczkę w ≤5 min.
 */
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
    if (!isCronAuthorized(request)) return NextResponse.json({ ok: false }, { status: 401 })
    odswiezStrone({ dane: true })
    return NextResponse.json({ ok: true, at: new Date().toISOString() })
}
