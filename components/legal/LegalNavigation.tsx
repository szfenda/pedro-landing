'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LEGAL_DOCUMENTS } from '@/lib/legal/legal-utils'

const legalPages = [
  {
    slug: LEGAL_DOCUMENTS.REGULAMIN,
    title: 'Regulamin'
  },
  {
    slug: LEGAL_DOCUMENTS.POLITYKA_PRYWATNOSCI,
    title: 'Polityka Prywatności'
  }
]

export function LegalNavigation() {
  const pathname = usePathname()
  
  return (
    <div className="mb-8">
      {/* Breadcrumbs */}
      <nav className="mb-6" aria-label="Ścieżka">
        <ol className="flex items-center space-x-2 text-sm text-gray-500">
          <li>
            <Link 
              href="/" 
              className="hover:text-pedro-purple transition-colors flex items-center"
            >
              Strona główna
            </Link>
          </li>
          <li>/</li>
          <li className="text-gray-700">Dokumenty prawne</li>
        </ol>
      </nav>

      <div className="zetony">
        {legalPages.map((page) => (
          <Link key={page.slug} href={`/legal/${page.slug}/`} aria-current={pathname.includes(page.slug) ? 'page' : undefined}>
            {page.title}
          </Link>
        ))}
      </div>
    </div>
  )
}