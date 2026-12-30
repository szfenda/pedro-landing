/**
 * T-172 (D-087): codziennie nowy zestaw ofert na górze strony głównej i na telefonie szopa.
 * Wynik zależy tylko od daty (czas polski) i listy ofert: bez losowania i bez zapisu, każdy tego dnia widzi to samo.
 *
 * 1. Próg: na górę trafia tylko oferta z konkretną korzyścią, z której skorzysta prawie każdy (`dobraNaGore`).
 * 2. Skład: większość to jedzenie, rozrywka, sport i wyjścia; limity na zakupy, motoryzację i noclegi.
 * 3. Przerwy: każda oferta ma stały „dzień cyklu” z jej id (cykl 4–12 dni). Gdy dobrych brakuje, wraca też
 *    w połowie cyklu, a potem co drugi dzień, więc nigdy dzień po dniu. Słabsza oferta wchodzi dopiero na końcu.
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
    /** nocleg w hotelu */
    stay?: boolean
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
/** tyle kafelków mieści się obok siebie na komputerze */
const RZAD = 4
/** z 8 kafelków; reszta pokazuje dużą cenę. Gdy brakuje dobrych ofert ze zdjęciem, najmniej 3. */
const CEL_ZDJEC = 5
const MIN_ZDJEC = 3
/** z 8 kafelków: jedzenie, rozrywka, kultura, sport, wyjście z dzieckiem; gdy brakuje dobrych, najmniej 4 */
const CEL_SZEROKICH = 6
const MIN_SZEROKICH = 4
/** zdrowie, zakupy, usługi i motoryzacja: najwyżej po jednej, jedzenia do trzech, reszta po dwie */
const MAX_W_KATEGORII: Record<string, number> = { '1': 3, '3': 1, '7': 1, '8': 1, '9': 1 }
/** Jak ściśle pilnować układu: wszystko → mniej zdjęć → bez liczby kategorii, po jednej więcej z każdej → byle pełna siatka. */
const SCISLE = 0
const MNIEJ_ZDJEC = 1
const BEZ_KATEGORII = 2
const LUZEM = 3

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
/** święta o stałej dacie, MM-DD */
const SWIETA = new Set(['01-01', '01-06', '05-01', '05-03', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26'])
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
    if (sameGodziny) return true
    if (!dni.has(tyg)) return false
    // „pn–pt” w święto: lokal zwykle zamknięty albo na innych zasadach
    return dni.size < 7 && SWIETA.has(dzien.slice(5)) ? null : true
}

// ---- co nadaje się na górę ----

/** wyżej to już zakup do przemyślenia, a nie „wpadam dziś” */
const MAX_CENA = 300
/** jedzenie, rozrywka i kultura, sport, turystyka: tu „gratis” znaczy darmowe wejście, gdzie indziej zwykle dodatek do zakupu */
const NA_WYJSCIE = new Set(['1', '4', '5', '6'])

// Wzorce działają na tekście bez polskich liter (`prosto`). Odrzucone oferty zostają na listach, mapie i w wyszukiwarce.
const NIE_NA_GORE = [
    // zabiegi i zakupy, których nie pokazujemy na pierwszym ekranie
    /depilac|laser(ow|em)|botoks|kwas\w* hialuron|wypelni|endermolog|implant|stomatolog|dentyst|dental|ginekolog|hemoroid|permanentn|wyszczupl|podolog|psycholog|soczewk|progresywn|alkomat|kalibrac|akumulator|jacht|miska wc/,
    /badan\w* (krwi|laborat|diagnost)|pakiety badan|rezonans|konsultacj|kodem emocji|opieki med|fizjoterap|hamulc|serwis (aut|volvo|skoda|mechan)|naprawy auta|prawa jazdy|aluminium|drzwi|instalacji|druk cyfrowy|brwi po roku|za mycie|ozonowan|film rodzinny|wlosow i akcesori|pon-pt 0|laptop|komputer|wodorow|zabieg na cialo|\bmin\. \d|serwis roweru|\d zabiegow/,
    // bez konkretu
    /\bwybran\w+ (zabieg|uslug|produkt|pakiet|model|zestaw|masaz|rytual|napoj|bukiet|kalendarz|rower)|^wybran|dodatkowe uslugi|\bnp\. |nastepnym kroku|^(dluzej|oferta first|early|city break|kilka pokoi|rabat \d+% dla|druga osoba placi|karta mieszkanca \/)|sprzetu gratis|z bonusem|z haslem|w pakiecie fly|karnet vip|\bsale\b|konwersacj|wietrzenie|dodatkowych osob/,
    // zamówienie przez cudzą aplikację: jej logo byłoby wizytówką PEDRO
    /glovo|\bwolt\b|pyszne\.pl|uber eats|bolt food/,
    // tylko dla wąskiej grupy albo na szczególną okazję
    /slub|obraczk|niepelnospraw|orzeczeni|student|studenc|uczni|uczenni|senior|emeryt|rencist|mundurow|mswia|nauczyciel|niemowl|ciaz|urodzin|solenizant|dla grup|grupy|ulgowy|kursant|nowych klientow|obecnych pacjent/,
    // trzeba kupić dużo albo wrócić kilka razy
    /przy \d+ bilet|\b(czwart|piat|szost)[aey]\b|\b\d+\. (zamowieni|zabieg|bilet|pizz|masaz|osob)|przy 3 |\bseri[ai]\b|karnet na|pakiet \d|miesiac pobytu|bezzwrotn|newsletter|\d ?\+ ?\d gratis/,
    // drobne dodatki
    /\b(sos|soczek|sok|soku|napoj|impet|indeks|plyta|cd|gadzet|bilecik|grawer|piniata|pojemnik|tapicerka|audyt|diagnoza|wydruk)\b/,
    /(gratis|darmow\w*|bezplatn\w*|za 1 zl)\b.* (przy|do) (zakup|zamowieni|pakie|kart|catering|zabieg|diagnoz|abonament)/,
]
/** Oferty na czas: [słowa, pierwszy dzień, ostatni dzień] jako MM-DD. Poza tym czasem są nieaktualne w odbiorze. */
const NA_CZAS: [RegExp, string, string][] = [
    [/\bswiet(a|ach|om)\b|swiatecz|mikolaj|gwiazdk|wigili/, '11-15', '12-26'],
    [/sylwest|noworocz|now(y|ego) rok/, '12-01', '12-31'],
    [/^grudzien|w grudniu|grudniow|konca grudnia/, '12-01', '12-31'],
    [/walentyn/, '01-20', '02-14'],
    [/rowerow|\brejs/, '03-15', '10-31'],
    [/black (friday|week)|cyber monday/, '11-15', '12-01'],
]

/** karta mieszkańca albo Karta Dużej Rodziny */
const zKarta = (p: DoRotacji) => !!p.residentCard || /kart\S* dużej rodziny|\bKDR\b/i.test(p.title)

const liczba = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'))

/** Wszystkie kwoty z tytułu i znaczka, oprócz starej ceny („zamiast 349 zł”). */
const zaDroga = (tekst: string) =>
    [...tekst.matchAll(/(zamiast |zam\. |norm\. )?(\d[\d ]*(?:,\d+)?) ?zl/g)].some((m) => !m[1] && liczba(m[2]) > MAX_CENA)

/** 0–1: jak mocna jest korzyść „dla każdego”; null = za mała albo z tekstu nie da się jej uczciwie policzyć. */
export function silaCeny(p: Pick<DoRotacji, 'discountText' | 'title' | 'categoryId'>): number | null {
    const r = (p.discountText ?? '').trim()
    const s = prosto(r)
    const wyjscie = NA_WYJSCIE.has(p.categoryId)
    // „do -50%”, „od 250 zł”, „-10 do -30 zł”: nikt nie wie, za co dokładnie jest ta cena
    if (/(^|\s)(do|od) -?\d/.test(s)) return null
    const zamiast = /^(\d[\d ]*(?:,\d+)?) zl zamiast (\d[\d ]*(?:,\d+)?) zl/.exec(s)
    if (zamiast) {
        if (liczba(zamiast[1]) > MAX_CENA) return null
        const o = 1 - liczba(zamiast[1]) / liczba(zamiast[2])
        // ponad 80% to zwykle cena na zachętę z warunkami
        return o >= 0.1 && o <= 0.8 ? o + 0.1 : null
    }
    const procent = /(^|\s)-?(\d{1,2}) ?%/.exec(s)
    if (procent) return Number(procent[2]) >= 15 ? Math.min(Number(procent[2]), 60) / 100 : null
    if (!wyjscie) return null
    if (/gratis|za darmo|bezplatn|wstep wolny|^0 zl$/.test(s)) return 0.5
    // sama cena, bez porównania: „danie dnia 28 zł”, „38 zł bez limitu czasu”
    const cena = /^(?:duza pizza )?(\d{1,3}(?:,\d+)?) zl/.exec(s)
    if (cena && liczba(cena[1]) >= 5 && liczba(cena[1]) <= 80 && !/znizk|rabat|tani|dostaw/.test(prosto(p.title))) return liczba(cena[1]) <= 40 ? 0.35 : 0.25
    return null
}

/** Do porównania ofert poniżej progu: -10% przed -5%, „-30 zł” jak -10%. */
const drobna = (p: DoRotacji) => (/^-\d+ zł/.test(p.discountText ?? '') ? 0.1 : Number(/(\d{1,2}) ?%/.exec(p.discountText ?? '')?.[1] ?? 0) / 100)

/** Mieści się na kafelku, jest dla prawie każdego i na czasie. */
function naGore(p: DoRotacji, dzien: string): boolean {
    if (!p.discountText || p.discountText.length > 24 || p.title.length > 85) return false
    const tekst = prosto(`${p.title} | ${p.discountText}`)
    if (NIE_NA_GORE.some((r) => r.test(tekst)) || zaDroga(tekst)) return false
    // „taniej o 30–130 zł” ze znaczkiem „30 zł” wyglądałoby jak cena
    if (/^\d[\d ,]* zl$/.test(prosto(p.discountText)) && /taniej|rabat|znizk/.test(prosto(p.title))) return false
    const md = dzien.slice(5)
    return !NA_CZAS.some(([r, od, do_]) => r.test(tekst) && (md < od || md > do_))
}
/** Próg dla każdej oferty na górze: konkretna cena, co najmniej 15% (poza jedzeniem i wyjściami 20%) albo coś wartościowego za darmo. */
export const dobraNaGore = (p: DoRotacji, dzien: string) => naGore(p, dzien) && (silaCeny(p) ?? 0) >= (NA_WYJSCIE.has(p.categoryId) ? 0.15 : 0.2)

/** Jedzenie, rozrywka, kultura, sport, wyjście: skorzysta prawie każdy. Nocleg we własnym mieście już nie. */
export const szeroka = (p: DoRotacji) => NA_WYJSCIE.has(p.categoryId) && !nocleg(p)
const nocleg = (p: DoRotacji) => p.categoryId === '6' && (!!p.stay || !/bilet|rejs|wypraw|taras|akwarium|muze|zwiedz/.test(prosto(p.title)))

/** Długość cyklu (parzysta): tyle dni, żeby na każdy przypadało ok. 12 dobrych ofert, ale nie mniej niż 4. */
const cykl = (dobrych: number) => Math.max(4, Math.min(12, 2 * Math.floor(dobrych / 24)))

export interface OpcjeRotacji {
    /** RRRR-MM-DD, czas polski */
    dzien: string
    limit?: number
    /** początki id przypięte ręcznie (lib/okazje.ts) */
    przypiete?: string[]
    /** false = układ bez zdjęć (telefon szopa) */
    zdjecia?: boolean
}

/** Zestaw na górę: na początku oferta ze zdjęciem dla każdego, do 2 nowych, do 2 kończących się, reszta najmocniejsza i działająca tego dnia. */
export function zestawDnia<T extends DoRotacji>(pula: T[], { dzien, limit = 8, przypiete = [], zdjecia: zeZdjeciami = true }: OpcjeRotacji): Wybrana<T>[] {
    const nr = numerDnia(dzien)
    const poczatek = Date.parse(`${dzien}T00:00:00Z`)
    const zaczeta = (p: T) => !p.firstDay || p.firstDay <= dzien
    // oferty, której dziś na pewno nie da się użyć, nie wystawiamy też jako nowej
    const nieDzis = (p: T) => dzialaDnia(p.schedule, dzien, p.title) === false
    const dobre = pula.filter((p) => dobraNaGore(p, dzien))
    const K = cykl(dobre.length)
    /** 0 = dzień tej oferty, 1 = połowa cyklu, 2 = inny parzysty dzień, 3 = nieparzysty (mogłaby pokazać się dzień po dniu) */
    const kolej = (p: T) => {
        const d = (((nr - (skrot(p.id) % K)) % K) + K) % K
        return d === 0 ? 0 : d % 2 ? 3 : d === K / 2 ? 1 : 2
    }
    const los = new Map(pula.map((p) => [p, skrot(`${p.id}#${Math.floor(nr / K)}`) / 2 ** 32]))
    const punkty = (p: T) => (silaCeny(p) ?? drobna(p)) + (szeroka(p) ? 0.35 : 0) - (zKarta(p) ? 0.2 : 0) + (zeZdjeciami && p.imageUrl ? 0.3 : 0) + los.get(p)! * 0.3

    const wybrane: Wybrana<T>[] = []
    const firmy = new Set<string>()
    const kategorie = new Map<string, number>()
    let karty = 0
    let zdjecia = 0
    let szerokie = 0
    let noclegi = 0
    let miejsc = limit
    const ulamek = (n: number) => Math.ceil((n * miejsc) / 8)
    const moze = (p: T, poziom: number) => {
        if (firmy.has(p.businessName.trim().toLowerCase()) || wybrane.some((w) => w.p === p)) return false
        if (zKarta(p) && karty >= MAX_KART) return false
        if (poziom === LUZEM) return true
        // ile miejsc zostanie po tej ofercie i czy starczy ich na to, czego jeszcze brakuje
        const zostanie = miejsc - wybrane.length - 1
        const jest = kategorie.get(p.categoryId) ?? 0
        if (jest >= (MAX_W_KATEGORII[p.categoryId] ?? 2) + (poziom === BEZ_KATEGORII && szeroka(p) ? 1 : 0) || (nocleg(p) && noclegi)) return false
        if (ulamek(poziom < BEZ_KATEGORII ? CEL_SZEROKICH : MIN_SZEROKICH) - szerokie - (szeroka(p) ? 1 : 0) > zostanie) return false
        if (poziom < BEZ_KATEGORII && ulamek(MIN_KATEGORII) - kategorie.size - (jest ? 0 : 1) > zostanie) return false
        return !zeZdjeciami || poziom === BEZ_KATEGORII || ulamek(poziom === SCISLE ? CEL_ZDJEC : MIN_ZDJEC) - zdjecia - (p.imageUrl ? 1 : 0) <= zostanie
    }
    const dodaj = (p: T, regula: Regula) => {
        wybrane.push({ p, regula })
        firmy.add(p.businessName.trim().toLowerCase())
        kategorie.set(p.categoryId, (kategorie.get(p.categoryId) ?? 0) + 1)
        if (zKarta(p)) karty++
        if (p.imageUrl) zdjecia++
        if (szeroka(p)) szerokie++
        if (nocleg(p)) noclegi++
    }
    /** `kolejki`: które dni cyklu wchodzą w grę, od najlepszego */
    const wez = (lista: T[], ile: number, regula: Regula | ((p: T) => Regula), kolejki: number[], poziom: number) => {
        for (const k of kolejki) {
            const kolejka = lista.filter((p) => kolej(p) === k).map((p) => ({ p, n: punkty(p) }))
            for (const { p } of kolejka.sort((a, b) => b.n - a.n || (a.p.id < b.p.id ? -1 : 1))) {
                if (ile <= 0 || wybrane.length >= miejsc) return
                if (!moze(p, poziom)) continue
                dodaj(p, typeof regula === 'string' ? regula : regula(p))
                ile--
            }
        }
    }

    for (const id of przypiete) {
        const p = pula.find((x) => x.id.startsWith(id))
        if (p && wybrane.length < limit && moze(p, LUZEM)) dodaj(p, 'przypięta')
    }

    const nowa = (p: T) => poczatek - p.publishedAt < NOWA_DNI * DZIEN_MS
    const konczySie = (p: T) => !!p.validUntil && Date.parse(p.validUntil) - poczatek < (KONIEC_DNI + 1) * DZIEN_MS
    const mozliwe = dobre.filter((p) => zaczeta(p) && !nieDzis(p))
    const slabsze = pula.filter((p) => naGore(p, dzien) && zaczeta(p) && !nieDzis(p))
    const mocne = mozliwe.filter((p) => dzialaDnia(p.schedule, dzien, p.title) === true)

    // pierwszy, duży kafelek: zdjęcie i oferta dla każdego, najlepiej bez karty
    const pierwsze = mocne.filter((p) => szeroka(p) && p.imageUrl)
    const etykieta = (p: T): Regula => (nowa(p) ? 'nowa' : konczySie(p) ? 'kończy się' : 'mocna')
    const jeden = wybrane.length || !zeZdjeciami ? 0 : 1
    wez(pierwsze.filter((p) => !zKarta(p)), jeden, etykieta, [0, 1, 2], SCISLE)
    if (jeden && !wybrane.length) wez(pierwsze, 1, etykieta, [0, 1, 2], SCISLE)
    // małe miasto: zdjęcie dla każdego jest ważniejsze niż próg ceny
    if (jeden && !wybrane.length) wez(slabsze.filter((p) => szeroka(p) && p.imageUrl && drobna(p) >= 0.1), 1, 'dopełnienie', [0, 1, 2], LUZEM)

    const ile = (r: Regula) => wybrane.filter((w) => w.regula === r).length
    wez(mozliwe.filter(nowa), 2 - ile('nowa'), 'nowa', [0], SCISLE)
    wez(mozliwe.filter(konczySie), 2 - ile('kończy się'), 'kończy się', [0], SCISLE)
    wez(mocne, limit, 'mocna', [0, 1], SCISLE)
    wez(mocne, limit, 'mocna', [0, 1, 2], MNIEJ_ZDJEC)
    wez(mocne, limit, 'mocna', [0, 1, 2], BEZ_KATEGORII)
    wez(mozliwe, limit, 'dopełnienie', [0, 1, 2], BEZ_KATEGORII)
    // Dobrych zabrakło (małe miasto, okazja). Prawie pełna siatka: dokładamy słabsze. Mało dobrych: jeden równy
    // rząd czterech zamiast ośmiu kafelków, z których połowa zniechęca.
    if (limit > RZAD && wybrane.length < limit - 2) {
        miejsc = RZAD
        wybrane.splice(RZAD)
    }
    wez(slabsze, limit, 'dopełnienie', [0, 1, 2], BEZ_KATEGORII)
    wez(slabsze, limit, 'dopełnienie', [0, 1, 2, 3], LUZEM)
    wez(pula.filter(zaczeta), limit, 'dopełnienie', [0, 1, 2, 3], LUZEM)
    return wybrane
}

/** Ekran telefonu szopa: „X zł zamiast Y zł” dla każdego, bez ofert, które są już na górze. */
export function telefonDnia<T extends DoRotacji>(pula: T[], { dzien, limit = 3, przypiete = [] }: OpcjeRotacji, zajete: T[] = []): T[] {
    const zCena = pula.filter((p) => !zKarta(p) && !zajete.includes(p) && p.title.length <= 80 && dobraNaGore(p, dzien) && /^[\d ,]+ zł zamiast [\d ,]+ zł$/.test(p.discountText ?? '') && dzialaDnia(p.schedule, dzien, p.title) !== false)
    return zestawDnia(zCena, { dzien, limit, przypiete, zdjecia: false }).map((w) => w.p)
}
