import { describe, expect, it } from 'vitest'
import { parseChordLine, prefersFlat, transposeChord } from '@/lib/chords'

describe('transposeChord', () => {
  it('transposes up and down, wrapping around the octave', () => {
    expect(transposeChord('G', 2)).toBe('A')
    expect(transposeChord('B', 1)).toBe('C')
    expect(transposeChord('C', -1)).toBe('B')
    expect(transposeChord('C', -13)).toBe('B')
  })
  it('keeps chord qualities and handles slash chords', () => {
    expect(transposeChord('F#m7', 2)).toBe('G#m7')
    expect(transposeChord('Csus4', 5)).toBe('Fsus4')
    expect(transposeChord('G/B', 2)).toBe('A/C#')
  })
  it('spells with flats when asked', () => {
    expect(transposeChord('C', 1, true)).toBe('Db')
    expect(transposeChord('Bb', 2, true)).toBe('C')
    expect(transposeChord('Eb', 0)).toBe('D#')
  })
  it('leaves non-chord labels alone', () => {
    expect(transposeChord('Reff', 3)).toBe('Reff')
    expect(transposeChord('Intro', 1)).toBe('Intro')
  })
})

describe('prefersFlat', () => {
  it('recognises flat keys', () => {
    expect(prefersFlat('F')).toBe(true)
    expect(prefersFlat('Bb')).toBe(true)
    expect(prefersFlat('Dm')).toBe(true)
    expect(prefersFlat('G')).toBe(false)
  })
})

describe('parseChordLine', () => {
  it('pairs chords with the following lyric text', () => {
    expect(parseChordLine('[G]Kau setia di [D]sepanjang hari')).toEqual([
      { chord: 'G', text: 'Kau setia di ' },
      { chord: 'D', text: 'sepanjang hari' },
    ])
  })
  it('keeps leading text without a chord and trailing/consecutive chords', () => {
    expect(parseChordLine('Haleluya [C][G]')).toEqual([
      { chord: '', text: 'Haleluya ' },
      { chord: 'C', text: '' },
      { chord: 'G', text: '' },
    ])
  })
})
