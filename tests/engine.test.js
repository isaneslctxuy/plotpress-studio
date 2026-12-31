import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTabularText, niceScale, computeSeriesStats, buildChartDataset } from '../engine/stats.js';
import { solveVerticalCollisions, buildMonotonePath } from '../engine/layout.js';
import { THEMES } from '../engine/themes.js';
import { renderChartSvg } from '../engine/svgRenderer.js';
import { PRESETS } from '../src/presets.js';

test('parseTabularText handles CSV, TSV, quoted fields, and JSON arrays', () => {
  const csv = parseTabularText('Name,Val\n"Alpha, Inc","$1,200"\nBeta,850');
  assert.deepEqual(csv.headers, ['Name', 'Val']);
  assert.equal(csv.rows[0][0], 'Alpha, Inc');
  assert.equal(csv.rows[0][1], '$1,200');

  const json = parseTabularText('[{"Q":"Q1","Rev":120},{"Q":"Q2","Rev":240}]');
  assert.deepEqual(json.headers, ['Q', 'Rev']);
  assert.equal(json.rows.length, 2);
});

test('niceScale produces clean monotonic human-readable ticks', () => {
  const sc = niceScale(0.09, 15.0, 6, false);
  assert.ok(sc.ticks.length >= 4 && sc.ticks.length <= 10);
  assert.ok(sc.min <= 0.09 && sc.max >= 15.0);
  for (let i = 1; i < sc.ticks.length; i++) {
    assert.ok(sc.ticks[i] > sc.ticks[i - 1]);
  }
});

test('computeSeriesStats computes exact OLS regression for linear series', () => {
  const st = computeSeriesStats([10, 20, 30, 40]);
  assert.equal(st.mean, 25);
  assert.ok(Math.abs(st.slope - 10) < 1e-9);
  assert.ok(Math.abs(st.intercept - 10) < 1e-9);
  assert.ok(Math.abs(st.r2 - 1) < 1e-9);
});

test('solveVerticalCollisions guarantees minimum gap even for identical targetY values', () => {
  const crowded = [
    { id: 'a', targetY: 100 },
    { id: 'b', targetY: 100 },
    { id: 'c', targetY: 102 },
    { id: 'd', targetY: 103 }
  ];
  const solved = solveVerticalCollisions(crowded, 20, 0, 400);
  const ys = solved.map((x) => x.y).sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) {
    assert.ok(ys[i] - ys[i - 1] >= 19.5, `overlap detected: ${ys[i]} - ${ys[i - 1]}`);
  }
});

test('buildMonotonePath generates smooth cubic SVG path without NaN', () => {
  const d = buildMonotonePath([{ x: 0, y: 100 }, { x: 50, y: 40 }, { x: 100, y: 60 }, { x: 150, y: 20 }]);
  assert.ok(d.startsWith('M 0 100 C '));
  assert.ok(!d.includes('NaN'));
});

test('renderChartSvg succeeds across all 5 chart types and all 6 studio themes', () => {
  const chartTypes = ['line_area', 'dumbbell', 'ranked_bar', 'grouped_bar', 'slope'];
  const preset = PRESETS.guofeng_ai_cost;
  const parsed = parseTabularText(preset.csv);
  const ds = buildChartDataset(parsed.headers, parsed.rows);

  for (const themeId of Object.keys(THEMES)) {
    for (const chartType of chartTypes) {
      const svg = renderChartSvg(ds, {
        themeId,
        chartType,
        title: preset.title,
        subtitle: preset.subtitle,
        showRefBand: true,
        showTrendline: true
      });
      assert.ok(svg.startsWith('<svg '), `Invalid SVG start for ${themeId}/${chartType}`);
      assert.ok(svg.endsWith('</svg>'), `Invalid SVG end for ${themeId}/${chartType}`);
      assert.ok(!svg.includes('NaN'), `NaN coordinate found in ${themeId}/${chartType}`);
      assert.ok(!svg.includes('undefined'), `undefined found in ${themeId}/${chartType}`);
    }
  }
});
