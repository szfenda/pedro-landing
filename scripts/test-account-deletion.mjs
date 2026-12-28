// T-167: usuwanie konta i firmy na emulatorze Firestore (nigdy na produkcji).
// Uruchom: npx firebase emulators:exec --only firestore,auth --project demo-pedro "npm run test:account-deletion"
import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { DELETED_USER, DemoAccountError, deletePartnerData, deleteUserData, isRecentLogin } from '../lib/accountDeletion.ts'

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Tylko na emulatorze: brak FIRESTORE_EMULATOR_HOST')
initializeApp({ projectId: 'demo-pedro' })
const db = getFirestore()

const UID = 'ania'
const OTHER = 'bartek'
const later = Timestamp.fromMillis(Date.now() + 864e5)
const earlier = Timestamp.fromMillis(Date.now() - 864e5)
const files = []
const bucket = { deleteFiles: async ({ prefix }) => { files.push(prefix) } }
const get = async (path) => (await db.doc(path).get()).data()
const exists = async (path) => (await db.doc(path).get()).exists
const run = (uid, extra = {}) => deleteUserData({ db, bucket, ...extra }, uid)

beforeEach(async () => {
  files.length = 0
  for (const c of await db.listCollections()) await db.recursiveDelete(c)
  const b = db.batch()
  const set = (p, d) => b.set(db.doc(p), d)
  for (const u of [UID, OTHER]) {
    set(`users/${u}`, { email: `${u}@example.com` })
    set(`users/${u}/favorites/o1`, { a: 1 })
    set(`users/${u}/favoritePartners/p1`, { a: 1 })
    set(`push_subscriptions/s-${u}`, { uid: u })
  }
  set('partners/p1', { userId: 'firma', companyName: 'Obca firma' })
  set('offers/o1', { partnerId: 'p1', status: 'active', couponsSold: 5, couponLimit: 10 })
  set('offers/o2', { partnerId: 'p1', status: 'active', couponsSold: 3 })
  set('offers/o3', { partnerId: 'p1', status: 'active', couponsSold: 7 })
  set('offers/o4', { partnerId: 'p1', status: 'inactive', couponsSold: 2 })
  const c = (o, u, status, expiresAt) => set(`coupons/${o}_${u}`, { userId: u, offerId: o, status, expiresAt, couponCode: 'K', offer: { partnerId: 'p1' } })
  c('o1', UID, 'in_wallet', later)
  c('o2', UID, 'used', later)
  c('o3', UID, 'in_wallet', { seconds: earlier.seconds, nanoseconds: 0 })
  c('o4', UID, 'in_wallet', later)
  set('coupons/losowe-id', { userId: UID, offerId: 'o1', status: 'in_wallet', expiresAt: later, offer: { partnerId: 'p1' } })
  c('o1', OTHER, 'in_wallet', later)
  set('coupon_redemptions/r1', { userId: UID, businessUserId: 'firma', partnerId: 'p1', couponId: `o2_${UID}`, couponCode: 'K', offerTitle: 'Kawa' })
  set('coupon_redemptions/r2', { userId: OTHER, businessUserId: 'firma', partnerId: 'p1', couponId: `o2_${OTHER}`, couponCode: 'K' })
  await b.commit()
})

test('logowanie sprzed 5 minut wystarcza, starsze lub brak nie', () => {
  const now = 1_800_000_000_000
  assert.equal(isRecentLogin(now / 1000 - 299, now), true)
  assert.equal(isRecentLogin(now / 1000 - 301, now), false)
  assert.equal(isRecentLogin(undefined, now), false)
})

test('klient: znika profil, ulubione, kupony i powiadomienia; dane innych zostają', async () => {
  const r = await run(UID)
  assert.equal(r.coupons, 5)
  for (const p of [`users/${UID}`, `users/${UID}/favorites/o1`, `users/${UID}/favoritePartners/p1`, `push_subscriptions/s-${UID}`]) assert.equal(await exists(p), false, p)
  assert.equal((await db.collection('coupons').where('userId', '==', UID).get()).size, 0)
  for (const p of [`users/${OTHER}`, `users/${OTHER}/favorites/o1`, `push_subscriptions/s-${OTHER}`, `coupons/o1_${OTHER}`, 'partners/p1', 'offers/o1']) assert.equal(await exists(p), true, p)
  assert.deepEqual(files, [`users/${UID}/`])
})

test('pula kuponów: miejsce wraca tylko za ważny kupon z portfela aktywnej oferty', async () => {
  await run(UID)
  assert.equal((await get('offers/o1')).couponsSold, 4)
  assert.equal((await get('offers/o2')).couponsSold, 3)
  assert.equal((await get('offers/o3')).couponsSold, 7)
  assert.equal((await get('offers/o4')).couponsSold, 2)
})

test('historia realizacji zostaje firmie bez wskazania osoby', async () => {
  await run(UID)
  assert.deepEqual(await get('coupon_redemptions/r1'), { userId: DELETED_USER, businessUserId: 'firma', partnerId: 'p1', couponId: DELETED_USER, couponCode: null, offerTitle: 'Kawa' })
  assert.equal((await get('coupon_redemptions/r2')).userId, OTHER)
})

test('konto firmy: znika firma, oferty i niewykorzystane kupony klientów, użyte zostają', async () => {
  await db.doc('users/firma').set({ email: 'firma@example.com' })
  const r = await run('firma')
  assert.equal(r.partners, 1)
  assert.equal(r.offers, 4)
  assert.equal(await exists('partners/p1'), false)
  assert.equal((await db.collection('offers').get()).size, 0)
  assert.equal(await exists(`coupons/o1_${OTHER}`), false)
  assert.equal(await exists(`coupons/o2_${UID}`), true)
  assert.equal(await exists(`users/${UID}`), true)
  assert.equal((await get('coupon_redemptions/r1')).businessUserId, DELETED_USER)
  assert.ok(files.includes('offers/o1/') && files.includes('partners/p1/') && files.includes('users/firma/'))
})

test('sama firma: konto użytkownika zostaje', async () => {
  await db.doc('users/firma').set({ email: 'firma@example.com' })
  await deletePartnerData({ db, bucket }, await db.doc('partners/p1').get())
  assert.equal(await exists('partners/p1'), false)
  assert.equal(await exists('users/firma'), true)
})

test('błąd rozliczeń przerywa, zanim zniknie firma', async () => {
  await db.doc('partners/p1').update({ billing: { stripeCustomerId: 'cus_1' } })
  await assert.rejects(run('firma', { closeBilling: async () => { throw new Error('stripe') } }))
  assert.equal(await exists('partners/p1'), true)
  assert.equal(await exists('offers/o1'), true)
  let closed = null
  await run('firma', { closeBilling: async (id) => { closed = id } })
  assert.equal(closed, 'cus_1')
})

test('konto z firmami DEMO: odmowa, nic nie znika', async () => {
  await db.doc('partners/demo').set({ userId: UID, isDemoData: true })
  await assert.rejects(run(UID), DemoAccountError)
  assert.equal(await exists(`users/${UID}`), true)
  assert.equal(await exists(`coupons/o1_${UID}`), true)
})

test('awaria plików nie blokuje, a drugie uruchomienie jest bezpieczne', async () => {
  const broken = { deleteFiles: async () => { throw new Error('storage') } }
  await deleteUserData({ db, bucket: broken }, UID)
  await run(UID)
  assert.equal(await exists(`users/${UID}`), false)
  assert.equal((await get('offers/o1')).couponsSold, 4)
})
