/**
 * T-172: obrazki firm, które nie są zdjęciem. Przejrzane oczami 30.12.2026 (390 obrazków do 600 kB).
 * Klucz to adres: gdy firma zmieni obrazek, wpis sam przestaje działać. Nowe logo dopisuje się tutaj.
 */

/** samo logo albo pusty obrazek: nigdzie nie pokazujemy, zastępuje je szop kategorii */
const LOGO = new Set([
    'https://experyment.gdynia.pl/wp-content/uploads/2026/12/WWW-NaukoweLove-poziom.jpg',
    'https://jestemzgdanska.bifrost.lepsze.it/res/128998/129011/tapeta_1_.png',
    'https://jestemzgdanska.bifrost.lepsze.it/res/147161773/147161913/TK_15_Gradient_zlote_czarne_tlo_-_anna_stani.jpg',
    'https://mommyssoap.pl/cdn/shop/files/og-mommys-soap-1200x628.png?v=1790114716',
    'https://movementarena.pl/gdansk/wp-content/uploads/2020/12/OIP-1-300x300.jpg',
    'https://static.wixstatic.com/media/db6690_d35b28b6f25f4d8db2431f5acd749d8c%7Emv2.png/v1/fit/w_2500,h_1330,al_c/db6690_d35b28b6f25f4d8db2431f5acd749d8c%7Emv2.png',
    'https://www.u7.pl/wp-content/uploads/2024/02/WRZ.png',
    'https://agatomdom.pl/wp-content/uploads/2025/03/Asset-10@4x.png',
    'https://dentx.eu/wp-content/uploads/2023/08/Dentx-2-1.png',
    'https://glovoapp.com/opengraph-image.png',
    'https://jestemzgdanska.bifrost.lepsze.it/res/146708608/146708688/1_-_MotionClinic_Biuro.png',
    'https://pieknaibestia.zone/wp-content/uploads/2026/09/og-pieknaibestia.jpg',
    'https://prestigelingua.pl/wp-content/uploads/2026/09/upload_EL-jestesmy-ACMEL-baner.jpg',
    'https://questrooms.pl/wp-content/uploads/2026/03/QuestroomSocialImg.webp',
    'https://salon-gracja.pl/wp-content/uploads/2020/05/Gracja-02-Head-kopia1800px.png',
    'https://smooththefruit.pl/wp-content/uploads/2020/05/czarne.png',
    'https://technologiaciala.pl/og-image.png',
    'https://www.dermedica.info/grafika/kolo_a.webp',
    'https://www.mainoptic.pl/images/design/karta-duzej-rodziny.png',
    'https://www.maxizoo.pl/img/og-maxizoo.jpg',
    'https://www.oliviastar.pl/wp-content/uploads/2024/01/1200x630.jpg',
    'https://www.u7.pl/wp-content/uploads/2024/02/GDY.png',
    'https://zdrowymasaz.pl/wp-content/uploads/2023/09/65.jpg',
])
/** plakat z tekstem albo zdjęcie, które nic nie mówi o ofercie: zostaje na listach, ale nie na górze strony głównej */
const PLAKAT = new Set([
    'https://vanaeats.com/wp-content/uploads/2023/12/marta-adamska-vana-1200px.jpg',
    'https://akpolbaby.pl/img/cms/ab_home/bannery/emel%2030%20taniej.jpg',
    'https://amber-hotel.pl/wp-content/uploads/2018/04/amber_hotel_gdansk_weekend-400x284.png',
    'https://expresspizza.pl/img/poniedzialek.png',
    'https://expresspizza.pl/img/wtorek.png',
    'https://galeriamorena.pl/wp-content/uploads/2026/11/costa-coffe-xmass-square-1080-700x700.png',
    'https://jestemzgdanska.bifrost.lepsze.it/res/70846671/168782249/_podglad_naglowek_1920x612.jpg',
    'https://pizzeriazlotyklos.pl/images/baner.webp',
    'https://www.medicover.pl/Data/Thumbs/storage_files/2026/11/2/442f2fc0-f048-4db5-9b88-e359cc0f1b48/au514-black-month--609x400-medi-cta.jpg?preset=slidemedia',
    'https://alt-tab.pl/images/1024/28996605/najczestsze-usterki-laptopow-serwis-alt-tab-gdansk-zabianka-wpAj3CQTQwuzndUr_wGXFA.webp',
    'https://artbistrogdansk.pl/images/design/sylwester-2026-kolacja-degustacyjna-gdansk.webp',
    'https://autoitd.pl/wp-content/uploads/2020/12/131410154_3034015180168664_968209285040353164_o.jpg',
    'https://banieczka.pl/wp-content/uploads/2026/08/kartaduzejrodziny_Banieczka.png',
    'https://banieczka.pl/wp-content/uploads/2026/10/Banieczka-Happy-Hours-slider-www-3.png.webp',
    'https://boropot.com/wp-content/uploads/2025/05/grupowe-warsztaty-ceramiczne-gdansk-1000x1000.webp',
    'https://boterm.pl/wp-content/uploads/2025/03/dystrybutor-boterm-1-2048x1929.webp',
    'https://depilconcept.pl/wp-content/uploads/2026/04/1500x570_1.png',
    'https://fitkalorie.pl/wp-content/uploads/2026/11/HERO-SECTION-1.webp',
    'https://hotelplatan.gda.pl/wp-content/uploads/2021/05/KinrjazhvGjgwqZK.jpg',
    'https://hotelplatan.gda.pl/wp-content/uploads/2025/11/AbvKcjpAo8hLW5uD.png',
    'https://intermarche.pl/_next/image?url=https%3A%2F%2Fapi.intermarche.pl%2Fuploads%2Fkosmetyki_c62c88e476.jpg&w=3840&q=75',
    'https://miastoaniolow.com.pl/wp-content/uploads/2026/12/Velvet-Theatre-Meta-4x5-1.jpg',
    'https://mrgorilla.pl/images/aktualnosci/sylwester.jpg',
    'https://plastcom.pl/wp-content/uploads/2026/03/2026-tel.jpg',
    'https://salonmaris.pl/wp-content/uploads/2026/12/swieta.jpg',
    'https://salonsopot.pl/assets/images/grudzien_2022.jpg',
    'https://shdziupla.pl/environment/cache/images/storefrontImages_0e80efdd-f980-4319-b0b1-699274cc7ed7_0_0.png',
    'https://witek.pl/modules/ps_imageslider/images/3ed8a699f271a642ea45ad9edd50870009413c94_sliderdesktoplampy.jpg',
    'https://wolczanka.pl/menu-image?name=menu_ON.jpg',
    'https://www.berlindonerkebap.com/uploads/banery/_res/strona_www_legitne_promo_632x335px_prod.jpg',
    'https://www.dworek-mitro.pl/wp-content/uploads/2016/05/student.jpg',
    'https://www.evi-med.pl/wp-content/uploads/2026/02/Masaz-Kobido-karta-znizkowa-post.png',
    'https://www.evi-med.pl/wp-content/uploads/2026/06/Ginekolog-Studentki-15_-znizki-2026-post-FB.jpg',
    'https://www.fotobravo.pl/images/ksk.jpg',
    'https://www.galeriabaltycka.pl/fileadmin/_processed_/3/5/csm_20261213_vv_e1b5b171e2.jpg',
    'https://www.ms.pl/wp-content/uploads/2026/11/MS_promocja_alu_960x960_tablet.webp',
    'https://www.nordpiano.pl/uploads/yamaha/CX-SERIES-POL-Web-1920x510.jpg?1792654986839',
    'https://www.okserwis.com.pl/files/2026/07/08/jzo_ulotka_oks-net.jpg',
    'https://www.portrumia.pl/var/site/storage/images/5/1/5/0/1300515-1-pol-PL/def55b29ec4a-output.jpg',
    'https://www.rowerowy.pl/img/banery/black_weeks_2025-12-mobile.png',
    'https://www.sphinx.pl/happy-hours/assets/grafika/og-image.jpg',
    'https://www.tpizza.pl/wp-content/uploads/2026/09/1920x400-all-W2.png',
    'https://www.winnicanawrot.pl/wp-content/uploads/2025/08/Zimowe-Sluby.png',
    'https://zahirkebab.pl/wp-content/uploads/2024/09/Kompan2.jpg',
])
/** nowe oferty: nazwa pliku często zdradza logo albo obrazek zastępczy */
const NAZWA = /(^|[^a-z])(logo(typ)?|placeholder|no[-_]?image|noimg|favicon|default)([^a-z]|$)/i

/** Adres firmy bywa błędnie zapisany (np. „rabat-50%.jpg”): wtedy bierzemy go bez odkodowania, zamiast wywrócić stronę. */
const odkoduj = (s: string) => {
    try {
        return decodeURI(s)
    } catch {
        return s
    }
}

export const toLogo = (url: string) => LOGO.has(url) || NAZWA.test(odkoduj(url.split('?')[0]).split('/').pop() ?? '')
export const naGoreSieNadaje = (url: string) => !toLogo(url) && !PLAKAT.has(url)
