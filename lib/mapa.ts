/** Dane mapy (T-165): krótkie tablice zamiast obiektów, żeby plik był mały. Bez Firebase: używa też przeglądarka. */
import type { OfertaKarty } from './cena'

/** [id, tytuł, firma, miejsce, kategoria, miasto, rabat, karta, do kiedy, okazje, dł., szer., warunek, lekkie zdjęcie] */
export type WierszMapy = [string, string, string, string, string, string, string | null, string | null, string | null, string[], number, number, string | null, string | null]

export interface OfertaMapy extends OfertaKarty {
    okazje: string[]
    x: number
    y: number
}

export const doWiersza = (o: OfertaKarty, okazje: string[], geo: [number, number]): WierszMapy => [
    o.id, o.tytul, o.firma, o.miejsce, o.kategoria, o.miasto, o.rabat, o.karta, o.doKiedy, okazje, geo[0], geo[1], o.warunek, o.foto,
]

export const zWiersza = ([id, tytul, firma, miejsce, kategoria, miasto, rabat, karta, doKiedy, okazje, x, y, warunek, foto]: WierszMapy): OfertaMapy => ({
    id, tytul, firma, miejsce, kategoria, miasto, rabat, karta, warunek, foto, doKiedy, okazje, x, y,
})
