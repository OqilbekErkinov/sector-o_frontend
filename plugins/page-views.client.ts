// Counts which screens get opened (see backend api/analytics.py). The only
// identifier is a random id kept in this browser.
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig()
  const router = useRouter()
  // the same ref the app logs in with: a second useCookie() without the same
  // options would rewrite the cookie and drop its 90-day lifetime
  const { token } = useAuth()

  function visitorId() {
    try {
      let id = localStorage.getItem('visitor_id')
      if (!id) {
        id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
        localStorage.setItem('visitor_id', id)
      }
      return id
    } catch {
      return ''
    }
  }

  let lastPath = ''
  function send(path: string) {
    const visitor = visitorId()
    if (!visitor || path === lastPath) return
    lastPath = path
    $fetch(`${config.public.apiBase}/api/track/`, {
      method: 'POST',
      body: { visitor, path, auth: !!token.value },
    }).catch(() => { /* statistics must never get in the user's way */ })
  }

  nuxtApp.hook('app:mounted', () => send(router.currentRoute.value.path))
  router.afterEach(to => send(to.path))
})
