import { describe, it, expect } from 'vitest'
import { exercisePath, languageUrl, snippet } from './seo'

describe('seo helpers', () => {
  it('uses the slug, falling back to the id', () => {
    expect(exercisePath({ id: 4, slug: 'cable-crunch' })).toBe('/exercises/cable-crunch')
    expect(exercisePath({ id: 4, slug: null })).toBe('/exercises/4')
  })

  it('keeps Uzbek at the plain URL and marks the other languages', () => {
    expect(languageUrl('https://sector-o.uz/', '/', 'uz')).toBe('https://sector-o.uz/')
    expect(languageUrl('https://sector-o.uz', '/muscles/chest', 'ru')).toBe('https://sector-o.uz/muscles/chest?lang=ru')
  })

  it('cuts long text at a word and collapses newlines', () => {
    expect(snippet('one\n two')).toBe('one two')
    expect(snippet('alpha beta gamma delta', 12)).toBe('alpha beta…')
    expect(snippet(undefined)).toBe('')
  })
})
