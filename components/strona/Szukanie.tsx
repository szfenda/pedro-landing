'use client'

/**
 * Szukanie po ofertach (T-172). `Szukanie` trzyma stan, `PoleSzukania` i `Wyniki` mogą stać w różnych miejscach strony
 * (na głównej pole jest w fioletowym nagłówku, a wyniki pod nim). Dane wczytują się dopiero przy pierwszym użyciu.
 */
import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import KafelOferty from './KafelOferty'
import { odmiana } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'
import { zWiersza, type OfertaMapy, type WierszMapy } from '@/lib/mapa'
import { WEB_APP_URL, promoUrl } from '@/lib/publicPromos'
import { SZYBKIE, szukaj } from '@/lib/szukaj'

const NA_STRONIE = 24
const MIASTA = ['', 'gdansk', 'gdynia', 'sopot', 'okolice']

// jedno pobranie na wizytę, wspólne dla całej strony; po błędzie można spróbować jeszcze raz
let dane: Promise<OfertaMapy[]> | null = null
const pobierz = () =>
    (dane ??= fetch('/mapa-dane/')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: { oferty: WierszMapy[] }) => j.oferty.map(zWiersza))
        .catch((e) => {
            dane = null
            throw e
        }))

interface Stan {
    q: string
    miasto: string
    kategoria: string
    stale?: string
    stalaKategoria?: string
    czynne: boolean
    oferty: OfertaMapy[] | null
    blad: boolean
    wczytaj: () => void
    zapytaj: (slowo: string, pokaz?: boolean) => void
    ustawMiasto: (m: string) => void
    ustawKategorie: (k: string) => void
    pokazCalosc: () => void
    pokazWyniki: () => void
    wyczysc: () => void
    wynikiRef: React.RefObject<HTMLDivElement | null>
}
const Kontekst = createContext<Stan | null>(null)
const useSzukanie = () => {
    const s = useContext(Kontekst)
    if (!s) throw new Error('Szukanie: brak dostawcy')
    return s
}

/** `miasto`/`kategoria`: szukanie w obrębie strony z listą. */
export function Szukanie({ miasto: stale, kategoria: stalaKategoria, children }: { miasto?: string; kategoria?: string; children: ReactNode }) {
    const [q, setQ] = useState('')
    const [miasto, ustawMiasto] = useState(stale ?? '')
    const [kategoria, setKategoria] = useState(stalaKategoria ?? '')
    const [calosc, setCalosc] = useState(false)
    const [oferty, setOferty] = useState<OfertaMapy[] | null>(null)
    const [blad, setBlad] = useState(false)
    const wynikiRef = useRef<HTMLDivElement>(null)

    const wczytaj = useCallback(() => {
        setBlad(false)
        pobierz().then(setOferty, () => setBlad(true))
    }, [])
    const pokazWyniki = useCallback(() => {
        // po narysowaniu wyników; przewijamy tylko, gdy ich nie widać
        requestAnimationFrame(() => {
            const el = wynikiRef.current
            const y = el?.getBoundingClientRect().top ?? 0
            if (el && (y > window.innerHeight * 0.6 || y < 0)) {
                el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
            }
        })
    }, [])
    const zapytaj = useCallback(
        (slowo: string, pokaz = false) => {
            setQ(slowo)
            wczytaj()
            if (pokaz) pokazWyniki()
        },
        [wczytaj, pokazWyniki]
    )
    const ustawKategorie = useCallback(
        (k: string) => {
            setKategoria(k)
            setQ('')
            wczytaj()
            pokazWyniki()
        },
        [wczytaj, pokazWyniki]
    )
    const wyczysc = useCallback(() => {
        setQ('')
        setCalosc(false)
        ustawMiasto(stale ?? '')
        setKategoria(stalaKategoria ?? '')
    }, [stale, stalaKategoria])

    // link z gotowym pytaniem: /?szukaj=pizza
    useEffect(() => {
        const s = new URLSearchParams(window.location.search).get('szukaj')
        if (s) zapytaj(s.slice(0, 60), true)
    }, [zapytaj])

    const czynne = calosc || !!q.trim() || (!!kategoria && kategoria !== stalaKategoria)
    return (
        <Kontekst.Provider
            value={{
                q, miasto, kategoria, stale, stalaKategoria, czynne, oferty, blad, wczytaj, zapytaj, ustawMiasto, ustawKategorie, pokazWyniki, wyczysc, wynikiRef,
                pokazCalosc: () => (setCalosc(true), wczytaj()),
            }}
        >
            {children}
        </Kontekst.Provider>
    )
}

function WyborMiasta({ podpis = false }: { podpis?: boolean }) {
    const { t } = useTranslation()
    const { miasto, ustawMiasto } = useSzukanie()
    return (
        <label className="gdzie-szukac">
            <span className={podpis ? 'podpis' : 'tylko-czytnik'}>{t('strona.szukaj.gdzie')}</span>
            <select value={miasto} onChange={(e) => ustawMiasto(e.target.value)}>
                {MIASTA.map((m) => <option key={m} value={m}>{t(`strona.miasta.${m}`)}</option>)}
            </select>
        </label>
    )
}

export function PoleSzukania() {
    const { t } = useTranslation()
    const { q, stale, stalaKategoria, wczytaj, zapytaj, pokazWyniki } = useSzukanie()
    const pole = useRef<HTMLInputElement>(null)
    // wolny telefon: ktoś zdążył coś wpisać, zanim strona ruszyła; React nie zgłasza wtedy zmiany pola
    useEffect(() => {
        const wpisane = pole.current?.value.trim()
        if (wpisane) zapytaj(wpisane.slice(0, 60))
        // tylko raz, na starcie
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    return (
        <div className="szukajka">
            {/* zanim ruszy JS, Enter i „Poluj” otwierają stronę główną z gotowym pytaniem */}
            <form
                action="/"
                method="get"
                role="search"
                onSubmit={(e) => {
                    e.preventDefault()
                    if (!q.trim()) return pole.current?.focus()
                    pole.current?.blur()
                    wczytaj()
                    pokazWyniki()
                }}
            >
                <label className="pole">
                    <span className="podpis">{t('strona.szukaj.etykieta')}</span>
                    <input
                        ref={pole}
                        type="search"
                        name="szukaj"
                        value={q}
                        maxLength={60}
                        autoComplete="off"
                        enterKeyHint="search"
                        placeholder={t('strona.szukaj.przyklad')}
                        onFocus={wczytaj}
                        onChange={(e) => zapytaj(e.target.value)}
                    />
                </label>
                {stale === undefined && <WyborMiasta podpis />}
                <button type="submit" className="przycisk">{t('strona.szukaj.szukaj')}</button>
            </form>
            {!stalaKategoria && (
                <div className="szybkie" role="group" aria-label={t('strona.szukaj.szybkie')}>
                    {SZYBKIE.map(([k, s]) => (
                        <button key={k} type="button" aria-pressed={q.trim() === s} onClick={() => zapytaj(q.trim() === s ? '' : s, true)}>
                            {t(`strona.szukaj.chipy.${k}`)}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

/** Bez pytania widać `children` (zwykłą listę). `razem`: ile jest wszystkich ofert, gdy lista pod spodem jest skrócona. */
export function Wyniki({ razem, children }: { razem?: number; children: ReactNode }) {
    const { t, locale } = useTranslation()
    const { q, miasto, kategoria, stale, stalaKategoria, czynne, oferty, blad, wczytaj, wyczysc, ustawMiasto, pokazCalosc, wynikiRef } = useSzukanie()
    const pytanie = useDeferredValue(q)
    const [strony, setStrony] = useState(1)
    useEffect(() => setStrony(1), [q, miasto, kategoria])

    const wynik = useMemo(
        () => (czynne ? szukaj((oferty ?? []).filter((o) => (!miasto || o.miasto === miasto) && (!kategoria || o.kategoria === kategoria)), pytanie) : []),
        [czynne, oferty, miasto, kategoria, pytanie]
    )
    const n = wynik.length
    const ile = strony * NA_STRONIE
    const slowo = q.trim() || (kategoria && kategoria !== stalaKategoria ? t(`strona.kategorie.${kategoria}`) : '')
    const liczba = locale === 'pl' ? odmiana(n, 'oferta', 'oferty', 'ofert') : `${n} ${n === 1 ? 'offer' : 'offers'}`
    const wezej = !!(miasto || stalaKategoria)

    return (
        <div ref={wynikiRef} className="miejsce-wynikow">
            {czynne && (
                <section className="wyniki" aria-label={t('strona.szukaj.wyniki')}>
                    <div className="stan-wynikow">
                        <h2 role="status">
                            {blad ? t('strona.szukaj.blad') : !oferty ? t('strona.mapa.wczytuje') : n ? <>{slowo && `${slowo}: `}{liczba}</> : t('strona.szukaj.pusto', { slowo })}
                        </h2>
                        {stale === undefined && !blad && <WyborMiasta />}
                        {blad ? (
                            <button type="button" className="przycisk" onClick={wczytaj}>{t('strona.mapa.jeszcze')}</button>
                        ) : (
                            <button type="button" className="tekstowy" onClick={wyczysc}>{t('strona.szukaj.wyczysc')}</button>
                        )}
                    </div>
                    {oferty && !blad && !n && (
                        <div className="pusto">
                            <img src="/assets/a/biegnie.webp" alt="" width={560} height={489} loading="lazy" />
                            <div>
                                <p>{t(wezej ? 'strona.szukaj.pustoGdzie' : 'strona.szukaj.pustoRada')}</p>
                                {wezej && slowo && <a className="przycisk limonkowy" href={`/?szukaj=${encodeURIComponent(slowo)}`} onClick={(e) => {
                                    // na stronie głównej wystarczy zdjąć miasto, bez przeładowania
                                    if (stale !== undefined) return
                                    e.preventDefault()
                                    ustawMiasto('')
                                }}>{t('strona.szukaj.wszedzie')}</a>}
                                <a className="odsylacz" href={`${WEB_APP_URL}/?utm_source=landing&utm_medium=search&utm_campaign=pusto`}>{t('strona.start.wszystkie')}</a>
                            </div>
                        </div>
                    )}
                    {n > 0 && !blad && (
                        <ul className="karty">
                            {wynik.slice(0, ile).map((o) => (
                                <li key={o.id}><KafelOferty o={o} href={promoUrl(o.id)} termin /></li>
                            ))}
                        </ul>
                    )}
                    {n > ile && <p className="dalej"><button type="button" className="przycisk limonkowy" onClick={() => setStrony(strony + 1)}>{t('strona.szukaj.wiecej')}</button></p>}
                </section>
            )}
            <div hidden={czynne}>{children}</div>
            {razem && !czynne && (
                <p className="dalej"><button type="button" className="przycisk limonkowy" onClick={pokazCalosc}>{t('strona.szukaj.pokazWszystkie', { liczba: razem })}</button></p>
            )}
        </div>
    )
}

/** Kafelki kategorii na stronie głównej: z JS filtrują oferty na miejscu, bez JS prowadzą na stronę kategorii. */
export function KafelkiKategorii({ kategorie }: { kategorie: { id: string; liczba: number; href: string }[] }) {
    const { t } = useTranslation()
    const { ustawKategorie } = useSzukanie()
    return (
        <ul className="kategorie">
            {kategorie.map((k) => (
                <li key={k.id}>
                    <a
                        href={k.href}
                        onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                            e.preventDefault()
                            ustawKategorie(k.id)
                        }}
                    >
                        <b>{t(`strona.kategorie.${k.id}`)}</b> <span>{k.liczba}</span>
                    </a>
                </li>
            ))}
        </ul>
    )
}

/** Pole i wyniki razem: strony /promocje/… */
export default function Szukajka({ miasto, kategoria, razem, children }: { miasto?: string; kategoria?: string; razem?: number; children: ReactNode }) {
    return (
        <Szukanie miasto={miasto} kategoria={kategoria}>
            <PoleSzukania />
            <Wyniki razem={razem}>{children}</Wyniki>
        </Szukanie>
    )
}
