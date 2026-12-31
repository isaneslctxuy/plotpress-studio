/**
 * PlotPress Publication-Grade Vector SVG Scene Renderer
 * Pure zero-dependency ES module — works in Browser & Node.js (and shares layout math with Figma Plugin).
 */
import { niceScale, formatCompactNumber } from './stats.js';
import { solveVerticalCollisions, buildMonotonePath, estimateTextWidth } from './layout.js';
import { getTheme, ASPECT_RATIOS } from './themes.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function n2(v) {
  return Number(v.toFixed(2));
}

export function renderChartSvg(dataset, options = {}) {
  const theme = getTheme(options.themeId || 'guofeng_moyun');
  const ratio = ASPECT_RATIOS[options.aspectRatio || '16:9'] || ASPECT_RATIOS['16:9'];
  const W = options.width || ratio.width;
  const H = options.height || ratio.height;
  const chartType = options.chartType || 'line_area';

  const title = options.title || 'Quarterly Performance Trajectory';
  const subtitle = options.subtitle || 'Indexed values with statistical reference band';
  const kicker = options.kicker || (theme.isGuofeng ? '数据图谱 · 宣纸精印' : theme.badge);
  const source = options.source || 'Source: Internal Dataset · PlotPress Local Engine';
  const unitPrefix = options.unitPrefix || '';
  const unitSuffix = options.unitSuffix || '';
  const showRefBand = Boolean(options.showRefBand);
  const showTrendline = Boolean(options.showTrendline);
  const showDataLabels = options.showDataLabels !== false;
  const sortBars = options.sortBars !== false;
  const isPro = Boolean(options.isPro);
  const customSeal = (options.sealText || theme.sealText || '墨谱').slice(0, 2);

  const categories = dataset?.categories || [];
  const series = dataset?.series || [];

  const padX = Math.round(W * 0.068);
  const padTop = theme.songFrame ? 68 : 62;
  const padBottom = theme.songFrame ? 74 : 64;

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(title)}">`);

  // ---- Defs: Xuan-paper fiber texture & primary series wash gradient ----
  parts.push('<defs>');
  if (theme.paperNoise) {
    parts.push(`
      <filter id="xuan-paper" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" result="noise"/>
        <feColorMatrix type="saturate" values="0" in="noise" result="mono"/>
        <feComponentTransfer in="mono" result="soft">
          <feFuncA type="linear" slope="0.042"/>
        </feComponentTransfer>
      </filter>`);
  }
  const c0 = theme.series[0];
  parts.push(`
    <linearGradient id="area-wash-0" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${c0}" stop-opacity="${theme.isGuofeng ? '0.18' : '0.16'}"/>
      <stop offset="100%" stop-color="${c0}" stop-opacity="0.01"/>
    </linearGradient>`);
  parts.push('</defs>');

  // ---- Canvas Background ----
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${theme.bg}"/>`);
  if (theme.paperNoise) {
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" filter="url(#xuan-paper)" opacity="1"/>`);
  }

  // ---- Editorial Top Masthead Rule OR Song-Dynasty Double-Rule Frame ----
  if (theme.songFrame) {
    const m = 22;
    const inner = m + 5;
    parts.push(`<rect x="${m}" y="${m}" width="${W - m * 2}" height="${H - m * 2}" fill="none" stroke="${theme.ink}" stroke-opacity="0.32" stroke-width="1.5"/>`);
    parts.push(`<rect x="${inner}" y="${inner}" width="${W - inner * 2}" height="${H - inner * 2}" fill="none" stroke="${theme.ink}" stroke-opacity="0.18" stroke-width="0.75"/>`);
    // Subtle corner book-marks (书角线)
    const cl = 14;
    const corners = [
      [inner, inner, 1, 1],
      [W - inner, inner, -1, 1],
      [inner, H - inner, 1, -1],
      [W - inner, H - inner, -1, -1]
    ];
    for (const [cx, cy, dx, dy] of corners) {
      parts.push(`<path d="M ${cx} ${cy + dy * cl} L ${cx} ${cy} L ${cx + dx * cl} ${cy}" fill="none" stroke="${theme.accent}" stroke-width="1.5" stroke-opacity="0.65"/>`);
    }
  } else if (theme.topRuleHeight > 0) {
    parts.push(`<rect x="${padX}" y="28" width="${theme.id === 'ft_economist' ? 56 : W - padX * 2}" height="${theme.topRuleHeight}" fill="${theme.topRuleColor}"/>`);
  }

  // ---- Typography Header Block ----
  let cursorY = padTop;
  if (kicker) {
    parts.push(`<text x="${padX}" y="${cursorY}" fill="${theme.accent}" font-family="${esc(theme.fontBody)}" font-size="13" font-weight="700" letter-spacing="1.8">${esc(kicker.toUpperCase())}</text>`);
    cursorY += 34;
  }
  const titleSize = W >= 1100 ? 32 : 28;
  parts.push(`<text x="${padX}" y="${cursorY}" fill="${theme.ink}" font-family="${esc(theme.fontTitle)}" font-size="${titleSize}" font-weight="700" letter-spacing="-0.3">${esc(title)}</text>`);
  cursorY += 26;
  if (subtitle) {
    parts.push(`<text x="${padX}" y="${cursorY}" fill="${theme.inkSoft}" font-family="${esc(theme.fontBody)}" font-size="15.5">${esc(subtitle)}</text>`);
    cursorY += 24;
  }

  // ---- Legend Row (for grouped_bar / dumbbell / multi-series when helpful) ----
  const showTopLegend = series.length > 1 && (chartType === 'grouped_bar' || chartType === 'dumbbell');
  if (showTopLegend) {
    let lx = padX;
    cursorY += 6;
    for (let i = 0; i < series.length; i++) {
      const lbl = series[i].name;
      if (chartType === 'dumbbell') {
        const col = i === 0 ? (theme.series[1] || theme.inkSoft) : theme.series[0];
        const fill = i === 0 ? theme.bg : col;
        parts.push(`<circle cx="${lx + 6}" cy="${cursorY - 4}" r="5.5" fill="${fill}" stroke="${col}" stroke-width="2.2"/>`);
      } else {
        const col = theme.series[i % theme.series.length];
        parts.push(`<rect x="${lx}" y="${cursorY - 10}" width="12" height="12" rx="2" fill="${col}"/>`);
      }
      parts.push(`<text x="${lx + 18}" y="${cursorY}" fill="${theme.inkSoft}" font-family="${esc(theme.fontBody)}" font-size="13.5" font-weight="600">${esc(lbl)}</text>`);
      lx += 34 + estimateTextWidth(lbl, 13.5);
    }
    cursorY += 20;
  } else {
    cursorY += 12;
  }

  // ---- Plot Area Bounding Box ----
  const plotTop = cursorY + 8;
  const plotBottom = H - padBottom - 26;
  const plotBox = {
    left: padX,
    right: W - padX,
    top: plotTop,
    bottom: plotBottom,
    width: W - padX * 2,
    height: Math.max(120, plotBottom - plotTop)
  };

  if (categories.length === 0 || series.length === 0) {
    parts.push(`<text x="${W / 2}" y="${(plotTop + plotBottom) / 2}" text-anchor="middle" fill="${theme.muted}" font-family="${esc(theme.fontBody)}" font-size="16">Paste CSV / TSV / JSON data to render chart</text>`);
  } else {
    switch (chartType) {
      case 'dumbbell':
        renderDumbbell(parts, categories, series, plotBox, theme, { unitPrefix, unitSuffix, showDataLabels });
        break;
      case 'ranked_bar':
        renderRankedBar(parts, categories, series, plotBox, theme, { unitPrefix, unitSuffix, sortBars, showDataLabels });
        break;
      case 'grouped_bar':
        renderGroupedBar(parts, categories, series, plotBox, theme, { unitPrefix, unitSuffix, showDataLabels });
        break;
      case 'slope':
        renderSlopegraph(parts, categories, series, plotBox, theme, { unitPrefix, unitSuffix });
        break;
      case 'line_area':
      default:
        renderLineArea(parts, categories, series, plotBox, theme, {
          unitPrefix,
          unitSuffix,
          showRefBand,
          showTrendline,
          showDataLabels
        });
        break;
    }
  }

  // ---- Footer Rule, Source Credit, Watermark & Optional Guofeng Seal ----
  const footY = H - (theme.songFrame ? 44 : 30);
  parts.push(`<line x1="${padX}" y1="${footY - 18}" x2="${W - padX}" y2="${footY - 18}" stroke="${theme.grid}" stroke-width="1"/>`);
  parts.push(`<text x="${padX}" y="${footY}" fill="${theme.muted}" font-family="${esc(theme.fontBody)}" font-size="12.5">${esc(source)}</text>`);

  if (!isPro) {
    const wmX = theme.isGuofeng ? W - padX - 46 : W - padX;
    parts.push(`<text x="${wmX}" y="${footY}" text-anchor="end" fill="${theme.muted}" fill-opacity="0.78" font-family="${esc(theme.fontBody)}" font-size="11.5" font-weight="600">PlotPress Studio</text>`);
  }

  // Guofeng Handcrafted Vermilion Seal (朱文/白文小印)
  if (theme.isGuofeng && customSeal) {
    const sz = 30;
    const sx = W - padX - sz;
    const sy = footY - sz + 4;
    parts.push(`<rect x="${sx}" y="${sy}" width="${sz}" height="${sz}" rx="3" fill="${theme.seal}" fill-opacity="0.92"/>`);
    parts.push(`<rect x="${sx + 2.5}" y="${sy + 2.5}" width="${sz - 5}" height="${sz - 5}" rx="1.5" fill="none" stroke="${theme.bg}" stroke-width="0.9" stroke-opacity="0.7"/>`);
    const ch1 = customSeal[0] || '';
    const ch2 = customSeal[1] || '';
    if (ch2) {
      parts.push(`<text x="${sx + sz / 2}" y="${sy + 13.5}" text-anchor="middle" fill="${theme.bg}" font-family="${esc(theme.fontTitle)}" font-size="10.5" font-weight="700">${esc(ch1)}</text>`);
      parts.push(`<text x="${sx + sz / 2}" y="${sy + 25}" text-anchor="middle" fill="${theme.bg}" font-family="${esc(theme.fontTitle)}" font-size="10.5" font-weight="700">${esc(ch2)}</text>`);
    } else {
      parts.push(`<text x="${sx + sz / 2}" y="${sy + 20}" text-anchor="middle" fill="${theme.bg}" font-family="${esc(theme.fontTitle)}" font-size="13" font-weight="700">${esc(ch1)}</text>`);
    }
  }

  parts.push('</svg>');
  return parts.join('\n');
}

/* ================= 1. LINE & AREA + REF BAND + OLS TRENDLINE ================= */
function renderLineArea(parts, categories, series, box, theme, opts) {
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const s of series) {
    for (const v of s.values) {
      if (Number.isFinite(v)) {
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    }
  }
  const scale = niceScale(minVal, maxVal, 6, false);

  // Reserve space on left for Y-axis labels and on right for collision-free direct end labels
  const yLabelMaxW = Math.max(...scale.ticks.map((t) => estimateTextWidth(formatCompactNumber(t, opts.unitPrefix, opts.unitSuffix), 12.5)), 38);
  const endLabelMaxW = Math.min(
    180,
    Math.max(...series.map((s) => estimateTextWidth(`${s.name}  ${formatCompactNumber(lastFinite(s.values), opts.unitPrefix, opts.unitSuffix)}`, 12.5)), 92)
  );

  const pLeft = box.left + yLabelMaxW + 14;
  const pRight = box.right - endLabelMaxW - 14;
  const pTop = box.top + 8;
  const pBottom = box.bottom - 26;
  const pW = Math.max(80, pRight - pLeft);
  const pH = Math.max(80, pBottom - pTop);

  const yOf = (v) => pBottom - ((v - scale.min) / (scale.max - scale.min)) * pH;
  const xOf = (i) => (categories.length <= 1 ? pLeft + pW / 2 : pLeft + (i / (categories.length - 1)) * pW);

  // Horizontal gridlines & Y ticks
  for (const t of scale.ticks) {
    const y = n2(yOf(t));
    const isZero = Math.abs(t) < 1e-9;
    parts.push(`<line x1="${n2(pLeft)}" y1="${y}" x2="${n2(pRight)}" y2="${y}" stroke="${isZero ? theme.axis : theme.grid}" stroke-width="${isZero ? 1.2 : 1}" ${isZero ? '' : 'stroke-dasharray="3 3"'}/>`);
    parts.push(`<text x="${n2(pLeft - 10)}" y="${n2(y + 4)}" text-anchor="end" fill="${theme.muted}" font-family="${esc(theme.fontMono)}" font-size="12">${esc(formatCompactNumber(t, opts.unitPrefix, opts.unitSuffix))}</text>`);
  }

  // Optional Mean +/- 1 Sigma Reference Band (on primary series)
  const s0 = series[0];
  if (opts.showRefBand && s0.stats.count >= 2) {
    const hiBand = Math.min(scale.max, s0.stats.mean + s0.stats.stdDev);
    const loBand = Math.max(scale.min, s0.stats.mean - s0.stats.stdDev);
    const yHi = n2(yOf(hiBand));
    const yLo = n2(yOf(loBand));
    const yMean = n2(yOf(s0.stats.mean));
    parts.push(`<rect x="${n2(pLeft)}" y="${yHi}" width="${n2(pW)}" height="${n2(Math.max(1, yLo - yHi))}" fill="${theme.bandFill}"/>`);
    parts.push(`<line x1="${n2(pLeft)}" y1="${yMean}" x2="${n2(pRight)}" y2="${yMean}" stroke="${theme.bandStroke}" stroke-width="1.1" stroke-dasharray="5 4"/>`);
    parts.push(`<text x="${n2(pLeft + 8)}" y="${n2(yHi + 15)}" fill="${theme.bandStroke}" font-family="${esc(theme.fontBody)}" font-size="11.5" font-weight="700">Mean ±1σ (${esc(formatCompactNumber(s0.stats.mean, opts.unitPrefix, opts.unitSuffix))})</text>`);
  }

  // Optional OLS Linear Regression Trendline (clipped cleanly to [scale.min, scale.max])
  if (opts.showTrendline && s0.stats.count >= 2) {
    let x0 = 0;
    let x1 = categories.length - 1;
    let y0 = s0.stats.intercept;
    let y1 = s0.stats.intercept + s0.stats.slope * x1;
    if (s0.stats.slope !== 0) {
      if (y0 < scale.min) { x0 = (scale.min - s0.stats.intercept) / s0.stats.slope; y0 = scale.min; }
      else if (y0 > scale.max) { x0 = (scale.max - s0.stats.intercept) / s0.stats.slope; y0 = scale.max; }
      if (y1 < scale.min) { x1 = (scale.min - s0.stats.intercept) / s0.stats.slope; y1 = scale.min; }
      else if (y1 > scale.max) { x1 = (scale.max - s0.stats.intercept) / s0.stats.slope; y1 = scale.max; }
    }
    x0 = Math.max(0, Math.min(categories.length - 1, x0));
    x1 = Math.max(0, Math.min(categories.length - 1, x1));
    parts.push(`<line x1="${n2(xOf(x0))}" y1="${n2(yOf(y0))}" x2="${n2(xOf(x1))}" y2="${n2(yOf(y1))}" stroke="${theme.ink}" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="7 5"/>`);
    const r2Text = `OLS Trend · R² = ${s0.stats.r2.toFixed(2)}`;
    parts.push(`<text x="${n2(pRight - 6)}" y="${n2(pTop + 14)}" text-anchor="end" fill="${theme.inkSoft}" font-family="${esc(theme.fontMono)}" font-size="11.5" font-weight="700">${r2Text}</text>`);
  }

  // Plot series lines + primary soft area wash
  const endLabels = [];
  for (let sIdx = 0; sIdx < series.length; sIdx++) {
    const s = series[sIdx];
    const color = theme.series[sIdx % theme.series.length];
    const pts = [];
    for (let i = 0; i < categories.length; i++) {
      if (Number.isFinite(s.values[i])) {
        pts.push({ x: xOf(i), y: yOf(s.values[i]), val: s.values[i], idx: i });
      }
    }
    if (pts.length === 0) continue;

    const pathD = buildMonotonePath(pts);
    if (sIdx === 0 && pts.length > 1) {
      const first = pts[0];
      const last = pts[pts.length - 1];
      parts.push(`<path d="${pathD} L ${n2(last.x)} ${n2(pBottom)} L ${n2(first.x)} ${n2(pBottom)} Z" fill="url(#area-wash-0)"/>`);
    }

    parts.push(`<path d="${pathD}" fill="none" stroke="${color}" stroke-width="${sIdx === 0 ? 3 : 2.3}" stroke-linecap="round" stroke-linejoin="round"/>`);

    // Subtle crisp nodes
    for (let k = 0; k < pts.length; k++) {
      const pt = pts[k];
      const isLast = k === pts.length - 1;
      if (pts.length <= 16 || isLast) {
        parts.push(`<circle cx="${n2(pt.x)}" cy="${n2(pt.y)}" r="${isLast ? 4.5 : 3}" fill="${isLast ? color : theme.bg}" stroke="${color}" stroke-width="2"/>`);
      }
    }

    const lastPt = pts[pts.length - 1];
    endLabels.push({
      id: `s-${sIdx}`,
      targetY: lastPt.y,
      color,
      name: s.name,
      valText: formatCompactNumber(lastPt.val, opts.unitPrefix, opts.unitSuffix),
      anchorX: lastPt.x
    });
  }

  // Collision-free direct end labels!
  const placed = solveVerticalCollisions(endLabels, 20, pTop + 6, pBottom - 6);
  for (const item of placed) {
    const labelX = n2(pRight + 12);
    if (Math.abs(item.y - item.targetY) > 3) {
      parts.push(`<path d="M ${n2(item.anchorX + 5)} ${n2(item.targetY)} L ${n2(pRight + 7)} ${n2(item.y)}" fill="none" stroke="${item.color}" stroke-opacity="0.45" stroke-width="1"/>`);
    }
    parts.push(`<text x="${labelX}" y="${n2(item.y + 4)}" fill="${item.color}" font-family="${esc(theme.fontBody)}" font-size="13" font-weight="700">${esc(item.name)} <tspan font-family="${esc(theme.fontMono)}" font-weight="600">${esc(item.valText)}</tspan></text>`);
  }

  // X-axis baseline & smartly thinned ticks
  parts.push(`<line x1="${n2(pLeft)}" y1="${n2(pBottom)}" x2="${n2(pRight)}" y2="${n2(pBottom)}" stroke="${theme.axis}" stroke-width="1.2"/>`);
  const maxXLabels = Math.max(2, Math.floor(pW / 76));
  const step = Math.max(1, Math.ceil(categories.length / maxXLabels));
  for (let i = 0; i < categories.length; i++) {
    if (i % step !== 0 && i !== categories.length - 1) continue;
    const x = n2(xOf(i));
    parts.push(`<line x1="${x}" y1="${n2(pBottom)}" x2="${x}" y2="${n2(pBottom + 5)}" stroke="${theme.axis}" stroke-width="1"/>`);
    parts.push(`<text x="${x}" y="${n2(pBottom + 20)}" text-anchor="middle" fill="${theme.inkSoft}" font-family="${esc(theme.fontBody)}" font-size="12">${esc(categories[i])}</text>`);
  }
}

/* ================= 2. DUMBBELL TRANSITION CHART ================= */
function renderDumbbell(parts, categories, series, box, theme, opts) {
  const sA = series[0];
  const sB = series[1] || series[0];
  const items = categories.map((cat, i) => ({
    label: cat,
    a: sA.values[i],
    b: sB.values[i]
  })).filter((d) => Number.isFinite(d.a) && Number.isFinite(d.b));

  const allVals = items.flatMap((d) => [d.a, d.b]);
  const scale = niceScale(Math.min(...allVals), Math.max(...allVals), 6, false);

  const leftLabelW = Math.min(200, Math.max(...items.map((d) => estimateTextWidth(d.label, 13.5)), 80));
  const pLeft = box.left + leftLabelW + 16;
  const pRight = box.right - 88;
  const pTop = box.top + 8;
  const pBottom = box.bottom - 26;
  const pW = Math.max(100, pRight - pLeft);
  const rowStep = (pBottom - pTop) / Math.max(1, items.length);

  const xOf = (v) => pLeft + ((v - scale.min) / (scale.max - scale.min)) * pW;

  for (const t of scale.ticks) {
    const x = n2(xOf(t));
    parts.push(`<line x1="${x}" y1="${n2(pTop)}" x2="${x}" y2="${n2(pBottom)}" stroke="${theme.grid}" stroke-width="1" stroke-dasharray="3 3"/>`);
    parts.push(`<text x="${x}" y="${n2(pBottom + 18)}" text-anchor="middle" fill="${theme.muted}" font-family="${esc(theme.fontMono)}" font-size="12">${esc(formatCompactNumber(t, opts.unitPrefix, opts.unitSuffix))}</text>`);
  }

  const colA = theme.series[1] || theme.inkSoft;
  const colB = theme.series[0];

  items.forEach((d, idx) => {
    const cy = n2(pTop + rowStep * (idx + 0.5));
    const xa = n2(xOf(d.a));
    const xb = n2(xOf(d.b));
    const positive = d.b >= d.a;
    const lineCol = positive ? colB : theme.series[2] || colA;

    if (idx % 2 === 1) {
      parts.push(`<rect x="${n2(box.left)}" y="${n2(cy - rowStep * 0.45)}" width="${n2(box.width)}" height="${n2(rowStep * 0.9)}" fill="${theme.surface}" fill-opacity="0.55" rx="4"/>`);
    }

    parts.push(`<text x="${n2(pLeft - 14)}" y="${n2(cy + 4.5)}" text-anchor="end" fill="${theme.ink}" font-family="${esc(theme.fontBody)}" font-size="13.5" font-weight="600">${esc(d.label)}</text>`);
    parts.push(`<line x1="${xa}" y1="${cy}" x2="${xb}" y2="${cy}" stroke="${lineCol}" stroke-width="3.2" stroke-linecap="round"/>`);
    parts.push(`<circle cx="${xa}" cy="${cy}" r="6" fill="${theme.bg}" stroke="${colA}" stroke-width="2.5"/>`);
    parts.push(`<circle cx="${xb}" cy="${cy}" r="6.8" fill="${colB}"/>`);

    if (opts.showDataLabels) {
      const diff = d.b - d.a;
      const sign = diff >= 0 ? '+' : '';
      const deltaStr = `${sign}${formatCompactNumber(diff, opts.unitPrefix, opts.unitSuffix)}`;
      parts.push(`<text x="${n2(pRight + 14)}" y="${n2(cy + 4.5)}" fill="${lineCol}" font-family="${esc(theme.fontMono)}" font-size="13" font-weight="700">${esc(deltaStr)}</text>`);
    }
  });
}

/* ================= 3. RANKED HORIZONTAL BAR ================= */
function renderRankedBar(parts, categories, series, box, theme, opts) {
  const s = series[0];
  let items = categories.map((label, i) => ({ label, val: s.values[i] })).filter((d) => Number.isFinite(d.val));
  if (opts.sortBars) items = [...items].sort((a, b) => b.val - a.val);

  const scale = niceScale(Math.min(0, ...items.map((d) => d.val)), Math.max(0, ...items.map((d) => d.val)), 6, true);
  const leftLabelW = Math.min(220, Math.max(...items.map((d) => estimateTextWidth(d.label, 13.5)), 84));
  const pLeft = box.left + leftLabelW + 16;
  const pRight = box.right - 76;
  const pTop = box.top + 6;
  const pBottom = box.bottom - 24;
  const pW = Math.max(100, pRight - pLeft);
  const rowStep = (pBottom - pTop) / Math.max(1, items.length);
  const barH = Math.min(30, Math.max(12, rowStep * 0.62));
  const xOf = (v) => pLeft + ((v - scale.min) / (scale.max - scale.min)) * pW;
  const zeroX = n2(xOf(0));

  for (const t of scale.ticks) {
    const x = n2(xOf(t));
    const isZero = Math.abs(t) < 1e-9;
    parts.push(`<line x1="${x}" y1="${n2(pTop)}" x2="${x}" y2="${n2(pBottom)}" stroke="${isZero ? theme.axis : theme.grid}" stroke-width="${isZero ? 1.3 : 1}" ${isZero ? '' : 'stroke-dasharray="3 3"'}/>`);
    parts.push(`<text x="${x}" y="${n2(pBottom + 18)}" text-anchor="middle" fill="${theme.muted}" font-family="${esc(theme.fontMono)}" font-size="12">${esc(formatCompactNumber(t, opts.unitPrefix, opts.unitSuffix))}</text>`);
  }

  items.forEach((d, idx) => {
    const cy = pTop + rowStep * (idx + 0.5);
    const xVal = xOf(d.val);
    const bx = n2(Math.min(zeroX, xVal));
    const bw = n2(Math.max(2, Math.abs(xVal - zeroX)));
    const fill = idx === 0 ? theme.series[0] : (theme.series[1] || theme.series[0]);
    const opacity = idx === 0 ? '1' : '0.82';

    parts.push(`<text x="${n2(pLeft - 14)}" y="${n2(cy + 4.5)}" text-anchor="end" fill="${idx === 0 ? theme.ink : theme.inkSoft}" font-family="${esc(theme.fontBody)}" font-size="13.5" font-weight="${idx === 0 ? '700' : '500'}">${esc(d.label)}</text>`);
    parts.push(`<rect x="${bx}" y="${n2(cy - barH / 2)}" width="${bw}" height="${n2(barH)}" rx="3" fill="${fill}" fill-opacity="${opacity}"/>`);
    if (opts.showDataLabels) {
      parts.push(`<text x="${n2(bx + bw + 8)}" y="${n2(cy + 4.5)}" fill="${idx === 0 ? theme.series[0] : theme.ink}" font-family="${esc(theme.fontMono)}" font-size="12.5" font-weight="700">${esc(formatCompactNumber(d.val, opts.unitPrefix, opts.unitSuffix))}</text>`);
    }
  });
}

/* ================= 4. GROUPED VERTICAL BAR ================= */
function renderGroupedBar(parts, categories, series, box, theme, opts) {
  const allVals = series.flatMap((s) => s.values.filter(Number.isFinite));
  const scale = niceScale(Math.min(0, ...allVals), Math.max(0, ...allVals), 6, true);
  const yLabelW = Math.max(...scale.ticks.map((t) => estimateTextWidth(formatCompactNumber(t, opts.unitPrefix, opts.unitSuffix), 12)), 40);

  const pLeft = box.left + yLabelW + 12;
  const pRight = box.right;
  const pTop = box.top + 10;
  const pBottom = box.bottom - 26;
  const pW = Math.max(100, pRight - pLeft);
  const pH = Math.max(80, pBottom - pTop);
  const yOf = (v) => pBottom - ((v - scale.min) / (scale.max - scale.min)) * pH;
  const zeroY = n2(yOf(0));

  for (const t of scale.ticks) {
    const y = n2(yOf(t));
    const isZero = Math.abs(t) < 1e-9;
    parts.push(`<line x1="${n2(pLeft)}" y1="${y}" x2="${n2(pRight)}" y2="${y}" stroke="${isZero ? theme.axis : theme.grid}" stroke-width="${isZero ? 1.3 : 1}" ${isZero ? '' : 'stroke-dasharray="3 3"'}/>`);
    parts.push(`<text x="${n2(pLeft - 10)}" y="${n2(y + 4)}" text-anchor="end" fill="${theme.muted}" font-family="${esc(theme.fontMono)}" font-size="12">${esc(formatCompactNumber(t, opts.unitPrefix, opts.unitSuffix))}</text>`);
  }

  const groupW = pW / Math.max(1, categories.length);
  const innerW = groupW * 0.72;
  const barGap = 4;
  const barW = Math.max(6, (innerW - barGap * (series.length - 1)) / series.length);

  categories.forEach((cat, cIdx) => {
    const gx = pLeft + cIdx * groupW + (groupW - innerW) / 2;
    series.forEach((s, sIdx) => {
      const val = s.values[cIdx];
      if (!Number.isFinite(val)) return;
      const yv = yOf(val);
      const top = n2(Math.min(zeroY, yv));
      const h = n2(Math.max(2, Math.abs(yv - zeroY)));
      const bx = n2(gx + sIdx * (barW + barGap));
      const color = theme.series[sIdx % theme.series.length];
      parts.push(`<rect x="${bx}" y="${top}" width="${n2(barW)}" height="${h}" rx="2.5" fill="${color}"/>`);
      if (opts.showDataLabels && categories.length * series.length <= 24) {
        parts.push(`<text x="${n2(bx + barW / 2)}" y="${n2(top - 6)}" text-anchor="middle" fill="${theme.inkSoft}" font-family="${esc(theme.fontMono)}" font-size="11" font-weight="600">${esc(formatCompactNumber(val, opts.unitPrefix, opts.unitSuffix))}</text>`);
      }
    });
    parts.push(`<text x="${n2(pLeft + (cIdx + 0.5) * groupW)}" y="${n2(pBottom + 20)}" text-anchor="middle" fill="${theme.inkSoft}" font-family="${esc(theme.fontBody)}" font-size="12.5" font-weight="600">${esc(cat)}</text>`);
  });
}

/* ================= 5. EDITORIAL TWO-PERIOD SLOPEGRAPH ================= */
function renderSlopegraph(parts, categories, series, box, theme, opts) {
  const sL = series[0];
  const sR = series[series.length - 1];
  const items = categories.map((label, i) => ({
    label,
    vL: sL.values[i],
    vR: sR.values[i]
  })).filter((d) => Number.isFinite(d.vL) && Number.isFinite(d.vR));

  const allVals = items.flatMap((d) => [d.vL, d.vR]);
  const scale = niceScale(Math.min(...allVals), Math.max(...allVals), 5, false);

  const sideW = Math.min(240, Math.max(150, box.width * 0.28));
  const xL = n2(box.left + sideW);
  const xR = n2(box.right - sideW);
  const pTop = box.top + 28;
  const pBottom = box.bottom - 14;
  const yOf = (v) => pBottom - ((v - scale.min) / (scale.max - scale.min)) * (pBottom - pTop);

  // Column axis spines & period headers
  parts.push(`<line x1="${xL}" y1="${n2(pTop - 8)}" x2="${xL}" y2="${n2(pBottom + 8)}" stroke="${theme.axis}" stroke-width="1.3" stroke-opacity="0.45"/>`);
  parts.push(`<line x1="${xR}" y1="${n2(pTop - 8)}" x2="${xR}" y2="${n2(pBottom + 8)}" stroke="${theme.axis}" stroke-width="1.3" stroke-opacity="0.45"/>`);
  parts.push(`<text x="${xL}" y="${n2(pTop - 16)}" text-anchor="middle" fill="${theme.ink}" font-family="${esc(theme.fontBody)}" font-size="14" font-weight="700">${esc(sL.name)}</text>`);
  parts.push(`<text x="${xR}" y="${n2(pTop - 16)}" text-anchor="middle" fill="${theme.ink}" font-family="${esc(theme.fontBody)}" font-size="14" font-weight="700">${esc(sR.name)}</text>`);

  // Find steepest positive mover to highlight in accent
  let topIdx = 0;
  let topGain = -Infinity;
  items.forEach((d, i) => {
    if (d.vR - d.vL > topGain) { topGain = d.vR - d.vL; topIdx = i; }
  });

  const leftItems = items.map((d, i) => ({ id: `l-${i}`, targetY: yOf(d.vL), idx: i }));
  const rightItems = items.map((d, i) => ({ id: `r-${i}`, targetY: yOf(d.vR), idx: i }));
  const placedL = solveVerticalCollisions(leftItems, 20, pTop, pBottom);
  const placedR = solveVerticalCollisions(rightItems, 20, pTop, pBottom);

  items.forEach((d, i) => {
    const isTop = i === topIdx;
    const color = isTop ? theme.series[0] : theme.series[(i % (theme.series.length - 1)) + 1];
    const yL = n2(yOf(d.vL));
    const yR = n2(yOf(d.vR));
    parts.push(`<line x1="${xL}" y1="${yL}" x2="${xR}" y2="${yR}" stroke="${color}" stroke-width="${isTop ? 3.2 : 2}" stroke-opacity="${isTop ? 1 : 0.78}"/>`);
    parts.push(`<circle cx="${xL}" cy="${yL}" r="${isTop ? 5 : 3.8}" fill="${color}"/>`);
    parts.push(`<circle cx="${xR}" cy="${yR}" r="${isTop ? 5 : 3.8}" fill="${color}"/>`);

    const ly = n2(placedL[i].y);
    const ry = n2(placedR[i].y);
    const lVal = formatCompactNumber(d.vL, opts.unitPrefix, opts.unitSuffix);
    const rVal = formatCompactNumber(d.vR, opts.unitPrefix, opts.unitSuffix);
    parts.push(`<text x="${n2(xL - 12)}" y="${n2(ly + 4)}" text-anchor="end" fill="${isTop ? color : theme.inkSoft}" font-family="${esc(theme.fontBody)}" font-size="13" font-weight="${isTop ? '700' : '600'}">${esc(d.label)} <tspan font-family="${esc(theme.fontMono)}">${esc(lVal)}</tspan></text>`);
    parts.push(`<text x="${n2(xR + 12)}" y="${n2(ry + 4)}" text-anchor="start" fill="${isTop ? color : theme.inkSoft}" font-family="${esc(theme.fontBody)}" font-size="13" font-weight="${isTop ? '700' : '600'}"><tspan font-family="${esc(theme.fontMono)}">${esc(rVal)}</tspan> ${esc(d.label)}</text>`);
  });
}

function lastFinite(arr) {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (Number.isFinite(arr[i])) return arr[i];
  }
  return NaN;
}
