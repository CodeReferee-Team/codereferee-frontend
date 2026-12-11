type GoogleTag = (...args: unknown[]) => void

declare global {
  interface Window {
    dataLayer?: IArguments[]
    gtag?: GoogleTag
  }
}

const ANALYTICS_ORIGIN = 'https://www.codereferee.com'
const GA4_MEASUREMENT_ID = 'G-FHQK2J504Q'
const CAMPAIGN_PARAMETERS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content']

function isAnalyticsOrigin() {
  return typeof window !== 'undefined' && window.location.origin === ANALYTICS_ORIGIN
}

function pageContext() {
  const current = new URL(window.location.href)
  const result = current.pathname.startsWith('/validations/')
  const guide = /^\/guides\/validation(?:\/index\.html)?\/?$/.test(current.pathname)
  const path = result ? '/validations/result' : guide ? '/guides/validation/' : '/'
  const location = new URL(path, current.origin)

  for (const name of CAMPAIGN_PARAMETERS) {
    const value = current.searchParams.get(name)
    if (value && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(value)) location.searchParams.set(name, value)
  }

  const referrer = URL.canParse(document.referrer) ? new URL(document.referrer) : null
  return {
    page_location: location.href,
    page_referrer: referrer && ['https:', 'http:'].includes(referrer.protocol) ? referrer.origin : '',
    page_title: result ? 'CodeReferee 검증 결과' : guide ? 'CodeReferee 검증 설정 가이드' : 'CodeReferee',
  }
}

export function initAnalytics() {
  if (!isAnalyticsOrigin() || window.gtag) return

  const queue = window.dataLayer ??= []
  const tag: GoogleTag = function () {
    queue.push(arguments)
  }
  window.gtag = tag

  const page = pageContext()
  tag('js', new Date())
  tag('config', GA4_MEASUREMENT_ID, {
    ...page,
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })
  tag('event', 'page_view', page)

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`
  document.head.append(script)
}

export function trackValidationAccepted() {
  if (!isAnalyticsOrigin() || !window.gtag) return

  try {
    window.gtag('event', 'validation_request_accepted', pageContext())
  } catch {
    // Analytics must never turn a successful API response into a submission error.
  }
}
