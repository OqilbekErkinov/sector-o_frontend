import { describe, it, expect } from 'vitest'
import { mergeExercises, muscleFor, targetSets } from './workoutSession'
import { safeRedirect } from './redirect'

const bench = (reps: number) => ({
  exercise: 1, name: 'Bench Press', muscle_group: 'chest', order: 0,
  sets: [{ set_number: 1, weight_kg: 40, reps }],
})

describe('mergeExercises', () => {
  it('appends sets to an exercise already in the diary and renumbers them', () => {
    const existing = [bench(10)]
    const merged = mergeExercises(existing, [bench(8)])

    expect(merged).toHaveLength(1)
    expect(merged[0]!.sets.map(s => [s.set_number, s.reps])).toEqual([[1, 10], [2, 8]])
    expect(existing[0]!.sets).toHaveLength(1)
  })

  it('keeps different exercises apart', () => {
    const squat = { ...bench(5), name: 'Squat', muscle_group: 'legs' }
    expect(mergeExercises([bench(10)], [squat]).map(e => [e.name, e.order])).toEqual([['Bench Press', 0], ['Squat', 1]])
  })
})

describe('muscleFor / targetSets', () => {
  it('prefers the chosen group, then the category', () => {
    expect(muscleFor({ muscle_group: 'glutes', category_slug: 'legs' })).toBe('glutes')
    expect(muscleFor({ category_slug: 'calves' })).toBe('legs')
    expect(muscleFor({})).toBe('')
  })

  it('reads the lower bound of the recommendation', () => {
    expect(targetSets('3-5 sets, 3-6 reps')).toBe(3)
    expect(targetSets('4 sets')).toBe(4)
    expect(targetSets('')).toBe(3)
  })
})

describe('safeRedirect', () => {
  it('allows only paths on this site', () => {
    expect(safeRedirect('/tracking?tab=1')).toBe('/tracking?tab=1')
    for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', undefined, ['/a']]) {
      expect(safeRedirect(bad)).toBe('/')
    }
  })
})
