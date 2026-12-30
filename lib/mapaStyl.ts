/**
 * T-172: wygląd mapy z ulicami, własne kolory na danych OpenStreetMap w układzie OpenMapTiles (serwer: OpenFreeMap).
 * Tło ma być spokojne: najmocniejsze na mapie są ceny. Kolory i przezroczystość są stałe w warstwie, bez kresek
 * przerywanych i kółek: każda taka odmiana to osobny program karty graficznej i ok. 0,1 s zacięcia na telefonie. Używa też scripts/grafiki/mapka.mjs (obrazek na stronę główną).
 */
import type { StyleSpecification } from 'maplibre-gl'

const K = {
    lad: '#F8F7FC', osiedla: '#F1EFF9', zielen: '#DDECD2', trawa: '#E6F0DF', plaza: '#F6EDD3', woda: '#C5BDF8', dom: '#E6E2F1',
    droga: '#FFFFFF', obrys: '#D8D3E6', glowna: '#FFF1C2', obrysGl: '#E4D3A0', tory: '#8A83A6',
    tekst: '#2D3436', cichy: '#5E5873', dzielnica: '#4B3FB0', wodaTekst: '#5A4DC4',
}
const nazwa = ['coalesce', ['get', 'name:pl'], ['get', 'name']] as unknown as string
const szer = (...p: number[]) => ['interpolate', ['exponential', 1.4], ['zoom'], ...p] as unknown as number
const klasa = (...k: string[]) => ['match', ['get', 'class'], k, true, false] as unknown as boolean
const naZiemi = ['!=', ['get', 'brunnel'], 'tunnel']
const razem = (...f: unknown[]) => ['all', ...f] as unknown as boolean
const zwykly = ['Noto Sans Regular']
const gruby = ['Noto Sans Bold']

export function stylMapy(napisy = true): StyleSpecification {
    const zrodlo = { source: 'mapa' } as const
    const okragle = { 'line-cap': 'round', 'line-join': 'round' } as const
    const obwodka = { 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.6 }
    return {
        version: 8,
        glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
        sources: {
            mapa: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
            grupy: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
        },
        layers: [
            { id: 'tlo', type: 'background', paint: { 'background-color': K.lad } },
            { id: 'osiedla', ...zrodlo, type: 'fill', 'source-layer': 'landuse', filter: klasa('residential', 'suburb', 'neighbourhood'), paint: { 'fill-antialias': false, 'fill-color': K.osiedla } },
            { id: 'trawa', ...zrodlo, type: 'fill', 'source-layer': 'landcover', filter: klasa('grass'), paint: { 'fill-antialias': false, 'fill-color': K.trawa } },
            { id: 'las', ...zrodlo, type: 'fill', 'source-layer': 'landcover', filter: klasa('wood'), paint: { 'fill-antialias': false, 'fill-color': K.zielen } },
            { id: 'plaza', ...zrodlo, type: 'fill', 'source-layer': 'landcover', filter: klasa('sand'), paint: { 'fill-antialias': false, 'fill-color': K.plaza } },
            { id: 'cmentarze', ...zrodlo, type: 'fill', 'source-layer': 'landuse', filter: klasa('cemetery', 'pitch', 'playground', 'zoo'), paint: { 'fill-antialias': false, 'fill-color': K.zielen } },
            { id: 'woda', ...zrodlo, type: 'fill', 'source-layer': 'water', filter: naZiemi as unknown as boolean, paint: { 'fill-antialias': false, 'fill-color': K.woda } },
            { id: 'rzeki', ...zrodlo, type: 'line', 'source-layer': 'waterway', filter: naZiemi as unknown as boolean, paint: { 'line-color': K.woda, 'line-width': szer(10, 0.6, 16, 4) } },
            { id: 'domy', ...zrodlo, type: 'fill', 'source-layer': 'building', minzoom: 14, paint: { 'fill-antialias': false, 'fill-color': K.dom, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0.3, 16, 1] } },
            { id: 'molo', ...zrodlo, type: 'fill', 'source-layer': 'transportation', filter: klasa('pier'), paint: { 'fill-antialias': false, 'fill-color': K.lad } },
            { id: 'molo-linia', ...zrodlo, type: 'line', 'source-layer': 'transportation', filter: razem(['==', ['geometry-type'], 'LineString'], klasa('pier')), layout: okragle, paint: { 'line-color': K.lad, 'line-width': szer(12, 1.4, 17, 9) } },
            { id: 'sciezki', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 14, filter: razem(klasa('path', 'track'), naZiemi), paint: { 'line-color': '#DCD7E8', 'line-width': szer(14, 0.7, 18, 2.5) } },
            { id: 'male-obrys', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 12, filter: razem(klasa('minor', 'service'), naZiemi), layout: okragle, paint: { 'line-color': K.obrys, 'line-width': szer(12, 0.7, 14, 3, 18, 19) } },
            { id: 'srednie-obrys', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 9, filter: razem(klasa('secondary', 'tertiary'), naZiemi), layout: okragle, paint: { 'line-color': K.obrys, 'line-width': szer(9, 1.1, 12, 3.2, 14, 7, 18, 27) } },
            { id: 'glowne-obrys', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 7, filter: razem(klasa('primary', 'trunk', 'motorway'), naZiemi), layout: okragle, paint: { 'line-color': K.obrysGl, 'line-width': szer(8, 1.8, 12, 4.8, 14, 9, 18, 32) } },
            { id: 'male', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 13, filter: razem(klasa('minor', 'service'), naZiemi), layout: okragle, paint: { 'line-color': K.droga, 'line-width': szer(13, 0.8, 14, 1.8, 18, 16) } },
            { id: 'srednie', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 11, filter: razem(klasa('secondary', 'tertiary'), naZiemi), layout: okragle, paint: { 'line-color': K.droga, 'line-width': szer(11, 1.1, 14, 5, 18, 24) } },
            { id: 'glowne', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 7, filter: razem(klasa('primary', 'trunk', 'motorway'), naZiemi), layout: okragle, paint: { 'line-color': K.glowna, 'line-width': szer(8, 1, 12, 3.2, 14, 7, 18, 29) } },
            { id: 'tory', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 10, filter: razem(klasa('rail', 'transit'), naZiemi), paint: { 'line-color': K.tory, 'line-width': szer(10, 0.8, 14, 1.8, 18, 4) } },
            { id: 'tory-srodek', ...zrodlo, type: 'line', 'source-layer': 'transportation', minzoom: 14, filter: razem(klasa('rail'), naZiemi), paint: { 'line-color': '#FFFFFF', 'line-width': szer(14, 0.6, 18, 2) } },
            ...(napisy
                ? ([
                      { id: 'n-woda', ...zrodlo, type: 'symbol', 'source-layer': 'water_name', layout: { 'text-field': nazwa, 'text-font': ['Noto Sans Italic'], 'text-size': 14, 'text-max-width': 7 }, paint: { 'text-color': K.wodaTekst, 'text-halo-color': K.woda, 'text-halo-width': 1 } },
                      { id: 'n-numery', ...zrodlo, type: 'symbol', 'source-layer': 'housenumber', minzoom: 17, layout: { 'text-field': ['get', 'housenumber'], 'text-font': zwykly, 'text-size': 11.5 }, paint: { 'text-color': K.cichy } },
                      { id: 'n-ulice', ...zrodlo, type: 'symbol', 'source-layer': 'transportation_name', minzoom: 14.5, filter: klasa('minor', 'service', 'path', 'track'), layout: { 'symbol-placement': 'line', 'text-field': nazwa, 'text-font': zwykly, 'text-size': szer(14, 11.5, 18, 15), 'symbol-spacing': 260 }, paint: { 'text-color': K.cichy, ...obwodka } },
                      { id: 'n-glowne', ...zrodlo, type: 'symbol', 'source-layer': 'transportation_name', minzoom: 12.5, filter: klasa('primary', 'secondary', 'tertiary', 'trunk', 'motorway'), layout: { 'symbol-placement': 'line', 'text-field': nazwa, 'text-font': zwykly, 'text-size': szer(12, 11.5, 18, 16), 'symbol-spacing': 320 }, paint: { 'text-color': K.tekst, ...obwodka } },
                      { id: 'n-parki', ...zrodlo, type: 'symbol', 'source-layer': 'poi', minzoom: 14.5, filter: klasa('park', 'zoo', 'stadium', 'hospital', 'museum', 'college', 'castle', 'beach'), layout: { 'text-field': nazwa, 'text-font': zwykly, 'text-size': 12.5, 'text-max-width': 8 }, paint: { 'text-color': K.cichy, ...obwodka } },
                      { id: 'n-przystanki', ...zrodlo, type: 'symbol', 'source-layer': 'poi', minzoom: 12.5, filter: razem(klasa('railway'), ['match', ['get', 'subclass'], ['station', 'halt'], true, false]), layout: { 'text-field': ['concat', '● ', nazwa], 'text-font': gruby, 'text-size': 12.5, 'text-max-width': 12 }, paint: { 'text-color': K.dzielnica, ...obwodka } },
                      { id: 'n-dzielnice', ...zrodlo, type: 'symbol', 'source-layer': 'place', minzoom: 11, maxzoom: 17, filter: klasa('suburb', 'quarter', 'neighbourhood'), layout: { 'text-variable-anchor': ['center', 'bottom', 'top', 'left', 'right'], 'text-radial-offset': 1.9, 'text-justify': 'auto', 'text-field': nazwa, 'text-font': gruby, 'text-size': ['interpolate', ['linear'], ['zoom'], 11, ['match', ['get', 'class'], 'suburb', 12, 10.5], 15, ['match', ['get', 'class'], 'suburb', 17, 14]], 'text-max-width': 8, 'symbol-sort-key': ['get', 'rank'] }, paint: { 'text-color': K.dzielnica, ...obwodka } },
                      { id: 'n-wsie', ...zrodlo, type: 'symbol', 'source-layer': 'place', minzoom: 9.5, maxzoom: 16, filter: klasa('village', 'hamlet'), layout: { 'text-field': nazwa, 'text-font': zwykly, 'text-size': 12.5, 'text-max-width': 8 }, paint: { 'text-color': K.cichy, ...obwodka } },
                      { id: 'n-miasta', ...zrodlo, type: 'symbol', 'source-layer': 'place', maxzoom: 14, filter: klasa('city', 'town'), layout: { 'text-variable-anchor': ['center', 'bottom', 'top', 'left', 'right'], 'text-radial-offset': 1.5, 'text-justify': 'auto', 'text-field': nazwa, 'text-font': gruby, 'text-size': ['interpolate', ['linear'], ['zoom'], 8, ['match', ['get', 'class'], 'city', 15, 11], 13, ['match', ['get', 'class'], 'city', 25, 19]], 'symbol-sort-key': ['get', 'rank'] }, paint: { 'text-color': K.tekst, 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } },
                      // niewidoczne pola pod kółkami z grupami ofert: nazwy miast i dzielnic je omijają
                      { id: 'grupy', source: 'grupy', type: 'symbol', layout: { 'text-field': 'MM', 'text-font': gruby, 'text-size': 22, 'text-padding': 7, 'text-allow-overlap': true }, paint: { 'text-opacity': 0 } },
                  ] as StyleSpecification['layers'])
                : []),
        ],
    }
}
