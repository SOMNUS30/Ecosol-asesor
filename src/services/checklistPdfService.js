import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { 
  CHECKLIST_LOTEZASO_PDF_B64, 
  CHECKLIST_ECOSOL_PDF_B64 
} from '../data/checklistPdfTemplate.js';

/**
 * Resolves which template to use based on project or template string.
 */
export function resolveTemplateType(projectOrType = '') {
  const norm = String(projectOrType).toLowerCase().trim();
  if (norm.includes('jardines') || norm.includes('ecosol')) {
    return 'ecosol';
  }
  return 'lotezaso';
}

/**
 * Generates an official Checklist PDF by stamping form data onto the exact original PDF template.
 * Preserves 100% of the original vector logos, watermark, table borders, colors, and layout.
 *
 * @param {Object} data Form values
 * @param {string} templateType 'ecosol' or 'lotezaso' (defaults to resolving from data.proyecto)
 * @returns {Promise<Uint8Array>} Raw PDF bytes
 */
export async function generateOfficialChecklistPdf(data, templateType = null) {
  const selectedTemplate = templateType || resolveTemplateType(data.proyecto || data.project || '');
  const b64 = selectedTemplate === 'ecosol' 
    ? CHECKLIST_ECOSOL_PDF_B64 
    : CHECKLIST_LOTEZASO_PDF_B64;

  // Convert base64 template to Uint8Array
  const binaryString = atob(b64);
  const templateBytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    templateBytes[i] = binaryString.charCodeAt(i);
  }

  // Load existing exact PDF
  const pdfDoc = await PDFDocument.load(templateBytes);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pages = pdfDoc.getPages();
  const page = pages[0];
  const textColor = rgb(0.05, 0.1, 0.15); // Dark crisp charcoal

  // Helper to draw single line
  const draw = (text, x, y, size = 9.5, isBold = false) => {
    if (!text && text !== 0) return;
    const cleanStr = String(text).trim();
    if (!cleanStr) return;
    page.drawText(cleanStr, {
      x,
      y,
      size,
      font: isBold ? fontBold : fontRegular,
      color: textColor,
      maxWidth: 305
    });
  };

  // Helper to draw multi-line text (e.g. address, comments)
  const drawMultiLine = (text, x, y, size = 8.5, lineHeight = 10.5, maxWidth = 305) => {
    if (!text) return;
    const cleanStr = String(text).trim();
    if (!cleanStr) return;

    const words = cleanStr.split(/\s+/);
    let line = '';
    let currY = y;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const width = fontRegular.widthOfTextAtSize(testLine, size);
      if (width > maxWidth && n > 0) {
        page.drawText(line.trim(), { x, y: currY, size, font: fontRegular, color: textColor });
        line = words[n] + ' ';
        currY -= lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line.trim()) {
      page.drawText(line.trim(), { x, y: currY, size, font: fontRegular, color: textColor });
    }
  };

  // --- STAMP DATA ONTO EXACT PDF COORDINATES ---

  // 1. APELLIDOS Y NOMBRES
  draw(data.apellidosNombres, 248, 718, 9.5, true);

  // 2. DNI
  draw(data.dni, 248, 698, 9.5, false);

  // 3. ESTADO CIVIL
  draw(data.estadoCivil, 248, 678, 9.5, false);

  // 4. CELULAR
  draw(data.celular, 248, 658, 9.5, false);

  // 5. N° DE REFERENCIA
  draw(data.referenciaTelefono, 248, 638, 9.5, false);

  // 6. CORREO
  draw(data.correo, 248, 618, 9, false);

  // 7. DIRECCION LEGAL
  drawMultiLine(data.direccionLegal, 248, 601, 8.5, 9.5, 305);

  // 8. REFERENCIA
  drawMultiLine(data.referenciaDomicilio, 248, 581, 8.5, 9.5, 305);

  // 9. COPROPIETARIO(A) / ESPOSA(O)
  draw(data.copropietario, 248, 545, 9.5, true);

  // 10. DNI COPROPIETARIO
  draw(data.copropietarioDni, 248, 518, 9.5, false);

  // 11. ESTADO CIVIL COPROPIETARIO
  draw(data.copropietarioEstadoCivil, 248, 498, 9.5, false);

  // 12. CELULAR COPROPIETARIO
  draw(data.copropietarioCelular, 248, 478, 9.5, false);

  // 13. CORREO COPROPIETARIO
  draw(data.copropietarioCorreo, 248, 458, 9, false);

  // 14. GRID LOTE: MZ | LOTE | COSTO REAL | UBICACIÓN
  draw(data.mz, 68, 434, 10, true);
  draw(data.lote, 185, 434, 10, true);
  draw(data.costoReal, 325, 434, 9.5, true);
  draw(data.ubicacion, 470, 434, 8.5, false);

  // 15. GRID: ETAPA | PROMOCION | METRAJE
  draw(data.etapa, 88, 407, 9, false);
  draw(data.promocion, 324, 407, 8.5, false);
  draw(data.metraje, 460, 407, 9, false);

  // 16. INICIAL
  draw(data.inicial, 248, 381, 9.5, true);

  // 17. MESES FINANCIADO (en el PDF agrega "meses" automáticamente si es numérico)
  const rawMeses = data.mesesFinanciado !== undefined && data.mesesFinanciado !== null
    ? String(data.mesesFinanciado).trim()
    : '';
  const pdfMeses = /^\d+$/.test(rawMeses)
    ? `${rawMeses} ${Number(rawMeses) === 1 ? 'mes' : 'meses'}`
    : rawMeses;
  draw(pdfMeses, 248, 353, 9.5, false);

  // 18. MONTO DE CUOTA
  draw(data.montoCuota, 248, 324, 9.5, false);

  // 19. PAGO AL CONTADO
  draw(data.pagoContado, 248, 292, 9.5, false);

  // 20. GRID: SEPARACION/FECHA | AMORTIZACION
  draw(data.separacionFecha, 162, 265, 8.5, false);
  draw(data.amortizacion, 380, 265, 9, false);

  // 21. TIPO DE DCTO
  draw(data.tipoDocumento, 248, 237, 9.5, true);

  // 22. BANCO
  draw(data.banco, 248, 192, 9.5, true);

  // 23. ASESOR
  draw(data.asesor, 248, 142, 9.5, true);

  // 24. COMENTARIO
  drawMultiLine(data.comentario, 248, 97, 8.5, 10.5, 305);

  return await pdfDoc.save();
}

/**
 * Creates a Blob URL for instant vector viewing in the browser.
 */
export async function generateChecklistBlobUrl(data, templateType = null) {
  const bytes = await generateOfficialChecklistPdf(data, templateType);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

/**
 * Triggers native browser download of the exact PDF.
 */
export async function downloadChecklistPdf(data, filename = null, templateType = null) {
  const selectedTemplate = templateType || resolveTemplateType(data.proyecto || data.project || '');
  const bytes = await generateOfficialChecklistPdf(data, selectedTemplate);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  
  const defaultFilename = selectedTemplate === 'ecosol'
    ? `CHECK_LIST_ECOSOL_${(data.apellidosNombres || 'CLIENTE').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
    : `CHECK_LIST_LOTEZASO_${(data.apellidosNombres || 'CLIENTE').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename || defaultFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
