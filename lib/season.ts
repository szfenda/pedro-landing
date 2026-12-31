/**
 * T-161: Ferie i Walentynki 2027, strona szopa — reguły bez Reacta, Next i Firebase
 * (test: npm run test:season). Wszystko liczone z pól, które i tak czyta `lib/seoPromos.ts`.
 */
import type { SeoPromo } from './seoPromos'

export type SeasonSlug = 'ferie' | 'walentynki'

export interface SeasonDef {
    slug: SeasonSlug
    /** wartość w polu `campaigns` */
    campaign: string
    label: string
    labelEn: string
    emoji: string
    path: string
    /** RRRR-MM-DD (Polska), ostatni dzień sezonu włącznie */
    end: string
}

export const SEASONS: SeasonDef[] = [
    { slug: 'ferie', campaign: 'ferie-2027', label: 'Ferie 2027', labelEn: 'Winter break 2027', emoji: '❄️', path: '/promocje/okazje/ferie/', end: '2027-02-14' },
    { slug: 'walentynki', campaign: 'walentynki-2027', label: 'Walentynki 2027', labelEn: 'Valentine’s Day 2027', emoji: '💜', path: '/promocje/okazje/walentynki/', end: '2027-02-14' },
]
export const FERIE = SEASONS[0]
export const WALENTYNKI = SEASONS[1]
export const findSeason = (slug: string) => SEASONS.find((s) => s.slug === slug)

/** Osobna strona miasta (ferie) tylko przy tylu ofertach; mniej = sekcja na stronie głównej ferii. */
export const MIN_CITY_PROMOS = 6
/** Miasta, które mogą mieć osobną stronę ferii. */
export const SEASON_CITY_SLUGS = ['gdansk', 'gdynia', 'sopot']

/** Źródło terminu ferii (Ministerstwo Edukacji Narodowej). */
export const FERIE_SOURCE_URL = 'https://www.gov.pl/web/edukacja/terminy-ferii-zimowych-w-roku-szkolnym-20262027'

export const warsawDay = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' })

/** Po ostatnim dniu sezonu (czas polski) strona zostaje, ale bez ofert; pasek i spisy ją pomijają. */
export const isSeasonOver = (season: SeasonDef, now: Date) => warsawDay(now) > season.end

type PromoText = Pick<SeoPromo, 'title' | 'businessName' | 'categoryId' | 'discountText' | 'stay'>

const lower = (...parts: (string | null)[]) => parts.filter(Boolean).join(' ').toLowerCase()

/** Karta T-161: kampanie bez alkoholu. */
export const mentionsAlcohol = (p: Pick<SeoPromo, 'title' | 'discountText'>) =>
    /alkohol|prosecco|szampan|drink|koktajl|whisky|wódk|aperol|\bpiw[aoen]|\bwin(o|a|em|ko)\b/.test(lower(p.title, p.discountText))

export function seasonPromos<T extends Pick<SeoPromo, 'campaigns' | 'title' | 'discountText'>>(promos: T[], season: SeasonDef): T[] {
    return promos.filter((p) => p.campaigns.includes(season.campaign) && !mentionsAlcohol(p))
}

// ---- odczyt: nocleg i karta mieszkańca (z warunków, które nie trafiają na stronę) ----

export function isStay(categoryId: string, text: string): boolean {
    return categoryId === '6' && /hotel|nocleg|nocuj|\bnoc[aey]?\b|pobyt/.test(text.toLowerCase())
}

/** Napis na karcie oferty albo null. Tylko gdy dane mówią o karcie wprost. */
export function residentCardLabel(title: string, requirements: string, campaigns: string[]): string | null {
    const text = `${title} ${requirements}`
    if (campaigns.includes('karta-gdansk')) {
        return /sama karta.*nie wystarcza/i.test(requirements)
            ? 'Karta Mieszkańca Gdańska + pakiet'
            : 'Karta Mieszkańca Gdańska'
    }
    if (/kart\S* sopock/i.test(text)) return 'Karta Sopocka'
    if (/kart\S* mieszkańca/i.test(title)) return 'Karta mieszkańca'
    return null
}

// ---- sekcje ----

export interface SectionDef {
    id: string
    title: string
    titleEn: string
    /** do zdań: „najwięcej ofert: …” */
    short: string
    note?: string
    noteEn?: string
}

export const FERIE_SECTIONS: SectionDef[] = [
    { id: 'za-darmo', title: 'Ferie za darmo', titleEn: 'Free things to do', short: 'za darmo', note: 'Część wejść jest darmowa tylko w wybrany dzień albo raz w roku z kartą mieszkańca.', noteEn: 'Some places are free only on certain days, or once a year with a resident card.' },
    { id: 'z-dzieckiem', title: 'Z dzieckiem', titleEn: 'With kids', short: 'z dzieckiem', note: 'Sale zabaw, bilety rodzinne, półkolonie i zniżki dla rodzeństwa.', noteEn: 'Playrooms, family tickets, day camps and sibling discounts.' },
    { id: 'pod-dachem', title: 'Na deszcz i mróz: pod dachem', titleEn: 'Rain or frost: indoors', short: 'pod dachem', note: 'Muzea, kino, teatr i escape roomy.', noteEn: 'Museums, cinema, theatre and escape rooms.' },
    { id: 'sport', title: 'Sport i ruch', titleEn: 'Sport and activities', short: 'sport i ruch', note: 'Lodowisko, trampoliny, kręgle, baseny i ścianki.', noteEn: 'Ice rink, trampolines, bowling, pools and climbing walls.' },
    { id: 'noclegi', title: 'Noclegi na ferie', titleEn: 'Places to stay', short: 'noclegi', note: 'Dla gości spoza Trójmiasta. Terminy i minimalną liczbę nocy sprawdź w ofercie.', noteEn: 'For visitors from outside Tricity. Check the dates and minimum stay in the offer.' },
    { id: 'pozostale', title: 'Pozostałe', titleEn: 'Other', short: 'pozostałe' },
]

export const WALENTYNKI_SECTIONS: SectionDef[] = [
    { id: 'wyjscie', title: 'Wspólne wyjście', titleEn: 'A night out', short: 'wspólne wyjście' },
    { id: 'masaz-spa', title: 'Masaż i SPA dla dwojga', titleEn: 'Massage and spa for two', short: 'masaż i SPA' },
    { id: 'noclegi', title: 'Nocleg we dwoje', titleEn: 'A stay for two', short: 'noclegi' },
    { id: 'pozostale', title: 'Pozostałe', titleEn: 'Other', short: 'pozostałe' },
]

/**
 * Pierwsza pasująca reguła wygrywa, więc oferta jest w jednej sekcji. Nic nie pasuje → „Pozostałe”.
 * 1. Noclegi: kategoria Turystyka i mowa o hotelu/noclegu (pole `stay`).
 * 2. Za darmo: cała korzyść to „gratis” (też „środy gratis”), nie „2+1 gratis” ani „dziecko gratis”.
 * 3. Z dzieckiem: dzieci, rodzeństwo, bilet rodzinny, sala zabaw… Sama Karta Dużej Rodziny nie wystarcza.
 * 4. Pod dachem: muzeum, kino, teatr, escape room… (nie, gdy oferta obejmuje też stadion).
 * 5. Sport: kategoria Sport albo nazwana aktywność.
 */
export function ferieSection(p: PromoText): string {
    if (p.stay) return 'noclegi'
    if (/^(\S+\s)?(gratis|za darmo|bezpłatnie)$/.test(lower(p.discountText)) && !/^dzie/.test(lower(p.discountText))) return 'za-darmo'
    const text = lower(p.title, p.businessName).replace(/dużej rodziny/g, '')
    if (/dziec|rodze[nń]stw|rodzin|zabaw|klockown|półkoloni|junior|miniatura|pląsy/.test(text)) return 'z-dzieckiem'
    if (/muze|museum|galeri|experyment|solidarności|\bkin[oa]\b|teatr|escape/.test(text) && !/stadion/.test(text)) return 'pod-dachem'
    if (p.categoryId === '5' || /lodowisk|kręgl|bilard|gokart|trampolin|ściank|lasertag/.test(text)) return 'sport'
    return 'pozostale'
}

/** Noclegi → masaż/spa (Uroda albo masaż, sauna, floating) → wyjście (Restauracje, Rozrywka, Sport) → Pozostałe. */
export function walentynkiSection(p: PromoText): string {
    if (p.stay) return 'noclegi'
    if (p.categoryId === '2' || /masaż|\bspa\b|saun|floating/.test(lower(p.title))) return 'masaz-spa'
    if (['1', '4', '5'].includes(p.categoryId)) return 'wyjscie'
    return 'pozostale'
}

export interface SeasonSection<T> extends SectionDef {
    promos: T[]
}

/** Sekcje w stałej kolejności, puste pominięte. */
export function groupSections<T extends PromoText>(promos: T[], season: SeasonDef): SeasonSection<T>[] {
    const [defs, rule] =
        season.slug === 'ferie' ? [FERIE_SECTIONS, ferieSection] : [WALENTYNKI_SECTIONS, walentynkiSection]
    return defs.map((def) => ({ ...def, promos: promos.filter((p) => rule(p) === def.id) })).filter((s) => s.promos.length > 0)
}

/** Czy strona ferii miasta ma istnieć (sezon trwa, miasto z listy, dość ofert). */
export const hasSeasonCityPage = (citySlug: string, count: number, now: Date) =>
    SEASON_CITY_SLUGS.includes(citySlug) && count >= MIN_CITY_PROMOS && !isSeasonOver(FERIE, now)

// ---- strona szopa: „ceny, które ukradł” ----

export interface StolenPrice<T> {
    promo: T
    was: string
    now: string
}

const SZOP_CATEGORIES = ['1', '4', '5', '6', '8']
const zl = (s: string) => Number(s.replace(',', '.'))

/**
 * Oferty z ceną „X zł zamiast Y zł” wpisaną w bazie, od największej obniżki.
 * Bez kart mieszkańca (cena ma być dla każdego), maks. 1 na firmę i 2 na kategorię.
 */
export function pickStolenPrices<T extends SeoPromo>(promos: T[], limit = 6): StolenPrice<T>[] {
    const found = promos.flatMap((promo) => {
        const m = /^(\d+(?:,\d+)?) zł zamiast (\d+(?:,\d+)?) zł$/.exec(promo.discountText ?? '')
        if (!m || promo.residentCard || mentionsAlcohol(promo) || !SZOP_CATEGORIES.includes(promo.categoryId)) return []
        const cut = 1 - zl(m[1]) / zl(m[2])
        return zl(m[1]) > 0 && cut > 0 ? [{ promo, now: `${m[1]} zł`, was: `${m[2]} zł`, cut }] : []
    })
    found.sort((a, b) => b.cut - a.cut || a.promo.id.localeCompare(b.promo.id))
    const firms = new Set<string>()
    const perCategory: Record<string, number> = {}
    const out: StolenPrice<T>[] = []
    for (const { promo, was, now } of found) {
        const firm = promo.businessName.toLowerCase()
        const used = perCategory[promo.categoryId] ?? 0
        if (firms.has(firm) || used >= 2) continue
        firms.add(firm)
        perCategory[promo.categoryId] = used + 1
        out.push({ promo, was, now })
        if (out.length === limit) break
    }
    return out
}

// ---- UTM z filmów ----

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']

/** Przenosi `utm_*` z adresu strony do linku aplikacji (nadpisują domyślne); inne parametry pomija. */
export function forwardUtm(href: string, search: string): string {
    const incoming = new URLSearchParams(search)
    const url = new URL(href)
    for (const key of UTM_KEYS) {
        const value = incoming.get(key)?.trim()
        if (value) url.searchParams.set(key, value.slice(0, 100))
    }
    return url.toString()
}
