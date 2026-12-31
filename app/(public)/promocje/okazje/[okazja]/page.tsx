import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs, LinkChips, OKRUSZEK_PROMOCJE, PromoGrid, SeoHeader, SeoShell } from '@/components/promos/SeoPromoPage'
import {
    MIN_PROMOS,
    buildPages,
    cityLabelEn,
    findOccasion,
    getSeoData,
    promosForOccasion,
    seoMetadata,
} from '@/lib/seoPromos'
import { findSeason } from '@/lib/season'

// T-079: /promocje/okazje/<okazja>/ (pole `campaigns`) — ISR (T-089: cron raz na dobę); strona tylko przy ≥ 3 promocjach
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

type Params = Promise<{ okazja: string }>

export async function generateStaticParams() {
    const data = await getSeoData()
    if (!data) return []
    // T-161: ferie i walentynki mają własne strony (../ferie, ../walentynki)
    return buildPages(data)
        .occasions.map((o) => ({ okazja: o.path.split('/')[3] }))
        .filter((o) => !findSeason(o.okazja))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { okazja } = await params
    const occasion = findOccasion(okazja)
    const data = await getSeoData()
    if (!occasion || !data) return {}
    const n = promosForOccasion(data, occasion).length
    return seoMetadata(
        `/promocje/okazje/${occasion.slug}/`,
        `${occasion.name} — promocje w Trójmieście (${n}) | PEDRO`,
        `${occasion.intro} ${n} aktualnych ofert z Gdańska, Gdyni, Sopotu i okolic, sprawdzanych przez PEDRO.`
    )
}

export default async function OccasionPage({ params }: { params: Params }) {
    const { okazja } = await params
    const occasion = findOccasion(okazja)
    const data = await getSeoData()
    if (!occasion || !data) notFound()
    const promos = promosForOccasion(data, occasion)
    if (promos.length < MIN_PROMOS) notFound()

    const campaign = `okazje-${occasion.slug}`
    const pages = buildPages(data)
    const otherOccasions = pages.occasions.filter((o) => !o.path.endsWith(`/${occasion.slug}/`))
    const cities = pages.cities.map((c) => ({
        path: c.path,
        label: c.city.slug === 'okolice' ? 'Okolice Trójmiasta' : c.city.name,
        labelEn: cityLabelEn(c.city),
        count: c.count,
    }))

    return (
        <SeoShell>
            <Breadcrumbs
                items={[{ label: 'PEDRO', href: '/' }, OKRUSZEK_PROMOCJE, { label: occasion.name, labelEn: occasion.nameEn }]}
            />
            <SeoHeader
                title={{ pl: `${occasion.name} — promocje w Trójmieście`, en: `${occasion.nameEn}: deals in Tricity` }}
                intro={{
                    pl: `${occasion.intro} Szczegóły, mapę i warunki znajdziesz w aplikacji PEDRO.`,
                    en: `${occasion.introEn} Details, map and terms are in the PEDRO app.`,
                }}
                count={promos.length}
                updatedAt={data.updatedAt}
                campaign={campaign}
            />
            <PromoGrid promos={promos} campaign={campaign} />
            <LinkChips title={{ pl: 'Inne okazje', en: 'Other occasions' }} links={otherOccasions} />
            <LinkChips title={{ pl: 'Promocje w miastach', en: 'Deals by city' }} links={cities} />
        </SeoShell>
    )
}
