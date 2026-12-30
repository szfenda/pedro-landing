import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs, LinkChips, PromoGrid, SeoHeader, SeoShell } from '@/components/promos/SeoPromoPage'
import Szukajka from '@/components/strona/Szukajka'
import { odmiana } from '@/lib/cena'
import { tylkoLekkie } from '@/lib/zdjecia'
import {
    CITIES,
    MIN_PROMOS,
    buildPages,
    cityLabel,
    findCategory,
    findCity,
    getSeoData,
    promosFor,
    seoMetadata,
} from '@/lib/seoPromos'

// T-079: /promocje/<miasto>/<kategoria>/ — ISR (T-089: cron raz na dobę); strona tylko przy ≥ 3 promocjach
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

type Params = Promise<{ miasto: string; kategoria: string }>

export async function generateStaticParams() {
    const data = await getSeoData()
    if (!data) return []
    return buildPages(data).cities.flatMap((c) =>
        c.categories.map((l) => ({ miasto: c.city.slug, kategoria: l.path.split('/')[3] }))
    )
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { miasto, kategoria } = await params
    const city = findCity(miasto)
    const cat = findCategory(kategoria)
    const data = await getSeoData()
    if (!city || !cat || !data) return {}
    const n = promosFor(data, city.slug, cat.slug).length
    return seoMetadata(
        `/promocje/${city.slug}/${cat.slug}/`,
        `Promocje ${cat.lower} ${cityLabel(city)} — ${odmiana(n, 'aktualna oferta', 'aktualne oferty', 'aktualnych ofert')} | PEDRO`,
        `Rabaty i promocje ${city.inName} w kategorii ${cat.lower}: ${odmiana(n, 'aktualna oferta', 'aktualne oferty', 'aktualnych ofert')}. Oferty lokalnych firm sprawdzane przez PEDRO — szczegóły i mapa w aplikacji.`
    )
}

export default async function CityCategoryPage({ params }: { params: Params }) {
    const { miasto, kategoria } = await params
    const city = findCity(miasto)
    const cat = findCategory(kategoria)
    const data = await getSeoData()
    if (!city || !cat || !data) notFound()
    const promos = promosFor(data, city.slug, cat.slug)
    if (promos.length < MIN_PROMOS) notFound()

    const lekkie = await tylkoLekkie(promos)
    const label = cityLabel(city)
    const campaign = `${city.slug}-${cat.slug}`
    const pages = buildPages(data)
    // Linki wewnętrzne: inne kategorie w tym mieście + ta sama kategoria w innych miastach
    const otherCategories = (pages.cities.find((c) => c.city.slug === city.slug)?.categories ?? []).filter(
        (l) => !l.path.endsWith(`/${cat.slug}/`)
    )
    const sameInOtherCities = CITIES.filter((c) => c.slug !== city.slug)
        .map((c) => ({
            path: `/promocje/${c.slug}/${cat.slug}/`,
            label: cityLabel(c),
            count: promosFor(data, c.slug, cat.slug).length,
        }))
        .filter((l) => l.count >= MIN_PROMOS)

    return (
        <SeoShell>
            <Breadcrumbs
                items={[
                    { label: 'PEDRO', href: '/' },
                    { label: 'Promocje', href: '/promocje/' },
                    { label, href: `/promocje/${city.slug}/` },
                    { label: cat.name },
                ]}
            />
            <SeoHeader
                title={`Promocje ${cat.fraza} ${city.inName}`}
                intro={`Aktualne promocje i rabaty ${city.inName} w kategorii ${cat.lower}, zebrane ze stron lokalnych firm i sprawdzane przez PEDRO. Szczegóły, mapę i warunki znajdziesz w aplikacji.`}
                count={promos.length}
                updatedAt={data.updatedAt}
                campaign={campaign}
                kategoria={cat.id}
            />
            <Szukajka miasto={city.slug} kategoria={cat.id}>
                <PromoGrid promos={lekkie} campaign={campaign} />
            </Szukajka>
            <LinkChips title={`Inne kategorie ${city.inName}`} links={otherCategories} />
            <LinkChips title={`${cat.name} w innych miastach`} links={sameInOtherCities} />
        </SeoShell>
    )
}
