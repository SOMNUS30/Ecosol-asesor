import { PDFDocument } from 'pdf-lib';
import {
  generateConvenioPdf,
  resolveSingleLeadProject,
  formatMoneyNumber,
  parseMoneyValue
} from './convenioPdfService.js';
import { generateOfficialChecklistPdf } from './checklistPdfService.js';

// Dimensiones exactas A4 vertical en puntos PDF (72 dpi)
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;
export const A4_ASPECT_RATIO = A4_WIDTH_PT / A4_HEIGHT_PT; // ~0.70707

/**
 * Determina si el lead ya cuenta con inicial completa (venta cerrada / contado o cuota inicial registrada).
 */
export function hasCompletedInitial(lead) {
  if (!lead) return false;
  return lead.status === 'cerrado' || Number(lead.initialPayment || 0) > 0;
}

const normMzKey = (val) =>
  String(val || '')
    .trim()
    .toUpperCase()
    .replace(/[´’`]/g, "'")
    .replace(/\s+/g, '');

const findInventoryLot = (lotsList, mz, lote, lotId) => {
  if (!Array.isArray(lotsList) || lotsList.length === 0) return null;
  if (lotId) {
    const byId = lotsList.find((item) => item && item.id === lotId);
    if (byId) return byId;
  }
  const targetMz = normMzKey(mz);
  const targetLote = String(lote ?? '').trim();
  if (!targetMz || !targetLote) return null;
  return (
    lotsList.find(
      (item) => item && normMzKey(item.mz) === targetMz && String(item.lote ?? '').trim() === targetLote
    ) || null
  );
};

const formatSoles = (amount) => {
  const num = parseMoneyValue(amount);
  if (!num) return '';
  return `S/. ${formatMoneyNumber(num)}`;
};

const getTodayLocalYMD = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/**
 * Construye el payload completo del Convenio combinando datos guardados + datos actuales del lead/inventario.
 */
export function buildLeadConvenioPayload(lead, projectType, jardinesLots = [], lotezasoLots = []) {
  const saved = lead?.convenioData || {};
  const isLotezaso = projectType === 'lotezaso';
  const invLot = findInventoryLot(isLotezaso ? lotezasoLots : jardinesLots, lead?.mz, lead?.lote, lead?.lotId);

  const soldPrice = Number(lead?.estimatedAmount || lead?.lotPrice || invLot?.precio || 0);
  const depAmt = Number(lead?.depositAmount || 0);
  const initPay = Number(lead?.initialPayment || 0);
  const autoInicial = initPay > 0 ? depAmt + initPay : depAmt;
  const isContado = lead?.saleType === 'contado';
  const areaNum = Number(lead?.lotMetraje || invLot?.metraje || 0);

  return {
    dni: lead?.dni || lead?.checklistData?.dni || '',
    apellidosNombres: lead?.checklistData?.apellidosNombres || lead?.clientName || '',
    estadoCivil: lead?.checklistData?.estadoCivil || '',
    ocupacion: '',
    celular: lead?.phone || '',
    email: lead?.email || lead?.checklistData?.correo || '',
    ubicacion: lead?.checklistData?.direccionLegal || '',
    departamento: '',
    provincia: '',
    distrito: '',
    lote: lead?.lote ? String(lead.lote) : '',
    mz: lead?.mz ? String(lead.mz) : '',
    etapa: invLot?.etapa === 2 ? 'II' : 'I',
    area: areaNum > 0 ? String(areaNum) : '',
    precioTotal: soldPrice > 0 ? formatMoneyNumber(soldPrice) : '',
    plazoDias: '',
    montoSeparacion: depAmt > 0 ? formatMoneyNumber(depAmt) : '',
    inicial: autoInicial > 0 ? formatSoles(autoInicial) : '',
    mesesFinanciado: '',
    montoCuota: '',
    pagoContado: isContado && soldPrice > 0 ? formatSoles(soldPrice) : '',
    fechaConvenio: getTodayLocalYMD(),
    ...saved
  };
}

/**
 * Construye el payload completo del Check List combinando datos guardados + convenio + datos del lead/inventario.
 */
export function buildLeadChecklistPayload(lead, projectType, jardinesLots = [], lotezasoLots = [], currentUser = null) {
  const saved = lead?.checklistData || {};
  const conv = lead?.convenioData || {};
  const isLotezaso = projectType === 'lotezaso';
  const invLot = findInventoryLot(isLotezaso ? lotezasoLots : jardinesLots, lead?.mz, lead?.lote, lead?.lotId);

  const listPrice = Number(lead?.lotPrice || lead?.estimatedAmount || invLot?.precio || 0);
  const soldPrice = Number(lead?.estimatedAmount || lead?.lotPrice || invLot?.precio || 0);
  const depAmt = Number(lead?.depositAmount || 0);
  const initPay = Number(lead?.initialPayment || 0);
  const totalInit = depAmt + initPay;
  const isContado = lead?.saleType === 'contado';
  const defaultMonths = isContado ? 'Al Contado' : (lead?.installments ? String(lead.installments) : '18');
  const monthsNum = isContado ? 0 : (parseInt(String(defaultMonths).replace(/\D/g, ''), 10) || 0);
  const effectivePrice = soldPrice || listPrice;
  const balance = Math.max(0, effectivePrice - totalInit);
  const computedQuota = monthsNum > 0 && balance > 0 ? formatSoles(balance / monthsNum) : (isContado ? 'S/. 0.00' : '');
  const hasCustomSoldPrice = listPrice > 0 && soldPrice > 0 && soldPrice !== listPrice;
  const convAddress = [conv.ubicacion, conv.distrito, conv.provincia, conv.departamento].filter(Boolean).join(', ');

  return {
    apellidosNombres: conv.apellidosNombres || lead?.clientName || '',
    dni: conv.dni || lead?.dni || '',
    estadoCivil: conv.estadoCivil || lead?.civilStatus || 'Soltero(a)',
    celular: conv.celular || lead?.phone || '',
    referenciaTelefono: '',
    correo: conv.email || lead?.email || '',
    direccionLegal: convAddress || '',
    referenciaDomicilio: '',
    copropietario: '',
    copropietarioDni: '',
    copropietarioEstadoCivil: '',
    copropietarioCelular: '',
    copropietarioCorreo: '',
    proyecto: isLotezaso ? 'Lotezaso' : 'Jardines del Sol',
    mz: lead?.mz || '',
    lote: lead?.lote || '',
    costoReal: isLotezaso ? '' : (listPrice ? formatSoles(listPrice) : ''),
    ubicacion: String(invLot?.referencia || '').trim(),
    etapa: '1ra Etapa',
    promocion: isLotezaso
      ? (soldPrice ? formatSoles(soldPrice) : '')
      : (hasCustomSoldPrice ? formatSoles(soldPrice) : 'Precio de Lista'),
    metraje: lead?.lotMetraje ? `${lead.lotMetraje} m²` : (invLot?.metraje ? `${invLot.metraje} m²` : '100 m²'),
    inicial: isContado
      ? 'Contado'
      : (totalInit > 0 ? formatSoles(totalInit) : (initPay > 0 ? formatSoles(initPay) : '')),
    mesesFinanciado: defaultMonths,
    montoCuota: computedQuota,
    pagoContado: isContado ? formatSoles(soldPrice || listPrice || lead?.estimatedAmount) : '',
    separacionFecha: depAmt > 0 ? formatSoles(depAmt) : '',
    amortizacion: 'S/. 0.00',
    tipoDocumento: '',
    banco: '',
    asesor: lead?.advisorName || currentUser?.name || '',
    comentario: '',
    ...saved
  };
}

/**
 * Carga una imagen (data URL o URL remota) como HTMLImageElement con soporte CORS para Canvas.
 */
function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Comprime y optimiza una imagen seleccionada desde el dispositivo para incrustarla en A4
 * manteniendo alta nitidez para impresión (~70-130 KB por foto).
 */
export async function compressImageFileForA4(file, maxDimension = 1400, quality = 0.82) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const origW = img.naturalWidth || img.width || 800;
    const origH = img.naturalHeight || img.height || 600;
    const scale = Math.min(1, maxDimension / Math.max(origW, origH));
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return {
      dataUrl,
      naturalWidth: targetW,
      naturalHeight: targetH
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Convierte un Data URL (data:image/jpeg;base64,...) en File para subirlo a Supabase Storage.
 */
export function dataUrlToFile(dataUrl, filename = 'anexo.jpg') {
  const [header, b64] = String(dataUrl).split(',');
  const mimeMatch = header.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mime });
}

/**
 * Renderiza una imagen aplicando primero su rotación visual (0/90/180/270) y luego el recorte
 * en coordenadas visuales (cropLeft, cropTop, cropRight, cropBottom en 0..1).
 * Se usa tanto para la vista previa WYSIWYG del editor A4 como para exportar el PDF final.
 */
export async function renderItemPreviewDataUrl(item, maxDimension = 1200, quality = 0.88) {
  const img = await loadImageElement(item.src);
  const natW = img.naturalWidth || img.width || 800;
  const natH = img.naturalHeight || img.height || 600;

  const rot = ((Number(item.rotation) || 0) % 360 + 360) % 360;
  const isQuarterTurn = rot === 90 || rot === 270;
  const rotW = isQuarterTurn ? natH : natW;
  const rotH = isQuarterTurn ? natW : natH;

  // Paso 1: canvas con imagen rotada completa
  const rotCanvas = document.createElement('canvas');
  rotCanvas.width = rotW;
  rotCanvas.height = rotH;
  const rotCtx = rotCanvas.getContext('2d');
  rotCtx.fillStyle = '#ffffff';
  rotCtx.fillRect(0, 0, rotW, rotH);
  rotCtx.save();
  rotCtx.translate(rotW / 2, rotH / 2);
  rotCtx.rotate((rot * Math.PI) / 180);
  rotCtx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
  rotCtx.restore();

  // Paso 2: aplicar recorte visual exacto (0..1 sobre la imagen rotada)
  const cl = Math.max(0, Math.min(0.92, Number(item.cropLeft) || 0));
  const cr = Math.max(0, Math.min(0.92 - cl, Number(item.cropRight) || 0));
  const ct = Math.max(0, Math.min(0.92, Number(item.cropTop) || 0));
  const cb = Math.max(0, Math.min(0.92 - ct, Number(item.cropBottom) || 0));

  const sx = Math.round(cl * rotW);
  const sy = Math.round(ct * rotH);
  const sw = Math.max(2, Math.round((1 - cl - cr) * rotW));
  const sh = Math.max(2, Math.round((1 - ct - cb) * rotH));

  const scale = Math.min(1, maxDimension / Math.max(sw, sh));
  const cw = Math.max(2, Math.round(sw * scale));
  const ch = Math.max(2, Math.round(sh * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cw;
  outCanvas.height = ch;
  const outCtx = outCanvas.getContext('2d');
  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, cw, ch);
  outCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, cw, ch);

  return {
    dataUrl: outCanvas.toDataURL('image/jpeg', quality),
    width: cw,
    height: ch
  };
}

/**
 * Renderiza el recorte exacto y rotación de un elemento imagen en bytes JPEG de alta nitidez para pdf-lib.
 */
async function renderItemToJpegBytes(item) {
  const { dataUrl } = await renderItemPreviewDataUrl(item, 1600, 0.9);
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Genera los bytes de las 2 hojas fijas (Hoja 1: Convenio, Hoja 2: Check List)
 * para mostrarlas individualmente en el editor.
 */
export async function generateFixedDocumentBlobs(lead, projectType, jardinesLots = [], lotezasoLots = [], currentUser = null) {
  const convData = buildLeadConvenioPayload(lead, projectType, jardinesLots, lotezasoLots);
  const checkData = buildLeadChecklistPayload(lead, projectType, jardinesLots, lotezasoLots, currentUser);

  const [convBytes, checkBytes] = await Promise.all([
    generateConvenioPdf(convData, projectType),
    generateOfficialChecklistPdf(checkData, projectType)
  ]);

  return {
    convenioBytes: convBytes,
    checklistBytes: checkBytes,
    convenioUrl: URL.createObjectURL(new Blob([convBytes], { type: 'application/pdf' })),
    checklistUrl: URL.createObjectURL(new Blob([checkBytes], { type: 'application/pdf' }))
  };
}

/**
 * Ensambla el PDF COMPLETO MULTIPÁGINA del Expediente:
 *   - Página 1: Convenio Oficial del proyecto del lead
 *   - Página 2: Check List Oficial del proyecto del lead
 *   - Páginas 3..N: Páginas A4 adicionales con imágenes movidas, escaladas, rotadas y recortadas
 */
export async function generateExpedientePdfBytes({
  lead,
  projectType,
  extraPages = [],
  jardinesLots = [],
  lotezasoLots = [],
  currentUser = null,
  cachedConvenioBytes = null,
  cachedChecklistBytes = null
}) {
  const resolvedProject = projectType || resolveSingleLeadProject(lead);
  if (!resolvedProject) {
    throw new Error('El lead debe pertenecer a un proyecto único (Jardines del Sol o Lotezaso).');
  }

  const convBytes =
    cachedConvenioBytes ||
    (await generateConvenioPdf(
      buildLeadConvenioPayload(lead, resolvedProject, jardinesLots, lotezasoLots),
      resolvedProject
    ));

  const checkBytes =
    cachedChecklistBytes ||
    (await generateOfficialChecklistPdf(
      buildLeadChecklistPayload(lead, resolvedProject, jardinesLots, lotezasoLots, currentUser),
      resolvedProject
    ));

  const finalPdf = await PDFDocument.create();

  // Hoja 1: Convenio
  const convDoc = await PDFDocument.load(convBytes);
  const [convPage] = await finalPdf.copyPages(convDoc, [0]);
  finalPdf.addPage(convPage);

  // Hoja 2: Check List
  const checkDoc = await PDFDocument.load(checkBytes);
  const [checkPage] = await finalPdf.copyPages(checkDoc, [0]);
  finalPdf.addPage(checkPage);

  // Hojas 3..N: Páginas A4 personalizadas con imágenes recortadas/posicionadas
  for (const pg of extraPages || []) {
    const a4Page = finalPdf.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
    const items = Array.isArray(pg.items) ? pg.items : [];

    for (const item of items) {
      if (!item?.src) continue;
      try {
        const jpgBytes = await renderItemToJpegBytes(item);
        const embedded = await finalPdf.embedJpg(jpgBytes);

        const wPt = Math.max(10, (Number(item.w) || 0.4) * A4_WIDTH_PT);
        const hPt = Math.max(10, (Number(item.h) || 0.3) * A4_HEIGHT_PT);
        const xPt = (Number(item.x) || 0) * A4_WIDTH_PT;
        const yPt = A4_HEIGHT_PT - (Number(item.y) || 0) * A4_HEIGHT_PT - hPt;

        a4Page.drawImage(embedded, {
          x: xPt,
          y: yPt,
          width: wPt,
          height: hPt
        });
      } catch (imgErr) {
        console.error('Error incrustando imagen en página A4 del expediente:', imgErr);
      }
    }
  }

  return finalPdf.save();
}

export async function downloadExpedientePdf(params, filename = 'EXPEDIENTE_COMPLETO.pdf') {
  const bytes = await generateExpedientePdfBytes(params);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
