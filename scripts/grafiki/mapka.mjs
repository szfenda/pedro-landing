/**
 * T-172: obrazek mapy na stronę główną → public/assets/a/mapa.webp (ten sam styl co /mapa/).
 * node --experimental-strip-types scripts/grafiki/mapka.mjs (potrzebny Chrome i internet). Dane: OpenStreetMap przez
 * OpenFreeMap, jeden widok pobierany ręcznie; podpis jest na obrazku w components/strona/Mapka.tsx.
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import sharp from 'sharp'
import { MAPKA, SKALA_MAPKI, my, szer } from '../../lib/mapaRzut.ts'
import { stylMapy } from '../../lib/mapaStyl.ts'

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const root = resolve(import.meta.dirname, '../..')
const srodek = [MAPKA.srodek, szer((my(MAPKA.polnoc) + my(MAPKA.poludnie)) / 2)]
const html = `<!doctype html><style>*{margin:0}#m,#m canvas{position:absolute;width:${MAPKA.w}px;height:${MAPKA.h}px}</style><div id="m"></div><script type="module">
import { Map, setWorkerUrl } from '/maplibre-gl.mjs'
setWorkerUrl('/maplibre-gl-worker.mjs')
const m = new Map({ container: 'm', style: ${JSON.stringify(stylMapy(false))}, center: ${JSON.stringify(srodek)}, zoom: ${Math.log2(SKALA_MAPKI / 512)}, interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: { preserveDrawingBuffer: true } })
m.once('idle', () => m.getCanvas().toBlob((b) => fetch('/gotowe', { method: 'POST', body: b })))
</script>`
const tmp = mkdtempSync(join(tmpdir(), 'mapka-'))
let chrome
const serwer = createServer(async (q, r) => {
    if (q.method === 'POST') {
        const czesci = []
        for await (const c of q) czesci.push(c)
        const w = await sharp(Buffer.concat(czesci)).webp({ quality: 60, effort: 6 }).toFile(join(root, 'public/assets/a/mapa.webp'))
        console.log(w.width, w.height, w.size)
        r.end()
        chrome.kill()
        serwer.closeAllConnections()
        serwer.close()
        rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
        return
    }
    const js = q.url.endsWith('.mjs')
    r.setHeader('content-type', js ? 'text/javascript' : 'text/html; charset=utf-8')
    r.end(js ? readFileSync(join(root, 'node_modules/maplibre-gl/dist', q.url.split('/').pop())) : html)
}).listen(0, () => {
    chrome = spawn(CHROME, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--user-data-dir=${tmp}`, `--window-size=${MAPKA.w},${MAPKA.h + 200}`, '--remote-debugging-port=0', `http://localhost:${serwer.address().port}/`], { stdio: 'ignore' })
})
