import { PDFDocument, PDFName, PDFArray, PDFDict, PDFNumber } from 'pdf-lib';
import { PLAN_VIEWBOX } from '../data/jardinesDelSolPlanData';

// In-memory cache of base vector PDF bytes so repeated exports (Todos / Disponibles / Vendidos) are instant
const basePdfCache = new globalThis.Map();

const loadSvgImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

const parsePoints = (pointsStr) => {
  if (!pointsStr) return [];
  return pointsStr
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
    })
    .filter(Boolean);
};

const hexToPdfRgb = (hex) => {
  const clean = String(hex || '#10b981').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return '0.0627 0.7255 0.5059';
  }
  return `${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)}`;
};

const dataUrlToUint8Array = (dataUrl) => {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const FILTER_TAGS = {
  TODOS: 'Completo',
  DISPONIBLE: 'Disponibles',
  RESERVADO: 'Reservados',
  BLOQUEADO: 'Bloqueados',
  VENDIDO: 'Vendidos'
};

async function fetchBasePdfBytes(pdfUrl) {
  if (basePdfCache.has(pdfUrl)) {
    return basePdfCache.get(pdfUrl);
  }
  const res = await fetch(pdfUrl);
  if (!res.ok) {
    throw new Error(`No se pudo cargar el PDF base (${res.status})`);
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  basePdfCache.set(pdfUrl, buf);
  return buf;
}

/**
 * Genera el PDF 100% VECTORIAL sobre el plano original (calidad infinita al hacer zoom,
 * colores idénticos a la plataforma con transparencia normal source-over y consumo mínimo de RAM).
 */
export async function buildVectorPlanPdfBytes({
  basePdfBytes,
  viewBox = PLAN_VIEWBOX,
  lots = [],
  filterMode = 'TODOS',
  etapaFilter = 'TODAS',
  activeMzFilter = '',
  statusColors = {
    DISPONIBLE: '#10b981',
    RESERVADO: '#eab308',
    BLOQUEADO: '#7e22ce',
    VENDIDO: '#ef4444'
  },
  fillOpacity = 0.45
}) {
  const pdfDoc = await PDFDocument.load(basePdfBytes);
  const page = pdfDoc.getPage(0);
  const { width: pageW, height: pageH } = page.getSize();
  const planW = viewBox?.width || pageW || PLAN_VIEWBOX.width;
  const planH = viewBox?.height || pageH || PLAN_VIEWBOX.height;
  const scaleX = pageW / planW;
  const scaleY = pageH / planH;

  // Exact same fill opacity as PlansView SVG overlay (normal source-over blend, never multiply)
  const fillAlpha = Math.min(0.85, Math.max(0.15, Number(fillOpacity) || 0.45));
  const strokeAlpha = Math.min(1.0, Math.max(0.85, fillAlpha + 0.45));

  // Register dedicated ExtGState (/EcosolLotGS) with Normal blend mode & exact alpha
  const gsName = 'EcosolLotGS';
  const gsDict = pdfDoc.context.obj({
    Type: PDFName.of('ExtGState'),
    ca: PDFNumber.of(Number(fillAlpha.toFixed(3))),
    CA: PDFNumber.of(Number(strokeAlpha.toFixed(3))),
    BM: PDFName.of('Normal')
  });
  const gsRef = pdfDoc.context.register(gsDict);

  let resources = page.node.lookupMaybe(PDFName.of('Resources'), PDFDict);
  if (!resources) {
    resources = pdfDoc.context.obj({});
    page.node.set(PDFName.of('Resources'), resources);
  }
  let extGStates = resources.lookupMaybe(PDFName.of('ExtGState'), PDFDict);
  if (!extGStates) {
    extGStates = pdfDoc.context.obj({});
    resources.set(PDFName.of('ExtGState'), extGStates);
  }
  extGStates.set(PDFName.of(gsName), gsRef);

  // Build compact vector polygon overlay stream directly in PDF page coordinates
  const lines = [
    'q',
    `/${gsName} gs`,
    '1 J',
    '1 j',
    '0.45 w'
  ];

  let lastRgb = '';
  let coloredCount = 0;

  lots.forEach((lot) => {
    const matchesEtapa = etapaFilter === 'TODAS' || String(lot.etapa) === String(etapaFilter);
    const matchesStatus = filterMode === 'TODOS' || lot.estado === filterMode;
    const matchesMz = !activeMzFilter || lot.mz === activeMzFilter;

    if (!matchesEtapa || !matchesStatus || !matchesMz) return;

    const pts = parsePoints(lot.points);
    if (pts.length < 3) return;

    const rgb = hexToPdfRgb(statusColors[lot.estado] || '#10b981');
    if (rgb !== lastRgb) {
      lines.push(`${rgb} rg`);
      lines.push(`${rgb} RG`);
      lastRgb = rgb;
    }

    const x0 = (pts[0][0] * scaleX).toFixed(2);
    const y0 = (pageH - pts[0][1] * scaleY).toFixed(2);
    let pathCmd = `${x0} ${y0} m`;
    for (let i = 1; i < pts.length; i += 1) {
      const xi = (pts[i][0] * scaleX).toFixed(2);
      const yi = (pageH - pts[i][1] * scaleY).toFixed(2);
      pathCmd += ` ${xi} ${yi} l`;
    }
    // h = closepath, B = fill (using ca) and stroke (using CA) with Normal source-over blending
    lines.push(`${pathCmd} h B`);
    coloredCount += 1;
  });

  lines.push('Q');

  if (coloredCount > 0) {
    const overlayStream = pdfDoc.context.flateStream(lines.join('\n') + '\n');
    const overlayRef = pdfDoc.context.register(overlayStream);

    const existingContents = page.node.get(PDFName.of('Contents'));
    if (existingContents instanceof PDFArray) {
      existingContents.push(overlayRef);
    } else if (existingContents) {
      const arr = PDFArray.withContext(pdfDoc.context);
      arr.push(existingContents);
      arr.push(overlayRef);
      page.node.set(PDFName.of('Contents'), arr);
    } else {
      page.node.set(PDFName.of('Contents'), overlayRef);
    }
  }

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, coloredCount };
}

/**
 * Fallback raster solo si el PDF vectorial base no está disponible.
 * Usa source-over normal para respetar exactamente los colores de la plataforma.
 */
async function buildFallbackRasterPdfBytes({
  baseCanvas = null,
  svgUrl = '/planos/jardines-del-sol.svg?v=2',
  viewBox = PLAN_VIEWBOX,
  lots = [],
  filterMode = 'TODOS',
  etapaFilter = 'TODAS',
  activeMzFilter = '',
  statusColors = {
    DISPONIBLE: '#10b981',
    RESERVADO: '#eab308',
    BLOQUEADO: '#7e22ce',
    VENDIDO: '#ef4444'
  },
  fillOpacity = 0.45
}) {
  const planW = viewBox?.width || PLAN_VIEWBOX.width;
  const planH = viewBox?.height || PLAN_VIEWBOX.height;

  const exportCanvas = document.createElement('canvas');
  const lowRam = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4;
  const targetScale = lowRam ? 2.4 : 3.5;

  const hasReadyBaseCanvas =
    baseCanvas &&
    baseCanvas.width >= planW * targetScale * 0.9 &&
    baseCanvas.height >= planH * targetScale * 0.9;

  const cw = hasReadyBaseCanvas ? baseCanvas.width : Math.round(planW * targetScale);
  const ch = hasReadyBaseCanvas ? baseCanvas.height : Math.round(planH * targetScale);

  exportCanvas.width = cw;
  exportCanvas.height = ch;

  const ctx = exportCanvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo para exportar el PDF.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (hasReadyBaseCanvas) {
    ctx.drawImage(baseCanvas, 0, 0, cw, ch);
  } else {
    const svgImg = await loadSvgImage(svgUrl);
    ctx.drawImage(svgImg, 0, 0, cw, ch);
  }

  const scaleX = cw / planW;
  const scaleY = ch / planH;
  const effectiveFillAlpha = Math.min(0.85, Math.max(0.15, Number(fillOpacity) || 0.45));

  ctx.save();
  ctx.scale(scaleX, scaleY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  let coloredCount = 0;

  lots.forEach((lot) => {
    const matchesEtapa = etapaFilter === 'TODAS' || String(lot.etapa) === String(etapaFilter);
    const matchesStatus = filterMode === 'TODOS' || lot.estado === filterMode;
    const matchesMz = !activeMzFilter || lot.mz === activeMzFilter;

    if (!matchesEtapa || !matchesStatus || !matchesMz) return;

    const pts = parsePoints(lot.points);
    if (pts.length < 3) return;

    const color = statusColors[lot.estado] || '#10b981';

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();

    // Standard source-over alpha blending matching exact platform SVG colors
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = effectiveFillAlpha;
    ctx.fillStyle = color;
    ctx.fill();

    ctx.globalAlpha = Math.min(1, effectiveFillAlpha + 0.45);
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.45;
    ctx.stroke();

    coloredCount += 1;
  });

  ctx.restore();

  const jpegDataUrl = exportCanvas.toDataURL('image/jpeg', 0.94);
  const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

  exportCanvas.width = 0;
  exportCanvas.height = 0;

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([planW, planH]);
  const embeddedPlan = await pdfDoc.embedJpg(jpegBytes);
  page.drawImage(embeddedPlan, { x: 0, y: 0, width: planW, height: planH });

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, coloredCount };
}

/**
 * Exporta el plano oficial (ECOSOL o Lotezaso) a PDF 100% VECTORIAL
 * respetando exactamente los colores de la plataforma, la intensidad de relleno
 * y el filtro seleccionado (Todo el plano, Disponibles, Reservados, Bloqueados o Vendidos).
 */
export async function exportPlanToPdf({
  baseCanvas = null,
  pdfUrl = '',
  svgUrl = '/planos/jardines-del-sol.svg?v=2',
  planFilePrefix = 'Plano_Jardines_del_Sol',
  viewBox = PLAN_VIEWBOX,
  lots = [],
  filterMode = 'TODOS',
  etapaFilter = 'TODAS',
  activeMzFilter = '',
  statusColors = {
    DISPONIBLE: '#10b981',
    RESERVADO: '#eab308',
    BLOQUEADO: '#7e22ce',
    VENDIDO: '#ef4444'
  },
  fillOpacity = 0.45
}) {
  let result;

  if (pdfUrl) {
    try {
      const basePdfBytes = await fetchBasePdfBytes(pdfUrl);
      result = await buildVectorPlanPdfBytes({
        basePdfBytes,
        viewBox,
        lots,
        filterMode,
        etapaFilter,
        activeMzFilter,
        statusColors,
        fillOpacity
      });
    } catch (vecErr) {
      console.warn('Fallo la exportacion vectorial directa, usando respaldo alta resolucion:', vecErr);
      result = await buildFallbackRasterPdfBytes({
        baseCanvas,
        svgUrl,
        viewBox,
        lots,
        filterMode,
        etapaFilter,
        activeMzFilter,
        statusColors,
        fillOpacity
      });
    }
  } else {
    result = await buildFallbackRasterPdfBytes({
      baseCanvas,
      svgUrl,
      viewBox,
      lots,
      filterMode,
      etapaFilter,
      activeMzFilter,
      statusColors,
      fillOpacity
    });
  }

  const { pdfBytes, coloredCount } = result;
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const fileTag = FILTER_TAGS[filterMode] || 'Completo';
  const isoDate = new Date().toISOString().slice(0, 10);
  const mzPart = activeMzFilter ? `_Mz_${activeMzFilter.replace(/[^A-Z0-9]/gi, '')}` : '';
  const filename = `${planFilePrefix}_${fileTag}${mzPart}_${isoDate}.pdf`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { filename, coloredCount };
}
