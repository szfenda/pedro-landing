'use client'

import { useEffect, useState } from 'react'

let gotowe = false

/**
 * Zdjęcie oferty spoza pierwszego ekranu głównej: pobiera się dopiero po wczytaniu strony, żeby na wolnym
 * telefonie nie zabierało łącza nagłówkowi i szopowi (T-172). Miejsce na zdjęcie jest od razu, więc nic nie skacze.
 */
export default function ZdjeciePozniej({ src, szop = false }: { src: string; szop?: boolean }) {
    const [juz, setJuz] = useState(false)
    useEffect(() => {
        if (gotowe) return setJuz(true)
        let t: ReturnType<typeof setTimeout>
        const start = () => {
            t = setTimeout(() => {
                gotowe = true
                setJuz(true)
            }, 250)
        }
        if (document.readyState === 'complete') start()
        else window.addEventListener('load', start, { once: true })
        return () => {
            window.removeEventListener('load', start)
            clearTimeout(t)
        }
    }, [])
    const img = szop ? (
        <img className="szop-kat" src={src} alt="" width={280} height={280} loading="lazy" decoding="async" />
    ) : (
        <img data-foto="" src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
    )
    return juz ? img : <noscript>{img}</noscript>
}
