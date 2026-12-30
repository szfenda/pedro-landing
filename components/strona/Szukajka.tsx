'use client'

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import KafelOferty from './KafelOferty'
import { odmiana } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'
import { zWiersza, type OfertaMapy, type WierszMapy } from '@/lib/mapa'
import { WEB_APP_URL, promoUrl } from '@/lib/publicPromos'
import { SZYBKIE, szukaj } from '@/lib/szukaj'

const NA_STRONIE = 24
const MIASTA = ['', 'gdansk', 'gdynia', 'sopot', 'okolice']
// jedno pobranie na wizytę, wspólne dla wszystkich pól szukania
let dane: Promise<OfertaMapy[]> | null = null
const pobierz = () =>
    (dane ??= fetch('/mapa-dane/')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: { oferty: WierszMapy[] }) => j.oferty.map(zWiersza))
        .catch((e) => {
            dane = null
            throw e
        }))

/**
 * Szukanie po ofertach (T-172). Dane wczytują się dopiero, gdy ktoś dotknie pola, więc start strony jest bez zmian.
 * Bez pytania widać `children` (zwykłą listę). `miasto`/`kategoria`: szukanie w obrębie strony z listą.
 */
export default function Szukajka({
    miasto: stale,
    kategoria,
    razem,
    children,
}: {
    miasto?: string
    kategoria?: string
    /** wszystkich ofert na tej stronie, gdy lista pod spodem jest skrócona */
    razem?: number
    children: ReactNode
}) {
    const { t, locale } = useTranslation()
    const [q, setQ] = useState('')
    const [miasto, setMiasto] = useState(stale ?? '')
    const [calosc, setCalosc] = useState(false)
    const [oferty, setOferty] = useState<OfertaMapy[] | null>(null)
    const [blad, setBlad] = useState(false)
    const [ile, setIle] = useState(NA_STRONIE)
    const pole = useRef<HTMLInputElement>(null)
    const pytanie = useDeferredValue(q)
    const czynne = calosc || !!q.trim()

    const wczytaj = useCallback(() => {
        setBlad(false)
        pobierz().then(setOferty, () => setBlad(true))
    }, [])
    const zapytaj = useCallback(
        (slowo: string) => {
            setQ(slowo)
            setIle(NA_STRONIE)
            wczytaj()
        },
        [wczytaj]
    )
    // link z gotowym pytaniem: /?szukaj=pizza
    useEffect(() => {
        const s = new URLSearchParams(window.location.search).get('szukaj')
        if (s) zapytaj(s.slice(0, 60))
    }, [zapytaj])

    const wynik = useMemo(
        () => szukaj((oferty ?? []).filter((o) => (!miasto || o.miasto === miasto) && (!kategoria || o.kategoria === kategoria)), pytanie),
        [oferty, miasto, kategoria, pytanie]
    )
    const wyczysc = () => {
        setQ('')
        setCalosc(false)
        setMiasto(stale ?? '')
        pole.current?.focus()
    }
    const n = wynik.length
    const liczba = locale === 'pl' ? odmiana(n, 'oferta', 'oferty', 'ofert') : `${n} ${n === 1 ? 'offer' : 'offers'}`
    const slowo = q.trim()

    return (
        <div className="szukajka">
            <form role="search" onSubmit={(e) => (e.preventDefault(), wczytaj(), pole.current?.blur())}>
                <label className="pole">
                    <span className="tylko-czytnik">{t('strona.szukaj.etykieta')}</span>
                    <input
                        ref={pole}
                        type="search"
                        value={q}
                        maxLength={60}
                        autoComplete="off"
                        enterKeyHint="search"
                        placeholder={t('strona.szukaj.przyklad')}
                        onFocus={wczytaj}
                        onChange={(e) => zapytaj(e.target.value)}
                    />
                </label>
                {stale === undefined && (
                    <label className="gdzie-szukac">
                        <span className="tylko-czytnik">{t('strona.start.miasto')}</span>
                        <select value={miasto} onChange={(e) => (setMiasto(e.target.value), setIle(NA_STRONIE))}>
                            {MIASTA.map((m) => <option key={m} value={m}>{t(`strona.miasta.${m}`)}</option>)}
                        </select>
                    </label>
                )}
                <button type="submit" className="przycisk">{t('strona.szukaj.szukaj')}</button>
            </form>
            {!kategoria && (
                <div className="szybkie" role="group" aria-label={t('strona.szukaj.szybkie')}>
                    {SZYBKIE.map(([k, s]) => (
                        <button key={k} type="button" aria-pressed={slowo === s} onClick={() => zapytaj(slowo === s ? '' : s)}>
                            {t(`strona.szukaj.chipy.${k}`)}
                        </button>
                    ))}
                </div>
            )}
            {czynne && (
                <section className="wyniki" aria-label={t('strona.szukaj.wyniki')}>
                    <div className="stan-wynikow">
                        <p role="status">
                            {blad ? t('strona.szukaj.blad') : !oferty ? t('strona.mapa.wczytuje') : n ? <><strong>{liczba}</strong>{slowo && ` · ${slowo}`}</> : t('strona.szukaj.pusto', { slowo })}
                        </p>
                        {blad ? (
                            <button type="button" onClick={wczytaj}>{t('strona.mapa.jeszcze')}</button>
                        ) : (
                            <button type="button" onClick={wyczysc}>{t('strona.szukaj.wyczysc')}</button>
                        )}
                    </div>
                    {oferty && !n && (
                        <div className="pusto">
                            <p>{t(miasto || kategoria ? 'strona.szukaj.pustoGdzie' : 'strona.szukaj.pustoRada')}</p>
                            {(miasto || kategoria) && <a className="przycisk" href={`/?szukaj=${encodeURIComponent(slowo)}`}>{t('strona.szukaj.wszedzie')}</a>}{' '}
                            <a className="odsylacz" href={`${WEB_APP_URL}/?utm_source=landing&utm_medium=search&utm_campaign=pusto`}>{t('strona.start.wszystkie')}</a>
                        </div>
                    )}
                    <ul className="karty">
                        {wynik.slice(0, ile).map((o) => (
                            <li key={o.id}><KafelOferty o={o} href={promoUrl(o.id)} termin /></li>
                        ))}
                    </ul>
                    {n > ile && <button type="button" className="przycisk" onClick={() => setIle(ile + NA_STRONIE)}>{t('strona.szukaj.wiecej')}</button>}
                </section>
            )}
            <div hidden={czynne}>{children}</div>
            {razem && !czynne && (
                <button type="button" className="przycisk mt-8" onClick={() => (setCalosc(true), wczytaj())}>{t('strona.szukaj.pokazWszystkie', { liczba: razem })}</button>
            )}
        </div>
    )
}
