/**
 * T-172: szop kategorii (kat1–kat9 z aplikacji) bez kolorowego tła, do kafelków ofert bez zdjęcia.
 * node scripts/grafiki/kategorie.mjs <folder z kat1.webp…kat9.webp> → public/assets/a/kat<N>.webp
 * Każdy szop ma białą obwódkę jak naklejka, więc od brzegów usuwamy wszystko aż do bieli (także wieże w tle kat6).
 */
import sharp from 'sharp'

const BOK = 280
/** tło widoczne między łapą a głową, też otoczone białą obwódką (część szerokości i wysokości obrazka) */
const PRZESWIT = { x: [0.25, 0.4], y: [0.33, 0.55] }
const zrodlo = process.argv[2]
for (let n = 1; n <= 9; n++) {
    const { data, info } = await sharp(`${zrodlo}/kat${n}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const { width: w, height: h } = info
    const kanal = (k) => Array.from({ length: w }, (_, x) => data[x * 4 + k]).sort((a, b) => a - b)[w >> 1]
    const tlo = [kanal(0), kanal(1), kanal(2)]
    const jasnosc = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
    const jakTlo = (i) => tlo.every((t, k) => Math.abs(data[i * 4 + k] - t) < 12)
    const poza = new Uint8Array(w * h)
    const stos = []
    const dodaj = (i) => {
        if (!poza[i] && jasnosc(i) < 235) (poza[i] = 1), stos.push(i)
    }
    const wypelnij = () => {
        while (stos.length) {
            const i = stos.pop()
            const x = i % w
            if (x) dodaj(i - 1)
            if (x < w - 1) dodaj(i + 1)
            if (i >= w) dodaj(i - w)
            if (i < w * (h - 1)) dodaj(i + w)
        }
    }
    for (let x = 0; x < w; x++) dodaj(x), dodaj((h - 1) * w + x)
    for (let y = 0; y < h; y++) dodaj(y * w), dodaj(y * w + w - 1)
    wypelnij()
    for (let y = Math.round(PRZESWIT.y[0] * h); y < PRZESWIT.y[1] * h; y++)
        for (let x = Math.round(PRZESWIT.x[0] * w); x < PRZESWIT.x[1] * w; x++) {
            if (poza[y * w + x] || !jakTlo(y * w + x)) continue
            const przed = poza.slice()
            dodaj(y * w + x)
            wypelnij()
            // prześwit jest mały; duży obszar to już sam rysunek w podobnym kolorze
            let ile = 0
            for (let i = 0; i < w * h; i++) ile += poza[i] - przed[i]
            if (ile > w * h * 0.01) poza.set(przed)
        }
    const min = Math.min(...tlo)
    for (let i = 0; i < w * h; i++) {
        if (!poza[i]) continue
        const a = Math.max(0, Math.min(1, (jasnosc(i) - min - 60) / (235 - min - 60)))
        data.fill(255, i * 4, i * 4 + 3)
        data[i * 4 + 3] = Math.round(a * 255)
    }
    const wyciety = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png().toBuffer()
    // szop z narzędziami od pasa w górę: wychyla się zza karty „Masz firmę?” na telefonie
    if (n === 8) {
        const m = await sharp(wyciety).metadata()
        await sharp(wyciety).extract({ left: 0, top: 0, width: m.width, height: Math.round(m.height * 0.53) }).resize({ width: 420 }).webp({ quality: 76 }).toFile('public/assets/a/firma.webp')
    }
    const plik = await sharp(wyciety)
        .resize(BOK, BOK, { fit: 'inside' })
        .webp({ quality: 72, alphaQuality: 80 })
        .toFile(`public/assets/a/kat${n}.webp`)
    console.log(n, '→', `${plik.width}x${plik.height}`, plik.size)
}
