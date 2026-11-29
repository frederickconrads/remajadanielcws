/** Chord parsing and transposition for inline-chord lyrics: "[G]Kau setia di [D]sepanjang hari". */

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_SCALE = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const FLAT_TO_SHARP: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' }
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm'])
const CHORD_TOKEN_RE = /^([A-G][#b]?)(.*)$/
const CHORD_PART_RE = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|[0-9])*$/

/** Keys conventionally written with flats (F, Bb, Dm…). */
export function prefersFlat(key: string): boolean {
  return FLAT_KEYS.has(key) || key.includes('b')
}

function transposeNote(note: string, semitones: number, preferFlat: boolean): string {
  const i = SHARP.indexOf(FLAT_TO_SHARP[note] ?? note)
  if (i < 0) return note
  const scale = preferFlat ? FLAT_SCALE : SHARP
  return scale[(((i + semitones) % 12) + 12) % 12]
}

/**
 * Transposes a chord symbol (incl. slash chords like "G/B") by `semitones`.
 * Anything that doesn't look like a chord (e.g. "[Reff]") is returned unchanged.
 */
export function transposeChord(chord: string, semitones: number, preferFlat = false): string {
  const parts = chord.split('/')
  if (!parts.every((p) => CHORD_PART_RE.test(p.trim()))) return chord
  return parts
    .map((p) => {
      const m = p.trim().match(CHORD_TOKEN_RE)
      return m ? `${transposeNote(m[1], semitones, preferFlat)}${m[2]}` : p
    })
    .join('/')
}

/** Splits one lyric line into (chord, text) pairs; a chord with no text after it gets an empty text. */
export function parseChordLine(line: string): { chord: string; text: string }[] {
  const out: { chord: string; text: string }[] = []
  let chord = ''
  for (const seg of line.split(/(\[[^\]]+\])/).filter(Boolean)) {
    if (seg.startsWith('[') && seg.endsWith(']')) {
      if (chord) out.push({ chord, text: '' })
      chord = seg.slice(1, -1)
    } else {
      out.push({ chord, text: seg })
      chord = ''
    }
  }
  if (chord) out.push({ chord, text: '' })
  return out
}
