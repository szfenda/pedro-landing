'use client'

/**
 * T-165, T-172: mapa promocji. Oferty, grupy, gesty i klawisze są tutaj; ulice to osobny podkład (./ulice), który
 * wczytuje się po liście. Bez niego (awaria serwera map, brak WebGL) pod ofertami zostaje linia brzegowa.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BRZEG } from '@/lib/brzeg'
import { bezSierot, wartosc } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'
import { zWiersza, type OfertaMapy, type WierszMapy } from '@/lib/mapa'
import { MAX_Z, dl, grupuj, mx, my, nierozdzielne, obejmij, przesunieta, przyblizona, swiat, szer, zasieg, type Grupa, type Kamera } from '@/lib/mapaRzut'
import { WEB_APP_URL } from '@/lib/publicPromos'
import type { Ulice } from './ulice'

/** widok miasta: zachód, południe, wschód, północ */
const WIDOKI: Record<string, number[]> = {
    '': [18.375, 54.302, 18.775, 54.602],
    gdansk: [18.51, 54.3175, 18.71, 54.4325],
    gdynia: [18.455, 54.4575, 18.585, 54.5425],
    sopot: [18.5375, 54.4255, 18.5925, 54.4605],
    okolice: [18.16, 54.31, 18.68, 54.67],
}
const NAPISY: [number, number, string][] = [
    [18.545, 54.532, 'gdynia'],
    [18.548, 54.4465, 'sopot'],
    [18.625, 54.372, 'gdansk'],
]
const MIASTA = ['', 'gdansk', 'gdynia', 'sopot', 'okolice']
const KATEGORIE = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
const NA_LISCIE = 40
const KOLORY = { woda: '#C5BDF8', lad: '#F8F7FC', brzeg: '#2D3436', kropka: '#6C5CE7' }
// linia brzegowa domknięta na zachodzie, żeby dało się wypełnić ląd
const LADY = BRZEG.map((l, i) => (i === 0 ? [...l, [18.42, 54.95], [17.4, 54.95], [17.4, 53.8], [19.6, 53.8], [19.6, 54.36]] : l))

/** Gdynia i Sopot opisane na morzu, Gdańsk pod miastem. */
const napis = ([x, y]: [number, number], m: string): [number, number] => (m === 'gdansk' ? [x + 62, y + 34] : [x + 76, y])
const promo = (id: string) => `${WEB_APP_URL}/promo/${encodeURIComponent(id)}?utm_source=landing&utm_medium=map&utm_campaign=mapa`
const bezRuchu = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** oferty z ceną przed resztą */
const waga = (o: OfertaMapy) => (/ zł zamiast /.test(o.rabat ?? '') ? 2 : 0) + (/^(\d+(,\d+)? zł|gratis)$/.test(o.rabat ?? '') ? 1 : 0)
const rozmiarGrupy = (n: number) => (n < 10 ? 36 : n < 100 ? 42 : 47)

export default function MapaOfert({ okazje, children }: { okazje: { slug: string; label: string; labelEn: string }[]; children: ReactNode }) {
    const { t, locale } = useTranslation()
    const [oferty, setOferty] = useState<OfertaMapy[] | null>(null)
    const [blad, setBlad] = useState(false)
    const [miasto, setMiasto] = useState('')
    const [kategoria, setKategoria] = useState('')
    const [okazja, setOkazja] = useState('')
    const [wybrana, setWybrana] = useState<string | null>(null)
    const [rozmiar, setRozmiar] = useState({ w: 0, h: 0 })
    const [kam, setKam] = useState<Kamera | null>(null)
    /** oferty z jednego miejsca, wybrane kółkiem, którego nie da się bardziej przybliżyć */
    const [grupa, setGrupa] = useState<string[] | null>(null)
    /** oferta wskazana na liście myszą albo klawiaturą */
    const [wskazana, setWskazana] = useState<string | null>(null)
    const [saUlice, setSaUlice] = useState(false)
    const [duza, setDuza] = useState(false)
    const [podpowiedz, setPodpowiedz] = useState(false)
    const ulice = useRef<Ulice | null>(null)
    const podklad = useRef<HTMLDivElement>(null)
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
            setOferty(wiersze.map(zWiersza).sort((a, b) => waga(b) - waga(a)))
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

    const dopasuj = useCallback((m: string): Kamera => obejmij(WIDOKI[m], rozmiar.w, rozmiar.h), [rozmiar])
    const lec = useCallback((cel: Kamera) => {
        cancelAnimationFrame(klatka.current)
        const a = kamRef.current
        if (!a || bezRuchu()) return setKam(cel)
        const t0 = performance.now()
        const krok = (czas: number) => {
            const p = Math.min(1, (czas - t0) / 500)
            const e = 1 - Math.pow(1 - p, 3)
            setKam({ x: a.x + (cel.x - a.x) * e, y: a.y + (cel.y - a.y) * e, z: a.z + (cel.z - a.z) * e })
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
    // widok ustawia tylko wybór miasta; zmiana rozmiaru okna (obrót telefonu, duża mapa) nie cofa przybliżenia
    const pokazane = useRef<string | null>(null)
    useEffect(() => {
        if (!rozmiar.w || !rozmiar.h || pokazane.current === miasto) return
        pokazane.current = miasto
        lec(dopasuj(miasto))
    }, [miasto, rozmiar, dopasuj, lec])

    // ulice dopiero, gdy lista ofert jest gotowa i przeglądarka ma chwilę
    const gotowe = !!oferty && !!kam
    useEffect(() => {
        if (!gotowe) return
        let porzucone = false
        const start = async () => {
            const m = await import('./ulice').catch(() => null)
            if (porzucone || !m || !podklad.current || !kamRef.current) return
            const u = await m.pokazUlice(podklad.current, kamRef.current, setSaUlice).catch(() => null)
            if (porzucone) return u?.usun()
            ulice.current = u
            if (u && kamRef.current) u.ustaw(kamRef.current)
        }
        const idle = 'requestIdleCallback' in window
        const id = idle ? window.requestIdleCallback(() => void start(), { timeout: 2500 }) : setTimeout(() => void start(), 600)
        return () => {
            porzucone = true
            if (idle) window.cancelIdleCallback(id as number)
            else clearTimeout(id)
            ulice.current?.usun()
            ulice.current = null
        }
    }, [gotowe])
    useLayoutEffect(() => {
        if (kam) ulice.current?.ustaw(kam)
    }, [kam])

    const naEkran = useCallback(
        (x: number, y: number, k: Kamera): [number, number] => [rozmiar.w / 2 + (x - mx(k.x)) * swiat(k.z), rozmiar.h / 2 + (y - my(k.y)) * swiat(k.z)],
        [rozmiar]
    )
    const rzut = useCallback((x: number, y: number, k: Kamera) => naEkran(mx(x), my(y), k), [naEkran])

    // lista = oferty widoczne teraz na mapie; najpierw z ceną. Bez zdjęć: 40 zdjęć z serwerów firm to kilka MB
    const widoczne = useMemo(() => {
        if (!kam) return []
        // granice okna w stopniach zamiast rzutowania tysiąca ofert w każdej klatce
        const s = swiat(kam.z)
        const [dx, dy] = [(rozmiar.w / 2 - 6) / s, (rozmiar.h / 2 - 6) / s]
        const [x0, x1, y0, y1] = [dl(mx(kam.x) - dx), dl(mx(kam.x) + dx), szer(my(kam.y) + dy), szer(my(kam.y) - dy)]
        return pula.filter((o) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1)
    }, [pula, kam, rozmiar])
    const lista = useMemo(() => {
        if (grupa) return pula.filter((o) => grupa.includes(o.id))
        const l = widoczne.slice(0, NA_LISCIE)
        const w = wybrana && widoczne.find((o) => o.id === wybrana)
        return w ? [w, ...l.filter((o) => o !== w)] : l
    }, [pula, widoczne, wybrana, grupa])

    // grupy liczone raz na pół stopnia przybliżenia, więc przy przesuwaniu stoją w miejscu
    const stopien = kam ? Math.floor(kam.z * 2) / 2 : null
    const wszystkieGrupy = useMemo(() => (stopien === null ? [] : grupuj(pula, stopien)), [pula, stopien])
    const zajmij = useCallback(() => ulice.current?.zajmij(wszystkieGrupy.filter((g) => g.oferty.length > 1).map((g) => [dl(g.mx), szer(g.my)])), [wszystkieGrupy])
    useEffect(zajmij, [zajmij, saUlice])
    const naMapie = useMemo(() => {
        const kola: { g: Grupa<OfertaMapy>; x: number; y: number }[] = []
        const pojedyncze: { o: OfertaMapy; x: number; y: number }[] = []
        if (kam)
            for (const g of wszystkieGrupy) {
                const [x, y] = naEkran(g.mx, g.my, kam)
                if (x < -20 || x > rozmiar.w + 20 || y < -20 || y > rozmiar.h + 20) continue
                if (g.oferty.length > 1) kola.push({ g, x, y })
                else pojedyncze.push({ o: g.oferty[0], x, y })
            }
        const pierwsza = (o: OfertaMapy) => (o.id === wybrana ? 9 : o.id === wskazana ? 8 : waga(o))
        return { kola, pojedyncze: pojedyncze.sort((a, b) => pierwsza(b.o) - pierwsza(a.o)) }
    }, [wszystkieGrupy, kam, naEkran, rozmiar, wybrana, wskazana])

    // ceny na mapie: nie nachodzą na siebie ani na kółka z grupami; reszta to kropki
    const { piny, kropki } = useMemo(() => {
        const zajete: number[][] = naMapie.kola.map(({ g, x, y }) => {
            const r = rozmiarGrupy(g.oferty.length) / 2 + 2
            return [x - r, y - r, x + r, y + r]
        })
        // bez ulic nazwy miast piszemy sami i mają pierwszeństwo przed cenami
        if (!saUlice && kam)
            for (const [x, y, m] of NAPISY) {
                const [px, py] = napis(rzut(x, y, kam), m)
                zajete.push([px - 42, py - 14, px + 42, py + 14])
            }
        const piny: { o: OfertaMapy; tekst: string; x: number; y: number }[] = []
        const kropki: { o: OfertaMapy; x: number; y: number }[] = []
        for (const { o, x, y } of naMapie.pojedyncze) {
            const wazna = o.id === wybrana || o.id === wskazana
            let tekst = wartosc(o.rabat).duze
            if (!tekst || tekst.length > 9) tekst = wazna ? (/\d+ zł/.exec(tekst)?.[0] ?? '★') : ''
            const sz = tekst.length * 9 + 30
            const b = [x - sz / 2 - 3, y - 48, x + sz / 2 + 3, y - 4]
            const miesciSie = tekst && x > sz / 2 && x < rozmiar.w - sz / 2 && y > 50 && y < rozmiar.h - 8
            if (!miesciSie || (!wazna && zajete.some((z) => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]))) {
                kropki.push({ o, x, y })
                continue
            }
            zajete.push(b)
            piny.push({ o, tekst, x, y })
        }
        return { piny, kropki }
    }, [naMapie, kam, rzut, rozmiar, saUlice, wybrana, wskazana])

    // rysowanie: linia brzegowa (gdy nie ma ulic) i kropki pojedynczych ofert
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
        cx.clearRect(0, 0, rozmiar.w, rozmiar.h)
        if (!saUlice) {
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
        }
        cx.lineWidth = 2
        for (const { o, x, y } of kropki) {
            const wazna = o.id === wybrana || o.id === wskazana
            cx.fillStyle = wazna ? '#CCFF00' : KOLORY.kropka
            cx.strokeStyle = wazna ? KOLORY.brzeg : '#FFFFFF'
            cx.beginPath()
            cx.arc(x, y, wazna ? 9 : 6, 0, 7)
            cx.fill()
            cx.stroke()
        }
    }, [kam, rozmiar, kropki, saUlice, rzut, wybrana, wskazana])

    const naPoczatekListy = () => listaRef.current?.scrollTo({ left: 0, top: 0, behavior: bezRuchu() ? 'auto' : 'smooth' })
    const otworzGrupe = ({ oferty: o }: Grupa<OfertaMapy>) => {
        if (!kam) return
        setWybrana(null)
        if (nierozdzielne(o) || kam.z > MAX_Z - 0.1) {
            setGrupa(o.map((p) => p.id))
            return naPoczatekListy()
        }
        const cel = obejmij(zasieg(o), rozmiar.w, rozmiar.h, 64)
        lec({ ...cel, z: Math.min(MAX_Z, Math.max(cel.z, kam.z + 1)) })
    }
    const zaznacz = (id: string) => {
        setGrupa(null)
        setWybrana(id)
        naPoczatekListy()
    }

    // ---- przesuwanie i przybliżanie ----
    const palce = useRef(new Map<number, { x: number; y: number }>())
    const ruch = useRef(false)
    const punkt = (e: { clientX: number; clientY: number }) => {
        const r = okno.current!.getBoundingClientRect()
        return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const skaluj = useCallback(
        (ile: number, px = rozmiar.w / 2, py = rozmiar.h / 2) => {
            setGrupa(null)
            setKam((k) => k && przyblizona(k, Math.log2(ile), px - rozmiar.w / 2, py - rozmiar.h / 2))
        },
        [rozmiar]
    )
    const przesun = (dx: number, dy: number) => {
        setGrupa(null)
        setKam((k) => k && przesunieta(k, dx, dy))
    }
    useEffect(() => {
        const el = okno.current
        if (!el) return
        const kolko = (e: WheelEvent) => {
            e.preventDefault()
            cancelAnimationFrame(klatka.current)
            const r = el.getBoundingClientRect()
            skaluj(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top)
        }
        // dwa palce zawsze należą do mapy; jeden palec na małej mapie przewija stronę (touch-action w CSS)
        const dwa = (e: TouchEvent) => e.touches.length > 1 && e.preventDefault()
        el.addEventListener('wheel', kolko, { passive: false })
        el.addEventListener('touchmove', dwa, { passive: false })
        return () => {
            el.removeEventListener('wheel', kolko)
            el.removeEventListener('touchmove', dwa)
        }
    }, [skaluj])

    const dotyk = {
        onPointerDown: (e: React.PointerEvent) => {
            cancelAnimationFrame(klatka.current)
            palce.current.set(e.pointerId, punkt(e))
            if (palce.current.size === 1) ruch.current = false
        },
        onPointerMove: (e: React.PointerEvent) => {
            const stary = palce.current.get(e.pointerId)
            if (!stary) return
            const nowy = punkt(e)
            const inny = [...palce.current].find(([id]) => id !== e.pointerId)?.[1]
            if (!inny && !ruch.current && Math.hypot(nowy.x - stary.x, nowy.y - stary.y) < 5) return
            ruch.current = true
            // dopiero teraz, żeby stuknięcie w cenę zostało kliknięciem
            e.currentTarget.setPointerCapture(e.pointerId)
            if (inny) {
                const przed = Math.hypot(stary.x - inny.x, stary.y - inny.y) || 1
                skaluj(Math.hypot(nowy.x - inny.x, nowy.y - inny.y) / przed, (nowy.x + inny.x) / 2, (nowy.y + inny.y) / 2)
            } else przesun(nowy.x - stary.x, nowy.y - stary.y)
            palce.current.set(e.pointerId, nowy)
        },
        onPointerUp: (e: React.PointerEvent) => {
            const bylo = palce.current.delete(e.pointerId)
            if (!bylo || ruch.current || (e.target as Element).closest('button')) return
            // stuknięcie: najbliższa oferta w promieniu palca
            const p = punkt(e)
            let naj: OfertaMapy | null = null
            let d = 26 * 26
            for (const { o, x, y } of kropki) {
                const dd = (x - p.x) ** 2 + (y - p.y) ** 2
                if (dd < d) {
                    d = dd
                    naj = o
                }
            }
            if (naj) zaznacz(naj.id)
        },
        onPointerCancel: (e: React.PointerEvent) => {
            palce.current.delete(e.pointerId)
            if (e.pointerType === 'touch' && !duza) setPodpowiedz(true)
        },
        // koniec przesuwania nad ceną nie jest jej wybraniem
        onClickCapture: (e: React.MouseEvent) => {
            if (!ruch.current) return
            ruch.current = false
            if (e.detail) e.stopPropagation()
        },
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

    useEffect(() => {
        if (!podpowiedz) return
        const id = setTimeout(() => setPodpowiedz(false), 1800)
        return () => clearTimeout(id)
    }, [podpowiedz])
    // duża mapa na telefonie: strona pod spodem stoi, Esc zamyka
    useEffect(() => {
        if (!duza) return
        const esc = (e: KeyboardEvent) => e.key === 'Escape' && setDuza(false)
        document.documentElement.style.overflow = 'hidden'
        window.addEventListener('keydown', esc)
        return () => {
            document.documentElement.style.overflow = ''
            window.removeEventListener('keydown', esc)
        }
    }, [duza])

    const czysc = () => {
        setWybrana(null)
        setGrupa(null)
    }
    const forma = (n: number) => (n === 1 ? 'one' : locale === 'pl' && n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'few' : 'many')
    const ile = (m: string) => bezMiasta.filter((o) => !m || o.miasto === m).length
    const licznik = () => {
        const n = widoczne.length
        return lista.length < n ? t(`strona.mapa.wiecej.${forma(n)}`, { count: n, pokazane: lista.length }) : t(`strona.oferty.${forma(n)}`, { count: n })
    }

    return (
        <section className={duza ? 'mapa duza' : 'mapa'} aria-label={t('strona.mapa.obszar')}>
            <div className="mapa-panel">
                <div className="mapa-glowa">
                    {children}
                    <div className="mapa-filtry">
                        <label>
                            <span className="tylko-czytnik">{t('strona.mapa.kategoria')}</span>
                            <select value={kategoria} onChange={(e) => (setKategoria(e.target.value), czysc())}>
                                <option value="">{t('strona.mapa.wszystkieKat')}</option>
                                {KATEGORIE.map((k) => <option key={k} value={k}>{t(`strona.kategorie.${k}`)}</option>)}
                            </select>
                        </label>
                        {okazje.length > 0 && (
                            <label>
                                <span className="tylko-czytnik">{t('strona.mapa.okazja')}</span>
                                <select value={okazja} onChange={(e) => (setOkazja(e.target.value), czysc())}>
                                    <option value="">{t('strona.mapa.wszystkieOk')}</option>
                                    {okazje.map((o) => <option key={o.slug} value={o.slug}>{locale === 'en' ? o.labelEn : o.label}</option>)}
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
                                czysc()
                                if (m === miasto) lec(dopasuj(m))
                                else setMiasto(m)
                            }}
                        >
                            {t(m ? `strona.miasta.${m}` : 'strona.start.wszedzie')}{oferty && <span>{ile(m)}</span>}
                        </button>
                    ))}
                </div>
                <div className="mapa-pasek">
                    <p className="mapa-stan" role="status">
                        {blad ? (
                            <>{t('strona.mapa.blad')} <button type="button" onClick={() => void wczytaj()}>{t('strona.mapa.jeszcze')}</button></>
                        ) : !oferty ? t('strona.mapa.wczytuje') : grupa ? (
                            <>{t(`strona.mapa.razem.${forma(grupa.length)}`, { count: grupa.length })} <button type="button" onClick={() => setGrupa(null)}>{t('strona.mapa.cala')}</button></>
                        ) : lista.length ? licznik() : (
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
                    <button type="button" className="mapa-duza" onClick={() => setDuza(!duza)}>{t(duza ? 'strona.mapa.zamknij' : 'strona.mapa.powieksz')}</button>
                </div>
                <ul className="mapa-lista" ref={listaRef} aria-label={t('strona.mapa.lista')}>
                    {lista.map((o) => {
                        const v = wartosc(o.rabat)
                        return (
                            <li
                                key={o.id}
                                className={o.id === wybrana ? 'on' : undefined}
                                onMouseEnter={() => setWskazana(o.id)}
                                onMouseLeave={() => setWskazana(null)}
                                onFocus={() => setWskazana(o.id)}
                                onBlur={() => setWskazana(null)}
                            >
                                <a href={promo(o.id)} className="mapa-karta">
                                    <span className="f">
                                        <b className={v.duze.length > 6 ? 'dl' : undefined}>{bezSierot(v.duze)}</b>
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
                <div ref={podklad} className="mapa-ulice" aria-hidden="true" />
                <div ref={okno} className="mapa-pole" tabIndex={0} role="group" aria-label={t('strona.mapa.obszar')} {...dotyk}>
                    <canvas ref={plotno} aria-hidden="true" />
                    {kam && !saUlice &&
                        NAPISY.map(([x, y, m]) => {
                            const [px, py] = napis(rzut(x, y, kam), m)
                            return (
                                <div key={m} className="mapa-napis" style={{ left: px, top: py }} aria-hidden="true">
                                    {t(`strona.miasta.${m}`)}
                                </div>
                            )
                        })}
                    {naMapie.kola.map(({ g, x, y }) => {
                        const n = g.oferty.length
                        const on = g.oferty.some((o) => o.id === wybrana || o.id === wskazana || grupa?.includes(o.id))
                        const bok = rozmiarGrupy(n)
                        return (
                            <button
                                key={`g${g.oferty[0].id}`}
                                type="button"
                                className={on ? 'mapa-grupa on' : 'mapa-grupa'}
                                style={{ left: x, top: y, width: bok, height: bok }}
                                aria-label={t(`strona.mapa.grupa.${forma(n)}`, { count: n })}
                                onClick={() => otworzGrupe(g)}
                            >
                                {n}
                            </button>
                        )
                    })}
                    {piny.map(({ o, tekst, x, y }) => (
                        <button
                            key={o.id}
                            type="button"
                            className={o.id === wskazana ? 'mapa-pin on' : 'mapa-pin'}
                            style={{ left: x, top: y }}
                            aria-pressed={o.id === wybrana}
                            aria-label={`${tekst}, ${o.tytul}`}
                            onClick={() => zaznacz(o.id)}
                        >
                            {tekst}
                        </button>
                    ))}
                </div>
                {podpowiedz && <p className="mapa-podpowiedz">{t('strona.mapa.dwaPalce')}</p>}
                <div className="mapa-zoom">
                    <button type="button" onClick={() => skaluj(1.6)} aria-label={t('strona.mapa.przybliz')}>+</button>
                    <button type="button" onClick={() => skaluj(1 / 1.6)} aria-label={t('strona.mapa.oddal')}>−</button>
                </div>
                <p className="mapa-info">
                    <span className="legenda">{t('strona.mapa.legenda')}. {t('strona.mapa.przyblizone')} </span>
                    {saUlice ? (
                        <>
                            <a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a>{' '}
                            <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
                        </>
                    ) : (
                        <>{t('strona.mapa.linia')} <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></>
                    )}
                </p>
            </div>
        </section>
    )
}
