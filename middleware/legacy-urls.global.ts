// The old ?id= / ?category= addresses are in bookmarks and shared links.
export default defineNuxtRouteMiddleware((to) => {
  const redirect = (path: string) => navigateTo(
    { path, query: to.query.lang ? { lang: to.query.lang } : {} },
    { redirectCode: 301, replace: true },
  )

  if (to.path === '/exercises-type') {
    const category = to.query.category
    return redirect(typeof category === 'string' && /^[\w-]+$/.test(category) ? musclePath(category) : '/exercises-category')
  }

  if (to.path === '/exercises-detail') {
    const id = String(to.query.id || '')
    // the exercise page turns a numeric address into the slug one
    return redirect(/^\d+$/.test(id) ? `/exercises/${id}` : '/exercises-category')
  }
})
