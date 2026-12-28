import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div>
      <Navigation />
      <main className="strona">
        <div className="szer podstrona [&>*]:max-w-4xl">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}