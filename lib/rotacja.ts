/**
 * T-172 (D-087): codziennie nowy zestaw ofert na górze strony głównej i na telefonie szopa.
 * Wynik zależy tylko od daty (czas polski) i listy ofert: bez losowania i bez zapisu, każdy tego dnia widzi to samo.
 *
 * Jak powstaje przerwa: każda oferta ma stały „dzień cyklu” z jej id, więc wraca co CYKL dni (4–12, zależnie od
 * liczby ofert). Oferty spoza swojego dnia wchodzą tylko, gdy inaczej siatka byłaby niepełna.
 * Bez Reacta, Next i sieci: test lib/rotacja.test.mjs, symulacja scripts/rotacja-symulacja.mjs.
 */

export interface DoRotacji {
    id: string
    title: string
    businessName: string
    categoryId: string
    discountText: string | null
    residentCard: string | null
    /** null także wtedy, gdy zdjęcie jest za ciężkie */
    imageUrl: string | null
    /** ms */
    publishedAt: number
    /** ISO, tylko pewna data (bez szacowanej) */
    validUntil: string | null
    /** RRRR-MM-DD albo null */
    firstDay: string | null
    schedule: string
}
export type Regula = 'przypięta' | 'nowa' | 'kończy się' | 'mocna' | 'dopełnienie'
export interface Wybrana<T> {
    p: T
    regula: Regula
}

const DZIEN_MS = 86_400_000
const NOWA_DNI = 7
const KONIEC_DNI = 7
const MIN_KATEGORII = 5
const MAX_KART = 2
/** z 8 kafelków; reszta pokazuje dużą cenę */
const MIN_ZDJEC = 5
/** jak ściśle pilnować układu: wszystko → bez zdjęć → byle pełna siatka */
const SCISLE = 0
const BEZ_ZDJEC = 1
const LUZEM = 2

export const numerDnia = (dzien: string) => Math.round(Date.parse(`${dzien}T00:00:00Z`) / DZIEN_MS)

/** FNV-1a: stała, równomierna liczba z tekstu. */
export function skrot(s: string): number {
    let h = 2166136261
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
    // domieszanie: podobne id (ta sama domena) mają trafić w różne dni
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    return (h ^ (h >>> 13)) >>> 0
}

// ---- kiedy oferta działa ----

const DNI: [RegExp, number][] = [
    [/^(pn|pon|poniedzial(ek|ki|ku))$/, 1],
    [/^(wt|wtorek|wtorki|wtorku)$/, 2],
    [/^(sr|sroda|srody|srode)$/, 3],
    [/^(czw|czwartek|czwartki)$/, 4],
    [/^(pt|piatek|piatki)$/, 5],
    [/^(sob|sb|sobota|soboty)$/, 6],
    [/^(nd|niedz|ndz|niedziela|niedziele)$/, 0],
]
const numerDniaTygodnia = (s: string) => DNI.find(([r]) => r.test(s))?.[1]
const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'wrzesnia', 'pazdziernika', 'listopada', 'grudnia']
const NAZWA_DNIA = /\b(poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat\w*|sobot\w*|niedziel\w*|weekend\w*)\b/

const prosto = (s: string) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[–—]/g, '-')

/**
 * Czy oferta działa danego dnia według pola „kiedy”: tak, nie albo null = nie da się pewnie odczytać.
 * Puste pole = bez ograniczeń, chyba że dzień tygodnia jest tylko w tytule.
 */
export function dzialaDnia(schedule: string, dzien: string, tytul = ''): boolean | null {
    let s = prosto(schedule).trim()
    if (!s) return NAZWA_DNIA.test(prosto(tytul)) ? null : true
    const [rok, mies, dz] = dzien.split('-').map(Number)
    const tyg = new Date(`${dzien}T12:00:00Z`).getUTCDay()

    // konkretna data: „31.12 od 20:00”, „12 lutego 2027, 19:00”; zakresy dat i pobyty zostają nieodczytane
    const data = /^(?:sylwester )?(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?(?=$|[ ,:])/.exec(s) ?? /^(\d{1,2}) ([a-z]+)(?: (\d{4}))?(?=$|[ ,])/.exec(s)
    if (data) {
        const m = /^\d+$/.test(data[2]) ? Number(data[2]) : MIESIACE.indexOf(data[2]) + 1
        if (!m) return null
        return Number(data[1]) === dz && m === mies && (!data[3] || Number(data[3]) === rok)
    }

    const dni = new Set<number>()
    // godziny i słowa, które nie zmieniają dnia
    s = s
        .replace(/\b(od|do|po|godz\.?|w godz\.?)?\s*\d{1,2}(:\d{2})?(\s*-\s*\d{1,2}(:\d{2})?)?(?=$|[\s,;])/g, ' ')
        .replace(/\b(tylko w lokalu|pora lunchu|caly dzien|od otwarcia)\b/g, ' ')
    let sameGodziny = true
    const zakres = (a: number, b: number) => {
        for (let d = a; ; d = (d + 1) % 7) {
            dni.add(d)
            if (d === b) return
        }
    }
    s = s.replace(/\b([a-z]+)\.?\s*-\s*([a-z]+)\b\.?/g, (calosc, a, b) => {
        const [x, y] = [numerDniaTygodnia(a), numerDniaTygodnia(b)]
        if (x === undefined || y === undefined) return calosc
        sameGodziny = false
        zakres(x, y)
        return ' '
    })
    s = s.replace(/\b(codziennie|caly tydzien|weekendy|dni robocze)\b/g, (x) => {
        sameGodziny = false
        if (x === 'weekendy') zakres(6, 0)
        else if (x === 'dni robocze') zakres(1, 5)
        else zakres(0, 6)
        return ' '
    })
    const reszta = s.split(/[\s,;.:-]+/).filter((x) => {
        const d = numerDniaTygodnia(x)
        if (d === undefined) return x && !['i', 'oraz', 'od', 'do', 'w', 'lub'].includes(x)
        sameGodziny = false
        dni.add(d)
        return false
    })
    if (reszta.length) return null
    return sameGodziny || dni.has(tyg)
}

// ---- siła ceny ----

/** wyżej to już zakup do przemyślenia, a nie „wpadam dziś” */
const MAX_CENA = 300
/** jedzenie, rozrywka, sport, turystyka: tu „gratis” znaczy darmowe wejście, gdzie indziej zwykle dodatek do zakupu */
const NA_WYJSCIE = new Set(['1', '4', '5', '6'])
/** Zabiegi, których nie pokazujemy na pierwszym ekranie, oraz oferty bez konkretu albo dla wąskiej grupy. Zostają na listach. */
const NIE_NA_GORE = /depilac|laser|botoks|kwas\w* hialuron|wypełni|endermolog|implant|stomatolog|dentyst|ginekolog|hemoroid|ślub|niepełnospraw|kalibrac|wybran\w+ (zabieg|usług|produkt|pakiet|model)|^wybran/i

/** karta mieszkańca albo Karta Dużej Rodziny */
const zKarta = (p: DoRotacji) => !!p.residentCard || /kart\S* dużej rodziny/i.test(p.title)

const liczba = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'))

/** 0–1: jak mocna jest obniżka „dla każdego”; null = z tekstu nie da się tego uczciwie policzyć. */
export function silaCeny(p: Pick<DoRotacji, 'discountText' | 'title' | 'categoryId'>): number | null {
    const r = (p.discountText ?? '').trim()
    // „do -50%”, „od 250 zł”: nikt nie wie, za co dokładnie jest ta cena
    if (/^(do|od) /i.test(r)) return null
    const zamiast = /^(\d[\d ]*(?:,\d+)?) zł zamiast (\d[\d ]*(?:,\d+)?) zł/.exec(r)
    if (zamiast) {
        if (liczba(zamiast[1]) > MAX_CENA) return null
        const s = 1 - liczba(zamiast[1]) / liczba(zamiast[2])
        // drobna obniżka drogiej rzeczy nie jest „mocna”, a ponad 80% to zwykle cena na zachętę z warunkami
        return s >= 0.15 && s <= 0.8 ? s : null
    }
    const procent = /^-(\d{1,2}) ?%$/.exec(r)
    if (procent) return Number(procent[1]) >= 20 ? Number(procent[1]) / 100 : null
    if (/^(gratis|za darmo|bezpłatnie)$/i.test(r)) return /gratis/i.test(p.title) || !NA_WYJSCIE.has(p.categoryId) ? null : 0.6
    // sama niska cena, bez porównania: „danie dnia 28 zł”
    const cena = /^(\d{1,2}(?:,\d+)?) zł$/.exec(r)
    if (cena && liczba(cena[1]) >= 5 && !/(zniżk|rabat|tani|dostaw)/i.test(p.title)) return liczba(cena[1]) <= 40 ? 0.35 : null
    return null
}

/** Nadaje się na górę strony: krótka, konkretna cena i tytuł, który mieści się na kafelku. */
const naGore = (p: DoRotacji) => !!p.discountText && p.discountText.length <= 24 && p.title.length <= 85 && !NIE_NA_GORE.test(p.title)

/** Długość cyklu: tyle dni, żeby na każdy przypadało ok. 14 mocnych ofert do wyboru, ale nie mniej niż 4. */
const cykl = (mocnych: number) => Math.max(4, Math.min(12, Math.floor(mocnych / 14)))

export interface OpcjeRotacji {
    /** RRRR-MM-DD, czas polski */
    dzien: string
    limit?: number
    /** początki id przypięte ręcznie (lib/okazje.ts) */
    przypiete?: string[]
}

/** Zestaw na górę: 2 nowe, 2 kończące się, reszta najmocniejsza cenowo i działająca tego dnia. */
export function zestawDnia<T extends DoRotacji>(pula: T[], { dzien, limit = 8, przypiete = [] }: OpcjeRotacji): Wybrana<T>[] {
    const nr = numerDnia(dzien)
    const poczatek = Date.parse(`${dzien}T00:00:00Z`)
    const dobre = pula.filter(naGore)
    const K = cykl(dobre.filter((p) => silaCeny(p) !== null).length)
    /** 0 = dziś jest dzień tej oferty; im więcej, tym bliżej niego (gorzej: pokazałaby się dwa razy z rzędu) */
    const odDnia = (p: T) => {
        const d = (((nr - (skrot(p.id) % K)) % K) + K) % K
        return d === 0 ? 0 : K - Math.min(d, K - d)
    }
    const waga = new Map(pula.map((p) => [p, skrot(`${p.id}#${Math.floor(nr / K)}`) / 2 ** 32]))

    const wybrane: Wybrana<T>[] = []
    const firmy = new Set<string>()
    const kategorie = new Map<string, number>()
    let karty = 0
    let zdjecia = 0
    const moze = (p: T, poziom: number) => {
        if (firmy.has(p.businessName.trim().toLowerCase()) || wybrane.some((w) => w.p === p)) return false
        if (zKarta(p) && karty >= MAX_KART) return false
        if (poziom === LUZEM) return true
        const miejsca = limit - wybrane.length
        if (poziom === SCISLE && !p.imageUrl && miejsca <= Math.min(MIN_ZDJEC, limit) - zdjecia) return false
        const jest = kategorie.get(p.categoryId) ?? 0
        // ostatnie miejsca rezerwujemy na brakujące kategorie
        return jest < 2 && (jest === 0 || miejsca > MIN_KATEGORII - kategorie.size)
    }
    const dodaj = (p: T, regula: Regula) => {
        wybrane.push({ p, regula })
        firmy.add(p.businessName.trim().toLowerCase())
        kategorie.set(p.categoryId, (kategorie.get(p.categoryId) ?? 0) + 1)
        if (zKarta(p)) karty++
        if (p.imageUrl) zdjecia++
    }
    const wez = (lista: T[], ile: number, regula: Regula, punkty: (p: T) => number, wszystkieDni = false, poziom = SCISLE) => {
        const kolejka = lista
            .filter((p) => wszystkieDni || odDnia(p) === 0)
            .map((p) => ({ p, o: odDnia(p), n: punkty(p) + waga.get(p)! * 0.35 + (p.imageUrl ? 0.5 : 0) }))
            .sort((a, b) => a.o - b.o || b.n - a.n || (a.p.id < b.p.id ? -1 : 1))
        for (const { p } of kolejka) {
            if (ile <= 0 || wybrane.length >= limit) return
            if (!moze(p, poziom)) continue
            dodaj(p, regula)
            ile--
        }
    }

    for (const id of przypiete) {
        const p = pula.find((x) => x.id.startsWith(id))
        if (p && wybrane.length < limit && moze(p, LUZEM)) dodaj(p, 'przypięta')
    }

    const zaczeta = (p: T) => !p.firstDay || p.firstDay <= dzien
    // oferty, której dziś na pewno nie da się użyć, nie wystawiamy też jako nowej
    const nieDzis = (p: T) => dzialaDnia(p.schedule, dzien, p.title) === false
    const nowe = dobre.filter((p) => !nieDzis(p) && poczatek - p.publishedAt < NOWA_DNI * DZIEN_MS)
    const konczaSie = dobre.filter((p) => p.validUntil && zaczeta(p) && !nieDzis(p) && Date.parse(p.validUntil) - poczatek < (KONIEC_DNI + 1) * DZIEN_MS)
    const dzis = dobre.filter((p) => zaczeta(p) && dzialaDnia(p.schedule, dzien, p.title) === true)
    const mocne = dzis.filter((p) => silaCeny(p) !== null)
    // jedzenie, rozrywka i sport ciekawią większość osób; oferta z kartą mieszkańca nie jest dla każdego
    const sila = (p: T) => (silaCeny(p) ?? 0) + (NA_WYJSCIE.has(p.categoryId) ? 0.2 : 0) - (zKarta(p) ? 0.15 : 0)

    wez(nowe, 2, 'nowa', sila)
    wez(konczaSie, 2, 'kończy się', sila)
    wez(mocne, limit, 'mocna', sila)
    wez(dzis, limit, 'dopełnienie', sila)
    wez(mocne, limit, 'mocna', sila, false, BEZ_ZDJEC)
    // zabrakło: najpierw reszta ofert z tego dnia cyklu (żadna nie wróci za szybko), dopiero potem z innych dni,
    // na końcu wszystko, byle siatka była pełna
    const mozliwe = dobre.filter((p) => zaczeta(p) && !nieDzis(p))
    const bezZlych = pula.filter((p) => zaczeta(p) && !nieDzis(p) && !NIE_NA_GORE.test(p.title))
    for (const poziom of [BEZ_ZDJEC, LUZEM]) {
        wez(dzis, limit, 'dopełnienie', sila, false, poziom)
        wez(mozliwe, limit, 'dopełnienie', sila, false, poziom)
        wez(bezZlych, limit, 'dopełnienie', sila, false, poziom)
    }
    wez(mocne, limit, 'mocna', sila, true, LUZEM)
    wez(mozliwe, limit, 'dopełnienie', sila, true, LUZEM)
    wez(pula, limit, 'dopełnienie', sila, true, LUZEM)
    return wybrane
}

/** Ekran telefonu szopa: „X zł zamiast Y zł” dla każdego, bez ofert, które są już na górze. */
export function telefonDnia<T extends DoRotacji>(pula: T[], { dzien, limit = 3, przypiete = [] }: OpcjeRotacji, zajete: T[] = []): T[] {
    const zCena = pula.filter((p) => !zKarta(p) && !zajete.includes(p) && p.title.length <= 80 && !NIE_NA_GORE.test(p.title) && /^[\d ,]+ zł zamiast [\d ,]+ zł$/.test(p.discountText ?? '') && silaCeny(p) !== null && dzialaDnia(p.schedule, dzien, p.title) !== false)
    return zestawDnia(zCena, { dzien, limit, przypiete }).map((w) => w.p)
}
