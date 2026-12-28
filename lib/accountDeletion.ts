/**
 * T-167: pełne usuwanie konta i firmy — logika bez Next i bez inicjalizacji Firebase
 * (test na emulatorze: scripts/test-account-deletion.mjs, `npm run test:account-deletion`).
 *
 * Kolejność jest celowa: najpierw dane, na końcu konto logowania. Gdy coś się nie uda,
 * konto zostaje i użytkownik może powtórzyć usuwanie (każdy krok można bezpiecznie wykonać drugi raz).
 */

/** Usunięcie konta wymaga potwierdzenia hasłem w tym czasie (sekundy). */
export const RECENT_LOGIN_SECONDS = 5 * 60
/** Wpis realizacji kuponu zostaje firmie do rozliczeń, ale bez wskazania osoby. */
export const DELETED_USER = 'usuniete-konto'

const BATCH = 400

export function isRecentLogin(authTime: unknown, nowMs: number): boolean {
    return typeof authTime === 'number' && nowMs / 1000 - authTime <= RECENT_LOGIN_SECONDS
}

export interface DeletionDeps {
    /** Firestore (Admin SDK) */
    db: any
    /** Bucket Storage albo null — pliki bez dokumentu i tak kasuje nocna funkcja `cleanupOrphanStorage` */
    bucket?: any | null
    /** Zamyka subskrypcje i klienta w Stripe; błąd przerywa usuwanie, zanim znikną dane */
    closeBilling?: (stripeCustomerId: string) => Promise<void>
}

export class DemoAccountError extends Error {}

async function deleteDocs(db: any, docs: any[]): Promise<number> {
    for (let i = 0; i < docs.length; i += BATCH) {
        const batch = db.batch()
        docs.slice(i, i + BATCH).forEach((d) => batch.delete(d.ref))
        await batch.commit()
    }
    return docs.length
}

async function deleteFiles(bucket: any, prefix: string): Promise<void> {
    if (!bucket) return
    try {
        await bucket.deleteFiles({ prefix, force: true })
    } catch (error: any) {
        console.error('[usuwanie konta] pliki nieusunięte, zrobi to nocne sprzątanie:', prefix.split('/')[0], error?.code || 'błąd')
    }
}

const expiresAtMs = (value: any): number | null => {
    if (!value) return null
    if (typeof value.toMillis === 'function') return value.toMillis()
    // stary format daty zapisany jako mapa
    if (typeof value.seconds === 'number') return value.seconds * 1000
    return null
}

/** Usuwa kupon; ważny kupon z portfela oddaje miejsce w puli oferty (jak w aplikacji). */
async function deleteCoupon(db: any, couponRef: any, uid: string, now: number): Promise<void> {
    await db.runTransaction(async (tx: any) => {
        const snap = await tx.get(couponRef)
        if (!snap.exists) return
        const coupon = snap.data()
        const expires = expiresAtMs(coupon.expiresAt)
        const holdsPlace =
            coupon.status === 'in_wallet' &&
            typeof coupon.offerId === 'string' && coupon.offerId !== '' &&
            couponRef.id === `${coupon.offerId}_${uid}` &&
            (expires === null || expires > now)
        if (holdsPlace) {
            const offerRef = db.collection('offers').doc(coupon.offerId)
            const offer = await tx.get(offerRef)
            const sold = offer.exists ? offer.data().couponsSold : 0
            if (offer.exists && offer.data().status === 'active' && typeof sold === 'number' && sold > 0) {
                tx.update(offerRef, { couponsSold: sold - 1 })
            }
        }
        tx.delete(couponRef)
    })
}

/** Firma, jej oferty i niewykorzystane kupony klientów (bez firmy nie da się ich zrealizować). */
export async function deletePartnerData(deps: DeletionDeps, partner: any): Promise<{ offers: number; coupons: number }> {
    const { db, bucket = null, closeBilling } = deps
    const data = partner.data()
    if (data?.isDemoData === true) throw new DemoAccountError('Konto ma firmy pokazowe DEMO')

    const customerId = data?.billing?.stripeCustomerId
    if (customerId) {
        if (!closeBilling) throw new Error('Brak obsługi rozliczeń Stripe')
        await closeBilling(customerId)
    }

    const [offers, coupons] = await Promise.all([
        db.collection('offers').where('partnerId', '==', partner.id).get(),
        db.collection('coupons').where('offer.partnerId', '==', partner.id).get(),
    ])
    const unused = coupons.docs.filter((d: any) => d.data().status === 'in_wallet')
    for (const offer of offers.docs) await deleteFiles(bucket, `offers/${offer.id}/`)
    await deleteFiles(bucket, `partners/${partner.id}/`)
    await deleteDocs(db, unused)
    await deleteDocs(db, offers.docs)
    await partner.ref.delete()
    return { offers: offers.size, coupons: unused.length }
}

/** Wszystkie dane użytkownika poza kontem logowania (Firebase Auth usuwa wywołujący, na końcu). */
export async function deleteUserData(deps: DeletionDeps, uid: string, now = Date.now()) {
    const { db, bucket = null } = deps

    const partners = await db.collection('partners').where('userId', '==', uid).get()
    // Zanim cokolwiek zniknie: konto z firmami pokazowymi usuwamy tylko ręcznie
    if (partners.docs.some((p: any) => p.data()?.isDemoData === true)) {
        throw new DemoAccountError('Konto ma firmy pokazowe DEMO')
    }
    let offers = 0
    for (const partner of partners.docs) offers += (await deletePartnerData(deps, partner)).offers

    const coupons = await db.collection('coupons').where('userId', '==', uid).get()
    for (const coupon of coupons.docs) await deleteCoupon(db, coupon.ref, uid, now)

    // Realizacje: ślad rozliczeniowy firmy zostaje, bez identyfikatora osoby i kodu kuponu
    const redemptions = await db.collection('coupon_redemptions').where('userId', '==', uid).get()
    for (const r of redemptions.docs) {
        await r.ref.update({ userId: DELETED_USER, couponId: DELETED_USER, couponCode: null })
    }
    const redeemedByUser = await db.collection('coupon_redemptions').where('businessUserId', '==', uid).get()
    for (const r of redeemedByUser.docs) await r.ref.update({ businessUserId: DELETED_USER })

    let related = 0
    for (const [name, field] of [
        ['push_subscriptions', 'uid'],
        ['notification_stats', 'userId'],
        ['notification_errors', 'userId'],
        ['sent_notifications', 'userId'],
    ]) {
        related += await deleteDocs(db, (await db.collection(name).where(field, '==', uid).get()).docs)
    }

    await deleteFiles(bucket, `users/${uid}/`)
    // Profil razem z podkolekcjami (ulubione oferty i firmy)
    await db.recursiveDelete(db.collection('users').doc(uid))

    return { partners: partners.size, offers, coupons: coupons.size, redemptions: redemptions.size, related }
}
