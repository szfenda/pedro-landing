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
const szop = `data:image/webp;base64,${readFileSync(join(root, 'public/assets/images/szop/szop.webp')).toString('base64')}`

/** Barwy jak w lib/okazje.ts */
const IMAGES = {
    pedro: { title: 'Promocje lokalnych firm', sub: 'Gdańsk, Gdynia, Sopot i okolice', bg: '#6C5CE7' },
    ferie: { title: 'Ferie 2027 w Trójmieście', sub: '1–14 lutego: gdzie taniej z dziećmi', bg: '#0A5F94' },
    walentynki: { title: 'Walentynki 2027 w Trójmieście', sub: 'Niedziela, 14 lutego: oferty dla dwojga', bg: '#B80F3E' },
    szop: { title: 'Poszukiwany szop', sub: 'Kradnie ceny w Gdańsku, Gdyni i Sopocie', bg: '#16102B' },
}

const html = ({ title, sub, bg }) => `<!doctype html><html lang="pl"><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@600;800&display=block" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:${bg};color:#fff;display:flex;overflow:hidden;font-family:'Schibsted Grotesk'}
div{width:700px;padding:0 40px 0 64px;align-self:center}h1{font-size:88px;font-weight:800;line-height:.96;letter-spacing:-.045em}p{font-size:32px;font-weight:600;line-height:1.3;margin-top:28px}
b{display:inline-block;margin-top:36px;background:#CCFF00;color:#16102B;border-radius:3px;padding:12px 22px;font-size:32px;font-weight:800;letter-spacing:-.02em}
figure{width:500px;height:630px;overflow:hidden;background:#f1eff0}img{width:700px;margin-left:-98px}</style><div><h1>${title}</h1><p>${sub}</p><b>pedro.app</b></div><figure><img src="${szop}"></figure>`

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
