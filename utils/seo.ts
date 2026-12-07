// Addresses and snippets that search engines see. Uzbek is the default
// language and lives at the plain URL; the others add ?lang=.

export const SEO_LOCALES = ['uz', 'ru', 'en'] as const

export const exercisePath = (ex: { slug?: string | null, id: number }) => `/exercises/${ex.slug || ex.id}`

export const musclePath = (slug: string) => `/muscles/${slug}`

export const languageUrl = (siteUrl: string, path: string, lang: string) =>
  `${siteUrl.replace(/\/$/, '')}${path}${lang === 'uz' ? '' : `?lang=${lang}`}`

/** One tidy line for <meta name="description">, cut at a word boundary. */
export function snippet(text: string | null | undefined, max = 160): string {
  const line = (text || '').replace(/\s+/g, ' ').trim()
  if (line.length <= max) return line
  const cut = line.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:—-]+$/, '')}…`
}

/** The fields a list or "next exercise" link needs — keeps the page payload small. */
export const exerciseCard = (ex: any) => ({
  id: ex.id,
  slug: ex.slug,
  name_uz: ex.name_uz,
  name_ru: ex.name_ru,
  name_en: ex.name_en,
  img: ex.img,
})
