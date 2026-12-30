// T-172. Uruchom: npm run test:strona
import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_Z, grupuj, mx, my, nierozdzielne, obejmij, przesunieta, przyblizona, swiat } from './mapaRzut.ts'

const K = { x: 18.6, y: 54.38, z: 13 }
const naEkran = (k, x, y) => [(mx(x) - mx(k.x)) * swiat(k.z), (my(y) - my(k.y)) * swiat(k.z)]
const blisko = (a, b, d = 1e-3) => assert.ok(Math.abs(a - b) < d, `${a} ≠ ${b}`)

test('przesunięcie i przybliżenie trzymają punkt pod palcem', () => {
    const p = przesunieta(K, 100, -40)
    const [x, y] = naEkran(p, K.x, K.y)
    blisko(x, 100)
    blisko(y, -40)
    const cel = [18.62, 54.39]
    const [px, py] = naEkran(K, ...cel)
    const [qx, qy] = naEkran(przyblizona(K, 1.7, px, py), ...cel)
    blisko(px, qx)
    blisko(py, qy)
    assert.equal(przyblizona(K, 99).z, MAX_Z)
})
test('obejmij pokazuje cały prostokąt', () => {
    const k = obejmij([18.5, 54.3, 18.7, 54.45], 400, 300, 20)
    for (const [x, y] of [[18.5, 54.3], [18.7, 54.45]]) {
        const [a, b] = naEkran(k, x, y)
        assert.ok(Math.abs(a) <= 180.01 && Math.abs(b) <= 130.01)
    }
})
test('grupy: nikt nie ginie, kółka na siebie nie nachodzą, ten sam adres jest nierozdzielny', () => {
    const o = Array.from({ length: 900 }, (_, i) => ({ id: i, x: 18.5 + ((i * 37) % 200) / 1000, y: 54.3 + ((i * 91) % 220) / 1000 }))
    for (const z of [9, 11.3, 13, 16]) {
        const g = grupuj(o, z)
        assert.equal(new Set(g.flatMap((x) => x.oferty.map((p) => p.id))).size, 900)
        for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(g[i].mx - g[j].mx, g[i].my - g[j].my) * swiat(z) >= 48.9)
    }
    assert.ok(grupuj(o, 9).length < grupuj(o, 13).length)
    assert.ok(nierozdzielne([{ x: 18.6, y: 54.38 }, { x: 18.6, y: 54.38 }]))
    assert.ok(!nierozdzielne([{ x: 18.6, y: 54.38 }, { x: 18.602, y: 54.38 }]))
})
