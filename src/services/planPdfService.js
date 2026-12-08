import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { PLAN_VIEWBOX } from '../data/jardinesDelSolPlanData';

const hexToPdfRgb = (hex) => {
  const clean = String(hex || '#0f172a').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(r, g, b);
};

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

const FILTER_LABELS = {
  TODOS: { label: 'Todo el plano (Todos los estados)', fileTag: 'Completo' },
  DISPONIBLE: { label: 'Solo Disponibles', fileTag: 'Disponibles' },
  RESERVADO: { label: 'Solo Reservados', fileTag: 'Reservados' },
  VENDIDO: { label: 'Solo Vendidos', fileTag: 'Vendidos' }
};

/**
 * Exporta el plano oficial de Jardines del Sol a PDF de alta resolucion
 * respetando exactamente el filtro seleccionado (Todo el plano, Disponibles,
 * Reservados o Vendidos) y los colores/intensidad configurados.
 */
export async function exportPlanToPdf({
  baseCanvas = null,
  lots = [],
  filterMode = 'TODOS',
  etapaFilter = 'TODAS',
  activeMzFilter = '',
  statusColors = {
    DISPONIBLE: '#10b981',
    RESERVADO: '#eab308',
    VENDIDO: '#ef4444'
  },
  fillOpacity = 0.45,
  stats = { total: 0, disponible: 0, reservado: 0, vendido: 0 }
}) {
  const planW = PLAN_VIEWBOX.width;   // 1191 pt
  const planH = PLAN_VIEWBOX.height;  // 1684 pt

  // 1. Prepare offscreen HiDPI canvas (reuse already-rasterized canvas if high-res, else rasterize SVG)
  const exportCanvas = document.createElement('canvas');
  let cw;
  let ch;

  const hasReadyBaseCanvas =
    baseCanvas && baseCanvas.width >= planW * 1.5 && baseCanvas.height >= planH * 1.5;

  if (hasReadyBaseCanvas) {
    cw = baseCanvas.width;
    ch = baseCanvas.height;
  } else {
    const lowRam = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4;
    const renderScale = lowRam ? 2.2 : 2.6;
    cw = Math.round(planW * renderScale);
    ch = Math.round(planH * renderScale);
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
    const svgImg = await loadSvgImage('/planos/jardines-del-sol.svg');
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

  // 4. Build PDF document with dedicated 64pt header/legend bar above the untouched 1191x1684 plan
  const headerH = 64;
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([planW, planH + headerH]);

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Embed plan image below the header (zero cropping or overlap on the AutoCAD plan)
  const embeddedPlan = await pdfDoc.embedJpg(jpegBytes);
  page.drawImage(embeddedPlan, {
    x: 0,
    y: 0,
    width: planW,
    height: planH
  });

  // Top Header / Legend Band
  const headerY = planH;
  page.drawRectangle({
    x: 0,
    y: headerY,
    width: planW,
    height: headerH,
    color: rgb(0.973, 0.98, 0.988)
  });

  // Bottom separator line of header
  page.drawLine({
    start: { x: 0, y: headerY },
    end: { x: planW, y: headerY },
    thickness: 1.2,
    color: rgb(0.796, 0.835, 0.882)
  });

  // Brand emerald accent bar on left edge of header
  page.drawRectangle({
    x: 0,
    y: headerY,
    width: 8,
    height: headerH,
    color: hexToPdfRgb('#047857')
  });

  const filterMeta = FILTER_LABELS[filterMode] || FILTER_LABELS.TODOS;
  const todayStr = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const etapaLabel = etapaFilter !== 'TODAS' ? ` | Etapa ${etapaFilter}` : '';
  const mzLabel = activeMzFilter ? ` | Manzana ${activeMzFilter}` : '';

  page.drawText('PLANO DE LOTIZACION - JARDINES DEL SOL (ECOSOL INMOBILIARIA)', {
    x: 24,
    y: headerY + 38,
    size: 15,
    font: fontBold,
    color: rgb(0.059, 0.09, 0.165)
  });

  page.drawText(
    `Filtro aplicado: ${filterMeta.label}${etapaLabel}${mzLabel}   |   Fecha: ${todayStr}`,
    {
      x: 24,
      y: headerY + 17,
      size: 10.5,
      font: fontRegular,
      color: rgb(0.278, 0.333, 0.412)
    }
  );

  // Legend items on the right side of the header
  const legendItems =
    filterMode === 'TODOS'
      ? [
          { label: `Disponible (${stats.disponible})`, color: statusColors.DISPONIBLE },
          { label: `Reservado (${stats.reservado})`, color: statusColors.RESERVADO },
          { label: `Vendido (${stats.vendido})`, color: statusColors.VENDIDO },
          { label: `Total: ${stats.total}`, color: '#0f172a', noBox: true }
        ]
      : [
          {
            label: `${
              filterMode === 'DISPONIBLE'
                ? 'Disponibles'
                : filterMode === 'RESERVADO'
                  ? 'Reservados'
                  : 'Vendidos'
            }: ${coloredCount} lotes`,
            color: statusColors[filterMode] || '#0f172a'
          },
          { label: `Total plano: ${stats.total}`, color: '#475569', noBox: true }
        ];

  // Measure total width from right margin to align cleanly
  const fontSizeLegend = 10.5;
  const swatchSize = 11;
  const itemGap = 18;
  const itemMetrics = legendItems.map((item) => {
    const textW = fontBold.widthOfTextAtSize(item.label, fontSizeLegend);
    const totalW = (item.noBox ? 0 : swatchSize + 6) + textW;
    return { ...item, totalW };
  });
  const totalLegendWidth =
    itemMetrics.reduce((acc, m) => acc + m.totalW, 0) + itemGap * Math.max(0, itemMetrics.length - 1);

  let cursorX = planW - 24 - totalLegendWidth;
  const legendCenterY = headerY + 26;

  itemMetrics.forEach((item) => {
    if (!item.noBox) {
      page.drawRectangle({
        x: cursorX,
        y: legendCenterY - 1,
        width: swatchSize,
        height: swatchSize,
        color: hexToPdfRgb(item.color),
        borderColor: rgb(0.15, 0.2, 0.28),
        borderWidth: 0.6
      });
      cursorX += swatchSize + 6;
    }

    page.drawText(item.label, {
      x: cursorX,
      y: legendCenterY + 1,
      size: fontSizeLegend,
      font: fontBold,
      color: item.noBox ? rgb(0.278, 0.333, 0.412) : rgb(0.059, 0.09, 0.165)
    });

    cursorX += fontBold.widthOfTextAtSize(item.label, fontSizeLegend) + itemGap;
  });

  // 5. Save and trigger browser download
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const isoDate = new Date().toISOString().slice(0, 10);
  const mzPart = activeMzFilter ? `_Mz_${activeMzFilter.replace(/[^A-Z0-9]/gi, '')}` : '';
  const filename = `Plano_Jardines_del_Sol_${filterMeta.fileTag}${mzPart}_${isoDate}.pdf`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { filename, coloredCount };
}
