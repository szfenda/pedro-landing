import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { geocodeAddress } from '@/lib/geocode'
import { logger } from '@/lib/logger'

// T-151 (Z-141): po rejestracji firmy szukamy punktu jej adresu (Nominatim) i zapisujemy `address.coordinates`.
// Aplikacja bierze ten punkt do nowych ofert zamiast centrum miasta. Błąd nie przeszkadza w rejestracji.
export const runtime = 'nodejs'
export const maxDuration = 20

export async function POST(request: NextRequest) {
  try {
    const { partnerId } = await request.json().catch(() => ({}))
    if (typeof partnerId !== 'string' || !partnerId) {
      return NextResponse.json({ success: false, message: 'Brak ID partnera' }, { status: 400 })
    }
    const authToken = request.cookies.get('firebase-auth-token')?.value
    if (!authToken || !adminAuth || !adminDb) {
      return NextResponse.json({ success: false, message: 'Brak autoryzacji' }, { status: 401 })
    }
    const { uid } = await adminAuth.verifyIdToken(authToken)
    const ref = adminDb.collection('partners').doc(partnerId)
    const snap = await ref.get()
    const partner = snap.exists ? snap.data() : null
    if (!partner || partner.userId !== uid) {
      return NextResponse.json({ success: false, message: 'Brak uprawnień' }, { status: 403 })
    }
    // Punkt już jest — nic nie robimy (ponowne wywołanie nie odpytuje Nominatim)
    if (partner.address?.coordinates) {
      return NextResponse.json({ success: true, found: true, coordinates: partner.address.coordinates })
    }
    const point = partner.address ? await geocodeAddress(partner.address) : null
    if (point) await ref.update({ 'address.coordinates': point })
    logger.info('Business locate', { endpoint: '/api/business/locate', partnerId, found: !!point })
    return NextResponse.json({ success: true, found: !!point, coordinates: point })
  } catch (error: any) {
    logger.error('Business locate failed', error, { endpoint: '/api/business/locate' })
    return NextResponse.json({ success: false, message: 'Nie udało się ustalić położenia' }, { status: 500 })
  }
}
