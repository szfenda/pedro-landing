/**
 * Strony SEO „promocje <miasto> <kategoria>” (T-079).
 *
 * Dane z `public_promos` czytane WYŁĄCZNIE po stronie serwera przez firebase-admin
 * (`lib/paczka.ts`) — przygotowanie pod App Check (T-077): publiczny REST
 * kiedyś zostanie zamknięty. Brak zmiennych admina → `null` (strony 404, sitemap bez nich),
 * bez obejścia przez REST.
 *
 * Na stronach pokazujemy MNIEJ niż aplikacja: tytuł, firma, rabat, dzielnica, ważność.
 * Jedna linia warunku na kartę (T-172). Bez adresów, opisów i linków do źródeł (T-077 — mniej do kopiowania). Zdjęcie to link do strony firmy (D-042).
 * Położenie (T-165) zaokrąglone do ok. 100 m, tylko dla /mapa/; na strony /promocje/ nie trafia.
 * Moduł tylko serwerowy (firebase-admin). `sourceUrl` czytamy tylko do filtra widoczności (jak aplikacja), nigdy nie wychodzi na stronę.
 */
import { unstable_cache } from 'next/cache'
import { AsyncLocalStorage } from 'node:async_hooks'
import { cache } from 'react'
import { getPaczka, type Paczka } from '@/lib/paczka'
import { WEB_APP_URL, allPromosUrl, promoUrl, type PromosToday } from '@/lib/publicPromos'
import { countFirms } from '@/lib/firmCount'
import { warunekZ } from '@/lib/cena'
import {
    FERIE,
    SEASONS,
    findSeason,
    hasSeasonCityPage,
    isSeasonOver,
    isStay,
    residentCardLabel,
    seasonPromos,
    warsawDay,
} from '@/lib/season'

/**
 * T-172 (D-087): strony czytają tę samą kopię co paczka aplikacji (`lib/paczka.ts`), więc nie mają własnych
 * odczytów bazy, a zapis automatu (/api/paczka/odswiez/) odświeża aplikację i stronę razem.
 * Ten znacznik pozwala przeliczyć same strony (północ, nowe wagi zdjęć) bez ruszania danych.
 */
export const STRONA_CACHE_TAG = 'strona'
/** Strona istnieje tylko przy co najmniej tylu promocjach (cienkie strony szkodzą w Google). */
export const MIN_PROMOS = 3
export const SITE_URL = 'https://www.pedro.app'

export interface CityDef {
    slug: string
    name: string
    /** „w Gdańsku” */
    inName: string
    /** „in Gdańsk” */
    inNameEn: string
}
export const CITIES: CityDef[] = [
    { slug: 'gdansk', name: 'Gdańsk', inName: 'w Gdańsku', inNameEn: 'in Gdańsk' },
    { slug: 'gdynia', name: 'Gdynia', inName: 'w Gdyni', inNameEn: 'in Gdynia' },
    { slug: 'sopot', name: 'Sopot', inName: 'w Sopocie', inNameEn: 'in Sopot' },
    { slug: 'okolice', name: 'okolice Trójmiasta', inName: 'w okolicach Trójmiasta', inNameEn: 'around Tricity' },
]

export interface CategoryDef {
    id: string
    slug: string
    name: string
    nameEn: string
    /** do zdań: „w kategorii …” */
    lower: string
    /** nagłówek: „Promocje <fraza> w Gdańsku” (T-172) */
    fraza: string
    /** nagłówek: „<frazaEn> in Gdańsk” */
    frazaEn: string
    emoji: string
    color: string
}
// Kolory i ikony jak w components/sections/PromosToday.tsx (aplikacja: utils/categories.ts)
export const CATEGORIES: CategoryDef[] = [
    { id: '1', slug: 'restauracje', name: 'Restauracje', nameEn: 'Restaurants', lower: 'restauracje', fraza: 'w restauracjach', frazaEn: 'Restaurant deals', emoji: '🍽️', color: '#F97316' },
    { id: '2', slug: 'uroda', name: 'Uroda', nameEn: 'Beauty', lower: 'uroda', fraza: 'w salonach urody', frazaEn: 'Beauty deals', emoji: '💇', color: '#EC4899' },
    { id: '3', slug: 'zdrowie', name: 'Zdrowie', nameEn: 'Health', lower: 'zdrowie', fraza: 'na zdrowie', frazaEn: 'Health deals', emoji: '❤️', color: '#EF4444' },
    { id: '4', slug: 'rozrywka', name: 'Rozrywka', nameEn: 'Entertainment', lower: 'rozrywka', fraza: 'na rozrywkę', frazaEn: 'Entertainment deals', emoji: '🎮', color: '#8B5CF6' },
    { id: '5', slug: 'sport', name: 'Sport', nameEn: 'Sport', lower: 'sport', fraza: 'na sport', frazaEn: 'Sport deals', emoji: '🏋️', color: '#10B981' },
    { id: '6', slug: 'turystyka', name: 'Turystyka', nameEn: 'Travel', lower: 'turystyka', fraza: 'na noclegi i wycieczki', frazaEn: 'Hotel and trip deals', emoji: '✈️', color: '#3B82F6' },
    { id: '7', slug: 'zakupy', name: 'Zakupy', nameEn: 'Shopping', lower: 'zakupy', fraza: 'na zakupy', frazaEn: 'Shopping deals', emoji: '🎁', color: '#F59E0B' },
    { id: '8', slug: 'uslugi', name: 'Usługi', nameEn: 'Services', lower: 'usługi', fraza: 'na usługi', frazaEn: 'Deals on services', emoji: '🔧', color: '#6B7280' },
    { id: '9', slug: 'auto', name: 'Auto', nameEn: 'Auto', lower: 'auto', fraza: 'dla kierowców', frazaEn: 'Deals for drivers', emoji: '🚗', color: '#1F2937' },
]
export const FALLBACK_CATEGORY_STYLE = { emoji: '🏷️', color: '#6C5CE7' }

export interface OccasionDef {
    slug: string
    /** prefiks wartości w polu `campaigns` (np. `black-friday-2026`) */
    campaignPrefix: string
    name: string
    nameEn: string
    intro: string
    introEn: string
}
export const OCCASIONS: OccasionDef[] = [
    {
        slug: 'black-friday',
        campaignPrefix: 'black-friday',
        name: 'Black Friday',
        nameEn: 'Black Friday',
        intro: 'Promocje Black Friday i Black Week w lokalnych firmach z Trójmiasta i okolic.',
        introEn: 'Black Friday and Black Week deals from local businesses in Tricity and nearby.',
    },
    {
        slug: 'sylwester',
        campaignPrefix: 'sylwester',
        name: 'Sylwester',
        nameEn: 'New Year’s Eve',
        intro: 'Sylwestrowe oferty i promocje lokalnych firm z Trójmiasta i okolic.',
        introEn: 'New Year’s Eve offers and deals from local businesses in Tricity and nearby.',
    },
    {
        slug: 'ferie',
        campaignPrefix: 'ferie-2027',
        name: 'Ferie 2027',
        nameEn: 'Winter break 2027',
        intro: 'Promocje na ferie zimowe w Trójmieście i okolicach: atrakcje dla dzieci, sport, muzea i noclegi.',
        introEn: 'Winter break deals in Tricity and nearby: things to do with kids, sport, museums and stays.',
    },
    {
        slug: 'walentynki',
        campaignPrefix: 'walentynki-2027',
        name: 'Walentynki 2027',
        nameEn: 'Valentine’s Day 2027',
        intro: 'Walentynkowe oferty dla par w lokalnych firmach z Trójmiasta i okolic.',
        introEn: 'Valentine’s Day offers for couples from local businesses in Tricity and nearby.',
    },
]

/** Karta promocji na stronie SEO — celowo mało pól. */
export interface SeoPromo {
    id: string
    title: string
    businessName: string
    categoryId: string
    citySlug: string
    /** dzielnica albo miejscowość (bez adresu) */
    place: string
    discountText: string | null
    /** ISO albo null = „do odwołania” */
    validUntil: string | null
    campaigns: string[]
    publishedAt: number
    /** T-089: dla sekcji „Promki na dziś” na stronie głównej (nie trafiają na strony SEO) */
    city: string
    district: string
    /** ms albo null — wyróżnienie ważne do */
    featuredUntil: number | null
    /** RRRR-MM-DD (Polska) ostatniego dnia widoczności albo null; filtr przy każdym renderze */
    lastDay: string | null
    /** RRRR-MM-DD pierwszego dnia albo null */
    firstDay: string | null
    /** surowe „kiedy” z bazy (dni, godziny), tylko dla rotacji (lib/rotacja.ts) */
    schedule: string
    /** T-161: nocleg (Turystyka + hotel/nocleg w treści) — sekcje na stronach ferii i walentynek */
    stay: boolean
    /** T-161: „Karta Mieszkańca Gdańska” itp. albo null */
    residentCard: string | null
    /** T-165: link do zdjęcia na serwerze firmy (tylko imageKind `photo`) albo null */
    imageUrl: string | null
    /** T-165: [długość, szerokość] zaokrąglone do 0,001° albo null (tylko /mapa/) */
    geo: [number, number] | null
    /** T-172: jedna krótka linia warunku (dni, godziny, wpisowe…), nigdy całe warunki */
    warunek: string | null
}

export interface SeoData {
    promos: SeoPromo[]
    /** ISO — kiedy dane pobrano */
    updatedAt: string
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const toDate = (v: any): Date | null => {
    if (!v) return null
    if (typeof v.toDate === 'function') return v.toDate()
    const d = new Date(v)
    return isNaN(d.getTime()) ? null : d
}

export function citySlugOf(city: string): string {
    const c = city.toLowerCase()
    if (c === 'gdańsk' || c === 'gdansk') return 'gdansk'
    if (c === 'gdynia') return 'gdynia'
    if (c === 'sopot') return 'sopot'
    return 'okolice'
}

function zPaczki(paczka: Paczka): SeoData {
    const promos: SeoPromo[] = []
    for (const f of paczka.promos) {
        const title = str(f.title)
        const validUntil = toDate(f.validUntil)
        // Reguły widoczności jak w aplikacji i lib/publicPromos.ts (data ważności: withVisible)
        if (!title || !str(f.sourceUrl)) continue
        const featuredUntil = toDate(f.featuredUntil)
        const city = str(f.city)
        const citySlug = citySlugOf(city)
        const district = str(f.district)
        const businessName = str(f.businessName)
        const categoryId = str(f.categoryId)
        const requirements = str(f.requirements)
        const campaigns = Array.isArray(f.campaigns) ? f.campaigns.filter((c: unknown): c is string => typeof c === 'string') : []
        const validFrom = toDate(f.validFrom)
        promos.push({
            id: f.id,
            title,
            businessName,
            categoryId,
            citySlug,
            place: citySlug === 'okolice' ? [city, district].filter(Boolean).join(', ') : district || city,
            discountText: str(f.discountText) || null,
            validUntil: f.validUntilEstimated === true || !validUntil ? null : validUntil.toISOString(),
            campaigns,
            publishedAt: toDate(f.publishedAt)?.getTime() ?? 0,
            city,
            district,
            featuredUntil: f.featured === true && featuredUntil ? featuredUntil.getTime() : null,
            lastDay: validUntil ? warsawDay(validUntil) : null,
            firstDay: validFrom ? warsawDay(validFrom) : null,
            schedule: str(f.schedule),
            // opis i pełne warunki nie trafiają na stronę, służą tylko do tych pól
            stay: isStay(categoryId, [title, businessName, str(f.summary), requirements, str(f.sourceUrl)].join(' ')),
            residentCard: residentCardLabel(title, requirements, campaigns),
            warunek: warunekZ(str(f.schedule), requirements),
            imageUrl: f.imageKind === 'photo' && str(f.imageUrl).startsWith('https://') ? str(f.imageUrl) : null,
            geo:
                typeof f.latitude === 'number' && typeof f.longitude === 'number'
                    ? [Number(f.longitude.toFixed(4)), Number(f.latitude.toFixed(4))]
                    : null,
        })
    }
    promos.sort((a, b) => b.publishedAt - a.publishedAt || a.id.localeCompare(b.id))
    return { promos, updatedAt: paczka.generatedAt }
}

/** Nic nie liczy: dopina stronie znacznik STRONA_CACHE_TAG. */
const znacznik = unstable_cache(async () => 1, ['strona-znacznik-v1'], { revalidate: false, tags: [STRONA_CACHE_TAG] })

// ---- zapas na awarię bazy ----
const zapisuje = new AsyncLocalStorage<SeoData>()
/** Kopia z crona, dwie na dobę. Zwykły odczyt brakującej niczego nie zapisuje. */
const zapas = unstable_cache(
    async (_klucz: string): Promise<SeoData> => {
        const data = zapisuje.getStore()
        if (!data) throw new Error('brak zapasu')
        return data
    },
    ['strona-zapas-v1'],
    { revalidate: false }
)
/** Strona zbudowana z zapasu próbuje wrócić do żywych danych po 5 minutach, a nie po 6 godzinach. */
const krotko = unstable_cache(async () => 1, ['strona-awaria-v1'], { revalidate: 300 })

/** Wołają crony po udanym odczycie. */
export const zapiszZapas = (data: SeoData, pora: 'noc' | 'rano') => zapisuje.run(data, () => zapas(`${warsawDay(new Date())}-${pora}`))

async function zZapasu(): Promise<SeoData | null> {
    for (const ms of [0, 86_400_000]) {
        for (const pora of ['rano', 'noc']) {
            const data = await zapas(`${warsawDay(new Date(Date.now() - ms))}-${pora}`).catch(() => null)
            if (data) {
                await krotko()
                return data
            }
        }
    }
    return null
}

/** Baza, która nie odpowiada, nie może wstrzymać strony; klient Firestore sam ponawiałby próby przez minutę. */
const najdluzej = <T>(p: Promise<T>, ms: number) => {
    let t: ReturnType<typeof setTimeout>
    return Promise.race([p, new Promise<never>((_, nie) => (t = setTimeout(() => nie(new Error(`baza nie odpowiada od ${ms / 1000} s`)), ms)))]).finally(() => clearTimeout(t))
}

// przy budowaniu kilkadziesiąt stron rusza naraz: pierwszy odczyt robi jedna, reszta czeka na gotową kopię
let pierwszy: Promise<unknown> | null = null

/**
 * Jeden odczyt na przeliczenie strony. Bez pamięci procesu: po odświeżeniu trzymałaby starą kopię.
 * Każda strona musi sama zawołać `getPaczka` i `znacznik`, bo tylko tak Next wiąże ją z ich znacznikami.
 */
const wczytaj = cache(async (): Promise<SeoData | null> => {
    try {
        if (process.env.NEXT_PHASE === 'phase-production-build') await (pierwszy ??= najdluzej(getPaczka(), 30_000))
        const [paczka] = await Promise.all([najdluzej(getPaczka(), 6_000), znacznik()])
        return zPaczki(paczka)
    } catch (error) {
        console.error('[seoPromos] Brak paczki promocji:', error instanceof Error ? error.message : error)
        return zZapasu()
    }
})

/** Widoczność liczona przy każdym renderze (dane żyją dobę, a „do 30.11” kończy się o północy PL). */
function withVisible(data: SeoData | null): SeoData | null {
    if (!data) return null
    const today = warsawDay(new Date())
    return { ...data, promos: data.promos.filter((p) => !p.lastDay || p.lastDay >= today) }
}

export async function getSeoData(): Promise<SeoData | null> {
    return withVisible(await wczytaj())
}

/**
 * „Promki na dziś” na stronie głównej (T-054) z tej samej kopii co strony SEO (T-089).
 * Kolejność jak wcześniej: wyróżnione z ważnym `featuredUntil`, potem najnowsze.
 */
export function selectPromosToday(data: SeoData, now: Date, limit = 6): PromosToday {
    const t = now.getTime()
    const isFeatured = (p: SeoPromo) => p.featuredUntil !== null && p.featuredUntil >= t
    const visible = [...data.promos].sort((a, b) => {
        const fa = isFeatured(a)
        const fb = isFeatured(b)
        if (fa !== fb) return fa ? -1 : 1
        return b.publishedAt - a.publishedAt
    })
    return {
        total: visible.length,
        allUrl: allPromosUrl(),
        promos: visible.slice(0, limit).map((p) => ({
            id: p.id,
            title: p.title,
            businessName: p.businessName,
            categoryId: p.categoryId,
            place: [p.businessName, p.district || p.city].filter(Boolean).join(' · '),
            discountText: p.discountText,
            validUntil: p.validUntil,
            url: promoUrl(p.id),
        })),
    }
}

/** Dane sekcji albo null (błąd / brak promocji) — wtedy sekcji nie pokazujemy. */
export async function getPromosToday(): Promise<PromosToday | null> {
    const data = await getSeoData()
    if (!data) return null
    const result = selectPromosToday(data, new Date())
    return result.total > 0 ? result : null
}

/**
 * T-106 (Z-27): licznik firm w sekcji B2B — liczba różnych firm z co najmniej jedną widoczną
 * aktywną promocją, z tej samej kopii `public_promos` co „Promki na dziś” (bez nowych odczytów bazy).
 * null = błąd odczytu / brak danych / 0 firm → licznik ukryty (nigdy zmyślona liczba).
 */
export async function getFirmCount(): Promise<number | null> {
    const data = await getSeoData()
    if (!data) return null
    const n = countFirms(data.promos)
    return n > 0 ? n : null
}

// ---- wybór i struktura stron (czyste funkcje) ----

export const findCity = (slug: string) => CITIES.find((c) => c.slug === slug)
export const findCategory = (slug: string) => CATEGORIES.find((c) => c.slug === slug)
export const findOccasion = (slug: string) => OCCASIONS.find((o) => o.slug === slug)
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)

export function promosFor(data: SeoData, citySlug?: string, categorySlug?: string): SeoPromo[] {
    const cat = categorySlug ? findCategory(categorySlug) : undefined
    return data.promos.filter(
        (p) => (!citySlug || p.citySlug === citySlug) && (!cat || p.categoryId === cat.id)
    )
}

export function promosForOccasion(data: SeoData, occasion: OccasionDef): SeoPromo[] {
    const season = findSeason(occasion.slug)
    if (season) return seasonPromos(data.promos, season)
    return data.promos.filter((p) => p.campaigns.some((c) => c.startsWith(occasion.campaignPrefix)))
}

export interface PageLink {
    path: string
    label: string
    labelEn: string
    count: number
}

/** Wszystkie strony, które mają ≥ MIN_PROMOS promocji (spis, sitemap, generateStaticParams). */
export function buildPages(data: SeoData, now: Date = new Date()) {
    const cities = CITIES.map((city) => {
        const all = promosFor(data, city.slug)
        const categories: PageLink[] = CATEGORIES.map((cat) => ({
            path: `/promocje/${city.slug}/${cat.slug}/`,
            label: cat.name,
            labelEn: cat.nameEn,
            count: promosFor(data, city.slug, cat.slug).length,
        })).filter((l) => l.count >= MIN_PROMOS)
        return { city, count: all.length, path: `/promocje/${city.slug}/`, categories }
    }).filter((c) => c.count >= MIN_PROMOS)

    // T-161: po sezonie ferie i walentynki znikają ze spisów (sama strona działa dalej)
    const openOccasions = OCCASIONS.filter((o) => {
        const season = findSeason(o.slug)
        return !season || !isSeasonOver(season, now)
    })
    const occasions: PageLink[] = openOccasions.map((o) => ({
        path: `/promocje/okazje/${o.slug}/`,
        label: o.name,
        labelEn: o.nameEn,
        count: promosForOccasion(data, o).length,
    })).filter((l) => l.count >= MIN_PROMOS)

    const ferie = seasonPromos(data.promos, FERIE)
    const ferieCities: PageLink[] = CITIES.flatMap((c) => {
        const count = ferie.filter((p) => p.citySlug === c.slug).length
        if (!hasSeasonCityPage(c.slug, count, now)) return []
        return [{ path: `${FERIE.path}${c.slug}/`, label: `Ferie ${c.inName}`, labelEn: `Winter break ${c.inNameEn}`, count }]
    })

    const paths = [
        '/promocje/',
        ...cities.flatMap((c) => [c.path, ...c.categories.map((l) => l.path)]),
        ...occasions.map((o) => o.path),
        // strony sezonowe istnieją zawsze (też przy małej liczbie ofert i po sezonie)
        ...SEASONS.map((s) => s.path).filter((path) => !occasions.some((o) => o.path === path)),
        ...ferieCities.map((l) => l.path),
    ]
    return { cities, occasions, ferieCities, paths }
}

/** Link do promocji w aplikacji (UTM: seo / landing / <miasto>-<kategoria>). */
export function seoPromoUrl(id: string, campaign: string): string {
    return `${WEB_APP_URL}/promo/${encodeURIComponent(id)}?utm_source=seo&utm_medium=landing&utm_campaign=${encodeURIComponent(campaign)}`
}

/** `kategoria`: id kategorii w aplikacji (te same co tutaj). Miasta w adresie aplikacja nie przyjmuje. */
export function seoAppUrl(campaign: string, kategoria?: string): string {
    return `${WEB_APP_URL}/${kategoria ? `category/${kategoria}` : ''}?utm_source=seo&utm_medium=landing&utm_campaign=${encodeURIComponent(campaign)}`
}

/** „21.11.2026, 14:05” w strefie Polski. */
export function formatUpdated(iso: string, en = false): string {
    return new Date(iso).toLocaleString(en ? 'en-GB' : 'pl-PL', {
        day: '2-digit',
        month: en ? 'short' : '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Warsaw',
    })
}

/** „promocja / promocje / promocji” */
export function promoWord(n: number): string {
    if (n === 1) return 'promocja'
    const d = n % 10
    const t = n % 100
    if (d >= 2 && d <= 4 && (t < 12 || t > 14)) return 'promocje'
    return 'promocji'
}

export function cityLabel(city: CityDef): string {
    return city.slug === 'okolice' ? 'okolice Trójmiasta' : city.name
}
export const cityLabelEn = (city: CityDef) => (city.slug === 'okolice' ? 'Nearby towns' : city.name)

/** „oferta / oferty / ofert” */
export function offerWord(n: number): string {
    return { promocja: 'oferta', promocje: 'oferty', promocji: 'ofert' }[promoWord(n)]!
}

/** Obrazy udostępniania 1200×630 (public/assets/og, źródło: scripts/og). */
export const OG_IMAGES = {
    pedro: { file: 'pedro.jpg', alt: 'PEDRO: promocje lokalnych firm z Trójmiasta' },
    ferie: { file: 'ferie.jpg', alt: 'Ferie 2027 w Trójmieście, 1–14 lutego' },
    walentynki: { file: 'walentynki.jpg', alt: 'Walentynki 2027 w Trójmieście, niedziela 14 lutego' },
    szop: { file: 'szop.jpg', alt: 'Poszukiwany szop, kradnie ceny' },
}

/** Metadane strony SEO: title, description, canonical, Open Graph. */
export function seoMetadata(path: string, title: string, description: string, og: keyof typeof OG_IMAGES = 'pedro') {
    const url = `${SITE_URL}${path}`
    const image = `${SITE_URL}/assets/og/${OG_IMAGES[og].file}`
    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: {
            title,
            description,
            url,
            type: 'website' as const,
            locale: 'pl_PL',
            siteName: 'PEDRO',
            images: [{ url: image, width: 1200, height: 630, alt: OG_IMAGES[og].alt }],
        },
        twitter: { card: 'summary_large_image' as const, title, description, images: [image] },
    }
}

/** T-079b: skrót dla strony głównej — miasta, najpopularniejsze miasto+kategoria, okazje (te same progi ≥ 3). */
export interface HomePromoLinks {
    total: number
    cities: PageLink[]
    top: PageLink[]
    occasions: PageLink[]
}

export function buildHomeLinks(data: SeoData, topLimit = 8): HomePromoLinks {
    const pages = buildPages(data)
    // Naprzemiennie po miastach (najliczniejsza kategoria każdego miasta, potem druga…),
    // żeby linki z głównej prowadziły nie tylko do Gdańska
    const perCity = [...pages.cities]
        .sort((a, b) => b.count - a.count)
        .map((c) =>
            [...c.categories]
                .sort((a, b) => b.count - a.count)
                .map((l) => ({ ...l, label: `${l.label} — ${c.city.slug === 'okolice' ? 'okolice' : c.city.name}`, labelEn: `${l.labelEn}, ${c.city.slug === 'okolice' ? 'nearby' : c.city.name}` }))
        )
    const top: PageLink[] = []
    for (let round = 0; top.length < topLimit && perCity.some((list) => list.length > round); round++) {
        for (const list of perCity) {
            if (list[round] && top.length < topLimit) top.push(list[round])
        }
    }
    return {
        total: data.promos.length,
        cities: pages.cities.map((c) => ({
            path: c.path,
            label: c.city.slug === 'okolice' ? 'Okolice' : c.city.name,
            labelEn: c.city.slug === 'okolice' ? 'Nearby' : c.city.name,
            count: c.count,
        })),
        top,
        occasions: pages.occasions,
    }
}

/** Dane sekcji strony głównej albo null (brak admina / błąd) — sekcji wtedy nie pokazujemy. */
export async function getHomePromoLinks(): Promise<HomePromoLinks | null> {
    const data = await getSeoData()
    if (!data || data.promos.length === 0) return null
    const links = buildHomeLinks(data)
    return links.cities.length ? links : null
}
