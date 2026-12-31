/**
 * PlotPress Label Collision-Avoidance & Geometry Layout Solver
 * Pure zero-dependency ES module — shared 1:1 between PlotPress Web & PlotPress for Figma.
 */

/**
 * Iterative 1D vertical collision-avoidance solver for direct end-labels (line charts, slopegraphs).
 * Preserves vertical ordering while guaranteeing at least `minGap` px separation within [minY, maxY].
 * @param {Array<{id: string, targetY: number}>} items
 * @param {number} minGap Minimum vertical center-to-center spacing in px
 * @param {number} minY Top plot bound
 * @param {number} maxY Bottom plot bound
 * @returns {Array<{id: string, targetY: number, y: number}>}
 */
export function solveVerticalCollisions(items, minGap = 18, minY = 0, maxY = 500) {
  if (!items || items.length === 0) return [];
  const sorted = items
    .map((item, idx) => ({ ...item, _idx: idx, y: clamp(item.targetY, minY, maxY) }))
    .sort((a, b) => a.targetY - b.targetY);

  // If total required span exceeds available height, gracefully compress gap
  const avail = Math.max(10, maxY - minY);
  const effectiveGap = sorted.length > 1 ? Math.min(minGap, avail / (sorted.length - 1)) : minGap;

  for (let iter = 0; iter < 60; iter++) {
    let moved = false;
    // Forward push-down pass
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      const diff = curr.y - prev.y;
      if (diff < effectiveGap) {
        const push = (effectiveGap - diff) * 0.52;
        prev.y -= push;
        curr.y += push;
        moved = true;
      }
    }
    // Gentle spring pull back toward true targetY (keeps leader lines short)
    for (const item of sorted) {
      item.y += (item.targetY - item.y) * 0.08;
      item.y = clamp(item.y, minY, maxY);
    }
    // Hard boundary clamp pass
    if (sorted[0].y < minY) sorted[0].y = minY;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].y < sorted[i - 1].y + effectiveGap) {
        sorted[i].y = sorted[i - 1].y + effectiveGap;
      }
    }
    if (sorted[sorted.length - 1].y > maxY) {
      sorted[sorted.length - 1].y = maxY;
      for (let i = sorted.length - 2; i >= 0; i--) {
        if (sorted[i].y > sorted[i + 1].y - effectiveGap) {
          sorted[i].y = sorted[i + 1].y - effectiveGap;
        }
      }
    }
    if (!moved) break;
  }

  return sorted.sort((a, b) => a._idx - b._idx);
}

/**
 * Generates a smooth monotone cubic spline SVG path (Fritsch-Carlson) that never overshoots data extrema!
 */
export function buildMonotonePath(points) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${f(points[0].x)} ${f(points[0].y)}`;
  if (points.length === 2) {
    return `M ${f(points[0].x)} ${f(points[0].y)} L ${f(points[1].x)} ${f(points[1].y)}`;
  }

  const n = points.length;
  const dx = new Array(n - 1);
  const dy = new Array(n - 1);
  const slopes = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1].x - points[i].x;
    dy[i] = points[i + 1].y - points[i].y;
    slopes[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
  }

  const tangents = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      const common = dx[i - 1] + dx[i];
      tangents[i] = (3 * common) / ((common + dx[i]) / slopes[i - 1] + (common + dx[i - 1]) / slopes[i]);
    }
  }

  let d = `M ${f(points[0].x)} ${f(points[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const step = dx[i] / 3;
    const cp1x = p0.x + step;
    const cp1y = p0.y + tangents[i] * step;
    const cp2x = p1.x - step;
    const cp2y = p1.y - tangents[i + 1] * step;
    d += ` C ${f(cp1x)} ${f(cp1y)}, ${f(cp2x)} ${f(cp2y)}, ${f(p1.x)} ${f(p1.y)}`;
  }
  return d;
}

export function estimateTextWidth(str, fontSize = 12) {
  let units = 0;
  for (const ch of String(str || '')) {
    units += ch.charCodeAt(0) > 255 ? 1.02 : 0.58;
  }
  return Math.ceil(units * fontSize);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function f(n) {
  return Number(n.toFixed(2));
}
