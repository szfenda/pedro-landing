'use client'

import { businessIcons, functionalIcons } from '@/lib/assets'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { useTranslation } from '@/lib/i18n-context'
import { useRouter } from 'next/navigation'
import { firmForm } from '@/lib/firmCount'

/** T-106: firmCount = prawdziwa liczba firm z aktywnymi promocjami (serwer); null → licznik ukryty. */
export default function B2B({ firmCount }: { firmCount: number | null }) {
    const [count, setCount] = useState(0)
    const [hasAnimated, setHasAnimated] = useState(false)
    const [isNavigating, setIsNavigating] = useState(false)
    const sectionRef = useRef<HTMLElement>(null)
    const { user } = useAuth()
    const { t } = useTranslation()
    const router = useRouter()

    // Handler for "Dodaj swoją firmę" button
    const handleAddBusiness = () => {
        setIsNavigating(true)
        
        if (user) {
            // User is logged in - resolver decides: no business → business form (T-137), business → dashboard
            router.push('/resolver/?next=/register-business')
        } else {
            // User is not logged in - redirect to auth with redirect parameter
            router.push('/auth?redirect=/register-business')
        }
        
        // Reset loading state after a short delay (in case navigation fails)
        setTimeout(() => setIsNavigating(false), 2000)
    }

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !hasAnimated && firmCount) {
                    setHasAnimated(true)
                    // Count-up animation
                    let current = 0
                    const target = firmCount
                    const duration = 2000
                    const increment = target / (duration / 16)

                    const timer = setInterval(() => {
                        current += increment
                        if (current >= target) {
                            setCount(target)
                            clearInterval(timer)
                        } else {
                            setCount(Math.floor(current))
                        }
                    }, 16)

                    return () => clearInterval(timer)
                }
            },
            { threshold: 0.3 }
        )

        if (sectionRef.current) {
            observer.observe(sectionRef.current)
        }

        return () => observer.disconnect()
    }, [hasAnimated, firmCount])

    const benefits = [
        t('b2b.benefit1'),
        t('b2b.benefit2'),
        t('b2b.benefit3'),
        t('b2b.benefit4'),
    ]

    return (
        <section ref={sectionRef} id="dla-biznesu" className="relative bg-pedro-lime py-section overflow-hidden">
            {/* Purple Diagonal Clip */}
            <div
                className="absolute top-0 right-0 w-1/3 h-1/3 bg-pedro-purple"
                style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 0)' }}
            />

            <div className="container-pedro relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 items-center">
                    {/* Left Column - Text + CTA (60%) */}
                    <div className="lg:col-span-3 space-y-8">
                        <h2 className="font-headline text-h2 text-pedro-dark">
                            {t('b2b.title1')}<br />
                            {t('b2b.title2')}
                        </h2>

                        <p className="text-body text-pedro-dark">
                            {t('b2b.description')}
                        </p>

                        {/* Benefits List with Stagger */}
                        <div className="space-y-4">
                            {benefits.map((benefit, index) => (
                                <div
                                    key={index}
                                    className="flex items-start gap-4 scroll-reveal revealed"
                                    style={{ animationDelay: `${index * 0.1}s` }}
                                >
                                    <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center mt-1">
                                        <img
                                            loading="lazy"
                                            decoding="async"
                                            src={functionalIcons.checkmark}
                                            alt="Check"
                                            width={32}
                                            height={32}
                                        />
                                    </div>
                                    <p className="text-lg font-medium text-pedro-dark">
                                        {benefit}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* CTA Button */}
                        <button 
                            onClick={handleAddBusiness}
                            disabled={isNavigating}
                            className={`btn-brutal bg-pedro-purple text-white border-3 border-pedro-dark px-8 py-4 text-lg group transition-all duration-300 ${
                                isNavigating 
                                    ? 'opacity-75 cursor-not-allowed' 
                                    : 'hover:-translate-y-1 hover:shadow-brutal-lime'
                            }`}
                        >
                            <span className="flex items-center gap-3">
                                {isNavigating ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        {t('b2b.redirecting')}
                                    </>
                                ) : (
                                    <>
                                        {t('b2b.cta')}
                                        <span className="inline-block transition-transform duration-300 group-hover:translate-x-2">→</span>
                                    </>
                                )}
                            </span>
                        </button>

                        {/* Count-up Stats (T-106): tylko prawdziwa liczba; odmiana wg docelowej liczby */}
                        {firmCount ? (
                            <div className="bg-white/80 backdrop-blur-sm brutal-border rounded-card p-6 inline-block">
                                <p className="text-3xl font-bold text-pedro-purple">
                                    {count.toLocaleString('pl-PL')} {t(`b2b.firms.${firmForm(firmCount)}`)}
                                </p>
                                <p className="text-sm text-gray-600 mt-2">{t(`b2b.firmsTail.${firmForm(firmCount)}`)}</p>
                            </div>
                        ) : null}
                    </div>

                    {/* Right Column - Dashboard Mockup + Orbiting Icons (40%) */}
                    <div className="lg:col-span-2 relative">
                        {/* Pedro Hunting Illustration */}
                        <div className="flex items-center justify-center">
                            <img
                                loading="lazy"
                                decoding="async"
                                src="/assets/images/mascots/pedro_hunting.webp"
                                alt="Pedro hunting for deals"
                                width={400}
                                height={350}
                                className="w-full max-w-md transition-transform duration-300 hover:scale-105 hover:rotate-1"
                            />
                        </div>

                        {/* Orbiting Icons */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="relative w-48 h-48 md:w-64 md:h-64">
                                <img
                                    loading="lazy"
                                    decoding="async"
                                    src={businessIcons.money}
                                    alt=""
                                    width={48}
                                    height={48}
                                    className="absolute orbit-icon w-8 h-8 md:w-12 md:h-12"
                                    style={{ animationDelay: '0s' }}
                                />
                                <img
                                    loading="lazy"
                                    decoding="async"
                                    src={businessIcons.analytics}
                                    alt=""
                                    width={48}
                                    height={48}
                                    className="absolute orbit-icon w-8 h-8 md:w-12 md:h-12"
                                    style={{ animationDelay: '2.67s' }}
                                />
                                <img
                                    loading="lazy"
                                    decoding="async"
                                    src={businessIcons.target}
                                    alt=""
                                    width={48}
                                    height={48}
                                    className="absolute orbit-icon w-8 h-8 md:w-12 md:h-12"
                                    style={{ animationDelay: '5.33s' }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
