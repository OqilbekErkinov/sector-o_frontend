<template>
  <div class="ex-wrapper">

    <!-- HEADER -->
    <div class="ex-header">
      <h1>{{ categoryName }}</h1>
      <NuxtLink to="/exercises-category" :aria-label="$t('exercises.detail.go_back')"
        style="color: inherit; text-decoration: none;">✕</NuxtLink>
    </div>

    <!-- LIST -->
    <div class="ex-grid">
      <NuxtLink v-for="ex in exercises" :key="ex.id" class="ex-card" :to="exercisePath(ex)">
        <NuxtImg :src="getMediaUrl(ex.img)" :alt="t(ex, 'name')" loading="lazy" />
        <p>{{ t(ex, 'name') }}</p>
      </NuxtLink>
    </div>

  </div>
</template>

<script setup>
const route = useRoute()
const config = useRuntimeConfig()
const fitness = useFitness()
const { t } = useLocalized()
const { getMediaUrl } = useApi()
const { t: translate } = useI18n()

const slug = String(route.params.slug)

const { data, error } = await useAsyncData(`muscle-${slug}`, async () => {
  const api = `${config.public.apiBase}/api`
  const categories = fitness.categories.value.length
    ? fitness.categories.value
    : await $fetch(`${api}/categories/`)
  const category = categories.find(c => c.slug === slug)
  if (!category) return { category: null, exercises: [] }
  const exercises = fitness.exercises.value.length
    ? fitness.getExercisesByCategory(slug)
    : await $fetch(`${api}/exercises/`, { query: { category: slug } })
  return { category, exercises: exercises.map(exerciseCard) }
})

// 503, not 404, when the API is down: search engines then come back later
if (error.value) throw createError({ statusCode: 503, fatal: true })
if (!data.value?.category) throw createError({ statusCode: 404, fatal: true })

const category = computed(() => data.value.category)
const exercises = computed(() => data.value.exercises)
const categoryName = computed(() => t(category.value, 'name'))

useSeo(() => ({
  title: `${translate('seo.muscle_title', { name: categoryName.value })} | Sector-O`,
  description: translate('seo.muscle_desc', { name: categoryName.value, count: exercises.value.length }),
  image: category.value.img ? getMediaUrl(category.value.img) : null,
  breadcrumbs: [
    { name: translate('seo.exercises'), path: '/exercises-category' },
    { name: categoryName.value, path: musclePath(slug) },
  ],
}))
</script>
