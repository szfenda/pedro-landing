/**
 * T-172: lekkie grafiki strony z rysunków w public/assets/images/mascots i linii brzegowej.
 * Uruchom: node --experimental-strip-types scripts/grafiki/szop.mjs → public/assets/a/*.webp i mapa.svg
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'
import { BRZEG } from '../../lib/brzeg.ts'
import { MAPKA, naMapke } from '../../lib/mapka.ts'

const root = resolve(import.meta.dirname, '../..')
const src = (f) => join(root, 'public/assets/images', f)
const out = join(root, 'public/assets/a')
mkdirSync(out, { recursive: true })

for (const [plik, nazwa, szerokosc, q] of [
    ['mascots/pedro_raccoon_phone_ekran.webp', 'telefon-480', 480, 78],
    ['mascots/pedro_raccoon_phone_ekran.webp', 'telefon-831', 831, 78],
    ['mascots/pedro_hunting.png', 'biegnie', 560, 78],
    ['mascots/pedro_peeking.png', 'zaglada', 420, 78],
    ['mascots/pedro_thumbs_up.png', 'kciuk', 560, 78],
    ['logos/logo_main.webp', 'logo', 288, 82],
    ['backgrounds/back_right_under_phone.webp', 'wzor', 900, 55],
    ['backgrounds/back_left_under_text.webp', 'tlo', 900, 45],
]) {
    const s = sharp(src(plik))
    if (plik.startsWith('mascots') && !plik.includes('phone')) s.trim()
    const i = await s.resize({ width: szerokosc, withoutEnlargement: true }).webp({ quality: q }).toFile(join(out, `${nazwa}.webp`))
    console.log(nazwa, i.width, i.height, i.size)
}

const lad = BRZEG.map((l, i) => (i === 0 ? [...l, [18.42, 54.95], [17.4, 54.95], [17.4, 53.8], [19.6, 53.8], [19.6, 54.36]] : l))
    .map((l) => 'M' + l.map(([x, y]) => naMapke(x, y).join(' ')).filter((p, i, a) => p !== a[i - 1]).join('L') + 'Z')
    .join('')
writeFileSync(join(out, 'mapa.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAPKA.w} ${MAPKA.h}"><path fill="#A79BF5" d="M0 0h${MAPKA.w}v${MAPKA.h}H0z"/><path d="${lad}" fill="#F7F9FC" stroke="#2D3436" stroke-width="2"/></svg>`)
