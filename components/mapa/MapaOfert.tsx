'use client'

/**
 * T-165: mapa promocji na zwykłym canvasie, bez zewnętrznych map, kluczy i ciasteczek.
 * Kropka = oferta, ceny = oferty z listy. Przesuwanie palcem lub myszą, szczypanie, kółko, przyciski i klawisze.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BRZEG } from '@/lib/brzeg'
import { bezSierot, wartosc } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'
import { zWiersza, type OfertaMapy, type WierszMapy } from '@/lib/mapa'
import { WEB_APP_URL } from '@/lib/publicPromos'

const KX = Math.cos((54.45 * Math.PI) / 180)
/** środek (dł., szer.), wysokość i szerokość wycinka w stopniach */
const WIDOKI: Record<string, [number, number, number, number]> = {
    '': [18.575, 54.452, 0.3, 0.4],
    gdansk: [18.61, 54.375, 0.115, 0.2],
    gdynia: [18.52, 54.5, 0.085, 0.13],
    sopot: [18.565, 54.443, 0.035, 0.055],
    okolice: [18.42, 54.49, 0.36, 0.52],
}
const NAPISY: [number, number, string][] = [
    [18.545, 54.532, 'gdynia'],
    [18.548, 54.4465, 'sopot'],
    [18.625, 54.372, 'gdansk'],
]
const MIASTA = ['', 'gdansk', 'gdynia', 'sopot', 'okolice']
const KATEGORIE = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
const NA_LISCIE = 40
const MIN_SKALA = 700
const MAX_SKALA = 90000
const KOLORY = { woda: '#A79BF5', lad: '#F7F9FC', brzeg: '#2D3436', kropka: '#6C5CE7' }
// linia brzegowa domknięta na zachodzie, żeby dało się wypełnić ląd
const LADY = BRZEG.map((l, i) => (i === 0 ? [...l, [18.42, 54.95], [17.4, 54.95], [17.4, 53.8], [19.6, 53.8], [19.6, 54.36]] : l))

interface Kamera {
    x: number
    y: number
    /** piksele na stopień szerokości */
    s: number
}

/** Gdynia i Sopot opisane na morzu, Gdańsk pod miastem. */
const napis = ([x, y]: [number, number], m: string): [number, number] => (m === 'gdansk' ? [x + 62, y + 34] : [x + 76, y])
const promo = (id: string) => `${WEB_APP_URL}/promo/${encodeURIComponent(id)}?utm_source=landing&utm_medium=map&utm_campaign=mapa`
const bezRuchu = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function MapaOfert({ okazje, children }: { okazje: { slug: string; label: string }[]; children: ReactNode }) {
    const { t, locale } = useTranslation()
    const [oferty, setOferty] = useState<OfertaMapy[] | null>(null)
    const [blad, setBlad] = useState(false)
    const [miasto, setMiasto] = useState('')
    const [kategoria, setKategoria] = useState('')
    const [okazja, setOkazja] = useState('')
    const [wybrana, setWybrana] = useState<string | null>(null)
    const [rozmiar, setRozmiar] = useState({ w: 0, h: 0 })
    const [kam, setKam] = useState<Kamera | null>(null)
    const okno = useRef<HTMLDivElement>(null)
    const plotno = useRef<HTMLCanvasElement>(null)
    const listaRef = useRef<HTMLUListElement>(null)
    const klatka = useRef(0)
    const kamRef = useRef<Kamera | null>(null)
    kamRef.current = kam

    const wczytaj = useCallback(async () => {
        setBlad(false)
        try {
            const r = await fetch('/mapa-dane/')
            if (!r.ok) throw new Error(String(r.status))
            const { oferty: wiersze } = (await r.json()) as { oferty: WierszMapy[] }
            setOferty(wiersze.map(zWiersza))
        } catch {
            setBlad(true)
        }
    }, [])
    useEffect(() => void wczytaj(), [wczytaj])

    // wejście z linku, np. /mapa/?okazja=ferie albo ?miasto=gdynia
    useEffect(() => {
        const q = new URLSearchParams(window.location.search)
        const o = q.get('okazja') ?? ''
        const m = q.get('miasto') ?? ''
        if (okazje.some((x) => x.slug === o)) setOkazja(o)
        if (MIASTA.includes(m)) setMiasto(m)
        // tylko przy wejściu
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const bezMiasta = useMemo(
        () => (oferty ?? []).filter((o) => (!kategoria || o.kategoria === kategoria) && (!okazja || o.okazje.includes(okazja))),
        [oferty, kategoria, okazja]
    )
    const pula = useMemo(() => bezMiasta.filter((o) => !miasto || o.miasto === miasto), [bezMiasta, miasto])

    const dopasuj = useCallback(
        (m: string): Kamera => {
            const [x, y, h, w] = WIDOKI[m]
            return { x, y, s: Math.min(rozmiar.h / h, rozmiar.w / (w * KX)) }
        },
        [rozmiar]
    )
    const lec = useCallback((cel: Kamera) => {
        cancelAnimationFrame(klatka.current)
        const a = kamRef.current
        if (!a || bezRuchu()) return setKam(cel)
        const t0 = performance.now()
        const krok = (czas: number) => {
            const p = Math.min(1, (czas - t0) / 500)
            const e = 1 - Math.pow(1 - p, 3)
            setKam({ x: a.x + (cel.x - a.x) * e, y: a.y + (cel.y - a.y) * e, s: a.s * Math.pow(cel.s / a.s, e) })
            if (p < 1) klatka.current = requestAnimationFrame(krok)
        }
        klatka.current = requestAnimationFrame(krok)
    }, [])

    useEffect(() => {
        const el = okno.current
        if (!el) return
        const ob = new ResizeObserver(() => setRozmiar({ w: el.clientWidth, h: el.clientHeight }))
        ob.observe(el)
        return () => {
            ob.disconnect()
            cancelAnimationFrame(klatka.current)
        }
    }, [])
    useEffect(() => {
        if (rozmiar.w && rozmiar.h) lec(dopasuj(miasto))
    }, [miasto, rozmiar, dopasuj, lec])

    const rzut = useCallback(
        (x: number, y: number, k: Kamera): [number, number] => [rozmiar.w / 2 + (x - k.x) * KX * k.s, rozmiar.h / 2 - (y - k.y) * k.s],
        [rozmiar]
    )

    // lista = oferty widoczne teraz na mapie; najpierw z ceną. Bez zdjęć: 40 zdjęć z serwerów firm to kilka MB
    const widoczne = useMemo(() => {
        if (!kam) return []
        return pula.filter((o) => {
            const [x, y] = rzut(o.x, o.y, kam)
            return x > 6 && x < rozmiar.w - 6 && y > 6 && y < rozmiar.h - 6
        })
    }, [pula, kam, rzut, rozmiar])
    const lista = useMemo(() => {
        const n = (o: OfertaMapy) => (/ zł zamiast /.test(o.rabat ?? '') ? 2 : 0) + (/^(\d+(,\d+)? zł|gratis)$/.test(o.rabat ?? '') ? 1 : 0)
        const l = [...widoczne].sort((a, b) => n(b) - n(a)).slice(0, NA_LISCIE)
        const w = wybrana && widoczne.find((o) => o.id === wybrana)
        return w ? [w, ...l.filter((o) => o !== w)] : l
    }, [widoczne, wybrana])

    // rysowanie
    useEffect(() => {
        const c = plotno.current
        const cx = c?.getContext('2d')
        if (!c || !cx || !kam || !rozmiar.w) return
        const d = Math.min(window.devicePixelRatio || 1, 2)
        if (c.width !== Math.round(rozmiar.w * d) || c.height !== Math.round(rozmiar.h * d)) {
            c.width = Math.round(rozmiar.w * d)
            c.height = Math.round(rozmiar.h * d)
        }
        cx.setTransform(d, 0, 0, d, 0, 0)
        cx.fillStyle = KOLORY.woda
        cx.fillRect(0, 0, rozmiar.w, rozmiar.h)
        cx.fillStyle = KOLORY.lad
        cx.strokeStyle = KOLORY.brzeg
        cx.lineWidth = 1.2
        cx.lineJoin = 'round'
        for (const l of LADY) {
            cx.beginPath()
            l.forEach((p, i) => {
                const [x, y] = rzut(p[0], p[1], kam)
                if (i) cx.lineTo(x, y)
                else cx.moveTo(x, y)
            })
            cx.closePath()
            cx.fill()
            cx.stroke()
        }
        const r = Math.max(2.8, Math.min(7, kam.s / 520))
        cx.fillStyle = KOLORY.kropka
        cx.globalAlpha = 0.62
        for (const o of widoczne) {
            const [x, y] = rzut(o.x, o.y, kam)
            cx.beginPath()
            cx.arc(x, y, r, 0, 7)
            cx.fill()
        }
        cx.globalAlpha = 1
        const w = lista.find((o) => o.id === wybrana)
        if (w) {
            const [x, y] = rzut(w.x, w.y, kam)
            cx.fillStyle = '#CCFF00'
            cx.strokeStyle = '#16102B'
            cx.lineWidth = 2.5
            cx.beginPath()
            cx.arc(x, y, 8, 0, 7)
            cx.fill()
            cx.stroke()
        }
    }, [kam, rozmiar, widoczne, wybrana, lista, rzut])

    // ceny na mapie, bez nakładania się
    const piny = useMemo(() => {
        if (!kam) return []
        // nazwy miast mają pierwszeństwo przed cenami
        const zajete: number[][] = NAPISY.map(([x, y, m]) => {
            const [px, py] = napis(rzut(x, y, kam), m)
            return [px - 42, py - 14, px + 42, py + 14]
        })
        const out: { o: OfertaMapy; tekst: string; x: number; y: number }[] = []
        const max = rozmiar.w < 760 ? 7 : 14
        for (const o of lista) {
            if (out.length >= max) break
            let tekst = wartosc(o.rabat).duze
            if (!tekst || tekst.length > 9) {
                if (o.id !== wybrana) continue
                tekst = /\d+ zł/.exec(tekst)?.[0] ?? '★'
            }
            const [x, y] = rzut(o.x, o.y, kam)
            const sz = tekst.length * 9 + 30
            if (x < sz / 2 || x > rozmiar.w - sz / 2 || y < 50 || y > rozmiar.h - 8) continue
            const b = [x - sz / 2 - 3, y - 48, x + sz / 2 + 3, y - 4]
            if (zajete.some((z) => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1])) continue
            zajete.push(b)
            out.push({ o, tekst, x, y })
        }
        return out
    }, [lista, kam, rzut, rozmiar, wybrana])

    const zaznacz = (id: string) => {
        setWybrana(id)
        listaRef.current?.scrollTo({ left: 0, top: 0, behavior: bezRuchu() ? 'auto' : 'smooth' })
    }

    // ---- przesuwanie i przybliżanie ----
    const palce = useRef(new Map<number, { x: number; y: number }>())
    const ruch = useRef(false)
    const punkt = (e: { clientX: number; clientY: number }) => {
        const r = okno.current!.getBoundingClientRect()
        return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const skaluj = useCallback(
        (ile: number, px = rozmiar.w / 2, py = rozmiar.h / 2) =>
            setKam((k) => {
                if (!k) return k
                const s = Math.max(MIN_SKALA, Math.min(MAX_SKALA, k.s * ile))
                // punkt pod palcem zostaje na miejscu
                const gx = k.x + (px - rozmiar.w / 2) / (KX * k.s)
                const gy = k.y - (py - rozmiar.h / 2) / k.s
                return { s, x: gx - (px - rozmiar.w / 2) / (KX * s), y: gy + (py - rozmiar.h / 2) / s }
            }),
        [rozmiar]
    )
    const przesun = (dx: number, dy: number) =>
        setKam((k) =>
            k && {
                ...k,
                x: Math.max(17.9, Math.min(19.1, k.x - dx / (KX * k.s))),
                y: Math.max(54.15, Math.min(54.75, k.y + dy / k.s)),
            }
        )
    useEffect(() => {
        const el = okno.current
        if (!el) return
        const kolko = (e: WheelEvent) => {
            e.preventDefault()
            cancelAnimationFrame(klatka.current)
            const r = el.getBoundingClientRect()
            skaluj(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top)
        }
        el.addEventListener('wheel', kolko, { passive: false })
        return () => el.removeEventListener('wheel', kolko)
    }, [skaluj])

    const dotyk = {
        onPointerDown: (e: React.PointerEvent) => {
            cancelAnimationFrame(klatka.current)
            palce.current.set(e.pointerId, punkt(e))
            if (palce.current.size === 1) ruch.current = false
            e.currentTarget.setPointerCapture(e.pointerId)
        },
        onPointerMove: (e: React.PointerEvent) => {
            const stary = palce.current.get(e.pointerId)
            if (!stary) return
            const nowy = punkt(e)
            const inny = [...palce.current].find(([id]) => id !== e.pointerId)?.[1]
            if (!inny && !ruch.current && Math.hypot(nowy.x - stary.x, nowy.y - stary.y) < 5) return
            ruch.current = true
            if (inny) {
                const przed = Math.hypot(stary.x - inny.x, stary.y - inny.y) || 1
                skaluj(Math.hypot(nowy.x - inny.x, nowy.y - inny.y) / przed, (nowy.x + inny.x) / 2, (nowy.y + inny.y) / 2)
            } else przesun(nowy.x - stary.x, nowy.y - stary.y)
            palce.current.set(e.pointerId, nowy)
        },
        onPointerUp: (e: React.PointerEvent) => {
            const bylo = palce.current.delete(e.pointerId)
            if (!bylo || ruch.current || !kam) return
            // stuknięcie: najbliższa oferta w promieniu palca
            const p = punkt(e)
            let naj: OfertaMapy | null = null
            let d = 26 * 26
            for (const o of widoczne) {
                const [x, y] = rzut(o.x, o.y, kam)
                const dd = (x - p.x) ** 2 + (y - p.y) ** 2
                if (dd < d) {
                    d = dd
                    naj = o
                }
            }
            if (naj) zaznacz(naj.id)
        },
        onPointerCancel: (e: React.PointerEvent) => void palce.current.delete(e.pointerId),
        onKeyDown: (e: React.KeyboardEvent) => {
            const k: Record<string, () => void> = {
                ArrowLeft: () => przesun(60, 0),
                ArrowRight: () => przesun(-60, 0),
                ArrowUp: () => przesun(0, 60),
                ArrowDown: () => przesun(0, -60),
                '+': () => skaluj(1.5),
                '=': () => skaluj(1.5),
                '-': () => skaluj(1 / 1.5),
            }
            if (!k[e.key]) return
            e.preventDefault()
            k[e.key]()
        },
    }

    const ile = (m: string) => bezMiasta.filter((o) => !m || o.miasto === m).length
    const licznik = () => {
        const n = widoczne.length
        const forma = n === 1 ? 'one' : locale === 'pl' && n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'few' : 'many'
        return lista.length < n ? t(`strona.mapa.wiecej.${forma}`, { count: n, pokazane: lista.length }) : t(`strona.oferty.${forma}`, { count: n })
    }

    return (
        <section className="mapa" aria-label={t('strona.mapa.obszar')}>
            <div className="mapa-panel">
                <div className="mapa-glowa">
                    {children}
                    <div className="mapa-filtry">
                        <label>
                            <span className="tylko-czytnik">{t('strona.mapa.kategoria')}</span>
                            <select value={kategoria} onChange={(e) => (setKategoria(e.target.value), setWybrana(null))}>
                                <option value="">{t('strona.mapa.wszystkieKat')}</option>
                                {KATEGORIE.map((k) => <option key={k} value={k}>{t(`strona.kategorie.${k}`)}</option>)}
                            </select>
                        </label>
                        {okazje.length > 0 && (
                            <label>
                                <span className="tylko-czytnik">{t('strona.mapa.okazja')}</span>
                                <select value={okazja} onChange={(e) => (setOkazja(e.target.value), setWybrana(null))}>
                                    <option value="">{t('strona.mapa.wszystkieOk')}</option>
                                    {okazje.map((o) => <option key={o.slug} value={o.slug}>{o.label}</option>)}
                                </select>
                            </label>
                        )}
                    </div>
                </div>
                <div className="mapa-miasta" role="group" aria-label={t('strona.start.miasto')}>
                    {MIASTA.map((m) => (
                        <button
                            key={m}
                            type="button"
                            aria-pressed={m === miasto}
                            onClick={() => {
                                setWybrana(null)
                                if (m === miasto) lec(dopasuj(m))
                                else setMiasto(m)
                            }}
                        >
                            {t(m ? `strona.miasta.${m}` : 'strona.start.wszedzie')}{oferty && <span>{ile(m)}</span>}
                        </button>
                    ))}
                </div>
                <p className="mapa-stan" role="status">
                    {blad ? (
                        <>{t('strona.mapa.blad')} <button type="button" onClick={() => void wczytaj()}>{t('strona.mapa.jeszcze')}</button></>
                    ) : !oferty ? t('strona.mapa.wczytuje') : lista.length ? licznik() : (
                        <>
                            {t('strona.mapa.pusto')}{' '}
                            <button
                                type="button"
                                onClick={() => {
                                    setKategoria('')
                                    setOkazja('')
                                    if (miasto) setMiasto('')
                                    else lec(dopasuj(''))
                                }}
                            >
                                {t('strona.mapa.wyczysc')}
                            </button>
                        </>
                    )}
                </p>
                <ul className="mapa-lista" ref={listaRef} aria-label={t('strona.mapa.lista')}>
                    {lista.map((o) => {
                        const v = wartosc(o.rabat)
                        return (
                            <li key={o.id} className={o.id === wybrana ? 'on' : undefined}>
                                <a href={promo(o.id)} className="mapa-karta">
                                    <span className="f">
                                        <b className={v.duze.length > 7 ? 'dl' : undefined}>{bezSierot(v.duze)}</b>
                                    </span>
                                    <span className="d">
                                        <span className="c">{v.stara && <>{t('strona.mapa.zamiast')} <s>{bezSierot(v.stara)}</s></>}</span>
                                        <strong>{bezSierot(o.tytul)}</strong>
                                        <small>{o.firma}, {o.miejsce}{o.karta && `. ${t('strona.zKarta', { karta: o.karta })}`}{o.warunek && `. ${o.warunek}`}</small>
                                    </span>
                                </a>
                            </li>
                        )
                    })}
                </ul>
            </div>
            <div className="mapa-okno">
                <div ref={okno} className="mapa-pole" tabIndex={0} role="group" aria-label={t('strona.mapa.obszar')} {...dotyk}>
                    <canvas ref={plotno} aria-hidden="true" />
                    {kam &&
                        NAPISY.map(([x, y, m]) => {
                            const [px, py] = napis(rzut(x, y, kam), m)
                            return (
                                <div key={m} className="mapa-napis" style={{ left: px, top: py }} aria-hidden="true">
                                    {t(`strona.miasta.${m}`)}
                                </div>
                            )
                        })}
                    {piny.map(({ o, tekst, x, y }) => (
                        <button
                            key={o.id}
                            type="button"
                            className="mapa-pin"
                            style={{ left: x, top: y }}
                            aria-pressed={o.id === wybrana}
                            aria-label={`${tekst}, ${o.tytul}`}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => zaznacz(o.id)}
                        >
                            {tekst}
                        </button>
                    ))}
                </div>
                <div className="mapa-zoom">
                    <button type="button" onClick={() => skaluj(1.6)} aria-label={t('strona.mapa.przybliz')}>+</button>
                    <button type="button" onClick={() => skaluj(1 / 1.6)} aria-label={t('strona.mapa.oddal')}>−</button>
                </div>
                <p className="mapa-info">
                    <span className="legenda">{t('strona.mapa.legenda')}. {t('strona.mapa.przyblizone')} </span>
                    {t('strona.mapa.linia')}{' '}
                    <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
                </p>
            </div>
        </section>
    )
}
