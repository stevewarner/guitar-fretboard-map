import type { DbChordShape } from '@/modules/chordv2/db/queries';

// Whether a shape can be shown for a root on /chord/[quality]:
//   - fixed: only at its own root_pc.
//   - moveable WITH open_chords entries of its own: a root-restricted alternate
//     fingering (an open-position voicing that only makes sense open) — valid
//     ONLY at those open roots.
//   - moveable with NO open_chords entries: valid everywhere EXCEPT roots a
//     sibling (same quality + string + finger) has claimed via its own
//     open_chords entry, so the two don't both appear at the same position.
//     Only a MOVEABLE sibling's claim counts: a fixed shape only ever applies
//     at its own root anyway, matching the `WHERE cs.moveable = true` sibling
//     CTE in getShapesAtPosition/getCanonicalShapePerQuality.
// `shapes` is every shape the siblings could come from (any mix of qualities).
export function isShapeValidAtRoot(
  shape: DbChordShape,
  rootPc: number,
  shapes: DbChordShape[],
  openRootsByShapeId: Map<number, number[]>,
): boolean {
  if (!shape.moveable)
    return shape.root_pc === null || shape.root_pc === rootPc;
  const ownOpenRoots = openRootsByShapeId.get(shape.id);
  if (ownOpenRoots && ownOpenRoots.length > 0)
    return ownOpenRoots.includes(rootPc);
  return !shapes.some(
    (sib) =>
      sib.moveable &&
      sib.quality_id === shape.quality_id &&
      sib.root_string === shape.root_string &&
      sib.root_finger === shape.root_finger &&
      (openRootsByShapeId.get(sib.id) ?? []).includes(rootPc),
  );
}

// The root-position shape /chord/[quality]?string=&position= shows: the fixed
// shape for this exact root first, else the moveable one valid here. Anything
// that links to a chord page by string+position (e.g. a scale page's chord
// cards) should preview this same shape, so the link lands on what it showed.
export function shapeAtPosition(
  shapes: DbChordShape[],
  rootString: number,
  rootFinger: number,
  rootPc: number,
  isValid: (shape: DbChordShape) => boolean,
): DbChordShape | null {
  const here = shapes.filter(
    (s) => s.root_string === rootString && s.root_finger === rootFinger,
  );
  return (
    here.find((s) => !s.moveable && s.root_pc === rootPc) ??
    here.find((s) => s.moveable && isValid(s)) ??
    null
  );
}
