import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

const cachedTemplates = {
  ecosol: null,
  lotezaso: null
};

const TEMPLATE_URLS = {
  ecosol: '/convenio-reservacion-template.pdf?v=1',
  lotezaso: '/convenio-lotezaso-template.pdf?v=1'
};

const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
];

/**
 * Determina si un lead pertenece exclusivamente a un único proyecto:
 *  - 'ecosol'   -> Jardines del Sol (ECOSOL)
 *  - 'lotezaso' -> Lotezaso
 *  - null       -> Pertenece a ambos proyectos o no tiene proyecto único asignado
 */
export function resolveSingleLeadProject(lead) {
  if (!lead) return null;

  const projRaw = String(lead.project || '').toUpperCase().trim();
  const hasJdsInProj = projRaw.includes('JARDINES') || projRaw.includes('ECOSOL');
  const hasLotzInProj = projRaw.includes('LOTEZASO');

  if (hasJdsInProj && hasLotzInProj) return null;
  if (hasLotzInProj) return 'lotezaso';
  if (hasJdsInProj) return 'ecosol';

  const interestRaw = String(lead.interest || '').toUpperCase().trim();
  const hasJdsInInt = interestRaw.includes('JARDINES') || interestRaw.includes('ECOSOL');
  const hasLotzInInt = interestRaw.includes('LOTEZASO');

  if (hasJdsInInt && hasLotzInInt) return null;
  if (hasLotzInInt) return 'lotezaso';
  if (hasJdsInInt) return 'ecosol';

  const lotId = String(lead.lotId || '').toLowerCase();
  if (lotId.startsWith('lotz-')) return 'lotezaso';
  if (lotId.startsWith('jds-')) return 'ecosol';

  return null;
}

const fetchConvenioTemplateBytes = async (templateType = 'ecosol') => {
  const key = templateType === 'lotezaso' ? 'lotezaso' : 'ecosol';
  if (cachedTemplates[key]) return cachedTemplates[key];
  const res = await fetch(TEMPLATE_URLS[key]);
  if (!res.ok) {
    throw new Error(`No se pudo cargar la plantilla del convenio ${key} (${res.status})`);
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  cachedTemplates[key] = bytes;
  return bytes;
};

// Conversión exacta de número en Soles a letras en español (para cláusulas 1 y 3: "CON XX/100")
const UNIDADES = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
const ESPECIALES = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
const VEINTIS = ['VEINTE', 'VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
const DECENAS = ['', '', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
const CENTENAS = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

function convertLessThanThousand(n) {
  if (n === 0) return '';
  if (n === 100) return 'CIEN';
  const c = Math.floor(n / 100);
  const r = n % 100;
  let out = CENTENAS[c];
  if (r > 0) {
    if (out) out += ' ';
    if (r < 10) out += UNIDADES[r];
    else if (r < 20) out += ESPECIALES[r - 10];
    else if (r < 30) out += VEINTIS[r - 20];
    else {
      const d = Math.floor(r / 10);
      const u = r % 10;
      out += DECENAS[d] + (u > 0 ? ` Y ${UNIDADES[u]}` : '');
    }
  }
  return out;
}

export function numberToSpanishWordsConCentavos(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '';
  const entero = Math.floor(num);
  const centavos = String(Math.round((num - entero) * 100)).padStart(2, '0');

  let words = '';
  if (entero === 0) {
    words = 'CERO';
  } else {
    const millones = Math.floor(entero / 1000000);
    const restoMill = entero % 1000000;
    const miles = Math.floor(restoMill / 1000);
    const resto = restoMill % 1000;

    if (millones > 0) {
      words += millones === 1 ? 'UN MILLÓN' : `${convertLessThanThousand(millones)} MILLONES`;
    }
    if (miles > 0) {
      if (words) words += ' ';
      words += miles === 1 ? 'MIL' : `${convertLessThanThousand(miles)} MIL`;
    }
    if (resto > 0) {
      if (words) words += ' ';
      words += convertLessThanThousand(resto);
    }
  }

  return `${words} CON ${centavos}`;
}

export const parseMoneyValue = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const clean = String(val).replace(/S\/\.?/gi, '').replace(/,/g, '').trim();
  const parsed = parseFloat(clean);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const formatMoneyNumber = (val) => {
  const num = parseMoneyValue(val);
  if (!num) return '';
  const hasDecimals = Math.abs(num - Math.round(num)) > 0.001;
  return num.toLocaleString('es-PE', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  });
};

/**
 * Genera el PDF oficial del CONVENIO PRIVADO DE RESERVACIÓN (Jardines del Sol / Lotezaso)
 * estampando los datos sobre la plantilla vectorial exacta sin alterar logos ni textos legales.
 */
export async function generateConvenioPdf(data, templateType = 'ecosol', templateBytesOverride = null) {
  // Retrocompatibilidad si el 2do argumento fueran bytes directamente
  let resolvedType = templateType === 'lotezaso' ? 'lotezaso' : 'ecosol';
  let bytesOverride = templateBytesOverride;
  if (templateType instanceof Uint8Array || templateType instanceof ArrayBuffer) {
    bytesOverride = templateType;
    resolvedType = data?._templateType === 'lotezaso' ? 'lotezaso' : 'ecosol';
  }

  const templateBytes = bytesOverride || (await fetchConvenioTemplateBytes(resolvedType));
  const pdfDoc = await PDFDocument.load(templateBytes);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const page = pdfDoc.getPages()[0];
  const ink = rgb(0.06, 0.1, 0.18);

  // Dibuja texto ajustando automáticamente el tamaño si supera maxWidth (para que nunca se salga de la línea)
  const drawFit = (text, x, y, maxWidth, baseSize = 9.2, isBold = false, align = 'left') => {
    if (text === undefined || text === null) return;
    const str = String(text).trim();
    if (!str) return;
    const font = isBold ? fontBold : fontRegular;
    let size = baseSize;
    let w = font.widthOfTextAtSize(str, size);
    while (w > maxWidth && size > 5.4) {
      size -= 0.3;
      w = font.widthOfTextAtSize(str, size);
    }
    let drawX = x;
    if (align === 'center') {
      drawX = x + Math.max(0, (maxWidth - w) / 2);
    } else if (align === 'right') {
      drawX = x + Math.max(0, maxWidth - w);
    }
    page.drawText(str, { x: drawX, y, size, font, color: ink });
  };

  const loteStr = String(data.lote || '').trim();
  const mzStr = String(data.mz || '').trim().toUpperCase();
  const areaClean = String(data.area || '').replace(/\s*m2|\s*m²/gi, '').trim();
  const precioNum = parseMoneyValue(data.precioTotal);
  const precioFormatted = formatMoneyNumber(precioNum);
  const precioLetras = data.precioTotalLetras || numberToSpanishWordsConCentavos(precioNum);
  const sepNum = parseMoneyValue(data.montoSeparacion);
  const sepFormatted = formatMoneyNumber(sepNum);
  const sepLetras = data.montoSeparacionLetras || numberToSpanishWordsConCentavos(sepNum);

  if (resolvedType === 'lotezaso') {
    // =========================================================================
    // PLANTILLA LOTEZASO — CONVENIO PRIVADO DE RESERVA DE LOTE (595.2 x 841.92)
    // =========================================================================

    // --- FECHA SUPERIOR DERECHA ("Ica, …… del Mes ……………. del 2026") ---
    if (data.fechaConvenio && /^\d{4}-\d{2}-\d{2}$/.test(String(data.fechaConvenio))) {
      const [yyyy, mm, dd] = String(data.fechaConvenio).split('-');
      const monthIdx = parseInt(mm, 10) - 1;
      const monthName = SPANISH_MONTHS[monthIdx] || mm;
      drawFit(dd, 376.5, 731.3, 20.0, 9.2, true, 'center');
      drawFit(monthName, 434.5, 731.3, 52.0, 9.0, true, 'center');
      if (yyyy !== '2026') {
        page.drawRectangle({
          x: 503.0,
          y: 727.5,
          width: 23.0,
          height: 11.5,
          color: rgb(1, 1, 1)
        });
        drawFit(yyyy, 503.5, 729.4, 22.5, 9.5, true, 'left');
      }
    }

    // --- DATOS DEL CLIENTE ---
    drawFit(data.apellidosNombres, 71.0, 642.8, 284.5, 9.3, true, 'left');
    drawFit(data.dni, 71.0, 631.5, 90.0, 9.2, true, 'center');
    drawFit(data.estadoCivil, 242.5, 631.5, 57.5, 8.6, false, 'center');
    drawFit(data.ocupacion, 375.0, 631.5, 72.5, 8.6, false, 'center');
    drawFit(data.celular, 71.0, 620.0, 85.0, 8.9, false, 'center');
    drawFit(data.email, 251.5, 620.0, 171.5, 8.6, false, 'left');
    drawFit(data.ubicacion, 126.5, 608.5, 264.0, 8.5, false, 'left');
    drawFit(data.distrito, 459.5, 608.5, 62.0, 8.4, false, 'center');
    drawFit(data.provincia, 122.0, 597.0, 82.0, 8.6, false, 'center');
    drawFit(data.departamento, 285.5, 597.0, 59.5, 8.5, false, 'center');

    // --- CLÁUSULA 1 (Lote N°, Manzana, Área m², Precio Total S/ + Letras) ---
    drawFit(loteStr, 118.0, 500.5, 30.0, 9.0, true, 'center');
    drawFit(mzStr, 248.3, 500.5, 30.0, 9.0, true, 'center');
    drawFit(areaClean, 258.6, 489.0, 70.0, 8.8, true, 'center');
    drawFit(precioFormatted, 469.5, 489.0, 55.0, 8.8, true, 'center');
    drawFit(precioLetras, 111.0, 477.4, 219.0, 8.2, false, 'left');

    // --- CLÁUSULA 2 (Lote N°, Mz — plazo 05 días calendario ya impreso) ---
    drawFit(loteStr, 271.0, 442.8, 22.3, 8.8, true, 'center');
    drawFit(mzStr, 320.5, 442.8, 19.9, 8.8, true, 'center');

    // --- CLÁUSULA 3 (Separación monto + letras, Lote N°, Mz) ---
    drawFit(sepFormatted, 462.2, 399.4, 62.5, 8.8, true, 'center');
    drawFit(sepLetras, 111.0, 387.8, 161.5, 8.0, false, 'left');
    drawFit(loteStr, 107.0, 376.3, 39.8, 9.0, true, 'center');
    drawFit(mzStr, 166.4, 376.3, 29.5, 9.0, true, 'center');

    // --- CLÁUSULA 4 (LOTE N°, MANZANA) ---
    drawFit(loteStr, 311.9, 295.6, 24.9, 8.8, true, 'center');
    drawFit(mzStr, 391.8, 295.6, 30.3, 8.8, true, 'center');

    return pdfDoc.save();
  }

  // ===========================================================================
  // PLANTILLA ECOSOL — JARDINES DEL SOL (595.56 x 842.04)
  // ===========================================================================

  // --- ENCABEZADO CLIENTE ("Yo ...") ---
  drawFit(data.apellidosNombres, 37, 648.6, 441, 9.5, true);
  drawFit(data.dni, 91, 636.0, 91, 9.3, true, 'center');
  drawFit(data.estadoCivil, 273, 636.0, 94, 9.0, false, 'center');
  drawFit(data.ocupacion, 456, 636.0, 104, 8.8, false, 'center');
  drawFit(data.celular, 43, 623.4, 102, 9.0, false, 'center');
  drawFit(data.email, 183, 623.4, 241, 8.8, false);
  drawFit(data.ubicacion, 39, 610.7, 322, 8.6, false);
  drawFit(data.distrito, 418, 610.7, 92, 8.6, false, 'center');
  drawFit(data.provincia, 38, 598.1, 127, 8.8, false, 'center');
  drawFit(data.departamento, 274, 598.1, 141, 8.8, false, 'center');

  // --- CLÁUSULA 1 (Lote, Mz, Etapa, Área, Precio Total + Letras) ---
  const etapaStr = String(data.etapa || 'I').trim();

  drawFit(loteStr, 471.5, 501.8, 25.9, 9.0, true, 'center');
  drawFit(mzStr, 105.7, 489.1, 16.8, 9.0, true, 'center');
  drawFit(etapaStr, 153.0, 489.1, 13.8, 9.0, true, 'center');
  drawFit(areaClean, 225.5, 476.4, 23.0, 8.5, true, 'center');
  // Gap between "S/." (~428) and "(" (455.6)
  drawFit(precioFormatted, 430.0, 476.4, 24.5, 8.0, true, 'center');
  drawFit(precioLetras, 60, 463.6, 389, 8.3, false);

  // --- CLÁUSULA 2 (Lote, Mz, Plazo en días calendario) ---
  drawFit(loteStr, 430.8, 425.8, 33.4, 9.0, true, 'center');
  drawFit(mzStr, 484.9, 425.8, 22.8, 9.0, true, 'center');
  drawFit(data.plazoDias, 116.4, 413.1, 19.7, 9.0, true, 'center');

  // --- CLÁUSULA 3 (Separación monto + letras, Lote, Mz) ---
  drawFit(sepFormatted, 420, 362.6, 138, 9.2, true, 'center');
  drawFit(sepLetras, 63, 350.0, 332, 8.3, false);
  drawFit(loteStr, 196.5, 337.4, 26.6, 9.0, true, 'center');
  drawFit(mzStr, 237.2, 337.4, 25.0, 9.0, true, 'center');

  // --- CLÁUSULA 4 (Lote, Mz) ---
  drawFit(loteStr, 279.1, 248.8, 28.6, 9.0, true, 'center');
  drawFit(mzStr, 322.3, 248.8, 23.4, 9.0, true, 'center');

  // --- TABLITA INFERIOR IZQUIERDA (x=55.6..226.8, y=104.2..169.4) ---
  // Valor columna derecha aproximadamente x=144..223 (w=79)
  const initVal = data.inicial ? (String(data.inicial).trim().startsWith('S/') ? String(data.inicial).trim() : `S/. ${formatMoneyNumber(data.inicial) || data.inicial}`) : '';
  const rawMeses = String(data.mesesFinanciado || '').trim();
  const mesesVal = /^\d+$/.test(rawMeses)
    ? `${rawMeses} ${Number(rawMeses) === 1 ? 'mes' : 'meses'}`
    : rawMeses;
  const cuotaVal = data.montoCuota ? (String(data.montoCuota).trim().startsWith('S/') ? String(data.montoCuota).trim() : `S/. ${formatMoneyNumber(data.montoCuota) || data.montoCuota}`) : '';
  const contadoVal = data.pagoContado ? (String(data.pagoContado).trim().startsWith('S/') ? String(data.pagoContado).trim() : `S/. ${formatMoneyNumber(data.pagoContado) || data.pagoContado}`) : '';

  drawFit(initVal, 145, 156.5, 78, 8.6, true, 'center');
  drawFit(mesesVal, 145, 140.5, 78, 8.6, false, 'center');
  drawFit(cuotaVal, 145, 124.2, 78, 8.6, true, 'center');
  drawFit(contadoVal, 145, 108.5, 78, 8.6, false, 'center');

  // --- FECHA INFERIOR DERECHA ("Ica, ___ / ___ /202__.") ---
  if (data.fechaConvenio && /^\d{4}-\d{2}-\d{2}$/.test(String(data.fechaConvenio))) {
    const [yyyy, mm, dd] = String(data.fechaConvenio).split('-');
    drawFit(dd, 457.5, 137.0, 21.0, 9.0, true, 'center');
    drawFit(mm, 483.0, 137.0, 26.0, 9.0, true, 'center');
    // Limpiar el "__" después de "/202" y escribir el último dígito del año (ej. "6" para 2026)
    const lastDigit = yyyy.slice(3);
    page.drawRectangle({
      x: 528.4,
      y: 134.2,
      width: 11.2,
      height: 9.5,
      color: rgb(1, 1, 1)
    });
    drawFit(lastDigit, 528.5, 136.7, 10.5, 9.2, false, 'left');
  }

  return pdfDoc.save();
}

export async function generateConvenioBlobUrl(data, templateType = 'ecosol') {
  const bytes = await generateConvenioPdf(data, templateType);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

export async function downloadConvenioPdf(data, filename = 'CONVENIO_PRIVADO_RESERVACION.pdf', templateType = 'ecosol') {
  const bytes = await generateConvenioPdf(data, templateType);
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
