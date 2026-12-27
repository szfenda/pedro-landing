import type { Metadata } from 'next'
import { Breadcrumbs, LinkChips, SeoShell } from '@/components/promos/SeoPromoPage'
import { CityList, Faq, PromoListJsonLd, SeasonHeader, SeasonOver, SeasonSections, SectionNav } from '@/components/promos/SeasonPage'
import { CITIES, buildPages, cityLabel, getSeoData, promoWord, seoMetadata } from '@/lib/seoPromos'
import { FERIE, FERIE_SOURCE_URL, groupSections, isSeasonOver, seasonPromos } from '@/lib/season'
import { ferieFaq } from '@/lib/seasonCopy'

// T-161: Ferie 2027. Adres działa zawsze (też przy braku danych i po sezonie), bez 404.
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

const TITLE = 'Ferie 2027 w Trójmieście'
const CRUMBS = [{ label: 'PEDRO', href: '/' }, { label: 'Promocje', href: '/promocje/' }, { label: FERIE.label }]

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
                title={TITLE}
                lead={[
                    'Ferie zimowe w województwie pomorskim trwają od poniedziałku 1 lutego do niedzieli 14 lutego 2027.',
                    promos.length
                        ? `Mamy ${promos.length} ${promoWord(promos.length)} dla rodzin z Trójmiasta i dla gości, na przykład z Warszawy, bo Mazowsze ma ferie w tym samym czasie.`
                        : 'Oferty na ferie pojawią się tu wkrótce.',
                ]}
                source={{ href: FERIE_SOURCE_URL, label: 'Ministerstwo Edukacji Narodowej, gov.pl' }}
                count={promos.length}
                updatedAt={data?.updatedAt}
                campaign={campaign}
            />
            <SectionNav
                links={[
                    ...sections.map((s) => ({ href: `#${s.id}`, label: s.title, count: s.promos.length })),
                    ...smallCities.map((c) => ({ href: `#${c.city.slug}`, label: cityLabel(c.city), count: c.promos.length })),
                ]}
            />
            <PromoListJsonLd name={TITLE} promos={sections.flatMap((s) => s.promos)} campaign={campaign} />
            <SeasonSections sections={sections} campaign={campaign} />
            {smallCities.map(({ city, promos: list }) => (
                <CityList key={city.slug} id={city.slug} title={`Ferie ${city.inName}`} promos={list} campaign={campaign} />
            ))}
            <LinkChips title="Ferie w miastach" links={cityPages} />
            <Faq items={ferieFaq(sections)} />
            <LinkChips title="Inne okazje" links={(pages?.occasions ?? []).filter((o) => o.path !== FERIE.path)} />
        </SeoShell>
    )
}
