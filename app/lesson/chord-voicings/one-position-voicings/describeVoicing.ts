import { parseNote } from '@/app/utils/noteSpelling';
import type { DiatonicChord } from '@/modules/scale/utils/scaleUtils';
import type { DegreeVoicing } from './OnePositionVoicingsExplorer';

// Bass pc and label share the same "which chord tone is in the bass" math as
// VoicingInversionsExplorer: root position (inversion 0) always resolves to
// the chord's own root, no branching needed. The bass note is always in the
// key, so its name comes from the chord built on it (Cm7/Eb, not Cm7/D#).
export function describeVoicing(
  chord: DiatonicChord,
  voicing: DegreeVoicing,
  keyChords: DiatonicChord[],
  qualityIntervals: Record<string, number[]>,
) {
  const chordRootPc = parseNote(chord.rootNote).pc;
  const intervals = qualityIntervals[voicing.quality] ?? [0];
  const bassPc = (chordRootPc + (intervals[voicing.inversion] ?? 0)) % 12;
  const bassNote = keyChords.find(
    (c) => parseNote(c.rootNote).pc === bassPc,
  )?.rootNote;
  const name = voicing.inversion > 0 ? `${chord.name}/${bassNote}` : chord.name;
  return { chordRootPc, bassPc, label: `${chord.romanNumeral} – ${name}` };
}
