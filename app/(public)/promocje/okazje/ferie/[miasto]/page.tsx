import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Breadcrumbs, LinkChips, OKRUSZEK_PROMOCJE, SeoShell } from '@/components/promos/SeoPromoPage'
import { PromoListJsonLd, SeasonHeader, SeasonSections, SectionNav } from '@/components/promos/SeasonPage'
import { buildPages, cityLabel, cityLabelEn, findCity, getSeoData, promoWord, seoMetadata } from '@/lib/seoPromos'
import { FERIE, FERIE_SOURCE_URL, groupSections, hasSeasonCityPage, isSeasonOver, seasonPromos } from '@/lib/season'
import { cityLead, cityLeadEn } from '@/lib/seasonCopy'

// T-161: /promocje/okazje/ferie/<miasto>/ — tylko przy ≥ 6 ofertach miasta (MIN_CITY_PROMOS).
// Mniej ofert → sekcja miasta na stronie ferii; po sezonie → strona ferii (przekierowania tymczasowe, bez 404).
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

type Params = Promise<{ miasto: string }>

export async function generateStaticParams() {
    const data = await getSeoData()
    if (!data) return []
    return buildPages(data).ferieCities.map((l) => ({ miasto: l.path.split('/')[4] }))
}

/** Dane strony albo adres, na który trzeba przejść. */
async function load(slug: string) {
    const city = findCity(slug)
    if (!city) notFound()
    const data = await getSeoData()
    const now = new Date()
    if (!data || isSeasonOver(FERIE, now)) return { goTo: FERIE.path }
    const promos = seasonPromos(data.promos, FERIE).filter((p) => p.citySlug === city.slug)
    if (!hasSeasonCityPage(city.slug, promos.length, now)) return { goTo: `${FERIE.path}#${city.slug}` }
    return { city, data, promos }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const page = await load((await params).miasto)
    // przekierowuje strona niżej
    if (page.goTo !== undefined) return {}
    const { city, promos } = page
    return seoMetadata(
        `${FERIE.path}${city.slug}/`,
        `Ferie 2027 ${city.inName}: atrakcje i promocje | PEDRO`,
        `Ferie ${city.inName}, 1–14 lutego 2027: ${promos.length} ${promoWord(promos.length)} lokalnych firm. Za darmo, z dzieckiem, pod dachem, sport i noclegi.`,
        'ferie'
    )
}

export default async function FerieCityPage({ params }: { params: Params }) {
    const page = await load((await params).miasto)
    if (page.goTo !== undefined) redirect(page.goTo)
    const { city, data, promos } = page
    const sections = groupSections(promos, FERIE)
    const pages = buildPages(data)
    const campaign = `okazje-ferie-${city.slug}`
    const title = `Ferie 2027 ${city.inName}`
    const leadEn = cityLeadEn(city.slug, sections)

    return (
        <SeoShell>
            <Breadcrumbs
                items={[
                    { label: 'PEDRO', href: '/' },
                    OKRUSZEK_PROMOCJE,
                    { label: FERIE.label, labelEn: FERIE.labelEn, href: FERIE.path },
                    { label: cityLabel(city), labelEn: cityLabelEn(city) },
                ]}
            />
            <SeasonHeader
                title={{ pl: title, en: `Winter break 2027 ${city.inNameEn}` }}
                lead={cityLead(city.slug, sections).map((pl, i) => ({ pl, en: leadEn[i] ?? pl }))}
                source={{ href: FERIE_SOURCE_URL, label: { pl: 'Ministerstwo Edukacji Narodowej, gov.pl', en: 'Polish Ministry of National Education, gov.pl' } }}
                count={promos.length}
                updatedAt={data.updatedAt}
                campaign={campaign}
            />
            <SectionNav links={sections.map((s) => ({ href: `#${s.id}`, label: s.title, labelEn: s.titleEn, count: s.promos.length }))} />
            <PromoListJsonLd name={title} promos={sections.flatMap((s) => s.promos)} campaign={campaign} />
            <SeasonSections sections={sections} campaign={campaign} />
            <LinkChips
                title={{ pl: 'Więcej na ferie', en: 'More for the winter break' }}
                links={[
                    { path: FERIE.path, label: 'Całe Trójmiasto', labelEn: 'All Tricity', count: seasonPromos(data.promos, FERIE).length },
                    ...pages.ferieCities.filter((l) => !l.path.endsWith(`/${city.slug}/`)),
                ]}
            />
        </SeoShell>
    )
}
