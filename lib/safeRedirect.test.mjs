// T-137: node --experimental-strip-types --test lib/safeRedirect.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { safeRedirectPath, isBusinessRedirect } from './safeRedirect.ts'

test('biała lista: rejestracja firmy (z ukośnikiem i bez)', () => {
    assert.equal(safeRedirectPath('/register-business'), '/register-business')
    assert.equal(safeRedirectPath('/register-business/'), '/register-business')
    assert.equal(safeRedirectPath('  /register-business/ '), '/register-business')
    assert.equal(isBusinessRedirect('/register-business/'), true)
})

test('odrzuca wszystko spoza białej listy (open redirect)', () => {
    const bad = [
        null, undefined, '', '/', '//evil.com', '//evil.com/register-business',
        'https://evil.com/register-business', 'http://www.pedro.app/register-business',
        '/\\evil.com', '\\\\evil.com', 'javascript:alert(1)', '/register-business//',
        '/register-business?x=1', '/register-business#x', '/register-business/../dashboard',
        '/REGISTER-BUSINESS', '/register-businessx', 'register-business', '/%2F%2Fevil.com',
        '/dashboard', '/billing', '/resolver', '/auth',
    ]
    for (const value of bad) {
        assert.equal(safeRedirectPath(value), null, String(value))
        assert.equal(isBusinessRedirect(value), false, String(value))
    }
    assert.equal(safeRedirectPath(42), null)
})
