/**
 * Teksty stron „Ferie” i „Walentynki” (T-161). Liczby i nazwy tylko z aktualnych ofert,
 * termin ferii z gov.pl (FERIE_SOURCE_URL). Bez importów z Firebase (test: npm run test:season).
 */
import type { SeoPromo } from './seoPromos'

export interface FaqItem {
    question: string
    answer: string
    questionEn: string
    answerEn: string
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

/** Po angielsku same nazwy firm: opisy rabatów są po polsku. */
function freeTextEn(free: Named[]): string {
    const open = free.filter((p) => !p.residentCard)
    const card = free.filter((p) => p.residentCard)
    return [open.length > 0 && `For everyone: ${firmNames(open)}.`, card.length > 0 && `Only with a resident card: ${firmNames(card)}.`].filter(Boolean).join(' ')
}

const NO_INSTALL: FaqItem = {
    question: 'Czy muszę instalować aplikację PEDRO?',
    answer: 'Nie. PEDRO działa w przeglądarce w telefonie i na komputerze, jest za darmo i oferty obejrzysz bez zakładania konta.',
    questionEn: 'Do I need to install the PEDRO app?',
    answerEn: 'No. PEDRO works in the browser on your phone and computer. It is free and you can see offers without an account.',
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
            questionEn: 'When is the 2027 winter school break in Tricity?',
            answerEn: 'From Monday 1 February to Sunday 14 February 2027. The same dates apply to the whole Pomeranian region, and to the Mazowieckie, Świętokrzyskie and Lubelskie regions.',
        },
        free.length > 0 && {
            question: 'Co robić w ferie w Trójmieście za darmo?',
            answer: `Darmowych propozycji jest teraz ${free.length}. ${freeText(free)}`,
            questionEn: 'What can you do for free in Tricity during the winter break?',
            answerEn: `Free offers right now: ${free.length}. ${freeTextEn(free)}`,
        },
        kids.length > 0 && {
            question: 'Gdzie pójść z dzieckiem w ferie w Trójmieście?',
            answer: `Ofert dla rodzin z dziećmi jest teraz ${kids.length}, m.in. ${firmNames(kids, 4)}. Wiek dziecka i dni, w które działa zniżka, sprawdzisz w ofercie.`,
            questionEn: 'Where can you go with a child in Tricity during the winter break?',
            answerEn: `Offers for families with children right now: ${kids.length}, including ${firmNames(kids, 4)}. Check the age limits and the days when the discount applies in the offer.`,
        },
        indoor.length > 0 && {
            question: 'Co robić w ferie, gdy pada albo jest mróz?',
            answer: `Wybierz coś pod dachem: ${firmNames(indoor, 4)}. Część zniżek działa tylko w wybrane dni tygodnia.`,
            questionEn: 'What can you do when it rains or freezes?',
            answerEn: `Choose something indoors: ${firmNames(indoor, 4)}. Some discounts apply only on certain weekdays.`,
        },
        withCard > 0 && {
            question: 'Czy do zniżek potrzebna jest karta mieszkańca?',
            answer: `Nie do wszystkich. Z ${all.length} ofert na ferie karty mieszkańca dotyczy ${withCard} i są one oznaczone na liście.`,
            questionEn: 'Do you need a resident card for the discounts?',
            answerEn: `Not for all of them. Winter break offers: ${all.length}. Offers that involve a resident card: ${withCard}, all marked on the list.`,
        },
        stays.length > 0
            ? {
                  question: 'Czy są promocje na noclegi w ferie w Trójmieście?',
                  answer: `Tak, ofert noclegów jest teraz ${stays.length}, m.in. ${firmNames(stays)}. Hotele często wymagają minimalnej liczby nocy.`,
                  questionEn: 'Are there deals on places to stay in Tricity during the winter break?',
                  answerEn: `Yes. Offers right now: ${stays.length}, including ${firmNames(stays)}. Hotels often require a minimum number of nights.`,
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
            questionEn: 'When is Valentine’s Day in 2027?',
            answerEn: 'On Sunday 14 February 2027. It is also the last day of the winter school break in the Pomeranian region.',
        },
        out.length > 0 && {
            question: 'Gdzie pójść na randkę w walentynki w Trójmieście?',
            answer: `Na wspólne wyjście: ${firmNames(out)}. Datę i godzinę sprawdź w ofercie, bo nie wszystko odbywa się 14 lutego.`,
            questionEn: 'Where can you go on a Valentine’s date in Tricity?',
            answerEn: `For a night out: ${firmNames(out)}. Check the date and time in the offer, because not everything takes place on 14 February.`,
        },
        spa.length > 0 && {
            question: 'Gdzie na masaż lub SPA dla dwojga w Trójmieście?',
            answer: `Oferty dla dwóch osób: ${spa.slice(0, 4).map((p) => (p.discountText ? `${p.businessName} (${p.discountText})` : p.businessName)).join(', ')}.`,
            questionEn: 'Where can you get a massage or spa treatment for two in Tricity?',
            answerEn: `Offers for two people: ${firmNames(spa, 4)}.`,
        },
        stays.length > 0 && {
            question: 'Gdzie na romantyczny nocleg we dwoje w Trójmieście?',
            answer: `Pobyty dla par mają teraz: ${firmNames(stays, 4)}. Co jest w cenie pakietu, sprawdzisz w ofercie.`,
            questionEn: 'Where can you book a romantic stay for two in Tricity?',
            answerEn: `Stays for couples right now: ${firmNames(stays, 4)}. Check what the package includes in the offer.`,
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

const CITY_OPENING_EN: Record<string, string> = {
    gdansk: 'The winter break in Gdańsk runs from 1 to 14 February 2027, and many tickets cost less if you know which day to come and which card to bring.',
    gdynia: 'The winter break in Gdynia runs from 1 to 14 February 2027. Check where your family pays less before you leave home.',
    sopot: 'The winter break in Sopot runs from 1 to 14 February 2027. The town is small, so you can fit several offers into one walk.',
}

/** Te same akapity co `cityLead`, po angielsku. */
export function cityLeadEn(citySlug: string, sections: Sections): string[] {
    const free = of(sections, 'za-darmo')
    const kids = of(sections, 'z-dzieckiem')
    const stays = of(sections, 'noclegi')
    const second = [
        free.length > 0 && `Free. ${freeTextEn(free)}`,
        kids.length > 0 && `With kids: ${firmNames(kids)}.`,
        stays.length > 0 && `Places to stay: ${firmNames(stays, 2)}.`,
    ].filter(Boolean)
    return [CITY_OPENING_EN[citySlug], second.join(' ')].filter(Boolean)
}
