import { PDFDocument } from 'pdf-lib';
import { PLAN_VIEWBOX } from '../data/jardinesDelSolPlanData';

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

/**
 * Exporta el plano oficial de Jardines del Sol a PDF de alta resolucion
 * respetando exactamente el filtro seleccionado (Todo el plano, Disponibles,
 * Reservados o Vendidos) y los colores/intensidad configurados, sin encabezados extra.
 */
export async function exportPlanToPdf({
  baseCanvas = null,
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
  const planW = viewBox?.width || PLAN_VIEWBOX.width;   // 1191 pt
  const planH = viewBox?.height || PLAN_VIEWBOX.height;  // 1684 pt

  // 1. Prepare offscreen HiDPI canvas (use ultra-crisp 4x scale for Lotezaso fine lettering on desktop)
  const exportCanvas = document.createElement('canvas');
  let cw;
  let ch;

  const isLotezaso = String(planFilePrefix || '').toUpperCase().includes('LOTEZASO');
  const lowRam = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4;
  const targetScale = isLotezaso ? (lowRam ? 2.6 : 4.0) : (lowRam ? 2.2 : 2.8);

  const hasReadyBaseCanvas =
    baseCanvas &&
    baseCanvas.width >= planW * targetScale * 0.92 &&
    baseCanvas.height >= planH * targetScale * 0.92;

  if (hasReadyBaseCanvas) {
    cw = baseCanvas.width;
    ch = baseCanvas.height;
  } else {
    cw = Math.round(planW * targetScale);
    ch = Math.round(planH * targetScale);
  }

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

  // 2. Paint filtered lot polygons over the plan using 'multiply' so black AutoCAD numbers & lines stay 100% crisp
  const scaleX = cw / planW;
  const scaleY = ch / planH;
  const effectiveFillAlpha = Math.min(0.85, Math.max(0.25, Number(fillOpacity) || 0.45));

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

    // Fill with multiply so lot text and measurements remain razor-sharp black
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = effectiveFillAlpha;
    ctx.fillStyle = color;
    ctx.fill();

    // Crisp colored outline for visual clarity
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.min(0.95, effectiveFillAlpha + 0.35);
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    coloredCount += 1;
  });

  ctx.restore();

  // 3. Encode high-resolution JPEG (fast & light on low-end PCs, ultra-crisp at 200-300+ DPI)
  const jpegDataUrl = exportCanvas.toDataURL('image/jpeg', 0.92);
  const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

  // Immediately release offscreen canvas memory
  exportCanvas.width = 0;
  exportCanvas.height = 0;

  // 4. Build pure PDF document matching exact plan dimensions (1191 x 1684 pt), zero extra headers
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([planW, planH]);

  const embeddedPlan = await pdfDoc.embedJpg(jpegBytes);
  page.drawImage(embeddedPlan, {
    x: 0,
    y: 0,
    width: planW,
    height: planH
  });

  // 5. Save and trigger browser download
  const pdfBytes = await pdfDoc.save();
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
