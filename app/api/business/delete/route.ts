import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb, getAdminBucket } from '@/lib/firebase-admin'
import { DemoAccountError, deletePartnerData } from '@/lib/accountDeletion'
import { closeBilling } from '@/lib/closeBilling'
import { deleteBusinessSchema } from '@/lib/validations'

export const maxDuration = 60

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate request body
    const validatedData = deleteBusinessSchema.parse(body)
    const { partnerId, confirmation } = body

    if (!partnerId) {
      return NextResponse.json(
        { success: false, message: 'Brak ID partnera' },
        { status: 400 }
      )
    }

    // Get auth token from cookies
    const authToken = request.cookies.get('firebase-auth-token')?.value

    if (!authToken) {
      return NextResponse.json(
        { success: false, message: 'Brak autoryzacji' },
        { status: 401 }
      )
    }

    // Verify the token and get user
    const decodedToken = await adminAuth.verifyIdToken(authToken)
    const uid = decodedToken.uid

    // Get partner document to verify ownership
    const partnerDoc = await adminDb.collection('partners').doc(partnerId).get()

    if (!partnerDoc.exists) {
      return NextResponse.json(
        { success: false, message: 'Nie znaleziono biznesu' },
        { status: 404 }
      )
    }

    const partnerData = partnerDoc.data()

    // Verify user owns this partner
    if (partnerData?.userId !== uid) {
      return NextResponse.json(
        { success: false, message: 'Brak uprawnień do usunięcia tego biznesu' },
        { status: 403 }
      )
    }

    // T-167: firma razem z ofertami i niewykorzystanymi kuponami (tak obiecuje okno „Usuń biznes”)
    await deletePartnerData({ db: adminDb, bucket: getAdminBucket(), closeBilling }, partnerDoc)

    return NextResponse.json({
      success: true,
      message: 'Biznes został pomyślnie usunięty. Twoje konto użytkownika zostało zachowane.',
      data: {
        businessDeleted: true,
        userAccountPreserved: true,
      }
    })

  } catch (error: any) {
    console.error('Error deleting business:', error)

    if (error instanceof DemoAccountError) {
      return NextResponse.json(
        { success: false, message: 'Firmy pokazowej DEMO nie można usunąć automatycznie. Napisz na kontakt@pedro.app' },
        { status: 409 }
      )
    }

    // Handle validation errors
    if (error.name === 'ZodError') {
      const firstError = error.errors[0]
      return NextResponse.json(
        { success: false, message: firstError.message },
        { status: 400 }
      )
    }

    // Handle Firestore errors
    if (error.code === 'not-found') {
      return NextResponse.json(
        { success: false, message: 'Nie znaleziono biznesu' },
        { status: 404 }
      )
    }

    if (error.code === 'permission-denied') {
      return NextResponse.json(
        { success: false, message: 'Brak uprawnień' },
        { status: 403 }
      )
    }

    return NextResponse.json(
      { success: false, message: 'Wystąpił błąd podczas usuwania biznesu' },
      { status: 500 }
    )
  }
}