import type { Metadata } from 'next'
import { Breadcrumbs, LinkChips, OKRUSZEK_PROMOCJE, SeoShell } from '@/components/promos/SeoPromoPage'
import { Faq, PromoListJsonLd, SeasonHeader, SeasonOver, SeasonSections, SectionNav } from '@/components/promos/SeasonPage'
import { deals } from '@/lib/jezyk'
import { buildPages, getSeoData, promoWord, seoMetadata } from '@/lib/seoPromos'
import { WALENTYNKI, groupSections, isSeasonOver, seasonPromos } from '@/lib/season'
import { walentynkiFaq } from '@/lib/seasonCopy'

// T-161: Walentynki 2027, jedna strona bez podstron miast. Adres działa zawsze, bez 404.
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

const TITLE = 'Walentynki 2027 w Trójmieście'
const TITLE_EN = 'Valentine’s Day 2027 in Tricity'
const CRUMBS = [{ label: 'PEDRO', href: '/' }, OKRUSZEK_PROMOCJE, { label: WALENTYNKI.label, labelEn: WALENTYNKI.labelEn }]

export async function generateMetadata(): Promise<Metadata> {
    if (isSeasonOver(WALENTYNKI, new Date())) {
        return seoMetadata(WALENTYNKI.path, `${TITLE}: sezon zakończony | PEDRO`, 'Walentynki 2027 już za nami. Zobacz aktualne promocje lokalnych firm z Gdańska, Gdyni i Sopotu.', 'walentynki')
    }
    const n = seasonPromos((await getSeoData())?.promos ?? [], WALENTYNKI).length
    return seoMetadata(
        WALENTYNKI.path,
        `${TITLE}: pomysły i promocje dla dwojga | PEDRO`,
        `Walentynki wypadają w niedzielę 14 lutego 2027. ${n ? `${n} ${promoWord(n)} dla par: ` : ''}wspólne wyjście, masaż i SPA oraz noclegi w Gdańsku, Gdyni i Sopocie.`,
        'walentynki'
    )
}

export default async function WalentynkiPage() {
    const data = await getSeoData()
    if (isSeasonOver(WALENTYNKI, new Date())) return <SeasonOver season={WALENTYNKI} data={data} crumbs={CRUMBS} />

    const promos = seasonPromos(data?.promos ?? [], WALENTYNKI)
    const sections = groupSections(promos, WALENTYNKI)
    const occasions = data ? buildPages(data).occasions : []
    const campaign = 'okazje-walentynki'

    return (
        <SeoShell>
            <Breadcrumbs items={CRUMBS} />
            <SeasonHeader
                title={{ pl: TITLE, en: TITLE_EN }}
                lead={[
                    {
                        pl: 'Walentynki 2027 wypadają w niedzielę 14 lutego, w ostatni dzień ferii.',
                        en: 'Valentine’s Day 2027 falls on Sunday 14 February, the last day of the winter school break.',
                    },
                    promos.length
                        ? {
                              pl: `Mamy ${promos.length} ${promoWord(promos.length)} dla dwojga z Trójmiasta i okolic. Masaż i nocleg lepiej zarezerwować wcześniej.`,
                              en: `We have ${deals(promos.length)} for two in Tricity and nearby. It is best to book massages and stays in advance.`,
                          }
                        : { pl: 'Oferty dla par pojawią się tu wkrótce.', en: 'Offers for couples will appear here soon.' },
                ]}
                count={promos.length}
                updatedAt={data?.updatedAt}
                campaign={campaign}
            />
            <SectionNav links={sections.map((s) => ({ href: `#${s.id}`, label: s.title, labelEn: s.titleEn, count: s.promos.length }))} />
            <PromoListJsonLd name={TITLE} promos={sections.flatMap((s) => s.promos)} campaign={campaign} />
            <SeasonSections sections={sections} campaign={campaign} />
            <Faq items={walentynkiFaq(sections)} />
            <LinkChips title={{ pl: 'Inne okazje', en: 'Other occasions' }} links={occasions.filter((o) => o.path !== WALENTYNKI.path)} />
        </SeoShell>
    )
}
