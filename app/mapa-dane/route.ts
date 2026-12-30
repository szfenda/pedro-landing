import { NextResponse } from 'next/server'
import { naKarte } from '@/lib/cena'
import { tylkoLekkie } from '@/lib/zdjecia'
import { doWiersza } from '@/lib/mapa'
import { OCCASIONS, getSeoData, promosForOccasion } from '@/lib/seoPromos'

/**
 * T-165: oferty na /mapa/. Ta sama dzienna kopia co strony /promocje/ (bez nowych odczytów bazy),
 * odświeżana tymi samymi cronami. Położenie zaokrąglone do ok. 10 m, żeby na mapie z ulicami oferta stała przy swoim domu.
 */
export const dynamic = 'force-static'
export const revalidate = 172800

export async function GET() {
    const data = await getSeoData()
    if (!data) return NextResponse.json({ ok: false }, { status: 503 })
    const okazje = new Map<string, string[]>()
    for (const o of OCCASIONS) for (const p of promosForOccasion(data, o)) okazje.set(p.id, [...(okazje.get(p.id) ?? []), o.slug])
    return NextResponse.json({
        // te same dane czyta szukanie (T-172), dlatego ze zdjęciem, ale tylko lekkim
        oferty: (await tylkoLekkie(data.promos)).filter((p) => p.geo).map((p) => doWiersza(naKarte(p), okazje.get(p.id) ?? [], p.geo!)),
    })
}
