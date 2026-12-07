/** Pure helpers for the session player (pages/training.vue). */

export interface LoggedSet {
  weight_kg: number
  reps: number
}

export interface LoggedExercise {
  exercise: number | null
  name: string
  muscle_group: string
  order: number
  sets: (LoggedSet & { set_number: number })[]
}

const CATEGORY_TO_MUSCLE: Record<string, string> = {
  chest: 'chest',
  back: 'back',
  shoulders: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  legs: 'legs',
  calves: 'legs',
  abs: 'abs',
  glutes: 'glutes',
}

/** The diary requires a muscle group. A user's own choice wins over the
 *  catalog category; '' means the player has to ask. */
export function muscleFor(exercise: { muscle_group?: string, category_slug?: string } | null | undefined): string {
  return exercise?.muscle_group || CATEGORY_TO_MUSCLE[exercise?.category_slug || ''] || ''
}

/** "3-4 sets, 8-12 reps" → 3 */
export function targetSets(recommended: string | null | undefined): number {
  const first = Number.parseInt(recommended || '', 10)
  return first >= 1 && first <= 10 ? first : 3
}

/** Adds a finished session to what the day's diary entry already holds,
 *  appending sets to an exercise that is already there. Inputs are not mutated. */
export function mergeExercises(existing: LoggedExercise[], added: LoggedExercise[]): LoggedExercise[] {
  const merged = existing.map(ex => ({ ...ex, sets: ex.sets.map(s => ({ ...s })) }))
  for (const next of added) {
    const same = merged.find(ex =>
      ex.name.trim().toLowerCase() === next.name.trim().toLowerCase() && ex.muscle_group === next.muscle_group)
    if (same) same.sets.push(...next.sets.map(s => ({ ...s })))
    else merged.push({ ...next, sets: next.sets.map(s => ({ ...s })) })
  }
  return merged.map((ex, order) => ({
    ...ex,
    order,
    sets: ex.sets.map((s, i) => ({ ...s, set_number: i + 1 })),
  }))
}
