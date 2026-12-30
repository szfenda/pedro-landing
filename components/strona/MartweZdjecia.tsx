'use client'

import { useEffect } from 'react'
import { szopKategorii } from '@/lib/cena'

/** Gdy zdjęcie firmy nie działa, zastępuje je szop kategorii (klasa `bez`). */
export default function MartweZdjecia() {
    useEffect(() => {
        const usun = (img: HTMLImageElement) => {
            img.closest('.kafel')?.classList.add('bez')
            const kat = img.closest<HTMLElement>('.foto')?.dataset.kat
            delete img.dataset.foto
            if (!kat) return void (img.style.display = 'none')
            img.className = 'szop-kat'
            img.src = szopKategorii(kat)
        }
        const blad = (e: Event) => {
            const el = e.target
            if (el instanceof HTMLImageElement && el.dataset.foto !== undefined) usun(el)
        }
        document.addEventListener('error', blad, true)
        // zdjęcia, które zdążyły się nie wczytać przed startem skryptu
        document.querySelectorAll<HTMLImageElement>('img[data-foto]').forEach((img) => {
            if (img.complete && img.naturalWidth === 0 && img.currentSrc) usun(img)
        })
        return () => document.removeEventListener('error', blad, true)
    }, [])
    return null
}
