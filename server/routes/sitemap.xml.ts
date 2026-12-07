import { SEO_LOCALES, exercisePath, languageUrl, musclePath } from '../../utils/seo'

// Built from the API, so exercises added in the admin appear by themselves.
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const apiBase = config.public.apiBase as string
  const siteUrl = config.public.siteUrl as string

  let lists: any[][]
  try {
    lists = await Promise.all(
      ['categories', 'exercises', 'supplements'].map(name => $fetch<any[]>(`${apiBase}/api/${name}/`)),
    )
  } catch {
    // better "try again later" than a sitemap that looks like pages were removed
    throw createError({ statusCode: 503, statusMessage: 'Sitemap unavailable' })
  }
  const [categories = [], exercises = [], supplements = []] = lists

  const paths = [
    '/', '/exercises-category', '/programs', '/nutrition', '/calculator',
    ...categories.map(c => musclePath(c.slug)),
    ...exercises.map(exercisePath),
    ...supplements.map(s => `/supplements/${s.id}`),
  ]

  const urls = paths.flatMap((path) => {
    const alternates = SEO_LOCALES
      .map(lang => `<xhtml:link rel="alternate" hreflang="${lang}" href="${languageUrl(siteUrl, path, lang)}"/>`)
      .join('')
    return SEO_LOCALES.map(lang => `<url><loc>${languageUrl(siteUrl, path, lang)}</loc>${alternates}</url>`)
  })

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600')
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + urls.join('\n')
    + '\n</urlset>\n'
})
