export default defineNuxtRouteMiddleware((to) => {
    const { token } = useAuth()

    const authPages = ['/login', '/register', '/forgot-password', '/reset-password']
    // Everything else (exercises, programs, calculator, supplements) is open to
    // guests: they can look around first, and search engines can see it.
    const privatePages = ['/tracking', '/training', '/profile', '/chat', '/rankings']

    if (authPages.includes(to.path)) {
        if (token.value) {
            return navigateTo('/')
        }
        return
    }

    const isPrivate = privatePages.some(page => to.path === page || to.path.startsWith(`${page}/`))
    if (!token.value && isPrivate) {
        return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
    }
})
