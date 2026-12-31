import { parseTabularText, buildChartDataset, formatCompactNumber } from '../engine/stats.js';
import { THEMES, ASPECT_RATIOS } from '../engine/themes.js';
import { renderChartSvg } from '../engine/svgRenderer.js';
import { PRESETS } from './presets.js';
import { downloadSvg, downloadPng, buildLatexSnippet } from './exporter.js';

const VERIFY_URL = 'https://citeready.crismon.studio/api/license/verify';
const STORAGE_KEY = 'plotpress_pro_key_v1';

const state = {
  presetKey: 'guofeng_ai_cost',
  themeId: 'guofeng_moyun',
  chartType: 'line_area',
  aspectRatio: '16:9',
  kicker: '',
  title: '',
  subtitle: '',
  source: '',
  unitPrefix: '',
  unitSuffix: '',
  sealText: '墨谱',
  showRefBand: true,
  showTrendline: true,
  showDataLabels: true,
  sortBars: true,
  rawData: '',
  isPro: Boolean(localStorage.getItem(STORAGE_KEY)),
  lastSvg: ''
};

const el = (id) => document.getElementById(id);

function init() {
  renderPresetChips();
  renderThemeGrid();
  bindEvents();
  updateProUi();
  loadPreset('guofeng_ai_cost');
}

function renderPresetChips() {
  const host = el('presetBar');
  host.innerHTML = '';
  for (const [key, p] of Object.entries(PRESETS)) {
    const btn = document.createElement('button');
    btn.className = 'preset-chip';
    btn.dataset.preset = key;
    btn.textContent = p.label;
    btn.onclick = () => loadPreset(key);
    host.appendChild(btn);
  }
}

function renderThemeGrid() {
  const host = el('themeGrid');
  host.innerHTML = '';
  for (const t of Object.values(THEMES)) {
    const btn = document.createElement('button');
    btn.className = 'theme-card';
    btn.dataset.theme = t.id;
    const sw = [t.bg, t.series[0], t.series[1], t.series[2]]
      .map((c) => `<span class="swatch" style="background:${c}"></span>`)
      .join('');
    btn.innerHTML = `<div class="theme-swatches">${sw}</div><span class="theme-label">${t.shortName}</span>`;
    btn.onclick = () => {
      state.themeId = t.id;
      if (t.isGuofeng && t.sealText) {
        state.sealText = t.sealText;
        el('inpSeal').value = t.sealText;
      }
      syncActiveControls();
      render();
    };
    host.appendChild(btn);
  }
}

function loadPreset(key) {
  const p = PRESETS[key];
  if (!p) return;
  state.presetKey = key;
  state.themeId = p.themeId;
  state.chartType = p.chartType;
  state.aspectRatio = p.aspectRatio;
  state.kicker = p.kicker;
  state.title = p.title;
  state.subtitle = p.subtitle;
  state.source = p.source;
  state.unitPrefix = p.unitPrefix;
  state.unitSuffix = p.unitSuffix;
  state.sealText = p.sealText || '墨谱';
  state.showRefBand = p.showRefBand;
  state.showTrendline = p.showTrendline;
  state.rawData = p.csv;

  el('selRatio').value = state.aspectRatio;
  el('inpKicker').value = state.kicker;
  el('inpTitle').value = state.title;
  el('inpSubtitle').value = state.subtitle;
  el('inpSource').value = state.source;
  el('inpPrefix').value = state.unitPrefix;
  el('inpSuffix').value = state.unitSuffix;
  el('inpSeal').value = state.sealText;
  el('chkRefBand').checked = state.showRefBand;
  el('chkTrendline').checked = state.showTrendline;
  el('txtData').value = state.rawData;

  syncActiveControls();
  render();
}

function syncActiveControls() {
  document.querySelectorAll('.preset-chip').forEach((b) => {
    b.classList.toggle('active', b.dataset.preset === state.presetKey);
  });
  document.querySelectorAll('.theme-card').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === state.themeId);
  });
  document.querySelectorAll('.type-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.type === state.chartType);
  });
}

function bindEvents() {
  document.querySelectorAll('.type-btn').forEach((b) => {
    b.onclick = () => {
      state.chartType = b.dataset.type;
      syncActiveControls();
      render();
    };
  });

  const wireInput = (id, key, isBool = false) => {
    el(id).addEventListener(isBool ? 'change' : 'input', (e) => {
      state[key] = isBool ? e.target.checked : e.target.value;
      render();
    });
  };
  wireInput('selRatio', 'aspectRatio');
  wireInput('inpKicker', 'kicker');
  wireInput('inpTitle', 'title');
  wireInput('inpSubtitle', 'subtitle');
  wireInput('inpSource', 'source');
  wireInput('inpPrefix', 'unitPrefix');
  wireInput('inpSuffix', 'unitSuffix');
  wireInput('inpSeal', 'sealText');
  wireInput('txtData', 'rawData');
  wireInput('chkRefBand', 'showRefBand', true);
  wireInput('chkTrendline', 'showTrendline', true);
  wireInput('chkLabels', 'showDataLabels', true);
  wireInput('chkSortBars', 'sortBars', true);

  // Drag-and-drop & File Upload for CSV/TSV/JSON
  el('fileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) readUploadedFile(file);
  });
  const stage = el('canvasStage');
  stage.addEventListener('dragover', (e) => { e.preventDefault(); });
  stage.addEventListener('drop', (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) readUploadedFile(file);
  });

  // Exports
  el('btnExportPngFree').onclick = async () => {
    const ratio = ASPECT_RATIOS[state.aspectRatio] || ASPECT_RATIOS['16:9'];
    setStatus('Rendering standard PNG...');
    await downloadPng(state.lastSvg, ratio.width, ratio.height, 1.5, state.title);
    setStatus('Exported standard PNG locally.');
  };

  el('btnExportPng4k').onclick = async () => {
    if (!requirePro()) return;
    const ratio = ASPECT_RATIOS[state.aspectRatio] || ASPECT_RATIOS['16:9'];
    setStatus('Rendering 300DPI 4K PNG...');
    const res = await downloadPng(state.lastSvg, ratio.width, ratio.height, 3, state.title);
    setStatus(`Exported print-ready ${res.width}×${res.height} PNG!`);
  };

  el('btnExportSvg').onclick = () => {
    if (!requirePro()) return;
    downloadSvg(state.lastSvg, state.title);
    setStatus('Exported 100% editable vector SVG (ready for Figma / Illustrator).');
  };

  el('btnCopyLatex').onclick = async () => {
    if (!requirePro()) return;
    const tex = buildLatexSnippet(state.title, state.title);
    await navigator.clipboard.writeText(tex);
    setStatus('LaTeX figure snippet copied to clipboard.');
  };

  // License Modal
  el('btnLicense').onclick = () => openModal();
  el('btnCloseModal').onclick = () => { el('licenseModal').hidden = true; };
  el('btnVerifyKey').onclick = () => verifyLicense();
}

function readUploadedFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    state.rawData = String(reader.result || '');
    el('txtData').value = state.rawData;
    setStatus(`Loaded ${file.name} locally (${file.size.toLocaleString()} bytes)`);
    render();
  };
  reader.readAsText(file, 'utf-8');
}

function render() {
  const parsed = parseTabularText(state.rawData);
  const dataset = buildChartDataset(parsed.headers, parsed.rows);
  const svg = renderChartSvg(dataset, state);
  state.lastSvg = svg;
  el('svgHost').innerHTML = svg;

  // Live statistical summary strip
  const s0 = dataset.series[0];
  if (s0 && s0.stats.count > 0) {
    const st = s0.stats;
    el('statsStrip').innerHTML = `
      <span>Series: <strong>${dataset.series.length}</strong> (${dataset.categories.length} rows)</span>
      <span>Primary Mean: <strong>${formatCompactNumber(st.mean, state.unitPrefix, state.unitSuffix)}</strong></span>
      <span>Std Dev (σ): <strong>${formatCompactNumber(st.stdDev, state.unitPrefix, state.unitSuffix)}</strong></span>
      <span>Range: <strong>${formatCompactNumber(st.min, state.unitPrefix, state.unitSuffix)} → ${formatCompactNumber(st.max, state.unitPrefix, state.unitSuffix)}</strong></span>
      <span>OLS R²: <strong>${st.r2.toFixed(3)}</strong></span>
    `;
  } else {
    el('statsStrip').innerHTML = '<span>Paste CSV, TSV, or JSON array to compute live statistics.</span>';
  }
}

function setStatus(msg) {
  el('exportStatus').textContent = msg;
}

function requirePro() {
  if (state.isPro) return true;
  openModal();
  return false;
}

function openModal() {
  el('licenseMsg').textContent = state.isPro ? 'PlotPress Pro is active on this browser.' : '';
  el('inpLicenseKey').value = localStorage.getItem(STORAGE_KEY) || '';
  el('licenseModal').hidden = false;
}

function updateProUi() {
  if (state.isPro) {
    el('btnLicense').textContent = '★ Pro Active';
    el('btnUpgrade').style.display = 'none';
    document.querySelectorAll('.pro-tag').forEach((t) => { t.style.display = 'none'; });
  }
}

async function verifyLicense() {
  const key = el('inpLicenseKey').value.trim();
  if (key.length < 8) {
    el('licenseMsg').textContent = 'Please enter a valid Creem license key.';
    return;
  }
  el('licenseMsg').textContent = 'Verifying license key...';
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, instanceName: 'plotpress-web', product: 'plotpress' })
    });
    const data = await res.json();
    if (data.valid || data.status === 'active') {
      localStorage.setItem(STORAGE_KEY, key);
      state.isPro = true;
      updateProUi();
      render();
      el('licenseMsg').textContent = 'Unlocked! All Pro exports & watermark removal active.';
      setTimeout(() => { el('licenseModal').hidden = true; }, 900);
    } else {
      el('licenseMsg').textContent = data.error || 'License key invalid. Please check your Creem receipt.';
    }
  } catch (err) {
    el('licenseMsg').textContent = 'Network verification error: ' + err.message;
  }
}

init();
