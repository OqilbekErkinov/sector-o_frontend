<template>
  <div class="training-page container">

    <!-- 🎉 COMPLETION SCREEN -->
    <div v-if="state === 'completed'" class="completion-screen container">
      <div class="confetti-placeholder">🏆</div>
      <h1>{{ $t('programs.congratulations') }}</h1>
      <p style="text-align: center;">{{ $t('programs.saved_to_diary', { sets: totalSets }) }}</p>

      <div v-if="earnedXP > 0" class="xp-earned-card mb-4 mt-2">
        <span class="xp-plus">+{{ earnedXP }} XP</span>
        <p style="font-size: 12px; color: #888; margin: 0; margin-top: 5px;">{{ $t('programs.xp_earned') }}</p>
      </div>

      <button class="btnn-main w-100 mb-2" @click="router.push('/tracking')">
        {{ $t('programs.open_diary') }}
      </button>
      <button class="link-btn" @click="router.push('/programs')">
        {{ $t('programs.back_to_programs') }}
      </button>
    </div>

    <!-- 😴 REST OVERLAY -->
    <div v-if="state === 'resting'" class="rest-overlay">
      <h2 class="rest-title">{{ $t('programs.rest_time') }}</h2>
      <div class="timer-circle">{{ restTimer }}</div>
      <p class="rest-next">{{ $t('programs.up_next') }}: {{ t(exercises[indexAfterRest], 'name') }}</p>
      <button class="btnn-main mt-4" @click="skipRest">
        {{ $t('programs.skip') }}
      </button>
    </div>

    <!-- 🏋️ ACTIVE TRAINING -->
    <div v-if="state === 'training' && currentEx" class="training-wrapper h-100 d-flex flex-column">

      <!-- HEADER -->
      <div class="training-header">
        <div class="progress-container">
          <div class="progress-bar" :style="{ width: progressPercent + '%' }"></div>
        </div>
        <div class="step-info">
          <span>{{ t(currentEx, 'category_name') }}</span>
          <span>{{ currentIndex + 1 }} / {{ exercises.length }}</span>
        </div>
      </div>

      <!-- CONTENT -->
      <div class="training-content">
        <div class="exercise-media" :class="{ 'is-image': !currentEx.video }">
          <iframe
            v-if="currentEx.video"
            :src="currentEx.video.includes('youtu') ? getYouTubeEmbedUrl(currentEx.video) + '?autoplay=1&mute=1&loop=1' : getMediaUrl(currentEx.video)"
            allow="autoplay; encrypted-media"
            allowfullscreen>
          </iframe>
          <NuxtImg v-else-if="currentEx.img" :src="getMediaUrl(currentEx.img)" />
        </div>

        <h1 class="exercise-title">{{ t(currentEx, 'name') }}</h1>
        <div class="exercise-meta">
          <span>{{ currentEx.recommended_sets }}</span>
        </div>

        <!-- SET LOGGER -->
        <div class="set-logger">
          <div v-if="!currentMuscle" class="muscle-ask">
            <p>{{ $t('tracking.workout_pick_muscle') }}</p>
            <button v-for="mg in MUSCLE_GROUPS" :key="mg" class="chip" @click="chooseMuscle(mg)">
              {{ $t(`tracking.muscle.${mg}`) }}
            </button>
          </div>

          <p v-if="lastTime" class="last-time">{{ $t('programs.last_time') }}: {{ lastTime }}</p>

          <div v-if="currentSets.length" class="done-sets">
            <span v-for="(set, i) in currentSets" :key="i" class="chip done">
              {{ i + 1 }}) {{ set.weight_kg }}kg × {{ set.reps }}
            </span>
            <button class="link-btn" @click="removeLastSet">{{ $t('programs.undo_set') }}</button>
          </div>

          <div class="set-inputs">
            <label>
              <span>{{ $t('tracking.workout_weight_kg') }}</span>
              <input v-model.number="weight" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" />
            </label>
            <label>
              <span>{{ $t('tracking.workout_reps') }}</span>
              <input v-model.number="reps" type="number" inputmode="numeric" min="1" step="1" placeholder="10" />
            </label>
          </div>

          <button v-if="exerciseDone" class="link-btn" :disabled="!canLog" @click="logSet">
            {{ $t('tracking.workout_add_set') }}
          </button>
          <button v-if="totalSets > 0 && !(exerciseDone && isLastExercise)" class="link-btn" :disabled="saving" @click="finishSession">
            {{ $t('programs.finish_session') }}
          </button>
          <p v-if="saveError" class="save-error">{{ $t('programs.save_failed') }}</p>
        </div>

        <p style="color: #aaa; font-size: 14px; max-width: 400px;">
          {{ t(currentEx, 'description') }}
        </p>
      </div>

      <!-- CONTROLS -->
      <div class="training-controls">
        <button class="btn-circle" :aria-label="$t('programs.prev')" @click="goTo(currentIndex - 1)">←</button>
        <button v-if="!exerciseDone" class="btn-main" :disabled="!canLog" @click="logSet">
          {{ $t('programs.complete') }} ({{ currentSets.length + 1 }}/{{ target }})
        </button>
        <button v-else-if="!isLastExercise" class="btn-main" @click="goTo(currentIndex + 1)">
          {{ $t('programs.next') }}
        </button>
        <button v-else class="btn-main" :disabled="saving" @click="finishSession">
          {{ saving ? '...' : $t('programs.finish_session') }}
        </button>
        <button class="btn-circle" :aria-label="$t('programs.next')" @click="goTo(currentIndex + 1)">→</button>
      </div>

    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useLocalized } from '~/composables/useLocalized'
import { useApi } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import { useTracking } from '~/composables/useTracking'
import { useWorkoutDraft } from '~/composables/useWorkoutDraft'
import { MUSCLE_GROUPS } from '~/types/tracking'
import { mergeExercises, muscleFor, targetSets } from '~/utils/workoutSession'

const router = useRouter()
const config = useRuntimeConfig()
const { t } = useLocalized()
const { getMediaUrl, getYouTubeEmbedUrl } = useApi()
const { token, user } = useAuth()
const tracking = useTracking()
const workoutDraft = useWorkoutDraft()

const REST_SECONDS = 60

/* STATE — everything the user has entered is mirrored into
   localStorage.active_session, so a closed tab or a phone call loses nothing. */
const state = ref('training') // 'training', 'resting', 'completed'
const session = ref(null)
const currentIndex = ref(0)
const indexAfterRest = ref(0)
const restTimer = ref(REST_SECONDS)
const weight = ref('')
const reps = ref('')
const history = ref([])
const saving = ref(false)
const saveError = ref(false)
const earnedXP = ref(0)
let timerInterval = null

/* COMPUTED */
const exercises = computed(() => session.value?.exercises || [])
const currentEx = computed(() => exercises.value[currentIndex.value] || null)
const currentSets = computed(() => session.value?.logged[currentIndex.value] || [])
const currentMuscle = computed(() => session.value?.muscles[currentIndex.value] || muscleFor(currentEx.value))
const target = computed(() => targetSets(currentEx.value?.recommended_sets))
const exerciseDone = computed(() => currentSets.value.length >= target.value)
const isLastExercise = computed(() => currentIndex.value === exercises.value.length - 1)
const totalSets = computed(() => Object.values(session.value?.logged || {}).reduce((n, sets) => n + sets.length, 0))
const canLog = computed(() => !!currentMuscle.value && Number.isInteger(reps.value) && reps.value > 0 && !(weight.value < 0))
const progressPercent = computed(() => (currentIndex.value / Math.max(exercises.value.length, 1)) * 100)

// The most recent earlier day this exercise was logged — the number to beat.
const previousSets = computed(() => {
  const ex = currentEx.value
  if (!ex) return []
  const names = [ex.name_uz, ex.name_ru, ex.name_en, ex.name].filter(Boolean).map(n => n.toLowerCase())
  for (const log of history.value) {
    if (log.date === session.value?.date) continue
    const entry = log.exercises.find(e => (e.exercise && e.exercise === ex.id) || names.includes(e.name.toLowerCase()))
    if (entry?.sets.length) return entry.sets
  }
  return []
})
const lastTime = computed(() => previousSets.value.map(s => `${s.weight_kg}kg × ${s.reps}`).join(', '))

/* Prefill with the matching set from last time, else the set just done */
function prefill() {
  const done = currentSets.value
  const from = previousSets.value[done.length] || done[done.length - 1] || previousSets.value.at(-1)
  weight.value = from ? from.weight_kg : ''
  reps.value = from ? from.reps : ''
}
watch([currentIndex, () => currentSets.value.length, previousSets], prefill)

function persist() {
  localStorage.setItem('active_session', JSON.stringify({ ...session.value, currentIndex: currentIndex.value }))
}

/* METHODS */
function chooseMuscle(muscleGroup) {
  session.value.muscles[currentIndex.value] = muscleGroup
  persist()
}

function goTo(index) {
  if (index < 0 || index >= exercises.value.length) return
  currentIndex.value = index
  persist()
}

function logSet() {
  if (!canLog.value) return
  const index = currentIndex.value
  session.value.date ||= todayISO()
  session.value.logged[index] = [...currentSets.value, { weight_kg: Number(weight.value) || 0, reps: reps.value }]
  persist()

  const reachedTarget = currentSets.value.length === target.value
  if (reachedTarget && isLastExercise.value) return // the main button now says "finish"
  startRest(reachedTarget ? index + 1 : index)
}

function removeLastSet() {
  session.value.logged[currentIndex.value] = currentSets.value.slice(0, -1)
  persist()
}

function startRest(next) {
  indexAfterRest.value = next
  state.value = 'resting'
  restTimer.value = REST_SECONDS
  clearInterval(timerInterval)
  timerInterval = setInterval(() => {
    restTimer.value--
    if (restTimer.value <= 0) skipRest()
  }, 1000)
}

function skipRest() {
  clearInterval(timerInterval)
  state.value = 'training'
  goTo(indexAfterRest.value)
}

/* Writes the session into the workout diary, merged with anything already
   logged that day. */
async function saveToDiary(added) {
  const date = session.value.date
  const [existing] = await tracking.fetchWorkoutLogs(date)

  if (existing) {
    const log = await tracking.updateWorkoutLog(existing.id, {
      date,
      notes: existing.notes,
      program_day: existing.program_day,
      exercises: mergeExercises(existing.exercises, added),
    })
    return log.id
  }

  const payload = { date, notes: '', program_day: session.value.programDayId, exercises: added }
  try {
    return (await tracking.createWorkoutLog(payload)).id
  } catch (err) {
    // The program day may have been deleted since the session started
    if (!payload.program_day || err?.response?.status !== 400) throw err
    return (await tracking.createWorkoutLog({ ...payload, program_day: null })).id
  }
}

/* The diary page keeps unsaved entries as a draft that overrides the saved log;
   without this its next save would wipe what was just written. */
function addToDiaryDraft(added, logId) {
  const draft = workoutDraft.readForToday(session.value.date)
  if (draft) workoutDraft.save({ ...draft, editingLogId: logId, exercises: mergeExercises(draft.exercises, added) })
}

async function finishSession() {
  if (saving.value || totalSets.value === 0) return
  saving.value = true
  saveError.value = false
  clearInterval(timerInterval)

  const added = exercises.value.flatMap((ex, index) => {
    const sets = session.value.logged[index] || []
    if (!sets.length) return []
    return [{
      exercise: Number.isInteger(ex.id) ? ex.id : null,
      name: t(ex, 'name'),
      muscle_group: session.value.muscles[index] || muscleFor(ex),
      order: index,
      sets: sets.map((s, i) => ({ set_number: i + 1, ...s })),
    }]
  })

  try {
    addToDiaryDraft(added, await saveToDiary(added))
  } catch (err) {
    console.error('Mashg\'ulotni saqlashda xatolik:', err)
    saveError.value = true // active_session stays, so nothing is lost
    saving.value = false
    return
  }

  localStorage.removeItem('active_session')
  state.value = 'completed'
  saving.value = false

  // XP: har bir bajarilgan mashq = 10 XP (server kunlik limitni qo'llaydi)
  try {
    const res = await $fetch(`${config.public.apiBase}/api/auth/add-xp/`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.value}` },
      body: { xp: Math.min(added.length * 10, 300) },
    })
    earnedXP.value = res.xp_added
    if (user.value) {
      user.value.xp = res.xp
      user.value.level = res.level
      user.value.workouts_done = res.workouts_done
      user.value.active_days = res.active_days
      user.value.current_week_workouts = res.current_week_workouts
    }
  } catch (e) {
    console.error('XP qo\'shishda xatolik:', e)
  }
}

/* LIFECYCLE */
onMounted(async () => {
  let data = null
  try {
    data = JSON.parse(localStorage.getItem('active_session') || 'null')
  } catch {
    data = null
  }
  if (!data?.exercises?.length) {
    localStorage.removeItem('active_session')
    router.push('/programs')
    return
  }
  session.value = { ...data, logged: data.logged || {}, muscles: data.muscles || {}, date: data.date || null }
  currentIndex.value = Math.min(data.currentIndex || 0, data.exercises.length - 1)
  prefill()

  try {
    history.value = await tracking.fetchWorkoutLogs()
  } catch {
    history.value = [] // "last time" is a convenience, not a requirement
  }
})

onUnmounted(() => {
  clearInterval(timerInterval)
})
</script>

<style scoped>
@import "~/assets/css/training.css";

.xp-earned-card {
  background: rgba(0, 207, 255, 0.1);
  border: 1px solid rgba(0, 207, 255, 0.3);
  padding: 15px;
  border-radius: 16px;
  box-shadow: 0 0 20px rgba(0, 207, 255, 0.2);
}

.xp-plus {
  font-family: 'Gropled', sans-serif;
  color: #00CFFF;
  font-size: 24px;
  text-shadow: 0 0 10px rgba(0, 207, 255, 0.5);
}

.set-logger {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.last-time {
  color: #888;
  font-size: 13px;
  margin: 0;
}

.done-sets,
.muscle-ask {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 8px;
}

.muscle-ask p {
  width: 100%;
  margin: 0;
}

.chip {
  background: #2b2b2b;
  border: 1px solid #3a3a3a;
  color: white;
  border-radius: 14px;
  padding: 6px 12px;
  font-size: 13px;
}

.chip.done {
  border-color: rgba(0, 207, 255, 0.5);
}

.set-inputs {
  display: flex;
  gap: 12px;
  width: 100%;
}

.set-inputs label {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: #888;
}

.set-inputs input {
  width: 100%;
  margin-top: 4px;
  background: #1c1c1c;
  border: 1px solid #333;
  border-radius: 14px;
  color: white;
  font-size: 22px;
  font-weight: 700;
  text-align: center;
  padding: 10px;
}

.link-btn {
  background: none;
  border: none;
  color: #00CFFF;
  font-size: 14px;
  padding: 6px;
}

.link-btn:disabled,
.btn-main:disabled {
  opacity: 0.45;
}

.save-error {
  color: #ff4757;
  font-size: 13px;
  margin: 0;
}
</style>
