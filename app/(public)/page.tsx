import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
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
import Szukajka from '@/components/strona/Szukajka'
import T, { TLiczba } from '@/components/strona/T'
import { bezSierot, krotkiTytul, naKarte, wartosc } from '@/lib/cena'
import { socialLinks } from '@/lib/assets'
import { okazjaNaDzis, ulozMozaike, wybierzNaGore } from '@/lib/okazje'
import { promoUrl } from '@/lib/publicPromos'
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

/** Rubryka kategorii: 4 oferty różnych firm z krótką ceną. */
function doRubryki(promos: SeoPromo[]): SeoPromo[] {
    const firmy = new Set<string>()
    return promos
        .filter((p) => {
            const f = p.businessName.toLowerCase()
            const v = wartosc(p.discountText).duze
            if (!v || v.length > 9 || krotkiTytul(p.title, p.residentCard).length > 62 || firmy.has(f)) return false
            firmy.add(f)
            return true
        })
        .slice(0, 4)
}

/** Kategorie z mniej niż 3 ofertami nie mają strony; dopisek domyka sumę do licznika miasta. */
function Reszta({ miasto }: { miasto: { count: number; categories: { count: number }[] } }) {
    const n = miasto.count - miasto.categories.reduce((s, k) => s + k.count, 0)
    return n > 0 ? <span><T k="strona.gdzie.pozostale" p={{ liczba: n }} /></span> : null
}

export default async function Home() {
    const [data, firmy] = await Promise.all([getSeoData(), getFirmCount()])
    const now = new Date()
    const okazja = okazjaNaDzis(warsawDay(now), process.env.OKAZJA_PODGLAD)
    const sezon = findSeason(okazja.id)
    const wszystkie = data?.promos ?? []
    const bezAlkoholu = wszystkie.filter((p) => !mentionsAlcohol(p))
    const sezonowe = sezon ? seasonPromos(wszystkie, sezon) : []
    // za mało ofert na okazję (np. brak danych) → zwykły dzień
    const trwa = sezon && sezonowe.length >= 3 ? sezon : null
    const pula = trwa ? sezonowe : bezAlkoholu

    // mozaika: całe Trójmiasto i każde miasto osobno
    let zDuzym = false
    const miasta = await Promise.all(
        ['', ...CITIES.map((c) => c.slug)].map(async (slug) => {
            const zMiasta = (p: SeoPromo) => !slug || p.citySlug === slug
            const wybrane = wybierzNaGore(pula.filter(zMiasta), okazja.naGorze)
            // mała okazja: dopełniamy zwykłymi ofertami, żeby siatka nie była pusta
            if (wybrane.length < 9 && trwa) wybrane.push(...wybierzNaGore(bezAlkoholu.filter((p) => zMiasta(p) && !wybrane.includes(p)), [], 9 - wybrane.length))
            const karty = (await tylkoLekkie(wybrane)).map(naKarte)
            const duza = slug ? undefined : karty.find((k) => k.foto)
            if (!slug) zDuzym = !!duza
            return { slug, liczba: (trwa ? sezonowe : wszystkie).filter(zMiasta).length, oferty: ulozMozaike(karty, duza) }
        })
    )
    const widoczneMiasta = miasta.filter((m) => m.liczba > 0)
    const strony = data ? buildPages(data, now) : null
    const razem = wszystkie.length
    const { kolor, na, jasny, tusz } = okazja.barwy
    const barwy = { '--kolor': kolor, '--na': na, '--jasny': jasny, '--tusz': tusz } as CSSProperties
    const id = trwa ? okazja.id : 'zwykly'

    return (
        <div className="z-dolnym" style={barwy}>
            <JsonLd data={ORGANIZATION} />
            <JsonLd data={WEBSITE} />
            <JsonLd data={FAQ_LD} />
            <MartweZdjecia />
            <Navigation />
            <main className="strona">
                <section className="szer start">
                    <div className="gora">
                        <h1><T k={`okazje.${id}.naglowek`} /></h1>
                        <div className="wstep">
                            <p>
                                {trwa ? (
                                    <><strong><T k={`okazje.${id}.termin`} />.</strong> <T k={`okazje.${id}.wstep`} /></>
                                ) : razem ? (
                                    <><strong><TLiczba k="strona.promocje" n={razem} /></strong> <T k="strona.start.opis" /></>
                                ) : (
                                    <T k="strona.start.opisBezLiczby" />
                                )}
                            </p>
                            <LinkAplikacji miejsce="hero" className="przycisk"><T k="strona.start.wszystkie" /></LinkAplikacji>
                        </div>
                    </div>
                    {widoczneMiasta.length > 0 && (
                        <Szukajka>
                            <Mozaika miasta={widoczneMiasta} zDuzym={zDuzym} />
                        </Szukajka>
                    )}
                </section>

                {trwa ? (
                    <BlokOkazji
                        id={okazja.id}
                        strona={trwa.path}
                        liczba={sezonowe.length}
                        grupy={groupSections(sezonowe, trwa).map((s) => ({ id: s.id, liczba: s.promos.length, oferty: s.promos.slice(0, 10).map(naKarte) }))}
                    />
                ) : (
                    strony && strony.occasions.length > 0 && (
                        <section className="okazja" id="okazja">
                            <div className="szer siatka">
                                <h2><T k="strona.okazja.nadchodzi" /></h2>
                                <p className="tekst"><T k="strona.okazja.nadchodziOpis" /></p>
                                <div className="nadchodza">
                                    {strony.occasions.map((o) => {
                                        const slug = o.path.split('/')[3]
                                        return (
                                            <Link key={o.path} href={o.path}>
                                                <strong>{TERMINY[slug]?.nazwa ? <T k={`okazje.${slug}.nazwa`} /> : o.label}</strong>
                                                <span>
                                                    {TERMINY[slug]?.termin && <><T k={`okazje.${slug}.termin`} />, </>}
                                                    <TLiczba k="strona.oferty" n={o.count} />
                                                </span>
                                            </Link>
                                        )
                                    })}
                                </div>
                            </div>
                        </section>
                    )
                )}

                {strony && (
                    <section className="szer rubryki" id="kategorie">
                        <h2><T k="strona.rubryki.tytul" /></h2>
                        <div className="kolumny">
                            {CATEGORIES.map((c) => {
                                // link do miasta z największą liczbą ofert tej kategorii
                                const cel = strony.cities
                                    .map((m) => ({ slug: m.city.slug, l: m.categories.find((k) => k.path.endsWith(`/${c.slug}/`)) }))
                                    .filter((x) => x.l)
                                    .sort((a, b) => b.l!.count - a.l!.count)[0]
                                if (!cel) return null
                                // podpis mówi „w Gdańsku”, więc oferty też tylko stamtąd (T-172)
                                const lista = doRubryki(bezAlkoholu.filter((p) => p.categoryId === c.id && p.citySlug === cel.slug))
                                if (!lista.length) return null
                                return (
                                    <div className="rubryka" key={c.id}>
                                        <h3>
                                            <Link href={cel.l!.path}>
                                                <T k={`strona.kategorie.${c.id}`} />
                                                <span><T k={`strona.wMiescie.${cel.slug}`} /> {cel.l!.count}</span>
                                            </Link>
                                        </h3>
                                        <ul>
                                            {lista.map((p) => (
                                                <li key={p.id}>
                                                    <a href={promoUrl(p.id)}>
                                                        <b>{bezSierot(krotkiTytul(p.title, p.residentCard))}</b>
                                                        <i>{bezSierot(wartosc(p.discountText).duze)}</i>
                                                        <small>
                                                            {[p.businessName, p.city].filter(Boolean).join(', ')}
                                                            {p.residentCard && <>. <T k="strona.zKarta" p={{ karta: p.residentCard }} /></>}
                                                        </small>
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )
                            })}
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
                            <Link href="/mapa/" className="przycisk mt-4"><T k="strona.gdzie.mapa" /></Link>
                        </div>
                    </section>
                )}

                <section className="szer co-to" id="o-nas">
                    <figure>
                        <Image src="/assets/images/szop/szop.webp" alt={pl.strona.coTo.szop} fill sizes="(max-width: 760px) 100vw, 40vw" />
                    </figure>
                    <div>
                        <h2><T k="strona.coTo.tytul" /></h2>
                        <p className="definicja"><T k="strona.coTo.definicja" /></p>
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
                    </div>
                </section>

                <section className="firmy" id="firmy">
                    <div className="szer" id="dla-biznesu">
                        <h2><T k="strona.firmy.tytul" /></h2>
                        <div className="obok">
                            <p>{firmy !== null && <><TLiczba k="strona.firmy.licznik" n={firmy} /> </>}<T k="strona.firmy.beta" /></p>
                            <LinkFirmy className="przycisk limonkowy"><T k="strona.firmy.dodaj" /></LinkFirmy>
                            <Link className="odsylacz" href="/kontakt/?temat=oferta"><T k="strona.firmy.popraw" /></Link>
                        </div>
                        <ul>
                            {[1, 2, 3].map((n) => <li key={n}><T k={`strona.firmy.p${n}`} /></li>)}
                        </ul>
                    </div>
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

                <section className="szer final" id="wyprobuj">
                    <h2><T k="strona.final.tytul" /></h2>
                    <div>
                        <p><T k="strona.final.opis" /> <T k="strona.final.wkrotce" /></p>
                        <LinkAplikacji miejsce="download" className="przycisk"><T k="strona.menu.otworz" /></LinkAplikacji>
                    </div>
                </section>
            </main>
            <Footer />
            <DolnyPasek>
                <LinkAplikacji miejsce="sticky" className="przycisk">
                    {razem ? <TLiczba k="strona.start.dolny" n={razem} /> : <T k="strona.menu.otworz" />}
                </LinkAplikacji>
            </DolnyPasek>
        </div>
    )
}
