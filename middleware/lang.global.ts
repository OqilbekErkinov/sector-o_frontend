// ?lang=ru|en|uz picks the language: it is how search engines (and shared
// links) reach each language version of a page.
export default defineNuxtRouteMiddleware(async (to) => {
  const lang = to.query.lang
  const { $i18n } = useNuxtApp()
  if ((lang === 'uz' || lang === 'ru' || lang === 'en') && $i18n.locale.value !== lang) {
    await $i18n.setLocale(lang)
  }
})
