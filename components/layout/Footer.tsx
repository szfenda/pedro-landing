import Link from 'next/link'
import CookieSettings from './CookieSettings'
import LinkFirmy from '@/components/strona/LinkFirmy'
import T from '@/components/strona/T'
import { socialLinks } from '@/lib/assets'

const IKONY = {
    instagram: 'M7.5 2.5h9a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5Zm4.5 5.3a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4ZM17.3 6.7h.01',
    tiktok: 'M14 3v12.2a3.8 3.8 0 1 1-3.8-3.8M14 3c.3 2.7 2.2 4.7 5 5',
    facebook: 'M14.5 21.5v-8h3l.5-3.5h-3.5V8c0-1 .4-1.7 1.9-1.7H18V3.2c-.4 0-1.3-.2-2.4-.2-2.7 0-4.3 1.6-4.3 4.5V10H8.5v3.5h2.8v8',
}
const NAZWY = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook' }

export default function Footer() {
    return (
        <footer className="stopka" id="kontakt">
            <div className="szer">
                <div className="kolumny">
                    <div>
                        <span className="logo-pedro" role="img" aria-label="PEDRO" />
                        <p className="mt-4"><T k="strona.stopka.opis" /></p>
                        <p><a href="mailto:kontakt@pedro.app" className="odsylacz">kontakt@pedro.app</a></p>
                    </div>
                    <div>
                        <h2><T k="strona.stopka.strona" /></h2>
                        <ul>
                            <li><Link href="/promocje/"><T k="footer.promos" /></Link></li>
                            <li><Link href="/mapa/"><T k="strona.menu.mapa" /></Link></li>
                            <li><Link href="/szop/"><T k="strona.stopka.szop" /></Link></li>
                            <li><Link href="/#pytania"><T k="strona.faq.tytul" /></Link></li>
                            <li><Link href="/kontakt/"><T k="strona.stopka.kontakt" /></Link></li>
                        </ul>
                    </div>
                    <div>
                        <h2><T k="strona.stopka.firma" /></h2>
                        <ul>
                            <li><LinkFirmy><T k="strona.firmy.dodaj" /></LinkFirmy></li>
                            <li><Link href="/resolver/" prefetch={false}><T k="strona.stopka.panel" /></Link></li>
                            <li><Link href="/zglos/"><T k="strona.stopka.zglos" /></Link></li>
                        </ul>
                    </div>
                    <div>
                        <h2><T k="strona.stopka.my" /></h2>
                        <ul>
                            {(Object.keys(NAZWY) as (keyof typeof NAZWY)[]).map((s) => (
                                <li key={s}>
                                    <a href={socialLinks[s]} target="_blank" rel="noopener noreferrer">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                                            <path d={IKONY[s]} />
                                        </svg>
                                        {NAZWY[s]}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
                <div className="drobne lista-linkow">
                    <span className="py-[7px]">© {new Date().getFullYear()} PEDRO</span>
                    <Link href="/legal/regulamin/#baza-promocji"><T k="strona.stopka.baza" /></Link>
                    <Link href="/legal/regulamin/"><T k="strona.stopka.regulamin" /></Link>
                    <Link href="/legal/polityka-prywatnosci/"><T k="strona.stopka.prywatnosc" /></Link>
                    <CookieSettings />
                </div>
            </div>
        </footer>
    )
}
