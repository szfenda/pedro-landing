/**
 * T-172: lekkie grafiki strony z rysunków w public/assets/images/mascots i linii brzegowej.
 * Uruchom: node --experimental-strip-types scripts/grafiki/szop.mjs → public/assets/a/*.webp
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '../..')
const src = (f) => join(root, 'public/assets/images', f)
const out = join(root, 'public/assets/a')
mkdirSync(out, { recursive: true })

for (const [plik, nazwa, szerokosc, q] of [
    ['mascots/pedro_raccoon_phone_ekran.webp', 'telefon-480', 480, 60],
    ['mascots/pedro_raccoon_phone_ekran.webp', 'telefon-831', 831, 68],
    ['mascots/pedro_hunting.png', 'biegnie', 480, 62],
    ['mascots/pedro_peeking.png', 'zaglada', 420, 65],
    ['mascots/pedro_thumbs_up.png', 'kciuk', 480, 65],
    ['logos/logo_main.webp', 'logo', 248, 62],
    ['backgrounds/back_right_under_phone.webp', 'wzor', 900, 30],
]) {
    const s = sharp(src(plik))
    if (plik.startsWith('mascots') && !plik.includes('phone')) s.trim()
    const i = await s.resize({ width: szerokosc, withoutEnlargement: true }).webp({ quality: q, alphaQuality: 70, effort: 6, smartSubsample: true }).toFile(join(out, `${nazwa}.webp`))
    console.log(nazwa, i.width, i.height, i.size)
}

