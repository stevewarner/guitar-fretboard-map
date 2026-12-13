import { ShapeOptionCard } from '@/modules/chordv2/ShapeOptionCard';
import { transposeShape } from '@/modules/chordv2/utils/transposeShape';
import { chordNoteNames } from '@/modules/chordv2/utils/chordRootName';
import { fingerLabel } from '@/app/utils/musicUtils';
import type { ScalePosition } from '@/modules/scale/utils/scaleUtils';
import type { FlatTabValue } from '@/types';
import type {
  DbChordQuality,
  DbChordShape,
} from '@/modules/chordv2/db/queries';

interface Props {
  symbol: string;
  // Caller already has all of these (resolving `?inversion=` needs the same
  // data) — passed down rather than re-fetched here, which used to make
  // every /chord/[quality] render issue 3 duplicate DB round-trips.
  quality: DbChordQuality;
  fixedShapes: DbChordShape[];
  moveableShapes: DbChordShape[];
  rootNote: string;
  rootPc: number;
  // The root-position shape's position, for the Root position card's link.
  position: ScalePosition;
  // The inversion on screen, or null for root position.
  currentShapeId: number | null;
  // The root-position shape on this string, transposed: the row's first card.
  rootPosition: {
    tab: FlatTabValue[];
    startFret: number;
    numFrets: number;
  } | null;
}

const ORDINAL: Record<number, string> = { 1: '1st', 2: '2nd', 3: '3rd' };

// One "Inversions" row: every inversion with its bass on the current string,
// from both pools the app tracks separately — fixed (open-position) slash
// chords like C/G for this root, and moveable ones (e.g. maj7's drop-2
// cycle) — led by the root position, with the one on screen marked. Each
// card links by its own bass string and finger, the same lists the page
// resolves `?inversion=N` against, so a card never links to a shape other
// than the one it previews.
export function Inversions({
  symbol,
  quality,
  fixedShapes,
  moveableShapes,
  rootNote,
  rootPc,
  position,
  currentShapeId,
  rootPosition,
}: Props) {
  const base = `/chord/${encodeURIComponent(symbol)}?root=${encodeURIComponent(rootNote)}&string=${position.rootString}&position=${position.rootFinger}`;
  const chordName = `${rootNote}${symbol}`;
  const noteNames = chordNoteNames(
    rootNote,
    quality.intervals,
    quality.interval_overrides,
  );

  const inversionShapes = [...fixedShapes, ...moveableShapes]
    .filter((shape) => shape.inversion > 0)
    .sort(
      (a, b) =>
        a.inversion - b.inversion ||
        (a.bass_finger ?? 0) - (b.bass_finger ?? 0),
    );

  const buildCard = (shape: DbChordShape) => {
    const bassSemitone = quality.intervals[shape.inversion] % 12;
    const bassPc = (rootPc + bassSemitone) % 12;
    const anchorString = shape.bass_string ?? shape.root_string;
    const anchorFinger = shape.bass_finger ?? shape.root_finger ?? 0;
    const transposed = transposeShape(
      shape.tab_relative,
      anchorString,
      anchorFinger,
      bassPc,
    );
    if (!transposed) return null;

    const ordinal = `${ORDINAL[shape.inversion] ?? `${shape.inversion}th`} inversion`;
    const sharesInversion =
      inversionShapes.filter((other) => other.inversion === shape.inversion)
        .length > 1;

    return (
      <ShapeOptionCard
        key={shape.id}
        href={`/chord/${encodeURIComponent(symbol)}?root=${encodeURIComponent(rootNote)}&string=${anchorString}&position=${anchorFinger}&inversion=${shape.inversion}`}
        label={`${chordName}/${noteNames[shape.inversion]}`}
        sublabel={
          sharesInversion
            ? `${ordinal}, ${fingerLabel(anchorFinger, anchorString, bassPc)}`
            : ordinal
        }
        tab={transposed.tab}
        startFret={transposed.startFret}
        numFrets={transposed.numFrets}
        current={shape.id === currentShapeId}
      />
    );
  };

  const inversionCards = inversionShapes.flatMap((shape) => {
    const card = buildCard(shape);
    return card ? [card] : [];
  });

  if (inversionCards.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">Inversions</h3>
      <div className="flex flex-nowrap gap-2 overflow-x-auto p-0.5 pb-1.5">
        {rootPosition && (
          <ShapeOptionCard
            href={base}
            label={chordName}
            sublabel="Root position"
            tab={rootPosition.tab}
            startFret={rootPosition.startFret}
            numFrets={rootPosition.numFrets}
            current={currentShapeId === null}
          />
        )}
        {inversionCards}
      </div>
    </div>
  );
}
