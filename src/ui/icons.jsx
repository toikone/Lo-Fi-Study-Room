// Small pixel icons, drawn in currentColor.
export function CloseIcon({ size = 14 }) {
  return (
    <svg viewBox="0 0 7 7" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].flatMap(i => [
        <rect key={`a${i}`} x={i} y={i} width="1" height="1" fill="currentColor" />,
        <rect key={`b${i}`} x={6 - i} y={i} width="1" height="1" fill="currentColor" />,
      ])}
    </svg>
  )
}
