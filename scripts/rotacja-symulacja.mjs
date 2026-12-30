/**
 * T-172: podgląd rotacji na prawdziwych ofertach z publicznej paczki.
 * node --experimental-strip-types scripts/rotacja-symulacja.mjs [od RRRR-MM-DD] [dni] [miasto] [kampania] [plik paczki]
 */
import { readFileSync } from 'node:fs'
import { dzialaDnia, szeroka, telefonDnia, zestawDnia } from '../lib/rotacja.ts'
let wagi = {}
try {
    wagi = JSON.parse(readFileSync(new URL('../generated/wagi.json', import.meta.url), 'utf8'))
} catch {
    // bez listy wag każde zdjęcie liczy się jako lekkie
}
const lekkie = (url) => !Object.keys(wagi).length || (wagi[url] > 0 && wagi[url] <= 600_000)

import { naGoreSieNadaje } from '../lib/nieZdjecia.ts'
import { isStay, mentionsAlcohol, residentCardLabel, warsawDay } from '../lib/season.ts'

const [od = warsawDay(new Date()), dni = '14', miasto = '', kampania = '', plik] = process.argv.slice(2)
const paczka = plik ? JSON.parse(readFileSync(plik, 'utf8')) : await (await fetch('https://www.pedro.app/api/paczka/aktywne/')).json()
const promos = paczka.promos.map((f) => ({
    id: f.id, title: f.title, businessName: f.businessName, categoryId: f.categoryId, city: f.city, discountText: f.discountText ?? null,
    residentCard: residentCardLabel(f.title, f.requirements ?? '', f.campaigns ?? []), imageUrl: f.imageKind === 'photo' && lekkie(f.imageUrl) && naGoreSieNadaje(f.imageUrl) ? f.imageUrl : null,
    publishedAt: Date.parse(f.publishedAt), validUntil: f.validUntilEstimated ? null : (f.validUntil ?? null), // data szacowana: w praktyce Weryfikator ją przedłuża, więc w symulacji oferta zostaje
    lastDay: f.validUntil && !f.validUntilEstimated ? warsawDay(new Date(f.validUntil)) : null,
    firstDay: f.validFrom ? warsawDay(new Date(f.validFrom)) : null, schedule: f.schedule ?? '', stay: isStay(f.categoryId, [f.title, f.businessName, f.summary ?? '', f.requirements ?? '', f.sourceUrl ?? ''].join(' ')), campaigns: f.campaigns ?? [],
}))
const kiedy = new Map()
let powtorki = 0
let lacznie = 0
const przerwy = []
for (let i = 0; i < Number(dni); i++) {
    const dzien = new Date(Date.parse(`${od}T12:00:00Z`) + i * 864e5).toISOString().slice(0, 10)
    const pula = promos.filter((p) => (!miasto || p.city === miasto) && (!p.lastDay || p.lastDay >= dzien) && !mentionsAlcohol(p) && (!kampania || p.campaigns.includes(kampania)))
    const zestaw = zestawDnia(pula, { dzien })
    const tel = telefonDnia(pula, { dzien }, zestaw.map((w) => w.p))
    console.log(`\n${dzien} · pula ${pula.length} · kategorie ${new Set(zestaw.map((w) => w.p.categoryId)).size} · dla każdego ${zestaw.filter((w) => szeroka(w.p)).length} · z kartą ${zestaw.filter((w) => w.p.residentCard).length} · zdjęcie ${zestaw.filter((w) => w.p.imageUrl).length}/${zestaw.length}`)
    for (const { p, regula } of zestaw) {
        const bylo = kiedy.get(p.id)
        lacznie++
        if (bylo !== undefined) przerwy.push(i - bylo)
        if (bylo !== undefined && i - bylo <= 3) powtorki++
        console.log(`  ${regula.padEnd(11)} ${p.imageUrl ? '▣' : ' '} ${bylo !== undefined ? `(${i - bylo} dni temu) ` : ''}${p.title.slice(0, 62)} | ${p.discountText} | ${p.businessName.slice(0, 24)}${p.schedule ? ` | ${p.schedule} ${dzialaDnia(p.schedule, dzien, p.title)}` : ''}`)
        kiedy.set(p.id, i)
    }
    console.log(`  telefon: ${tel.map((p) => `${p.title.slice(0, 40)} (${p.discountText})`).join(' · ')}`)
}
console.log(`\nRazem ${lacznie} miejsc, ${kiedy.size} różnych ofert, powroty w ciągu 3 dni: ${powtorki}, najkrótsza przerwa: ${przerwy.length ? Math.min(...przerwy) : 'brak powrotów'}`)
