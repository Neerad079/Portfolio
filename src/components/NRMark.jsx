/**
 * NR monogram. Grid is 66 x 50. N's right stem doubles as R's spine.
 * Pieces are separate paths (in draw order) so the loader can reveal them stroke by stroke.
 * `visible` = how many pieces to show (design storyboard). Defaults to all.
 */
export const NR_PATHS = [
  { id: 'n-left', d: 'M0 0h10v50H0z' },
  { id: 'n-diag', d: 'M10 0h10l10 50H20z' },
  { id: 'spine', d: 'M30 0h10v50H30z' },
  { id: 'bowl', d: 'M40 0h22v28H40z M40 9v10h12V9z', evenOdd: true },
  { id: 'leg', d: 'M44 28h10l12 22H56z' },
];

/** The whole mark as one outline (fill with evenodd), for drawing it without seams. */
export const NR_OUTLINE = 'M0 50V0h20l10 50V0h32v28h-8l12 22H56L44 28h-4v22H20L10 0v50z M40 9v10h12V9z';

export default function NRMark({ size = 28, color = 'currentColor', visible = NR_PATHS.length, className = '', title }) {
  return (
    <svg
      className={className}
      width={size * (66 / 50)}
      height={size}
      viewBox="0 0 66 50"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {NR_PATHS.slice(0, visible).map((p) => (
        <path key={p.id} d={p.d} fill={color} fillRule={p.evenOdd ? 'evenodd' : undefined} />
      ))}
    </svg>
  );
}
