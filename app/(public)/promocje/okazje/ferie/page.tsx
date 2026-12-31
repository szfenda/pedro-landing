import type { Metadata } from 'next'
import { Breadcrumbs, LinkChips, OKRUSZEK_PROMOCJE, SeoShell } from '@/components/promos/SeoPromoPage'
import { CityList, Faq, PromoListJsonLd, SeasonHeader, SeasonOver, SeasonSections, SectionNav } from '@/components/promos/SeasonPage'
import { deals } from '@/lib/jezyk'
import { CITIES, buildPages, cityLabel, cityLabelEn, getSeoData, promoWord, seoMetadata } from '@/lib/seoPromos'
import { FERIE, FERIE_SOURCE_URL, groupSections, isSeasonOver, seasonPromos } from '@/lib/season'
import { ferieFaq } from '@/lib/seasonCopy'

// T-161: Ferie 2027. Adres działa zawsze (też przy braku danych i po sezonie), bez 404.
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

const TITLE = 'Ferie 2027 w Trójmieście'
const TITLE_EN = 'Winter break 2027 in Tricity'
const CRUMBS = [{ label: 'PEDRO', href: '/' }, OKRUSZEK_PROMOCJE, { label: FERIE.label, labelEn: FERIE.labelEn }]

export async function generateMetadata(): Promise<Metadata> {
    if (isSeasonOver(FERIE, new Date())) {
        return seoMetadata(FERIE.path, `${TITLE}: sezon zakończony | PEDRO`, 'Ferie 2027 już się skończyły. Zobacz aktualne promocje lokalnych firm z Gdańska, Gdyni i Sopotu.', 'ferie')
    }
    const n = seasonPromos((await getSeoData())?.promos ?? [], FERIE).length
    return seoMetadata(
        FERIE.path,
        `${TITLE}: atrakcje i promocje dla dzieci | PEDRO`,
        `Ferie w Pomorskiem trwają 1–14 lutego 2027. ${n ? `${n} ${promoWord(n)}: ` : ''}za darmo, z dzieckiem, pod dachem, sport i noclegi w Gdańsku, Gdyni i Sopocie.`,
        'ferie'
    )
}

export default async function FeriePage() {
    const data = await getSeoData()
    if (isSeasonOver(FERIE, new Date())) return <SeasonOver season={FERIE} data={data} crumbs={CRUMBS} />

    const promos = seasonPromos(data?.promos ?? [], FERIE)
    const sections = groupSections(promos, FERIE)
    const pages = data ? buildPages(data) : null
    const cityPages = pages?.ferieCities ?? []
    const campaign = 'okazje-ferie'
    const smallCities = CITIES.filter((c) => !cityPages.some((l) => l.path.endsWith(`/${c.slug}/`)))
        .map((c) => ({ city: c, promos: promos.filter((p) => p.citySlug === c.slug) }))
        .filter((c) => c.promos.length > 0)

    return (
        <SeoShell>
            <Breadcrumbs items={CRUMBS} />
            <SeasonHeader
                title={{ pl: TITLE, en: TITLE_EN }}
                lead={[
                    {
                        pl: 'Ferie zimowe w województwie pomorskim trwają od poniedziałku 1 lutego do niedzieli 14 lutego 2027.',
                        en: 'The winter school break in the Pomeranian region runs from Monday 1 February to Sunday 14 February 2027.',
                    },
                    promos.length
                        ? {
                              pl: `Mamy ${promos.length} ${promoWord(promos.length)} dla rodzin z Trójmiasta i dla gości, na przykład z Warszawy, bo Mazowsze ma ferie w tym samym czasie.`,
                              en: `We have ${deals(promos.length)} for Tricity families and for visitors, for example from Warsaw, where the break is at the same time.`,
                          }
                        : { pl: 'Oferty na ferie pojawią się tu wkrótce.', en: 'Winter break offers will appear here soon.' },
                ]}
                source={{ href: FERIE_SOURCE_URL, label: { pl: 'Ministerstwo Edukacji Narodowej, gov.pl', en: 'Polish Ministry of National Education, gov.pl' } }}
                count={promos.length}
                updatedAt={data?.updatedAt}
                campaign={campaign}
            />
            <SectionNav
                links={[
                    ...sections.map((s) => ({ href: `#${s.id}`, label: s.title, labelEn: s.titleEn, count: s.promos.length })),
                    ...smallCities.map((c) => ({ href: `#${c.city.slug}`, label: cityLabel(c.city), labelEn: cityLabelEn(c.city), count: c.promos.length })),
                ]}
            />
            <PromoListJsonLd name={TITLE} promos={sections.flatMap((s) => s.promos)} campaign={campaign} />
            <SeasonSections sections={sections} campaign={campaign} />
            {smallCities.map(({ city, promos: list }) => (
                <CityList key={city.slug} id={city.slug} title={{ pl: `Ferie ${city.inName}`, en: `Winter break ${city.inNameEn}` }} promos={list} campaign={campaign} />
            ))}
            <LinkChips title={{ pl: 'Ferie w miastach', en: 'Winter break by city' }} links={cityPages} />
            <Faq items={ferieFaq(sections)} />
            <LinkChips title={{ pl: 'Inne okazje', en: 'Other occasions' }} links={(pages?.occasions ?? []).filter((o) => o.path !== FERIE.path)} />
        </SeoShell>
    )
}
