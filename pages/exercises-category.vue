<template>
    <div class="style-wrapper">
        <h1 class="style-heading">
            <span class="highlight">{{ $t('exercises.choose_section_highlight') }}</span><br>
            <span style="font-family: Futura PT, sans-serif">{{ $t('exercises.choose_section_text') }}</span>
        </h1>
    <div class="style-grid">
      <NuxtLink :to="musclePath(cat.slug)" class="style-card"
        v-for="(cat, i) in categories" :key="i" :style="{ backgroundImage: `url(${getMediaUrl(cat.img)})` }"
        style="text-decoration: none;">
        <div>
          <p class="style-title">{{ t(cat, 'name') }}</p>
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
<script setup>
const fitness = useFitness();
const { t } = useLocalized();
const { t: translate } = useI18n();
const { getMediaUrl } = useApi();

const categories = computed(() => fitness.categories.value);

useSeo(() => ({
  title: `${translate('seo.exercises_title')} | Sector-O`,
  description: translate('seo.exercises_desc'),
}));

await fitness.ssrLoad('categories');
</script>
