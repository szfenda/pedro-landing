/**
 * T-161: obrazy udostępniania 1200×630 → public/assets/og/*.jpg
 * Uruchom: node scripts/og/render.mjs (potrzebny Chrome i internet: czcionka z Google Fonts).
 * Inna ścieżka Chrome: zmienna CHROME_PATH. Po zmianie obejrzyj polskie litery na każdym obrazie.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const root = resolve(import.meta.dirname, '../..')
const plik = (f) => `data:image/${f.split('.').pop()};base64,${readFileSync(join(root, 'public/assets', f)).toString('base64')}`

/** Barwy jak w lib/okazje.ts; `/szop/` ma realistycznego szopa z filmów */
const IMAGES = {
    pedro: { title: 'Pedro nie przepłaca. Ty też nie musisz', sub: 'Promocje lokalnych firm: Gdańsk, Gdynia, Sopot i okolice', bg: '#6C5CE7' },
    ferie: { title: 'Ferie 2027 w Trójmieście', sub: '1–14 lutego: gdzie taniej z dziećmi', bg: '#0A5F94' },
    walentynki: { title: 'Walentynki 2027 w Trójmieście', sub: 'Niedziela, 14 lutego: oferty dla dwojga', bg: '#B80F3E' },
    szop: { title: 'Poszukiwany szop', sub: 'Kradnie ceny w Gdańsku, Gdyni i Sopocie', bg: '#6C5CE7', foto: true },
}

const html = ({ title, sub, bg, foto }) => `<!doctype html><html lang="pl"><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Schibsted+Grotesk:wght@700;800&display=block" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:${bg};color:#fff;display:flex;overflow:hidden;font-family:'Schibsted Grotesk';border:12px solid #2D3436}
div{width:690px;padding:0 24px 0 48px;align-self:center}h1{font:400 ${foto ? 61 : 64}px/1.04 'Dela Gothic One';text-transform:uppercase;letter-spacing:-.02em;text-shadow:5px 5px 0 #2D3436}p{font-size:30px;font-weight:700;line-height:1.3;margin-top:26px}
b{display:inline-block;margin-top:30px;background:#CCFF00;color:#2D3436;border:4px solid #2D3436;border-radius:14px;box-shadow:6px 6px 0 #2D3436;padding:10px 24px;font-size:32px;font-weight:800}
figure{width:486px;height:606px;overflow:hidden;border-left:6px solid #2D3436;display:grid;place-items:center;background:${foto ? '#f1eff0' : `${bg} url(${plik('a/wzor.webp')}) center/cover;background-blend-mode:luminosity`}}
img{${foto ? 'width:680px;margin:0 -100px;align-self:start' : 'width:420px'}}</style><div><h1>${title.replace(/ w /g, ' w\u00a0')}</h1><p>${sub}</p><b>pedro.app</b></div><figure><img src="${plik(foto ? 'images/szop/szop.webp' : 'a/kciuk.webp')}"></figure>`

const dir = mkdtempSync(join(tmpdir(), 'pedro-og-'))
for (const [name, def] of Object.entries(IMAGES)) {
    const page = join(dir, `${name}.html`)
    const png = join(dir, `${name}.png`)
    writeFileSync(page, html(def))
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(dir, 'profile')}`, '--window-size=1200,900', '--virtual-time-budget=8000', `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore' })
    await sharp(png).extract({ left: 0, top: 0, width: 1200, height: 630 }).jpeg({ quality: 86 }).toFile(join(root, `public/assets/og/${name}.jpg`))
    console.log(name)
}
rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
