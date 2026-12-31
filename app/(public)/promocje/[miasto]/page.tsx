import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs, LinkChips, OKRUSZEK_PROMOCJE, PromoGrid, SeoHeader, SeoShell } from '@/components/promos/SeoPromoPage'
import J from '@/components/strona/J'
import Szukajka from '@/components/strona/Szukanie'
import { odmiana } from '@/lib/cena'
import { tylkoLekkie } from '@/lib/zdjecia'
import { MIN_PROMOS, buildPages, cityLabel, cityLabelEn, findCity, getSeoData, promosFor, seoMetadata } from '@/lib/seoPromos'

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
        .map((c) => ({ path: c.path, label: cityLabel(c.city), labelEn: cityLabelEn(c.city), count: c.count }))
    const najnowsze = await tylkoLekkie(promos.slice(0, CITY_LIMIT))
    const label = cityLabel(city)
    const campaign = `${city.slug}-wszystkie`

    return (
        <SeoShell>
            <Breadcrumbs items={[{ label: 'PEDRO', href: '/' }, OKRUSZEK_PROMOCJE, { label, labelEn: cityLabelEn(city) }]} />
            <SeoHeader
                title={{ pl: `Promocje ${city.inName}`, en: `Deals ${city.inNameEn}` }}
                intro={{
                    pl: `Aktualne promocje lokalnych firm ${city.inName}, zebrane z ich stron i sprawdzane przez PEDRO. Poniżej najnowsze. Wpisz, czego szukasz, albo wybierz kategorię.`,
                    en: `Current deals from local businesses ${city.inNameEn}, collected from their own pages and checked by PEDRO. The newest are below. Type what you are looking for or choose a category.`,
                }}
                count={promos.length}
                updatedAt={data.updatedAt}
                campaign={campaign}
            />
            <LinkChips title={{ pl: `Kategorie ${city.inName}`, en: `Categories ${city.inNameEn}` }} links={categories} />
            <div className="sekcja">
                <Szukajka miasto={city.slug} razem={promos.length > CITY_LIMIT ? promos.length : undefined}>
                    <h2 className="srodtytul"><J pl="Najnowsze promocje" en="Newest deals" /></h2>
                    <PromoGrid promos={najnowsze} campaign={campaign} />
                </Szukajka>
            </div>
            <LinkChips title={{ pl: 'Inne miasta', en: 'Other cities' }} links={otherCities} />
            <LinkChips title={{ pl: 'Okazje', en: 'Occasions' }} links={pages.occasions} />
        </SeoShell>
    )
}
