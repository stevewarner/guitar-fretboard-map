import { Link } from '@/components/Link';
import { Fretboard, Pattern } from '@/components/FretboardChart';
import {
  DiatonicChord,
  ROOT_STRINGS,
  deriveScaleRender,
  getDiatonicExtendedChords,
  getDiatonicSixthChords,
  getDiatonicSusChords,
  type ScalePosition,
} from '@/modules/scale/utils/scaleUtils';
import {
  transposeShape,
  type TransposedShape,
} from '@/modules/chordv2/utils/transposeShape';
import {
  isShapeValidAtRoot,
  shapeAtPosition,
} from '@/modules/chordv2/utils/shapeAtPosition';
import { parseNote } from '@/app/utils/noteSpelling';
import {
  getShapesBySymbols,
  getAllQualities,
  getOpenRootsByShapeId,
  type DbChordShape,
} from '@/modules/chordv2/db/queries';

// scaleUtils' diatonic-chord classifier produces quality strings independently
// of chord_qualities, so any symbol it invents that isn't the DB's canonical
// spelling needs a remap here — otherwise the generated /chord link 404s.
// maj7#5 -> augmaj7 and 7#5 -> aug7 were consolidated as enharmonic duplicates
// (see TODO.md's Chords v2 cleanup); the DB kept the symbols with real shape data.
const QUALITY_SYMBOL_MAP: Record<string, string> = {
  dim7: 'dim',
  'maj7#5': 'augmaj7',
  '7#5': 'aug7',
};

// The voicing to prefer, by [qualitySymbol][rootString], when it fits the
// scale position as well as the alternatives: maj7, m7 and m7b5 on string 6
// use the 2nd-finger shape (e.g. A maj7 as 5-x-6-6-5-x rather than
// 5-7-6-6-x-x).
const PREFERRED_FINGER: Partial<
  Record<string, Partial<Record<number, number>>>
> = {
  maj7: { 6: 2 },
  m7: { 6: 2 },
  m7b5: { 6: 2 },
};

type FretRange = { low: number; high: number };

// How far a chord shape sits from the scale position on screen: the frets its
// fretted notes fall outside the position's range, summed. 0 means it's
// playable without moving the hand. Open strings ring wherever the hand is,
// so they don't count.
function distanceFromRange(
  tab: TransposedShape['tab'],
  { low, high }: FretRange,
): number {
  return tab.reduce<number>((sum, fret) => {
    if (typeof fret !== 'number' || fret === 0) return sum;
    return sum + (fret < low ? low - fret : fret > high ? fret - high : 0);
  }, 0);
}

// The chord's shape closest to the scale position, from every string/position
// the chord page offers at this root, each resolved the way that page resolves
// it so the card links to exactly the shape it previews. Ties go to the shape
// that plays its root inside the range, then PREFERRED_FINGER's voicing, then
// string 6 before 5 before 4, then the lower finger.
function closestShape(
  symbol: string,
  shapes: DbChordShape[],
  chordRootPc: number,
  range: FretRange,
  openRootsByShapeId: Map<number, number[]>,
): { shape: DbChordShape; transposed: TransposedShape } | null {
  const positions = [
    ...new Set(
      shapes
        .filter((s) => s.root_finger !== null)
        .map((s) => `${s.root_string}-${s.root_finger}`),
    ),
  ]
    .map((key) => key.split('-').map(Number) as [number, number])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1]);

  let best: {
    shape: DbChordShape;
    transposed: TransposedShape;
    score: number[];
  } | null = null;
  for (const [rootString, rootFinger] of positions) {
    const shape = shapeAtPosition(
      shapes,
      rootString,
      rootFinger,
      chordRootPc,
      (s) => isShapeValidAtRoot(s, chordRootPc, shapes, openRootsByShapeId),
    );
    if (!shape) continue;
    const transposed = transposeShape(
      shape.tab_relative,
      rootString,
      rootFinger,
      chordRootPc,
    );
    if (!transposed) continue;
    // A shape whose root string is muted (a rootless voicing filed under that
    // string) loses this tie the same as one whose root sits outside the range.
    const rootFret = transposed.tab[6 - rootString];
    const rootNotInRange =
      typeof rootFret !== 'number' ||
      rootFret < range.low ||
      rootFret > range.high
        ? 1
        : 0;
    const preferred =
      PREFERRED_FINGER[symbol]?.[rootString] === rootFinger ? 0 : 1;
    const score = [
      distanceFromRange(transposed.tab, range),
      rootNotInRange,
      preferred,
    ];
    // Lowest score wins, compared element by element; equal scores keep the
    // earlier position, so the string/finger order above breaks the last tie.
    const beats = (a: number[], b: number[]) => {
      const i = a.findIndex((v, n) => v !== b[n]);
      return i !== -1 && a[i] < b[i];
    };
    if (!best || beats(score, best.score)) {
      best = { shape, transposed, score };
    }
  }
  return best && { shape: best.shape, transposed: best.transposed };
}

interface ChordWithShape {
  chord: DiatonicChord;
  shape: DbChordShape;
  transposed: TransposedShape;
}

function ChordCard({ chord, shape, transposed }: ChordWithShape) {
  const symbol = QUALITY_SYMBOL_MAP[chord.quality] ?? chord.quality;

  return (
    <Link
      href={`/chord/${encodeURIComponent(symbol)}?root=${encodeURIComponent(chord.rootNote)}&string=${shape.root_string}&position=${shape.root_finger ?? 1}`}
      className="flex flex-col items-center gap-1 rounded-xl bg-surface-raised p-3 hover:bg-surface-sunken"
    >
      <span className="font-mono text-xs text-fg-secondary">
        {chord.romanNumeral}
        {chord.quality}
      </span>
      <span className="text-sm font-semibold">{chord.name}</span>
      <Fretboard
        numFrets={transposed.numFrets}
        startFret={transposed.startFret}
        height={110}
        width={110}
        title={`${chord.name} chord diagram`}
        aria-hidden="true"
      >
        <Pattern
          tab={transposed.tab}
          startFret={transposed.startFret}
          fillColor="#000"
        />
      </Fretboard>
      <span className="font-mono text-xs text-fg-secondary">
        {chord.scaleDegrees.join(' ')}
      </span>
      <span className="font-mono text-xs text-fg-secondary">
        {chord.chordIntervals.join(' ')}
      </span>
    </Link>
  );
}

// Groups chords into one column per scale degree (1-7) so that, when a
// degree has more than one chord (e.g. an extended-chords row with both a
// 9th and an 11th voicing for the same degree), they stack within that
// degree's column instead of sliding into whichever column the flat list
// order happens to land on — keeping every section's columns aligned by
// scale degree, triads/sevenths included (which just get one card per
// column).
function groupByDegree(chords: ChordWithShape[]): ChordWithShape[][] {
  const columns: ChordWithShape[][] = Array.from({ length: 7 }, () => []);
  for (const entry of chords) columns[entry.chord.degree - 1].push(entry);
  return columns;
}

function ChordGrid({ chords }: { chords: ChordWithShape[] }) {
  const columns = groupByDegree(chords);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {columns.map((columnChords, i) => (
        <div key={i} className="flex flex-col gap-3">
          {columnChords.map((entry) => (
            <ChordCard key={entry.chord.name} {...entry} />
          ))}
        </div>
      ))}
    </div>
  );
}

interface ModeChordsProps {
  triads: DiatonicChord[];
  sevenths: DiatonicChord[];
  rootPc: number;
  modeIntervals: number[];
  tonicNote: string;
  // The scale position selected on the page: each chord's shape is the one
  // closest to it, so the chords can be played in the same spot as the scale.
  position: ScalePosition;
}

export async function ModeChords({
  triads,
  sevenths,
  rootPc,
  modeIntervals,
  tonicNote,
  position,
}: ModeChordsProps) {
  // The fret range the scale diagram above shows for this position.
  const render = deriveScaleRender(modeIntervals, rootPc, position);
  const positionFrets = [...render.scaleTab.flat(), ...render.rootTab.flat()];
  const range: FretRange = {
    low: Math.min(...positionFrets),
    high: Math.max(...positionFrets),
  };

  const qualities = await getAllQualities();
  // Sus chords (the 3rd replaced by the 2nd/4th degree, including 7sus4
  // which keeps the b7) are a different category from the stacked-thirds
  // extensions below - they're not built by extending a 7th chord with
  // 9/11/13, so they all get their own section. Ordered simplest to most
  // complex within each degree's column (6 -> 9/11/13 stacked extensions)
  // in the Extended Chords section below - groupByDegree preserves this
  // relative order when it buckets chords by degree.
  const sus = getDiatonicSusChords(modeIntervals, tonicNote, qualities) ?? [];
  const extended = [
    ...(getDiatonicSixthChords(modeIntervals, tonicNote, qualities) ?? []),
    ...(getDiatonicExtendedChords(modeIntervals, tonicNote, qualities) ?? []),
  ];

  const allChords = [...triads, ...sevenths, ...sus, ...extended];
  const symbols = Array.from(
    new Set(allChords.map((c) => QUALITY_SYMBOL_MAP[c.quality] ?? c.quality)),
  );
  const shapes = await getShapesBySymbols(symbols, ROOT_STRINGS);
  const openRootsByShapeId = await getOpenRootsByShapeId(
    shapes.map((s) => s.id),
  );

  // Only show chords with an actual playable shape - a quality with no
  // shape data at all (or none valid at this root) would otherwise render
  // as a card with no diagram, name and degrees only. Resolving the shape
  // here (once) also means ChordCard never has to look it up again.
  const withShape = (chords: DiatonicChord[]): ChordWithShape[] =>
    chords.flatMap((chord) => {
      const symbol = QUALITY_SYMBOL_MAP[chord.quality] ?? chord.quality;
      const found = closestShape(
        symbol,
        shapes.filter((s) => s.quality_symbol === symbol),
        parseNote(chord.rootNote).pc,
        range,
        openRootsByShapeId,
      );
      return found ? [{ chord, ...found }] : [];
    });
  const triadsWithShape = withShape(triads);
  const seventhsWithShape = withShape(sevenths);
  const susWithShape = withShape(sus);
  const extendedWithShape = withShape(extended);

  return (
    <div>
      <h3 className="mb-3 text-sm font-medium">Triads</h3>
      <ChordGrid chords={triadsWithShape} />
      <h3 className="mb-3 mt-8 text-sm font-medium">7th Chords</h3>
      <ChordGrid chords={seventhsWithShape} />
      {susWithShape.length > 0 && (
        <>
          <h3 className="mb-3 mt-8 text-sm font-medium">Suspended Chords</h3>
          <ChordGrid chords={susWithShape} />
        </>
      )}
      {extendedWithShape.length > 0 && (
        <>
          <h3 className="mb-3 mt-8 text-sm font-medium">Extended Chords</h3>
          <ChordGrid chords={extendedWithShape} />
        </>
      )}
    </div>
  );
}
