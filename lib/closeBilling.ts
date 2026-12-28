import Stripe from 'stripe'

/** Zamyka aktywne subskrypcje i usuwa klienta w Stripe. Klient, którego już nie ma, to nie błąd. */
export async function closeBilling(stripeCustomerId: string): Promise<void> {
    if (!process.env.STRIPE_SECRET_KEY) throw new Error('Brak STRIPE_SECRET_KEY')
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' })
    try {
        const subscriptions = await stripe.subscriptions.list({ customer: stripeCustomerId, status: 'active' })
        for (const subscription of subscriptions.data) await stripe.subscriptions.cancel(subscription.id)
        await stripe.customers.del(stripeCustomerId)
    } catch (error: any) {
        if (error?.code !== 'resource_missing') throw error
    }
}
