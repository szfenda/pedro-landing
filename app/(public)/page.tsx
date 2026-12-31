import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'
import JsonLd from '@/components/seo/JsonLd'
import BlokOkazji from '@/components/strona/BlokOkazji'
import LinkAplikacji from '@/components/strona/LinkAplikacji'
import LinkFirmy from '@/components/strona/LinkFirmy'
import MartweZdjecia from '@/components/strona/MartweZdjecia'
import DolnyPasek from '@/components/strona/DolnyPasek'
import Mozaika from '@/components/strona/Mozaika'
import Mapka from '@/components/strona/Mapka'
import { KafelkiKategorii, PoleSzukania, Szukanie, Wyniki } from '@/components/strona/Szukanie'
import TelefonZOfertami, { type OfertaTelefonu } from '@/components/strona/TelefonZOfertami'
import { Nazwany } from '@/components/strona/J'
import T, { TLiczba } from '@/components/strona/T'
import { naKarte, wartosc } from '@/lib/cena'
import { telefonDnia, zestawDnia } from '@/lib/rotacja'
import { socialLinks } from '@/lib/assets'
import { ZWYKLY, okazjaNaDzis, ulozMozaike } from '@/lib/okazje'
import { findSeason, groupSections, mentionsAlcohol, seasonPromos, warsawDay } from '@/lib/season'
import { CATEGORIES, CITIES, SITE_URL, buildPages, getFirmCount, getSeoData, type SeoPromo } from '@/lib/seoPromos'
import { tylkoLekkie } from '@/lib/zdjecia'
import pl from '@/messages/pl.json'

// T-089: dane z dziennej kopii; przelicza cron (rano i po północy), 48 h to tylko zapas
export const revalidate = 172800

// T-161: reszta metadanych z app/layout.tsx
export const metadata: Metadata = { alternates: { canonical: `${SITE_URL}/` } }

const ORGANIZATION = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'PEDRO',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/android-chrome-512x512.png`,
    sameAs: Object.values(socialLinks),
}
const WEBSITE = {
    '@type': 'WebSite',
    name: 'PEDRO',
    url: `${SITE_URL}/`,
    inLanguage: 'pl',
    publisher: { '@id': ORGANIZATION['@id'] },
}
const PYTANIA = [1, 2, 3, 4, 5, 6] as const
const faq = pl.strona.faq as Record<string, string>
const FAQ_LD = {
    '@type': 'FAQPage',
    mainEntity: PYTANIA.map((n) => ({
        '@type': 'Question',
        name: faq[`q${n}`],
        acceptedAnswer: { '@type': 'Answer', text: faq[`a${n}`] },
    })),
}
const TERMINY = pl.okazje as Record<string, { nazwa?: string; termin?: string }>

const naTelefon = (p: SeoPromo): OfertaTelefonu => {
    const v = wartosc(p.discountText)
    return { id: p.id, teraz: v.duze, bylo: v.stara ?? '', tytul: p.title, firma: p.businessName }
}

/** Kategorie z mniej niż 3 ofertami nie mają strony; dopisek domyka sumę do licznika miasta. */
function Reszta({ miasto }: { miasto: { count: number; categories: { count: number }[] } }) {
    const n = miasto.count - miasto.categories.reduce((s, k) => s + k.count, 0)
    return n > 0 ? <span><T k="strona.gdzie.pozostale" p={{ liczba: n }} /></span> : null
}

export default async function Home() {
    const [data, firmy] = await Promise.all([getSeoData(), getFirmCount()])
    const now = new Date()
    const dzien = warsawDay(now)
    const okazja = okazjaNaDzis(dzien, process.env.OKAZJA_PODGLAD)
    const sezon = findSeason(okazja.id)
    const wszystkie = await tylkoLekkie(data?.promos ?? [])
    // góra strony: tylko prawdziwe zdjęcia (bez logo i plakatów), za to mogą być cięższe
    const doGory = (await tylkoLekkie(data?.promos ?? [], true)).filter((p) => !mentionsAlcohol(p))
    const bezAlkoholu = wszystkie.filter((p) => !mentionsAlcohol(p))
    const sezonowe = sezon ? seasonPromos(wszystkie, sezon) : []
    // za mało ofert na okazję (np. brak danych) → zwykły dzień
    const trwa = sezon && sezonowe.length >= 3 ? sezon : null
    const pula = trwa ? seasonPromos(doGory, trwa) : doGory

    // oferty na górze: nowy zestaw co noc (lib/rotacja.ts), całe Trójmiasto i każde miasto osobno
    let gora: SeoPromo[] = []
    const miasta = ['', ...CITIES.map((c) => c.slug)].map((slug) => {
        const zMiasta = (p: SeoPromo) => !slug || p.citySlug === slug
        const wybrane = zestawDnia(pula.filter(zMiasta), { dzien, przypiete: okazja.naGorze }).map((w) => w.p).filter((p) => !trwa || p.imageUrl)
        // mała okazja: dopełniamy zwykłymi ofertami ze zdjęciem, żeby siatka była pełna
        if (wybrane.length < 8 && trwa) wybrane.push(...zestawDnia(doGory.filter((p) => zMiasta(p) && !wybrane.some((w) => w.businessName === p.businessName)), { dzien, limit: 8 - wybrane.length }).map((w) => w.p))
        // tylko pełne rzędy po cztery
        if (wybrane.length > 4) wybrane.splice(wybrane.length - (wybrane.length % 4))
        if (!slug) gora = wybrane
        return {
            slug,
            liczba: (trwa ? sezonowe : wszystkie).filter(zMiasta).length,
            oferty: ulozMozaike(wybrane.map(naKarte)),
        }
    })
    const widoczneMiasta = miasta.filter((m) => m.liczba > 0)
    const strony = data ? buildPages(data, now) : null
    const razem = wszystkie.length
    // bez JS kafelek kategorii prowadzi do miasta z największą liczbą jej ofert
    const kategorie = CATEGORIES.flatMap((c) => {
        const liczba = wszystkie.filter((p) => p.categoryId === c.id).length
        const cel = (strony?.cities ?? []).flatMap((m) => m.categories.filter((k) => k.path.endsWith(`/${c.slug}/`))).sort((a, b) => b.count - a.count)[0]
        return liczba && cel ? [{ id: c.id, liczba, href: cel.path }] : []
    })
    const grupy = trwa
        ? groupSections(sezonowe, trwa).map((s) => ({ id: s.id, liczba: s.promos.length, oferty: [...s.promos].sort((a, b) => Number(!!b.imageUrl) - Number(!!a.imageUrl)).slice(0, 10).map(naKarte) }))
        : []
    const { kolor, na, jasny, tusz } = (trwa ? okazja : ZWYKLY).barwy
    const barwy = { '--kolor': kolor, '--na': na, '--jasny': jasny, '--tusz': tusz } as CSSProperties
    const id = trwa ? okazja.id : 'zwykly'

    return (
        <div className="z-dolnym" style={barwy}>
            <JsonLd data={ORGANIZATION} />
            <JsonLd data={WEBSITE} />
            <JsonLd data={FAQ_LD} />
            <MartweZdjecia />
            <Szukanie>
            <div className={`gora-strony${id === 'zwykly' ? '' : ' okazyjna'}`}>
                <Navigation />
                <div className="szer pierwszy">
                    <div className="haslo">
                        <h1><T k={`okazje.${id}.naglowek`} /></h1>
                        <p>
                            {trwa ? (
                                <><strong><T k={`okazje.${id}.termin`} />.</strong> <T k={`okazje.${id}.wstep`} /></>
                            ) : razem ? (
                                <><strong><TLiczba k="strona.promocje" n={razem} /></strong> <T k="strona.start.opis" /></>
                            ) : (
                                <T k="strona.start.opisBezLiczby" />
                            )}
                        </p>
                        {razem > 0 ? <PoleSzukania /> : <LinkAplikacji miejsce="hero" className="przycisk limonkowy"><T k="strona.menu.otworz" /></LinkAplikacji>}
                    </div>
                    <div className="szop-telefon">
                        <TelefonZOfertami oferty={telefonDnia(pula, { dzien, przypiete: okazja.telefon }, gora).map(naTelefon)} />
                    </div>
                </div>
            </div>
            <main className="strona glowna">
                <Nazwany jako="nav" className="pas" nazwa={{ pl: 'Oferty', en: 'Offers' }}>
                    <div className="szer">
                        {(strony?.occasions ?? []).map((o) => {
                            const slug = o.path.split('/')[3]
                            return (
                                <Link key={o.path} href={o.path}>
                                    {TERMINY[slug]?.nazwa ? <T k={`okazje.${slug}.nazwa`} /> : o.label}
                                    {TERMINY[slug]?.termin && <small><T k={`okazje.${slug}.termin`} /></small>}
                                </Link>
                            )
                        })}
                        <Link href="/mapa/"><T k="strona.gdzie.mapa" /></Link>
                        <Link href="/szop/"><T k="strona.stopka.szop" /></Link>
                    </div>
                </Nazwany>

                {widoczneMiasta.length > 0 && (
                    <section className="szer oferty" id="oferty">
                        <Wyniki>
                            <Mozaika miasta={widoczneMiasta} />
                        </Wyniki>
                    </section>
                )}

                {trwa ? (
                    <BlokOkazji
                        id={okazja.id}
                        strona={trwa.path}
                        liczba={sezonowe.length}
                        grupy={grupy}
                    />
                ) : (
                    strony && strony.occasions.length > 0 && (
                        <section className="okazja" id="okazja">
                            <div className="szer">
                                <img className="biegnie" src="/assets/a/biegnie.webp" alt="" width={560} height={489} loading="lazy" />
                                <h2><T k="strona.okazja.nadchodzi" /></h2>
                                <p className="tekst"><T k="strona.okazja.nadchodziOpis" /></p>
                                <div className="nadchodza">
                                    {strony.occasions.map((o) => {
                                        const slug = o.path.split('/')[3]
                                        return (
                                            <Link key={o.path} href={o.path}>
                                                <small>{TERMINY[slug]?.termin && <T k={`okazje.${slug}.termin`} />}</small>
                                                <strong>{TERMINY[slug]?.nazwa ? <T k={`okazje.${slug}.nazwa`} /> : o.label}</strong>
                                                <span><TLiczba k="strona.oferty" n={o.count} /></span>
                                            </Link>
                                        )
                                    })}
                                </div>
                            </div>
                        </section>
                    )
                )}

                {kategorie.length > 0 && (
                    <section className="szer blok" id="kategorie">
                        <h2><T k="strona.rubryki.tytul" /></h2>
                        <KafelkiKategorii kategorie={kategorie} />
                    </section>
                )}

                {razem > 0 && (
                    <section className="szer" id="mapa">
                        <div className="mapka">
                            <div>
                                <h2><T k="strona.mapka.tytul" /></h2>
                                <p><T k="strona.mapka.opis" /></p>
                                <Link href="/mapa/" className="przycisk limonkowy"><T k="strona.mapka.otworz" /></Link>
                            </div>
                            <Mapka promos={bezAlkoholu} />
                        </div>
                    </section>
                )}

                {strony && (
                    <section className="gdzie" id="miasta">
                        <div className="szer">
                            <h2><T k="strona.gdzie.tytul" /></h2>
                            <ol>
                                {strony.cities.map((c) => (
                                    <li key={c.city.slug}>
                                        <h3>
                                            <Link href={c.path}><T k={`strona.miasta.${c.city.slug}`} /></Link>
                                            <span>{c.count}</span>
                                        </h3>
                                        <p>
                                            {c.categories.map((l) => (
                                                <Link key={l.path} href={l.path}>
                                                    <T k={`strona.kategorie.${CATEGORIES.find((k) => l.path.endsWith(`/${k.slug}/`))!.id}`} /> {l.count}
                                                </Link>
                                            ))}
                                            <Reszta miasto={c} />
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </section>
                )}

                <section className="jak" id="o-nas">
                    <div className="szer">
                        <div>
                            <h2><T k="strona.coTo.tytul" /></h2>
                            <ol className="kroki">
                                {[1, 2, 3].map((n) => (
                                    <li key={n}>
                                        <div>
                                            <h3><T k={`strona.coTo.k${n}`} /></h3>
                                            <p><T k={`strona.coTo.k${n}o`} /></p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                            <p className="definicja"><T k="strona.coTo.definicja" /></p>
                        </div>
                        <img src="/assets/a/kciuk.webp" alt={pl.strona.coTo.szop} width={560} height={574} loading="lazy" />
                    </div>
                </section>

                <section className="szer firmy" id="firmy">
                    <div className="karta-firm" id="dla-biznesu">
                        <h2><T k="strona.firmy.tytul" /></h2>
                        <p className="obietnica"><T k="strona.firmy.beta" /></p>
                        <ul>
                            {firmy !== null && <li><TLiczba k="strona.firmy.licznik" n={firmy} /></li>}
                            {[2, 3].map((n) => <li key={n}><T k={`strona.firmy.p${n}`} /></li>)}
                        </ul>
                        <LinkFirmy className="przycisk limonkowy"><T k="strona.firmy.dodaj" /></LinkFirmy>
                        <Link className="odsylacz" href="/kontakt/?temat=oferta"><T k="strona.firmy.popraw" /></Link>
                    </div>
                    <picture>
                        <source media="(max-width: 860px)" srcSet="/assets/a/firma.webp" width={420} height={224} />
                        <img src="/assets/a/zaglada.webp" alt="" width={420} height={634} loading="lazy" />
                    </picture>
                </section>

                <section className="szer pytania" id="pytania">
                    <h2 id="faq"><T k="strona.faq.tytul" /></h2>
                    <div>
                        {PYTANIA.map((n) => (
                            <details className="pytanie" key={n} open={n === 1}>
                                <summary><T k={`strona.faq.q${n}`} /></summary>
                                <p><T k={`strona.faq.a${n}`} /></p>
                            </details>
                        ))}
                    </div>
                </section>
            </main>
            </Szukanie>
            <Footer />
            <DolnyPasek>
                <LinkAplikacji miejsce="sticky" className="przycisk">
                    {razem ? <TLiczba k="strona.start.dolny" n={razem} /> : <T k="strona.menu.otworz" />}
                </LinkAplikacji>
            </DolnyPasek>
        </div>
    )
}
