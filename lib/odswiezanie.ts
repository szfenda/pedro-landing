/**
 * T-172 (D-087): wspólne odświeżanie po zapisach automatów i z cronów.
 * Unieważnienie tylko oznacza strony jako nieaktualne; przelicza je pierwsze wejście, więc kilka zapisów
 * pod rząd nie uruchamia niczego kilka razy. Dane: ta sama kopia co paczka aplikacji (1 odczyt kolekcji).
 */
import { revalidateTag } from 'next/cache'
import { after } from 'next/server'
import { PACZKA_CACHE_TAG } from '@/lib/paczka'
import { STRONA_CACHE_TAG, getSeoData, zapiszZapas } from '@/lib/seoPromos'
import { uzupelnijWagi } from '@/lib/zdjecia'

/** Musi zmieścić się w `maxDuration` tras w vercel.json. */
const ZDJECIA_MS = 25_000

/** `dane`: nowy odczyt bazy przy następnym wejściu; bez tego strony liczą się od nowa z tej samej kopii. */
export function odswiezStrone({ dane }: { dane: boolean }) {
    if (dane) revalidateTag(PACZKA_CACHE_TAG)
    revalidateTag(STRONA_CACHE_TAG)
}

/**
 * Tylko crony: zapisuje kopię na wypadek awarii bazy, a po wysłaniu odpowiedzi poznaje wagi nowych zdjęć; gdy jakieś doszły, strony policzą się jeszcze raz
 * (bez bazy). Przy zapisach automatów tego nie robimy, bo wymagałoby odczytu bazy po każdym zapisie.
 */
export function zadaniaWTle(pora: 'noc' | 'rano') {
    after(async () => {
        try {
            const data = await getSeoData()
            if (data) await zapiszZapas(data, pora)
            if (data && (await uzupelnijWagi(data.promos, pora, ZDJECIA_MS)) > 0) revalidateTag(STRONA_CACHE_TAG)
        } catch (error) {
            console.error('[odswiezanie] Zadania w tle nie powiodły się:', error)
        }
    })
}
