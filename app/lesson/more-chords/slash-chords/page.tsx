import { Link } from '@/components/Link';
import { LessonHeader } from '@/modules/lesson/LessonHeader';
import { buildLessonMetadata } from '@/modules/lesson/buildLessonMetadata';
import { Definition } from '@/components/Definition';
import { ChordCard } from '@/components/FretboardChart';
import { NOTE_TO_PC } from '@/app/utils/constants';
import { chordNoteNames } from '@/modules/chordv2/utils/chordRootName';
import {
  getAllSlashChordShapes,
  getAllQualities,
} from '@/modules/chordv2/db/queries';

export const metadata = buildLessonMetadata('more-chords', 'slash-chords');

interface SlashChord {
  symbol: string;
  root: string;
  inversion: number;
}

// Open-position slash chords from the fixed (moveable = false) inversion
// rows, grouped by which chord tone is in the bass. Each must exist in
// chord_shapes, or its card silently drops out.
const GROUPS: { heading: string; chords: SlashChord[] }[] = [
  {
    heading: '3rd in the bass',
    chords: [
      { symbol: 'maj', root: 'C', inversion: 1 },
      { symbol: 'maj', root: 'D', inversion: 1 },
      { symbol: 'maj', root: 'G', inversion: 1 },
      { symbol: 'maj', root: 'F', inversion: 1 },
    ],
  },
  {
    heading: '5th in the bass',
    chords: [
      { symbol: 'maj', root: 'C', inversion: 2 },
      { symbol: 'maj', root: 'E', inversion: 2 },
      { symbol: 'm', root: 'E', inversion: 2 },
    ],
  },
  {
    heading: '7th in the bass',
    chords: [{ symbol: 'maj7', root: 'C', inversion: 3 }],
  },
];

export default async function SlashChordsLesson() {
  const [shapes, qualities] = await Promise.all([
    getAllSlashChordShapes(),
    getAllQualities(),
  ]);

  const renderCard = ({ symbol, root, inversion }: SlashChord) => {
    const rootPc = NOTE_TO_PC[root];
    const quality = qualities.find((q) => q.symbol === symbol);
    const shape = shapes.find(
      (s) =>
        s.quality_symbol === symbol &&
        s.root_pc === rootPc &&
        s.inversion === inversion,
    );
    if (!quality || !shape?.bass_string) return null;
    const bassPc = (rootPc + quality.intervals[inversion]) % 12;
    const bassNote = chordNoteNames(
      root,
      quality.intervals,
      quality.interval_overrides,
    )[inversion];
    const chordName = `${root}${symbol === 'maj' ? '' : symbol}`;
    return (
      <ChordCard
        key={`${symbol}-${root}-${inversion}`}
        quality={symbol}
        rootNote={root}
        rootPc={bassPc}
        rootString={shape.bass_string}
        rootFinger={shape.bass_finger ?? 0}
        tab={shape.tab_relative as (number | 'x')[]}
        label={`${chordName}/${bassNote}`}
        showIntervals
        labelRootPc={rootPc}
        inversion={inversion}
      />
    );
  };

  return (
    <>
      <LessonHeader partSlug="more-chords" lessonSlug="slash-chords" />

      <h2>What is a slash chord?</h2>
      <Definition term="Slash chord">
        A chord with its bass note changed from the root to another note,
        written as chord/bass note. The bass note is the lowest note played.
      </Definition>
      <p>
        C/G is read &ldquo;C over G&rdquo;: a C major chord with G in the bass.
      </p>

      <h2>Inversions and other slash chords</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          A C major triad is C, E, and G: intervals 1, 3, and 5. In a plain C
          chord, the root, C, is the lowest note
        </li>
        <li>
          Every <strong>inversion</strong> can be written as a slash chord. An
          inversion puts another tone of the same chord in the bass, so the
          notes stay the same and only the lowest one changes
        </li>
        <li>C/E puts the 3rd in the bass. That&apos;s the 1st inversion</li>
        <li>C/G puts the 5th in the bass. That&apos;s the 2nd inversion</li>
        <li>
          A 7th chord has a 4th note, so it has a 3rd inversion too. Cmaj7/B
          puts the 7th in the bass
        </li>
        <li>
          Not every slash chord is an inversion. The bass note can be any note,
          including one the chord doesn&apos;t contain. F/G puts a G under an F
          major triad (F, A, C). Against F, G is the 9th, so F/G adds a new note
          rather than rearranging the chord
        </li>
      </ul>

      <h2>Common slash chords</h2>
      <p>
        The most common open-position slash chords are inversions. Every note
        below is labeled by its interval above the chord&apos;s root, so the
        bass note reads 3, 5, or 7 instead of 1.
      </p>
      {GROUPS.map((group) => (
        <div key={group.heading} className="mt-6">
          <h3 className="mb-2 text-sm text-fg-secondary">{group.heading}</h3>
          <div className="flex flex-wrap gap-6">
            {group.chords.map(renderCard)}
          </div>
        </div>
      ))}

      <h2>Why use them</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          A slash chord moves the bass line without changing the chord above it.
          G, D/F#, Em walks the bass down G, F#, E one step at a time, where G,
          D, Em would jump from G up to D and back down to E
        </li>
      </ul>

      <h2>Notes</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Reading the bass note as an interval makes a slash chord work in every
          key. D/F# and G/B are the same chord with its 3rd in the bass, in 2
          different keys
        </li>
        <li>
          The <Link href="/chord?mode=slash">slash chords</Link> page lists
          every open slash chord shape on the site
        </li>
        <li>
          Voicing Inversions, in Chord Voicings, takes one 4-note voicing
          through all 4 inversions on the same 4 strings
        </li>
      </ul>
    </>
  );
}
