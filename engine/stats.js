/**
 * PlotPress Core Statistics, Parsing & Nice-Numbers Axis Engine
 * Pure zero-dependency ES module — shared 1:1 between PlotPress Web & PlotPress for Figma.
 */

export function parseTabularText(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!text) return { headers: [], rows: [] };

  // Detect JSON array input
  if (text.startsWith('[')) {
    try {
      const arr = JSON.parse(text);
      if (Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'object') {
        const headers = Object.keys(arr[0]);
        const rows = arr.map((obj) => headers.map((h) => (obj[h] == null ? '' : String(obj[h]))));
        return { headers, rows };
      }
    } catch {
      // fall through to delimited parser
    }
  }

  // Detect delimiter from first line
  const firstNewline = text.indexOf('\n');
  const firstLine = firstNewline >= 0 ? text.slice(0, firstNewline) : text;
  const candidates = [',', '\t', ';', '|'];
  let delimiter = ',';
  let bestCount = -1;
  for (const sep of candidates) {
    let cnt = 0;
    let inQ = false;
    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i];
      if (ch === '"') inQ = !inQ;
      else if (ch === sep && !inQ) cnt++;
    }
    if (cnt > bestCount) {
      bestCount = cnt;
      delimiter = sep;
    }
  }

  const parsedRows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) parsedRows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) parsedRows.push(row);

  if (parsedRows.length === 0) return { headers: [], rows: [] };
  const headers = parsedRows[0];
  const rows = parsedRows.slice(1);
  return { headers, rows };
}

export function toNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  const cleaned = String(val ?? '')
    .trim()
    .replace(/[$€£¥,%]/g, '')
    .replace(/\s+/g, '');
  if (!cleaned) return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Paul Heckbert's "Nice Numbers for Graph Labels" algorithm (Graphics Gems, 1990).
 * Produces publication-clean human-readable axis ticks (1, 2, 2.5, 5 * 10^k).
 */
export function niceScale(minVal, maxVal, maxTicks = 6, forceZero = false) {
  let lo = Number.isFinite(minVal) ? minVal : 0;
  let hi = Number.isFinite(maxVal) ? maxVal : 1;
  if (forceZero) {
    if (lo > 0) lo = 0;
    if (hi < 0) hi = 0;
  }
  if (lo === hi) {
    const pad = lo === 0 ? 1 : Math.abs(lo) * 0.2;
    lo -= pad;
    hi += pad;
  }

  const range = niceNum(hi - lo, false);
  const tickSpacing = niceNum(range / Math.max(2, maxTicks - 1), true);
  const niceMin = Math.floor(lo / tickSpacing) * tickSpacing;
  const niceMax = Math.ceil(hi / tickSpacing) * tickSpacing;

  const ticks = [];
  const decimals = Math.max(0, -Math.floor(Math.log10(tickSpacing)));
  const factor = Math.pow(10, Math.min(6, decimals + 2));

  for (let v = niceMin; v <= niceMax + tickSpacing * 0.5; v += tickSpacing) {
    const rounded = Math.round(v * factor) / factor;
    if (rounded <= niceMax + tickSpacing * 0.01) {
      ticks.push(Object.is(rounded, -0) ? 0 : rounded);
    }
  }

  return { min: niceMin, max: niceMax, step: tickSpacing, ticks };
}

function niceNum(range, round) {
  const exp = Math.floor(Math.log10(Math.max(range, 1e-12)));
  const frac = range / Math.pow(10, exp);
  let niceFrac;
  if (round) {
    if (frac < 1.5) niceFrac = 1;
    else if (frac < 3) niceFrac = 2;
    else if (frac < 7) niceFrac = 5;
    else niceFrac = 10;
  } else {
    if (frac <= 1) niceFrac = 1;
    else if (frac <= 2) niceFrac = 2;
    else if (frac <= 5) niceFrac = 5;
    else niceFrac = 10;
  }
  return niceFrac * Math.pow(10, exp);
}

/**
 * Ordinary Least Squares (OLS) linear regression & descriptive statistics.
 */
export function computeSeriesStats(values) {
  const pts = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Number.isFinite(v)) pts.push({ x: i, y: v });
  }
  const n = pts.length;
  if (n === 0) {
    return { count: 0, mean: 0, stdDev: 0, min: 0, max: 0, slope: 0, intercept: 0, r2: 0 };
  }

  let sumX = 0;
  let sumY = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const p of pts) {
    sumX += p.x;
    sumY += p.y;
    if (p.y < min) min = p.y;
    if (p.y > max) max = p.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let ssXX = 0;
  let ssYY = 0;
  let ssXY = 0;
  for (const p of pts) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    ssXX += dx * dx;
    ssYY += dy * dy;
    ssXY += dx * dy;
  }

  const stdDev = Math.sqrt(ssYY / n);
  const slope = ssXX > 0 ? ssXY / ssXX : 0;
  const intercept = meanY - slope * meanX;
  const r2 = ssXX > 0 && ssYY > 0 ? (ssXY * ssXY) / (ssXX * ssYY) : 0;

  return { count: n, mean: meanY, stdDev, min, max, slope, intercept, r2 };
}

export function formatCompactNumber(val, prefix = '', suffix = '') {
  if (!Number.isFinite(val)) return '';
  const abs = Math.abs(val);
  let body;
  if (abs >= 1e9) body = (val / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
  else if (abs >= 1e6) body = (val / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  else if (abs >= 1e4) body = (val / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  else if (Math.abs(val - Math.round(val)) < 1e-6) body = Math.round(val).toLocaleString('en-US');
  else body = Number(val.toFixed(2)).toLocaleString('en-US');
  return `${prefix}${body}${suffix}`;
}

/**
 * Convert parsed table into structured chart dataset:
 * Column 0 = category/label, Columns 1..K = numeric series.
 */
export function buildChartDataset(headers, rows) {
  if (!headers.length || !rows.length) {
    return { categories: [], series: [] };
  }
  const categories = rows.map((r) => String(r[0] ?? ''));
  const series = [];
  for (let c = 1; c < headers.length; c++) {
    const vals = rows.map((r) => toNumber(r[c]));
    if (vals.some((v) => Number.isFinite(v))) {
      series.push({
        name: headers[c] || `Series ${c}`,
        values: vals,
        stats: computeSeriesStats(vals)
      });
    }
  }
  return { categories, series };
}
