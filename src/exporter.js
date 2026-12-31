/**
 * PlotPress Local Export Pipeline:
 *  - Clean Editable Vector SVG (.svg)
 *  - Print-Ready 300DPI / 4K High-DPI PNG (.png via Offscreen HTML5 Canvas @ 3x scale)
 *  - LaTeX / Typst publication figure snippet
 */

export function downloadSvg(svgMarkup, filenameBase = 'plotpress-chart') {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(filenameBase)}.svg`);
}

export function downloadPng(svgMarkup, width, height, scale = 2, filenameBase = 'plotpress-chart') {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('Canvas PNG export failed.'));
          triggerDownload(blob, `${sanitizeFilename(filenameBase)}_${canvas.width}x${canvas.height}.png`);
          resolve({ width: canvas.width, height: canvas.height });
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export function buildLatexSnippet(title, filenameBase = 'plotpress-chart') {
  const safe = sanitizeFilename(filenameBase);
  return [
    '\\begin{figure}[htbp]',
    '  \\centering',
    `  \\includegraphics[width=0.95\\linewidth]{${safe}.png}`,
    `  \\caption{${title || 'Publication Figure'}}`,
    `  \\label{fig:${safe}}`,
    '\\end{figure}'
  ].join('\n');
}

function triggerDownload(blob, filename) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeFilename(s) {
  return String(s || 'plotpress-chart')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'plotpress-chart';
}
