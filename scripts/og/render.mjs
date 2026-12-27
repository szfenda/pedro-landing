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
const mascot = (name) => `data:image/png;base64,${readFileSync(join(root, `public/assets/images/mascots/${name}.png`)).toString('base64')}`

const IMAGES = {
    pedro: { title: 'Promocje lokalnych firm', sub: 'Gdańsk, Gdynia, Sopot i okolice', bg: '#6C5CE7', fg: '#fff', mascot: 'pedro_thumbs_up' },
    ferie: { title: 'Ferie 2027 w Trójmieście', sub: '1–14 lutego: gdzie taniej z dziećmi', bg: '#BFE6FF', fg: '#2D3436', mascot: 'pedro_thumbs_up' },
    walentynki: { title: 'Walentynki 2027 w Trójmieście', sub: 'Niedziela, 14 lutego: oferty dla dwojga', bg: '#FF7675', fg: '#2D3436', mascot: 'pedro_thumbs_up' },
    szop: { title: 'Poszukiwany szop', sub: 'Kradnie ceny w Gdańsku, Gdyni i Sopocie', bg: '#F7F9FC', fg: '#2D3436', mascot: 'pedro_hunting' },
}

const html = ({ title, sub, bg, fg, mascot: m }) => `<!doctype html><html lang="pl"><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Inter:wght@700&display=block" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:${bg};color:${fg};border:14px solid #2D3436;display:flex;align-items:center;overflow:hidden;font-family:Inter}
div{width:700px;padding-left:56px}h1{font:400 74px/1.12 'Dela Gothic One'}p{font-size:32px;line-height:1.3;margin-top:26px}
b{display:inline-block;margin-top:34px;background:#CCFF00;color:#2D3436;border:4px solid #2D3436;border-radius:14px;padding:12px 26px;font-size:32px}
img{width:460px;height:560px;object-fit:contain}</style><div><h1>${title}</h1><p>${sub}</p><b>pedro.app</b></div><img src="${mascot(m)}">`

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
