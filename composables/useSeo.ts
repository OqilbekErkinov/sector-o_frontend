interface PageSeo {
  title: string
  description: string
  image?: string | null
  breadcrumbs?: { name: string, path: string }[]
}

/** Title, description, canonical, language alternates and breadcrumbs of a public page. */
export function useSeo(page: () => PageSeo) {
  const { locale } = useI18n()
  const siteUrl = useRuntimeConfig().public.siteUrl as string
  const path = useRoute().path

  const info = computed(page)
  const url = computed(() => languageUrl(siteUrl, path, locale.value))
  const image = computed(() => info.value.image || `${siteUrl}/icons/pwa-512x512.png`)

  useSeoMeta({
    title: () => info.value.title,
    description: () => info.value.description,
    ogTitle: () => info.value.title,
    ogDescription: () => info.value.description,
    ogImage: () => image.value,
    ogUrl: () => url.value,
    ogType: 'website',
    ogSiteName: 'Sector-O',
    twitterCard: () => (info.value.image ? 'summary_large_image' : 'summary'),
  })

  useHead(() => ({
    link: [
      { rel: 'canonical', href: url.value },
      ...SEO_LOCALES.map(lang => ({ rel: 'alternate' as const, hreflang: lang, href: languageUrl(siteUrl, path, lang) })),
      { rel: 'alternate', hreflang: 'x-default', href: languageUrl(siteUrl, path, 'uz') },
    ],
    script: info.value.breadcrumbs
      ? [{
          key: 'breadcrumbs',
          type: 'application/ld+json',
          innerHTML: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: info.value.breadcrumbs.map((crumb, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: crumb.name,
              item: languageUrl(siteUrl, crumb.path, locale.value),
            })),
          }).replace(/</g, '\\u003c'),
        }]
      : [],
  }))
}
