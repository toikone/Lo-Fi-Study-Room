import { HEARTS_PER_LEVEL } from '../progress/progress.js'

const HEART = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]]

// The heart meter, in the same pixel hearts as the wall: value 0..10, two per heart.
export default function Hearts({ value }) {
  const n = HEARTS_PER_LEVEL / 2
  return (
    <svg className="hearts" viewBox={`0 0 ${n * 6 - 1} 4`} width={(n * 6 - 1) * 4} height="16" shapeRendering="crispEdges"
      role="img" aria-label={`${value} of ${HEARTS_PER_LEVEL} hearts`}>
      {Array.from({ length: n }, (_, i) => HEART.map(([x, y]) => {
        const fill = value - i * 2
        const on = fill >= 2 || (fill === 1 && x <= 2)
        return <rect key={`${i}-${x}-${y}`} x={i * 6 + x} y={y} width="1" height="1" fill={on ? 'var(--pink)' : '#4a2f4c'} />
      }))}
    </svg>
  )
}
