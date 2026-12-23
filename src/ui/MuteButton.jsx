// A pixel speaker for the panel headers: sound waves when on, a cross when muted.
// Its name never changes; aria-pressed says whether sound is muted.
const CONE = [[0, 3, 2, 2], [2, 2, 1, 4], [3, 1, 1, 6]]
const WAVES = [[5, 3, 1, 2], [7, 2, 1, 1], [8, 3, 1, 2], [7, 5, 1, 1]]
const CROSS = [[5, 2, 1, 1], [7, 2, 1, 1], [6, 3, 1, 1], [5, 4, 1, 1], [7, 4, 1, 1]]

export default function MuteButton({ muted, onToggle }) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label="Mute all sound"
      aria-pressed={muted}
      title={muted ? 'Sound is muted (M)' : 'Mute all sound (M)'}
      onClick={onToggle}
    >
      <svg viewBox="0 0 9 8" width="18" height="16" shapeRendering="crispEdges" aria-hidden="true">
        {[...CONE, ...(muted ? CROSS : WAVES)].map(([x, y, w, h]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill="currentColor" />
        ))}
      </svg>
    </button>
  )
}
