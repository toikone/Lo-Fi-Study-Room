// Tiny pixel-art drawing toolkit. Everything works in "room pixels":
// the room is 320x180 and the browser scales it up with crisp edges.

export const W = 320
export const H = 180

export function makeLayer(w = W, h = H) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.imageSmoothingEnabled = false
  return [c, g]
}

export function rect(g, x, y, w, h, color) {
  g.fillStyle = color
  g.fillRect(x, y, w, h)
}

// Pixel line (Bresenham), t = thickness in pixels.
export function line(g, x0, y0, x1, y1, color, t = 1) {
  g.fillStyle = color
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1
  const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  for (;;) {
    g.fillRect(x0, y0, t, t)
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * err
    if (e2 >= dy) { err += dy; x0 += sx }
    if (e2 <= dx) { err += dx; y0 += sy }
  }
}

// Filled polygon with hard edges (scanline fill).
export function poly(g, pts, color) {
  const ys = pts.map(p => p[1])
  const top = Math.min(...ys), bottom = Math.max(...ys)
  g.fillStyle = color
  for (let y = top; y < bottom; y++) {
    const cy = y + 0.5, xs = []
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]
      if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) xs.push(ax + ((cy - ay) * (bx - ax)) / (by - ay))
    }
    xs.sort((a, b) => a - b)
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.round(xs[i]), b = Math.round(xs[i + 1])
      if (b > a) g.fillRect(a, y, b - a, 1)
    }
  }
}

export function disc(g, cx, cy, r, color) {
  g.fillStyle = color
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r + r * 0.8) g.fillRect(cx + x, cy + y, 1, 1)
}

export function ellipse(g, cx, cy, rx, ry, color) {
  g.fillStyle = color
  for (let yy = -ry; yy <= ry; yy++) {
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry + 0.5))))
    g.fillRect(cx - hw, cy + yy, hw * 2 + 1, 1)
  }
}

// A sprite is an array of equal-length strings. Each character is looked up
// in a palette object; characters not in the palette ('.') are transparent.
// Pre-rendering to a small canvas makes drawing it every frame cheap.
export function makeSprite(rows, pal) {
  const [c, g] = makeLayer(rows[0].length, rows.length)
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]]
      if (col) rect(g, x, y, 1, 1, col)
    }
  })
  return c
}

// Small seeded random generator, so "random" details (lit windows, stars)
// look the same on every visit.
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
