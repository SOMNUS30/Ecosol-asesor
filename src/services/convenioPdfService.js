import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

let cachedTemplateBytes = null;

const fetchConvenioTemplateBytes = async () => {
  if (cachedTemplateBytes) return cachedTemplateBytes;
  const res = await fetch('/convenio-reservacion-template.pdf?v=1');
  if (!res.ok) {
    throw new Error(`No se pudo cargar la plantilla del convenio (${res.status})`);
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  cachedTemplateBytes = bytes;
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
 * Genera el PDF oficial del CONVENIO PRIVADO DE RESERVACIÓN
 * estampando los datos sobre la plantilla vectorial exacta sin alterar logos ni textos legales.
 */
export async function generateConvenioPdf(data, templateBytesOverride = null) {
  const templateBytes = templateBytesOverride || (await fetchConvenioTemplateBytes());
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
    while (w > maxWidth && size > 5.8) {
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
  const loteStr = String(data.lote || '').trim();
  const mzStr = String(data.mz || '').trim().toUpperCase();
  const etapaStr = String(data.etapa || 'I').trim();
  const areaClean = String(data.area || '').replace(/\s*m2|\s*m²/gi, '').trim();
  const precioNum = parseMoneyValue(data.precioTotal);
  const precioFormatted = formatMoneyNumber(precioNum);
  const precioLetras = data.precioTotalLetras || numberToSpanishWordsConCentavos(precioNum);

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
  const sepNum = parseMoneyValue(data.montoSeparacion);
  const sepFormatted = formatMoneyNumber(sepNum);
  const sepLetras = data.montoSeparacionLetras || numberToSpanishWordsConCentavos(sepNum);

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

export async function generateConvenioBlobUrl(data) {
  const bytes = await generateConvenioPdf(data);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

export async function downloadConvenioPdf(data, filename = 'CONVENIO_PRIVADO_RESERVACION.pdf') {
  const bytes = await generateConvenioPdf(data);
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
