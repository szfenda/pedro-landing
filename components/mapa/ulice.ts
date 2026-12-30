/**
 * T-172: podkład z ulicami pod mapą ofert (MapLibre + OpenFreeMap, bez klucza i ciasteczek). Osobny plik, bo biblioteka
 * waży ok. 400 kB i wczytuje się tylko na /mapa/, po liście ofert. Gestami, ofertami i klawiaturą rządzi MapaOfert:
 * tu jest samo tło, więc gdy serwer map nie odpowiada albo nie ma WebGL, mapa działa dalej na linii brzegowej.
 */
import type { GeoJSONSource, Map as MapaGl } from 'maplibre-gl'
import type { Kamera } from '@/lib/mapaRzut'
import { stylMapy } from '@/lib/mapaStyl'

/** tyle błędów z rzędu bez jednego wczytanego kawałka = serwer nie działa */
const MAX_BLEDOW = 4

export interface Ulice {
    ustaw: (k: Kamera) => void
    /** środki grup ofert, które mają omijać nazwy miast i dzielnic */
    zajmij: (punkty: [number, number][]) => void
    usun: () => void
}

/** `stan(true)` = widać ulice, `stan(false)` = trzeba pokazać linię brzegową. */
export async function pokazUlice(el: HTMLElement, k: Kamera, stan: (sa: boolean) => void): Promise<Ulice | null> {
    if (typeof WebGL2RenderingContext === 'undefined') return null
    // Biblioteka jako osobny plik, a nie część paczki: przeglądarka przygotowuje ją wtedy w tle, bez zacinania strony.
    const plik = new URL('maplibre-gl/dist/maplibre-gl.mjs', import.meta.url).toString()
    const { Map: Mapa, setWorkerUrl } = (await import(/* webpackIgnore: true */ plik)) as typeof import('maplibre-gl')
    setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString())
    const styl = stylMapy()
    // oddech między przygotowaniem biblioteki a uruchomieniem grafiki
    await new Promise((r) => setTimeout(r, 50))
    let mapa: MapaGl
    try {
        mapa = new Mapa({
            container: el,
            style: { ...styl, layers: styl.layers.slice(0, 1) },
            center: [k.x, k.y],
            zoom: k.z,
            interactive: false,
            validateStyle: false,
            attributionControl: false,
            renderWorldCopies: false,
            fadeDuration: 120,
            pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        })
    } catch {
        return null
    }
    let kawalki = 0
    let bledy = 0
    let pierwszy = false
    let zajete: [number, number][] = []
    let jestStyl = false
    const wpisz = () =>
        mapa.getSource<GeoJSONSource>('grupy')?.setData({ type: 'FeatureCollection', features: zajete.map((p) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p } })) })
    mapa.on('style.load', () => {
        jestStyl = true
        // Warstwy dochodzą po rodzaju, każdy w osobnej klatce: karta graficzna przygotowuje wtedy po jednym programie
        // i telefon nie zacina się na sekundę. Kolejność rysowania zostaje z listy, bo wstawiamy przed następną warstwą.
        const kolejka = ['fill', 'line', 'symbol'].map((typ) => styl.layers.filter((l) => l.type === typ))
        const dodaj = () => {
            const czesc = kolejka.shift()
            if (!czesc || !mapa.style) return
            for (const l of czesc) {
                const dalej = styl.layers.slice(styl.layers.indexOf(l) + 1).find((x) => mapa.getLayer(x.id))
                mapa.addLayer(l, dalej?.id)
            }
            if (kolejka.length) mapa.once('idle', () => setTimeout(dodaj, 30))
            else {
                wpisz()
                mapa.once('idle', () => {
                    pierwszy = true
                    if (kawalki) stan(true)
                })
            }
        }
        dodaj()
    })
    mapa.on('sourcedata', (e) => {
        if (e.sourceId !== 'mapa' || !(e as { tile?: unknown }).tile) return
        kawalki++
        bledy = 0
        if (pierwszy) stan(true)
    })
    // bez tego MapLibre wypisuje każdy błąd sieci w konsoli
    mapa.on('error', () => {
        if (++bledy >= MAX_BLEDOW) stan(false)
    })
    mapa.on('webglcontextlost', () => stan(false))
    mapa.on('webglcontextrestored', () => stan(true))
    return {
        ustaw: (n) => {
            mapa.jumpTo({ center: [n.x, n.y], zoom: n.z })
            // od razu, żeby ulice i ceny ruszały się razem
            if (pierwszy) mapa.redraw()
        },
        zajmij: (p) => {
            zajete = p
            if (jestStyl) wpisz()
        },
        usun: () => mapa.remove(),
    }
}
