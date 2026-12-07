import type { Category, Exercise, Program, Motivation, Diet, Supplement } from '~/types/fitness'

export const useFitness = () => {
  // Global reactive state using Nuxt's useState
  const categories = useState<Category[]>('categories', () => []);
  const exercises = useState<Exercise[]>('exercises', () => []);
  const programs = useState<Program[]>('programs', () => []);
  const motivation = useState<Motivation[]>('motivation', () => []);
  const diets = useState<Diet[]>('diets', () => []);
  const supplements = useState<Supplement[]>('supplements', () => []);
  const loading = useState('fitness_loading', () => false);
  const error = useState<string | null>('fitness_error', () => null);

  // Getters (Simple functions)
  const getCategoryBySlug = (slug: string) => categories.value.find(c => c.slug === slug);
  const getExercisesByCategory = (categorySlug: string) => exercises.value.filter(ex => ex.category_slug === categorySlug);
  const getExerciseById = (id: number | string) => exercises.value.find(ex => ex.id == id);
  const popularExercises = () => {
    return [...exercises.value].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4);
  };
  const latestMotivation = () => motivation.value[0] || null;

  // Server render only: fill one list so the HTML that search engines receive
  // already has its content. The browser still loads everything itself.
  const config = useRuntimeConfig();
  const ssrLoad = async (name: 'categories' | 'programs' | 'supplements') => {
    if (!import.meta.server) return;
    const list = { categories, programs, supplements }[name];
    try {
      list.value = await $fetch<any[]>(`${config.public.apiBase}/api/${name}/`);
    } catch (err) {
      console.error(`SSR load of ${name} failed:`, err);
    }
  };

  // Actions
  const loadAllData = async () => {
    if (loading.value) return;

    loading.value = true;
    error.value = null;

    const apiBase = config.public.apiBase;

    try {
      const [cats, exs, progs, mot, dt, sups] = await Promise.all([
        $fetch<Category[]>(`${apiBase}/api/categories/`),
        $fetch<Exercise[]>(`${apiBase}/api/exercises/`),
        $fetch<Program[]>(`${apiBase}/api/programs/`),
        $fetch<Motivation[]>(`${apiBase}/api/motivation/`),
        $fetch<Diet[]>(`${apiBase}/api/diet/`),
        $fetch<Supplement[]>(`${apiBase}/api/supplements/`),
      ]);

      categories.value = cats;
      exercises.value = exs;
      programs.value = progs;
      motivation.value = mot;
      diets.value = dt;
      supplements.value = sups;

      error.value = null;
    } catch (err: any) {
      console.error('Failed to fetch fitness data:', err);
      // More user-friendly error message
      if (err.response?.status === 0 || err.message?.includes('fetch')) {
        error.value = 'Serverga ulanib bo‘lmadi. Iltimos, internetingizni tekshiring.';
      } else {
        error.value = err.message || 'Ma’lumotlarni yuklashda xatolik yuz berdi.';
      }
    } finally {
      loading.value = false;
    }
  };

  return {
    categories,
    exercises,
    programs,
    motivation,
    diets,
    supplements,
    loading,
    error,
    loadAllData,
    ssrLoad,
    getCategoryBySlug,
    getExercisesByCategory,
    getExerciseById,
    popularExercises,
    latestMotivation
  };
};
