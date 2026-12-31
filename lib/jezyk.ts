/** Ten sam tekst po polsku i angielsku. Metadane i dane dla Google zostają po polsku. */
export interface Dwa {
    pl: string
    en: string
}

/** „1 deal / 5 deals” razem z liczbą. */
export const deals = (n: number) => `${n} ${n === 1 ? 'deal' : 'deals'}`
