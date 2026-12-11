import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { initAnalytics } from '../.runtime/testbuild/analytics.js'
import { submitValidation } from '../.runtime/testbuild/api.js'

function browser(origin = 'https://www.codereferee.com') {
  const scripts = []
  globalThis.window = {
    location: new URL(`${origin}/validations/private-id?email=user@example.com&repository_url=https://github.com/private/repo&utm_source=poster&utm_medium=qr&utm_campaign=showcase#private`),
  }
  globalThis.document = {
    referrer: 'https://external.example/path?email=user@example.com',
    createElement: () => ({}),
    head: { append: (script) => scripts.push(script) },
  }
  return scripts
}

afterEach(() => {
  delete globalThis.window
  delete globalThis.document
})

test('the production site loads one tag and records an anonymized page view', () => {
  const scripts = browser()
  initAnalytics()
  initAnalytics()
  assert.equal(scripts.length, 1)
  assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-FHQK2J504Q')
  const events = window.dataLayer.map((item) => Array.from(item))
  const views = events.filter(([command, name]) => command === 'event' && name === 'page_view')
  assert.equal(views.length, 1)
  assert.deepEqual(views[0][2], {
    page_location: 'https://www.codereferee.com/validations/result?utm_source=poster&utm_medium=qr&utm_campaign=showcase',
    page_referrer: 'https://external.example',
    page_title: 'CodeReferee 검증 결과',
  })
  assert.doesNotMatch(JSON.stringify(events), /private-id|user@example|private\/repo/)
})

test('other origins neither load the tag nor record accepted requests', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ requestId: 'accepted-id' }, { status: 202 }))
  for (const origin of [
    'https://codereferee.com',
    'https://codereferee-frontend.vercel.app',
    'https://codereferee-frontend-idy4.vercel.app',
    'http://localhost:5173',
    'http://www.codereferee.com',
    'https://www.codereferee.com.example.com',
  ]) {
    const scripts = browser(origin)
    initAnalytics()
    assert.equal(scripts.length, 0, origin)
    assert.equal(window.dataLayer, undefined, origin)
    window.gtag = t.mock.fn()
    await submitValidation({})
    assert.equal(window.gtag.mock.callCount(), 0, origin)
  }
})

test('only a successful 202 with a request ID records an accepted validation', async (t) => {
  browser()
  initAnalytics()
  const body = { repository_url: 'https://github.com/private/repo', email: 'user@example.com' }
  const fakeResponse = (status, payload) =>
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload, { status }))

  let fetch = fakeResponse(400, { error: { message: 'Rejected' } })
  await assert.rejects(submitValidation(body), /Rejected/)
  fetch.mock.restore()
  for (const [status, payload] of [
    [200, { requestId: 'not-accepted' }],
    [202, {}],
    [202, { requestId: '' }],
    [202, { requestId: 'accepted-id' }],
  ]) {
    fetch = fakeResponse(status, payload)
    assert.deepEqual(await submitValidation(body), payload)
    fetch.mock.restore()
  }
  const accepted = window.dataLayer.map((item) => Array.from(item))
    .filter(([command, name]) => command === 'event' && name === 'validation_request_accepted')
  assert.equal(accepted.length, 1)
  assert.doesNotMatch(JSON.stringify(accepted), /accepted-id|user@example|private\/repo/)
})
