<template>
  <div class="detail-wrapper">
    <!-- HEADER -->
    <div class="detail-header">
      <div @click="goBack" class="back-btn">←</div>
      <h1>{{ t(exercise, 'name') }}</h1>
      <div class="fav-btn" :class="{ active: isFavorite }" @click="toggleFavorite">
        {{ isFavorite ? '❤️' : '🤍' }}
      </div>
    </div>

    <!-- METADATA BAR -->
    <div class="meta-bar">
      <div class="meta-item">
        <span class="meta-label">{{ $t('exercises.detail.difficulty') }}</span>
        <span class="meta-value">{{ exercise.difficulty }}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">{{ $t('exercises.detail.equipment') }}</span>
        <span class="meta-value">{{ exercise.equipment && exercise.equipment[0] }}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">{{ $t('exercises.detail.duration') }}</span>
        <span class="meta-value">{{ exercise.duration }}</span>
      </div>
    </div>

    <!-- VIDEO (video bo'lmasa — rasm) -->
    <div class="video-box" v-if="exercise.video">
      <iframe :src="getYouTubeEmbedUrl(exercise.video)" :title="t(exercise, 'name')" frameborder="0" allowfullscreen>
      </iframe>
    </div>
    <div class="video-box" v-else-if="exercise.img">
      <NuxtImg :src="getMediaUrl(exercise.img)" :alt="t(exercise, 'name')" />
    </div>

    <!-- INFO -->
    <div class="section">
      <h2>📖 {{ $t('exercises.detail.how_to') }}</h2>
      <p>{{ t(exercise, 'description') }}</p>
    </div>

    <!-- INSTRUCTIONS -->
    <div class="section">
      <h2>📝 {{ $t('exercises.detail.instructions') }}</h2>
      <div class="instruction-list">
        <div v-for="(step, i) in getLocalizedList(exercise, 'instructions')" :key="i" class="instruction-step">
          <span class="step-text">{{ step }}</span>
        </div>
      </div>
    </div>

    <!-- MUSCLES -->
    <div class="section">
      <h2>💪 {{ $t('exercises.detail.muscles') }}</h2>
      <div class="tags">
        <span v-for="(m, i) in getLocalizedList(exercise, 'muscles')" :key="i">{{ m }}</span>
      </div>
    </div>

    <!-- SETS (Mocked or from API if added) -->
    <div class="section">
      <h2>🔢 {{ $t('exercises.detail.sets') }}</h2>
      <p>{{ exercise.recommended_sets || '3-4 sets, 8-12 reps' }}</p>
    </div>

    <!-- MISTAKES -->
    <div class="section">
      <h2>❌ {{ $t('exercises.detail.mistakes') }}</h2>
      <div class="mistake-list">
        <div v-for="(m, i) in getLocalizedList(exercise, 'mistakes')" :key="i" class="mistake-item">
          {{ m }}
        </div>
      </div>
    </div>

    <!-- ACTIONS -->
    <div class="action-buttons">
      <NuxtLink v-if="nextExercise" class="next-btn" style="text-decoration: none;" :to="exercisePath(nextExercise)">
        <span class="next-label">{{ $t('exercises.detail.next') }}:</span>
        <span class="next-name">{{ t(nextExercise, 'name') }}</span>
        <span class="next-arrow">→</span>
      </NuxtLink>
      <NuxtLink v-if="exercise.category_slug" class="all-in-category" :to="musclePath(exercise.category_slug)">
        {{ $t('seo.muscle_title', { name: categoryName }) }} →
      </NuxtLink>
    </div>
  </div>
</template>

<script setup>
const router = useRouter();
const route = useRoute();
const config = useRuntimeConfig();
const fitness = useFitness();
const { t } = useLocalized();
const { locale, t: translate } = useI18n();
const { getMediaUrl, getYouTubeEmbedUrl } = useApi();

// the slug, or the numeric id (old links, exercises without a slug)
const param = String(route.params.slug);
const isThis = (ex) => ex.slug === param || String(ex.id) === param;

const { data, error } = await useAsyncData(`exercise-${param}`, async () => {
  const api = `${config.public.apiBase}/api/exercises/`;
  const loaded = fitness.exercises.value;
  let exercise = loaded.find(isThis);
  if (!exercise) {
    const found = /^\d+$/.test(param)
      ? [await $fetch(`${api}${param}/`).catch(err => { if (err.statusCode === 404) return null; throw err; })]
      : await $fetch(api, { query: { slug: param } });
    exercise = found.filter(Boolean).find(isThis);
  }
  if (!exercise) return { exercise: null, siblings: [] };
  const siblings = loaded.length
    ? fitness.getExercisesByCategory(exercise.category_slug)
    : await $fetch(api, { query: { category: exercise.category_slug } });
  return { exercise, siblings: siblings.map(exerciseCard) };
});

// 503, not 404, when the API is down: search engines then come back later
if (error.value) throw createError({ statusCode: 503, fatal: true });
if (!data.value?.exercise) throw createError({ statusCode: 404, fatal: true });

const exercise = computed(() => data.value.exercise);

if (exercise.value.slug && exercise.value.slug !== param) {
  await navigateTo({ path: exercisePath(exercise.value), query: route.query }, { redirectCode: 301, replace: true });
}

const categoryName = computed(() => t(exercise.value, 'category_name'));

useSeo(() => ({
  title: `${translate('seo.exercise_title', { name: t(exercise.value, 'name') })} | Sector-O`,
  description: snippet(t(exercise.value, 'description'))
    || translate('seo.exercise_desc', { name: t(exercise.value, 'name') }),
  image: exercise.value.img ? getMediaUrl(exercise.value.img) : null,
  breadcrumbs: [
    { name: translate('seo.exercises'), path: '/exercises-category' },
    ...(exercise.value.category_slug
      ? [{ name: categoryName.value, path: musclePath(exercise.value.category_slug) }]
      : []),
    { name: t(exercise.value, 'name'), path: exercisePath(exercise.value) },
  ],
}));

// someone who came straight from a search result has no page to go back to
const goBack = () => {
  if (window.history.state?.back) router.back();
  else router.push(exercise.value.category_slug ? musclePath(exercise.value.category_slug) : '/exercises-category');
};

// Helper to get localized list (instructions, muscles, mistakes)
const getLocalizedList = (obj, fieldBase) => {
  if (!obj) return [];
  const localizedField = `${fieldBase}_${locale.value}`;
  return obj[localizedField] || obj[`${fieldBase}_en`] || [];
};

/* 🔥 FAVORITES LOGIC */
const isFavorite = ref(false);

function getFavorites() {
  try {
    const favs = JSON.parse(localStorage.getItem("favorites") || "[]");
    return Array.isArray(favs) ? favs : [];
  } catch {
    return [];
  }
}

function toggleFavorite() {
  let favs = getFavorites();
  if (isFavorite.value) {
    favs = favs.filter(id => id !== exercise.value.id);
  } else {
    favs.push(exercise.value.id);
  }
  localStorage.setItem("favorites", JSON.stringify(favs));
  isFavorite.value = !isFavorite.value;
}

onMounted(() => {
  isFavorite.value = getFavorites().includes(exercise.value.id);
  $fetch(`${config.public.apiBase}/api/exercises/${exercise.value.id}/increment_views/`, {
    method: 'POST'
  }).catch(err => console.error('Failed to increment views:', err));
});

/* 🔥 NEXT EXERCISE LOGIC (same category) */
const nextExercise = computed(() => {
  const list = data.value.siblings;
  return list[list.findIndex(ex => ex.id === exercise.value.id) + 1] || null;
});
</script>

<style scoped>
@import "~/assets/css/exercises-detail.css";

.all-in-category {
  display: block;
  margin-top: 14px;
  text-align: center;
  color: #00CFFF;
  text-decoration: none;
}
</style>
