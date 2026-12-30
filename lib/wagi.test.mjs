// T-172. Serwery zdjęć nie mogą zatrzymać budowania. Uruchom: npm run test:strona
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { sprawdzWagi } from './wagi.mjs'

test('powolne i martwe serwery nie wydłużają sprawdzania ponad limit', async () => {
    const s = createServer((q, r) => {
        if (q.url.startsWith('/ok')) r.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': '1234' }).end()
        else if (q.url.startsWith('/404')) r.writeHead(404).end()
        // reszta: połączenie wisi bez odpowiedzi
    })
    await new Promise((r) => s.listen(0, '127.0.0.1', r))
    const b = `http://127.0.0.1:${s.address().port}`
    assert.deepEqual(await sprawdzWagi([`${b}/ok`, `${b}/404`, 'http://127.0.0.1:1/x.jpg'], 1500), { [`${b}/ok`]: 1234 })
    const t = Date.now()
    assert.deepEqual(await sprawdzWagi(Array.from({ length: 300 }, (_, i) => `${b}/wisi${i}`), 800), {})
    assert.ok(Date.now() - t < 1600, `trwało ${Date.now() - t} ms`)
    s.closeAllConnections()
    s.close()
})
