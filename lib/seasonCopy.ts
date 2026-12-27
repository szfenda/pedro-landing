/**
 * Teksty stron „Ferie” i „Walentynki” (T-161). Liczby i nazwy tylko z aktualnych ofert,
 * termin ferii z gov.pl (FERIE_SOURCE_URL). Bez importów z Firebase (test: npm run test:season).
 */
import type { SeoPromo } from './seoPromos'

export interface FaqItem {
    question: string
    answer: string
}

type Named = Pick<SeoPromo, 'businessName' | 'discountText' | 'residentCard'>
type Sections = { id: string; promos: Named[] }[]

const of = (sections: Sections, id: string) => sections.find((s) => s.id === id)?.promos ?? []

/** Do `limit` różnych firm: „A, B, C”. */
export function firmNames(promos: Pick<SeoPromo, 'businessName'>[], limit = 3): string {
    return [...new Set(promos.map((p) => p.businessName).filter(Boolean))].slice(0, limit).join(', ')
}

/** Darmowe wejścia: osobno dla każdego i osobno z kartą mieszkańca (gość z Warszawy jej nie ma). */
function freeText(free: Named[]): string {
    const open = free.filter((p) => !p.residentCard)
    const card = free.filter((p) => p.residentCard)
    return [
        open.length > 0 && `Dla każdego: ${open.slice(0, 3).map((p) => `${p.businessName} (${p.discountText})`).join(', ')}.`,
        card.length > 0 && `Tylko z kartą mieszkańca: ${firmNames(card)}.`,
    ]
        .filter(Boolean)
        .join(' ')
}

const NO_INSTALL: FaqItem = {
    question: 'Czy muszę instalować aplikację PEDRO?',
    answer: 'Nie. PEDRO działa w przeglądarce w telefonie i na komputerze, jest za darmo i oferty obejrzysz bez zakładania konta.',
}

export function ferieFaq(sections: Sections): FaqItem[] {
    const free = of(sections, 'za-darmo')
    const kids = of(sections, 'z-dzieckiem')
    const indoor = of(sections, 'pod-dachem')
    const stays = of(sections, 'noclegi')
    const all = sections.flatMap((s) => s.promos)
    const withCard = all.filter((p) => p.residentCard).length
    const items: (FaqItem | false)[] = [
        {
            question: 'Kiedy są ferie zimowe 2027 w Trójmieście?',
            answer: 'Od poniedziałku 1 lutego do niedzieli 14 lutego 2027. Ten termin dotyczy całego województwa pomorskiego, a także mazowieckiego, świętokrzyskiego i lubelskiego.',
        },
        free.length > 0 && {
            question: 'Co robić w ferie w Trójmieście za darmo?',
            answer: `Darmowych propozycji jest teraz ${free.length}. ${freeText(free)}`,
        },
        kids.length > 0 && {
            question: 'Gdzie pójść z dzieckiem w ferie w Trójmieście?',
            answer: `Ofert dla rodzin z dziećmi jest teraz ${kids.length}, m.in. ${firmNames(kids, 4)}. Wiek dziecka i dni, w które działa zniżka, sprawdzisz w ofercie.`,
        },
        indoor.length > 0 && {
            question: 'Co robić w ferie, gdy pada albo jest mróz?',
            answer: `Wybierz coś pod dachem: ${firmNames(indoor, 4)}. Część zniżek działa tylko w wybrane dni tygodnia.`,
        },
        withCard > 0 && {
            question: 'Czy do zniżek potrzebna jest karta mieszkańca?',
            answer: `Nie do wszystkich. Z ${all.length} ofert na ferie karty mieszkańca dotyczy ${withCard} i są one oznaczone na liście.`,
        },
        stays.length > 0
            ? {
                  question: 'Czy są promocje na noclegi w ferie w Trójmieście?',
                  answer: `Tak, ofert noclegów jest teraz ${stays.length}, m.in. ${firmNames(stays)}. Hotele często wymagają minimalnej liczby nocy.`,
              }
            : NO_INSTALL,
    ]
    return items.filter((i): i is FaqItem => i !== false)
}

export function walentynkiFaq(sections: Sections): FaqItem[] {
    const out = of(sections, 'wyjscie')
    const spa = of(sections, 'masaz-spa')
    const stays = of(sections, 'noclegi')
    const items: (FaqItem | false)[] = [
        {
            question: 'Kiedy są walentynki w 2027 roku?',
            answer: 'W niedzielę 14 lutego 2027. To także ostatni dzień ferii zimowych w województwie pomorskim.',
        },
        out.length > 0 && {
            question: 'Gdzie pójść na randkę w walentynki w Trójmieście?',
            answer: `Na wspólne wyjście: ${firmNames(out)}. Datę i godzinę sprawdź w ofercie, bo nie wszystko odbywa się 14 lutego.`,
        },
        spa.length > 0 && {
            question: 'Gdzie na masaż lub SPA dla dwojga w Trójmieście?',
            answer: `Oferty dla dwóch osób: ${spa.slice(0, 4).map((p) => (p.discountText ? `${p.businessName} (${p.discountText})` : p.businessName)).join(', ')}.`,
        },
        stays.length > 0 && {
            question: 'Gdzie na romantyczny nocleg we dwoje w Trójmieście?',
            answer: `Pobyty dla par mają teraz: ${firmNames(stays, 4)}. Co jest w cenie pakietu, sprawdzisz w ofercie.`,
        },
        NO_INSTALL,
    ]
    return items.filter((i): i is FaqItem => i !== false)
}

/** Własny wstęp strony miasta. */
const CITY_OPENING: Record<string, string> = {
    gdansk: 'Ferie w Gdańsku trwają od 1 do 14 lutego 2027, a dużo wejść jest tańszych, jeśli wiesz, w który dzień i z jaką kartą przyjść.',
    gdynia: 'Ferie w Gdyni trwają od 1 do 14 lutego 2027. Sprawdź, gdzie wejdziesz taniej z rodziną, zanim ruszysz z domu.',
    sopot: 'Ferie w Sopocie trwają od 1 do 14 lutego 2027. Miasto jest małe, więc kilka ofert połączysz w jeden spacer.',
}

export function cityLead(citySlug: string, sections: Sections): string[] {
    const free = of(sections, 'za-darmo')
    const kids = of(sections, 'z-dzieckiem')
    const stays = of(sections, 'noclegi')
    const second = [
        free.length > 0 && `Za darmo. ${freeText(free)}`,
        kids.length > 0 && `Z dzieckiem: ${firmNames(kids)}.`,
        stays.length > 0 && `Noclegi: ${firmNames(stays, 2)}.`,
    ].filter(Boolean)
    return [CITY_OPENING[citySlug], second.join(' ')].filter(Boolean)
}
