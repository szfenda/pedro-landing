import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs, LinkChips, PromoGrid, SeoHeader, SeoShell } from '@/components/promos/SeoPromoPage'
import Szukajka from '@/components/strona/Szukanie'
import { odmiana } from '@/lib/cena'
import { tylkoLekkie } from '@/lib/zdjecia'
import { MIN_PROMOS, buildPages, cityLabel, findCity, getSeoData, promosFor, seoMetadata } from '@/lib/seoPromos'

// T-079: /promocje/<miasto>/ — ISR (T-089: cron raz na dobę); strona tylko przy ≥ 3 promocjach
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)
/** Na stronie miasta najnowsze; pełne listy są w kategoriach. */
const CITY_LIMIT = 30

type Params = Promise<{ miasto: string }>

export async function generateStaticParams() {
    const data = await getSeoData()
    if (!data) return []
    return buildPages(data).cities.map((c) => ({ miasto: c.city.slug }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { miasto } = await params
    const city = findCity(miasto)
    const data = await getSeoData()
    if (!city || !data) return {}
    const n = promosFor(data, city.slug).length
    return seoMetadata(
        `/promocje/${city.slug}/`,
        `Promocje ${cityLabel(city)} — ${odmiana(n, 'aktualna oferta', 'aktualne oferty', 'aktualnych ofert')} | PEDRO`,
        `Aktualne promocje i rabaty ${city.inName}: restauracje, uroda, zdrowie, sport, zakupy i usługi. ${odmiana(n, 'oferta', 'oferty', 'ofert')} lokalnych firm sprawdzone przez PEDRO.`
    )
}

export default async function CityPage({ params }: { params: Params }) {
    const { miasto } = await params
    const city = findCity(miasto)
    const data = await getSeoData()
    if (!city || !data) notFound()
    const promos = promosFor(data, city.slug)
    if (promos.length < MIN_PROMOS) notFound()

    const pages = buildPages(data)
    const categories = pages.cities.find((c) => c.city.slug === city.slug)?.categories ?? []
    const otherCities = pages.cities
        .filter((c) => c.city.slug !== city.slug)
        .map((c) => ({ path: c.path, label: cityLabel(c.city), count: c.count }))
    const najnowsze = await tylkoLekkie(promos.slice(0, CITY_LIMIT))
    const label = cityLabel(city)
    const campaign = `${city.slug}-wszystkie`

    return (
        <SeoShell>
            <Breadcrumbs items={[{ label: 'PEDRO', href: '/' }, { label: 'Promocje', href: '/promocje/' }, { label }]} />
            <SeoHeader
                title={`Promocje ${city.inName}`}
                intro={`Aktualne promocje lokalnych firm ${city.inName}, zebrane z ich stron i sprawdzane przez PEDRO. Poniżej najnowsze. Wpisz, czego szukasz, albo wybierz kategorię.`}
                count={promos.length}
                updatedAt={data.updatedAt}
                campaign={campaign}
            />
            <LinkChips title={`Kategorie ${city.inName}`} links={categories} />
            <div className="sekcja">
                <Szukajka miasto={city.slug} razem={promos.length > CITY_LIMIT ? promos.length : undefined}>
                    <h2 className="srodtytul">Najnowsze promocje</h2>
                    <PromoGrid promos={najnowsze} campaign={campaign} />
                </Szukajka>
            </div>
            <LinkChips title="Inne miasta" links={otherCities} />
            <LinkChips title="Okazje" links={pages.occasions} />
        </SeoShell>
    )
}
