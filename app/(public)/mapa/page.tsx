import type { Metadata } from 'next'
import Link from 'next/link'
import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'
import MapaOfert from '@/components/mapa/MapaOfert'
import T, { TLiczba } from '@/components/strona/T'
import { CATEGORIES, buildPages, getSeoData, seoMetadata } from '@/lib/seoPromos'

// T-165: mapa promocji. Oferty wczytuje przeglądarka z /mapa-dane, a listy miast i kategorii są w HTML.
export const revalidate = 172800

export async function generateMetadata(): Promise<Metadata> {
    const n = (await getSeoData())?.promos.length
    return seoMetadata(
        '/mapa/',
        'Mapa promocji w Trójmieście: Gdańsk, Gdynia, Sopot | PEDRO',
        `${n ? `${n} promocji` : 'Promocje'} lokalnych firm na mapie Gdańska, Gdyni, Sopotu i okolic. Wybierz miasto, kategorię albo okazję i zobacz, co jest taniej w pobliżu.`
    )
}

export default async function MapaPage() {
    const data = await getSeoData()
    const strony = data ? buildPages(data) : null
    return (
        <>
            <Navigation />
            <main className="strona">
                <MapaOfert okazje={strony?.occasions.map((o) => ({ slug: o.path.split('/')[3], label: o.label, labelEn: o.labelEn })) ?? []}>
                    <h1><T k="strona.mapa.tytul" /></h1>
                    <p>{data ? <><TLiczba k="strona.promocje" n={data.promos.length} /> <T k="strona.mapa.opis" /></> : <T k="strona.mapa.opisBez" />}</p>
                </MapaOfert>
                {strony && (
                    <section className="gdzie" id="lista">
                        <div className="szer">
                            <h2 className="srodtytul"><T k="strona.mapa.bezMapy" /></h2>
                            <ol>
                                {strony.cities.map((c) => (
                                    <li key={c.city.slug}>
                                        <h3><Link href={c.path}><T k={`strona.miasta.${c.city.slug}`} /></Link><span>{c.count}</span></h3>
                                        <p>
                                            {c.categories.map((l) => (
                                                <Link key={l.path} href={l.path}>
                                                    <T k={`strona.kategorie.${CATEGORIES.find((k) => l.path.endsWith(`/${k.slug}/`))!.id}`} /> {l.count}
                                                </Link>
                                            ))}
                                            {(() => {
                                                const n = c.count - c.categories.reduce((s, k) => s + k.count, 0)
                                                return n > 0 && <span><T k="strona.gdzie.pozostale" p={{ liczba: n }} /></span>
                                            })()}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                            <p className="mt-6"><T k="strona.mapa.legenda" />. <T k="strona.mapa.przyblizone" /></p>
                        </div>
                    </section>
                )}
            </main>
            <Footer />
        </>
    )
}
