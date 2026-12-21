// T-146 (Z-137): NIP, kod pocztowy, telefon i pola wymagane w formularzu firmy. Uruchom: npm run test:business-form
// Sprawdza tylko schemat (bez Firebase i sieci). Ten sam schemat ma formularz i /api/business/update.
import test from 'node:test'
import assert from 'node:assert/strict'
import { businessFormSchema } from '../lib/validations.ts'

const company = {
  companyName: 'Firma Testowa',
  nip: '1234567890',
  businessType: 'Inne',
  address: { line1: 'Testowa 1', city: 'Gdańsk', postalCode: '80-001', country: 'Polska' },
  email: 'test@firma.pl',
  phone: '500600700',
  contactPersonName: 'Jan Test',
  description: 'Opis testowej firmy',
}
const NIP = 'NIP musi składać się z 10 cyfr'
const CODE = 'Kod pocztowy musi być w formacie XX-XXX'
const PHONE = 'Nieprawidłowy format telefonu'

const fields = {
  nip: {
    build: (nip) => ({ ...company, nip }),
    read: (data) => data.nip,
    path: 'nip',
    message: NIP,
    accepted: ['1234567890', '123-456-78-90', '123 456 78 90', 'PL1234567890', 'pl 123-456-78-90', '  1234567890  ', '123\u00a0456\u00a078\u00a090']
      .map((value) => [value, '1234567890']),
    rejected: ['', '123456789', '12345678901', '123-456-78-9', 'DE1234567890', '12345678AB', 'brak'],
  },
  kod: {
    build: (postalCode) => ({ ...company, address: { ...company.address, postalCode } }),
    read: (data) => data.address.postalCode,
    path: 'address.postalCode',
    message: CODE,
    accepted: ['80-001', '80001', '80 001', ' 80-001 ', '80 - 001', '80–001'].map((value) => [value, '80-001']),
    rejected: ['', '8001', '800011', '800-01', '80-0O1', 'Gdańsk'],
  },
  telefon: {
    build: (phone) => ({ ...company, phone }),
    read: (data) => data.phone,
    path: 'phone',
    message: PHONE,
    accepted: [
      ['+48 (58) 123-45-67', '+48 (58) 123-45-67'],
      ['500600700', '500600700'],
      ['+48 123 456 789', '+48 123 456 789'],
      ['(58) 123 45 67', '(58) 123 45 67'],
      [' 500 600 700 ', '500 600 700'],
    ],
    rejected: ['', '12345', '58 123 45 67 wew. 2', '1234567890123456', 'brak'],
  },
}

for (const [name, f] of Object.entries(fields)) {
  for (const [input, saved] of f.accepted) {
    test(`${name}: przyjmuje „${input}”`, () => {
      const data = businessFormSchema.parse(f.build(input))
      assert.equal(f.read(data), saved)
      // Edycja: API sprawdza drugi raz to, co formularz już poprawił
      assert.deepEqual(businessFormSchema.parse(data), data)
    })
  }
  for (const input of f.rejected) {
    test(`${name}: odrzuca „${input}” z komunikatem po polsku`, () => {
      const result = businessFormSchema.safeParse(f.build(input))
      assert.equal(result.success, false)
      assert.deepEqual(result.error.issues.map((i) => [i.path.join('.'), i.message]), [[f.path, f.message]])
    })
  }
}

test('pusty formularz: każde wymagane pole ma komunikat po polsku', () => {
  const result = businessFormSchema.safeParse({
    companyName: '', nip: '', businessType: '', email: '', phone: '', contactPersonName: '', website: '', description: '',
    address: { line1: '', line2: '', city: '', postalCode: '', country: '' },
  })
  assert.deepEqual(Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message])), {
    companyName: 'Nazwa firmy musi mieć co najmniej 2 znaki',
    nip: NIP,
    businessType: 'Wybierz typ biznesu',
    'address.line1': 'Adres musi mieć co najmniej 5 znaków',
    'address.city': 'Miasto musi mieć co najmniej 2 znaki',
    'address.postalCode': CODE,
    'address.country': 'Podaj kraj',
    email: 'Nieprawidłowy format email',
    phone: PHONE,
    contactPersonName: 'Imię i nazwisko musi mieć co najmniej 2 znaki',
    description: 'Opis musi mieć co najmniej 10 znaków',
  })
})
