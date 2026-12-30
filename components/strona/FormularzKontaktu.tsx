'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { contactSchema, ContactFormData } from '@/lib/validations'
import BrutalAlert from '@/components/ui/BrutalAlert'
import BrutalButton from '@/components/ui/BrutalButton'
import BrutalInput from '@/components/ui/BrutalInput'
import { useTranslation } from '@/lib/i18n-context'

/** Formularz kontaktowy: wysyłka przez /api/contact/ (bez zmian względem poprzedniej strony). */
export default function FormularzKontaktu() {
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const { t } = useTranslation()
    // T-172: /kontakt/?temat=oferta (opcjonalnie &oferta=…) pyta, o którą promocję chodzi
    const [oOfercie, setOOfercie] = useState(false)
    const [oferta, setOferta] = useState('')
    const [brakOferty, setBrakOferty] = useState(false)
    useEffect(() => {
        const p = new URLSearchParams(window.location.search)
        setOOfercie(p.get('temat') === 'oferta')
        setOferta((p.get('oferta') ?? '').slice(0, 200))
    }, [])

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm<ContactFormData>({ resolver: zodResolver(contactSchema) })

    const onSubmit = async (dane: ContactFormData) => {
        if (oOfercie && !oferta.trim()) return setBrakOferty(true)
        // API i mail bez zmian: nazwa oferty idzie na początku wiadomości
        const data = oOfercie ? { ...dane, message: `Dotyczy oferty: ${oferta.trim()}\n\n${dane.message}`.slice(0, 1000) } : dane
        setLoading(true)
        setError(null)
        setSuccess(false)
        try {
            const response = await fetch('/api/contact/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            })
            const result = await response.json()
            if (!response.ok) throw new Error(result.error || t('contact.error'))
            setSuccess(true)
            reset()
            setOferta('')
        } catch (err: any) {
            console.error('Contact form error:', err)
            setError(err.message || t('contact.error'))
        } finally {
            setLoading(false)
        }
    }

    return (
        <form noValidate onSubmit={(e) => {
                setBrakOferty(oOfercie && !oferta.trim())
                void handleSubmit(onSubmit)(e)
            }} className="space-y-5 max-w-xl w-full">
            {oOfercie && (
                <div>
                    <h2 className="text-2xl font-extrabold">{t('strona.kontakt.ofertaTytul')}</h2>
                    <p>{t('strona.kontakt.ofertaOpis')}</p>
                </div>
            )}
            {success && <BrutalAlert type="success" title={t('contact.success.title')} message={t('contact.success.message')} />}
            {error && <BrutalAlert type="error" message={error} />}
            <BrutalInput
                label={t('contact.form.name')}
                type="text"
                autoComplete="given-name"
                placeholder={t('contact.form.namePlaceholder')}
                error={errors.name?.message}
                disabled={loading}
                required
                {...register('name')}
            />
            <BrutalInput
                label={t('contact.form.email')}
                type="email"
                autoComplete="email"
                placeholder={t('contact.form.emailPlaceholder')}
                error={errors.email?.message}
                disabled={loading}
                required
                {...register('email')}
            />
            {oOfercie && (
                <BrutalInput
                    label={t('contact.form.offer')}
                    type="text"
                    name="oferta"
                    maxLength={200}
                    value={oferta}
                    onChange={(e) => (setOferta(e.target.value), setBrakOferty(false))}
                    helper={t('contact.form.offerHelper')}
                    error={brakOferty ? t('contact.form.offerError') : undefined}
                    disabled={loading}
                    required
                />
            )}
            <div className="space-y-1.5">
                <label htmlFor="message" className="block text-[15px] font-bold">
                    {t('contact.form.message')}
                    <span className="text-pedro-pink ml-1">*</span>
                </label>
                <textarea
                    id="message"
                    rows={6}
                    required
                    maxLength={oOfercie ? 780 : 1000}
                    aria-describedby={errors.message ? 'message-opis' : undefined}
                    aria-invalid={!!errors.message || undefined}
                    className={`w-full brutal-border rounded-button px-4 py-3 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pedro-purple ${errors.message ? 'border-pedro-pink' : ''}`}
                    placeholder={t(oOfercie ? 'contact.form.offerMessage' : 'contact.form.messagePlaceholder')}
                    disabled={loading}
                    {...register('message')}
                />
                {errors.message && <p id="message-opis" className="text-pedro-pink text-sm font-medium">{errors.message.message}</p>}
            </div>
            <BrutalButton type="submit" size="lg" loading={loading} className="w-full sm:w-auto">
                {t(loading ? 'contact.form.sending' : 'contact.form.submit')}
            </BrutalButton>
        </form>
    )
}
