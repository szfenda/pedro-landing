/** Rzut i grupowanie ofert na mapie (T-172). Bez Reacta i sieci: test lib/mapaRzut.test.mjs. */

/** Środek (dł., szer.) i przybliżenie jak w MapLibre: świat ma 512 · 2^z pikseli. */
export interface Kamera {
    x: number
    y: number
    z: number
}
export const MIN_Z = 8.2
export const MAX_Z = 18

export const swiat = (z: number) => 512 * 2 ** z
/** dł./szer. → ułamek świata 0–1 (Mercator) */
export const mx = (dl: number) => (dl + 180) / 360
export const my = (szer: number) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (szer * Math.PI) / 360)) / (2 * Math.PI)
export const dl = (x: number) => x * 360 - 180
export const szer = (y: number) => (Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) * 360) / Math.PI - 90

const miedzy = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const ograniczZ = (z: number) => miedzy(z, MIN_Z, MAX_Z)

/** Kamera pokazująca cały prostokąt; `margines` w pikselach z każdej strony. */
export function obejmij([x0, y0, x1, y1]: number[], w: number, h: number, margines = 0, maxZ = MAX_Z): Kamera {
    const [a, b, c, d] = [mx(x0), my(y1), mx(x1), my(y0)]
    const skala = Math.min(Math.max(40, w - 2 * margines) / Math.max(c - a, 1e-9), Math.max(40, h - 2 * margines) / Math.max(d - b, 1e-9))
    return { x: dl((a + c) / 2), y: szer((b + d) / 2), z: Math.min(maxZ, ograniczZ(Math.log2(skala / 512))) }
}
/** Przesunięcie o piksele, w granicach okolic Trójmiasta. */
export function przesunieta(k: Kamera, dx: number, dy: number): Kamera {
    const s = swiat(k.z)
    return { z: k.z, x: miedzy(dl(mx(k.x) - dx / s), 17.8, 19.3), y: miedzy(szer(my(k.y) - dy / s), 54.05, 54.85) }
}
/** Przybliżenie o `dz` wokół punktu okna (piksele od środka), który zostaje na miejscu. */
export function przyblizona(k: Kamera, dz: number, px = 0, py = 0): Kamera {
    const z = ograniczZ(k.z + dz)
    const r = 1 / swiat(k.z) - 1 / swiat(z)
    return { z, x: dl(mx(k.x) + px * r), y: szer(my(k.y) + py * r) }
}

export interface Grupa<T> {
    /** środek jako ułamek świata */
    mx: number
    my: number
    oferty: T[]
}

const PROMIEN = 49
/**
 * Oferty bliżej niż `PROMIEN` pikseli tworzą grupę. Liczone dla przybliżenia zaokrąglonego w dół do 0,5,
 * więc przy przesuwaniu grupy stoją w miejscu, a kółka na siebie nie nachodzą.
 */
export function grupuj<T extends { x: number; y: number }>(oferty: T[], z: number): Grupa<T>[] {
    const r = PROMIEN / swiat(Math.floor(z * 2) / 2)
    const pola = new Map<string, Grupa<T>[]>()
    const klucz = (x: number, y: number) => `${Math.floor(x / r)}:${Math.floor(y / r)}`
    const obok = (g: Grupa<T>) => {
        const [a, b] = [Math.floor(g.mx / r), Math.floor(g.my / r)]
        for (let i = -1; i < 2; i++)
            for (let j = -1; j < 2; j++)
                for (const x of pola.get(`${a + i}:${b + j}`) ?? []) if (x !== g && Math.hypot(x.mx - g.mx, x.my - g.my) < r) return x
        return null
    }
    const wstaw = (g: Grupa<T>) => {
        // połączona grupa ma nowy środek, więc może dotknąć następnej
        for (let s = obok(g); s; s = obok(g)) {
            const k = klucz(s.mx, s.my)
            pola.set(k, pola.get(k)!.filter((x) => x !== s))
            const n = g.oferty.length
            const m = s.oferty.length
            g = { mx: (g.mx * n + s.mx * m) / (n + m), my: (g.my * n + s.my * m) / (n + m), oferty: [...s.oferty, ...g.oferty] }
        }
        const k = klucz(g.mx, g.my)
        pola.set(k, [...(pola.get(k) ?? []), g])
    }
    for (const o of oferty) wstaw({ mx: mx(o.x), my: my(o.y), oferty: [o] })
    return [...pola.values()].flat()
}

export const zasieg = (o: { x: number; y: number }[]) => [Math.min(...o.map((p) => p.x)), Math.min(...o.map((p) => p.y)), Math.max(...o.map((p) => p.x)), Math.max(...o.map((p) => p.y))]
/** Ten sam adres albo sąsiednie drzwi: nawet największe przybliżenie nie rozdzieli tych ofert. */
export function nierozdzielne(o: { x: number; y: number }[]): boolean {
    const [a, b, c, d] = zasieg(o)
    return Math.hypot(mx(c) - mx(a), my(d) - my(b)) * swiat(MAX_Z) < 66
}

// ---- mała mapka na stronie głównej: wspólny rzut dla tła (scripts/grafiki/mapka.mjs) i kropek z ofertami ----

export const MAPKA = { w: 1120, h: 700, srodek: 18.6, polnoc: 54.585, poludnie: 54.285 }
/** piksele na cały świat */
export const SKALA_MAPKI = MAPKA.h / (my(MAPKA.poludnie) - my(MAPKA.polnoc))
export const naMapke = (x: number, y: number): [number, number] => [
    Math.round((mx(x) - mx(MAPKA.srodek)) * SKALA_MAPKI + MAPKA.w / 2),
    Math.round((my(y) - my(MAPKA.polnoc)) * SKALA_MAPKI),
]
