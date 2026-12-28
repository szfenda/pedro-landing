'use client'

import { useState } from 'react'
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

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm<ContactFormData>({ resolver: zodResolver(contactSchema) })

    const onSubmit = async (data: ContactFormData) => {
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
        } catch (err: any) {
            console.error('Contact form error:', err)
            setError(err.message || t('contact.error'))
        } finally {
            setLoading(false)
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5 max-w-xl w-full">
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
            <div className="space-y-1.5">
                <label htmlFor="message" className="block text-[15px] font-bold">
                    {t('contact.form.message')}
                    <span className="text-pedro-pink ml-1">*</span>
                </label>
                <textarea
                    id="message"
                    rows={6}
                    aria-invalid={!!errors.message || undefined}
                    className={`w-full brutal-border rounded-button px-4 py-3 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pedro-purple ${errors.message ? 'border-pedro-pink' : ''}`}
                    placeholder={t('contact.form.messagePlaceholder')}
                    disabled={loading}
                    {...register('message')}
                />
                {errors.message && <p className="text-pedro-pink text-sm font-medium">{errors.message.message}</p>}
            </div>
            <BrutalButton type="submit" size="lg" loading={loading} className="w-full sm:w-auto">
                {t(loading ? 'contact.form.sending' : 'contact.form.submit')}
            </BrutalButton>
        </form>
    )
}
