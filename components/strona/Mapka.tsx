import { bezSierot, wartosc } from '@/lib/cena'
import { MAPKA, naMapke } from '@/lib/mapaRzut'
import type { SeoPromo } from '@/lib/seoPromos'

const NAPISY: [string, number, number][] = [
    ['Gdynia', 18.585, 54.522],
    ['Sopot', 18.6, 54.452],
    ['Gdańsk', 18.615, 54.322],
]

const PODPISY = NAPISY.map(([, x, y]) => naMapke(x, y)).map(([x, y]) => [x + 45, y] as const)

/** Obrazek mapy na głównej: gotowe tło z ulicami (scripts/grafiki/mapka.mjs), bez biblioteki map, kropki ofert jedną ścieżką i kilka prawdziwych cen. */
export default function Mapka({ promos }: { promos: SeoPromo[] }) {
    const punkty = new Set<string>()
    const ceny: { x: number; y: number; tekst: string }[] = []
    for (const p of promos) {
        if (!p.geo) continue
        const [x, y] = naMapke(...p.geo)
        if (x < 0 || x > MAPKA.w || y < 0 || y > MAPKA.h) continue
        // co 3 punkty siatki: gęsto położone oferty rysujemy raz
        punkty.add(`${Math.round(x / 3) * 3} ${Math.round(y / 3) * 3}`)
        const v = wartosc(p.discountText).duze
        if (ceny.length < 6 && /^[1-9]\d? zł$/.test(v) && !p.residentCard && x > 60 && x < MAPKA.w - 60 && y > 80 && y < MAPKA.h - 40 && ceny.every((c) => Math.abs(c.x - x) > 110 || Math.abs(c.y - y) > 60) && PODPISY.every(([a, b]) => Math.abs(a - x) > 120 || y - 60 > b || y < b - 30)) {
            ceny.push({ x, y, tekst: v })
        }
    }
    return (
        <div className="mapka-obraz">
            <img src="/assets/a/mapa.webp" alt="" width={MAPKA.w} height={MAPKA.h} loading="lazy" />
            <svg viewBox={`0 0 ${MAPKA.w} ${MAPKA.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <path d={[...punkty].map((p) => `M${p}h0`).join('')} fill="none" stroke="#6C5CE7" strokeOpacity=".75" strokeWidth="9" strokeLinecap="round" />
                {NAPISY.map(([n, x, y]) => {
                    const [a, b] = naMapke(x, y)
                    return <text key={n} x={a} y={b} className="miasto">{n}</text>
                })}
                {ceny.map(({ x, y, tekst }) => {
                    const s = tekst.length * 15 + 26
                    return (
                        <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
                            <path d="M-9 -13 0 0 9 -13Z" fill="#2D3436" />
                            <rect x={-s / 2} y={-54} width={s} height={42} rx={10} fill="#CCFF00" stroke="#2D3436" strokeWidth={3} />
                            <text y={-25} className="cena-mapki">{bezSierot(tekst)}</text>
                        </g>
                    )
                })}
            </svg>
            <small>© OpenMapTiles © OpenStreetMap</small>
        </div>
    )
}
