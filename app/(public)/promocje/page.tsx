import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs, LinkChips, Pozostale, SeoHeader, SeoShell } from '@/components/promos/SeoPromoPage'
import Szukajka from '@/components/strona/Szukanie'
import { buildPages, getSeoData, promoWord, seoMetadata } from '@/lib/seoPromos'

// T-079: spis stron „promocje <miasto> <kategoria>” — ISR (T-089: cron raz na dobę)
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

export async function generateMetadata(): Promise<Metadata> {
    const data = await getSeoData()
    const n = data?.promos.length ?? 0
    return seoMetadata(
        '/promocje/',
        'Promocje w Trójmieście — Gdańsk, Gdynia, Sopot | PEDRO',
        `${n} aktualnych promocji lokalnych firm z Gdańska, Gdyni, Sopotu i okolic: restauracje, uroda, sport, zakupy i więcej. Sprawdzamy je regularnie, data jest przy każdej ofercie.`
    )
}

export default async function PromocjePage() {
    const data = await getSeoData()
    if (!data || data.promos.length === 0) notFound()
    const { cities, occasions } = buildPages(data)

    return (
        <SeoShell>
            <Breadcrumbs items={[{ label: 'PEDRO', href: '/' }, { label: 'Promocje' }]} />
            <SeoHeader
                title="Promocje w Trójmieście"
                intro="Aktualne promocje lokalnych firm z Gdańska, Gdyni, Sopotu i okolic, zebrane z ich stron. Sprawdzamy je regularnie, datę znajdziesz przy każdej ofercie. Wybierz miasto i kategorię."
                count={data.promos.length}
                updatedAt={data.updatedAt}
                campaign="spis"
            />
            <Szukajka>{null}</Szukajka>
            <ol className="spis-miast">
                {cities.map(({ city, count, path, categories }) => (
                    <li key={city.slug}>
                        <h2>
                            <Link href={path}>Promocje {city.inName}</Link>
                            <span>
                                {count} {promoWord(count)}
                            </span>
                        </h2>
                        <ul className="zetony">
                            {categories.map((l) => (
                                <li key={l.path}>
                                    <Link href={l.path}>
                                        {l.label} <span>{l.count}</span>
                                    </Link>
                                </li>
                            ))}
                            <Pozostale razem={count} kategorie={categories} />
                        </ul>
                    </li>
                ))}
            </ol>
            <p className="mt-10">
                <Link href="/mapa/" className="przycisk limonkowy">
                    Zobacz oferty na mapie
                </Link>
            </p>

            <LinkChips title="Okazje" links={occasions} />
        </SeoShell>
    )
}
