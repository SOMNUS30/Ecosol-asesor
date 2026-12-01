import * as XLSX from 'xlsx';

/**
 * Normalizes a header key (uppercase, trim, remove accents/spaces) for flexible column matching.
 */
const normalizeKey = (key) =>
  String(key || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');

/**
 * Parses numeric values from Excel cells (handles "S/. 36,320", "120 m2", commas, etc.).
 */
const parseNumeric = (val) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (val === null || val === undefined || val === '') return 0;
  const cleaned = String(val)
    .replace(/S\/\.?/gi, '')
    .replace(/m2|m²/gi, '')
    .replace(/,/g, '')
    .replace(/\s+/g, '')
    .trim();
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
};

/**
 * Exports a project's lot inventory to an Excel (.xlsx) file using the exact official column format:
 * ETAPA | MZ | LOTE | Metraje | REFERENCIA | PRECIO | ESTADO
 */
export function exportLotInventoryToExcel(lots, project = 'JARDINES DEL SOL') {
  const isLotezaso = String(project).toUpperCase().includes('LOTEZASO');

  const rows = (lots || []).map((lot) => ({
    ETAPA: lot.etapa ?? 1,
    MZ: lot.mz ?? '',
    LOTE: lot.lote ?? '',
    Metraje: Number(lot.metraje) || 0,
    REFERENCIA: lot.referencia || 'ESTANDAR',
    PRECIO: Number(lot.precio) || 0,
    ESTADO: (lot.estado || 'DISPONIBLE').toUpperCase()
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: ['ETAPA', 'MZ', 'LOTE', 'Metraje', 'REFERENCIA', 'PRECIO', 'ESTADO']
  });

  worksheet['!cols'] = [
    { wch: 8 },   // ETAPA
    { wch: 8 },   // MZ
    { wch: 8 },   // LOTE
    { wch: 12 },  // Metraje
    { wch: 28 },  // REFERENCIA
    { wch: 14 },  // PRECIO
    { wch: 14 }   // ESTADO
  ];

  const workbook = XLSX.utils.book_new();
  const sheetName = isLotezaso ? 'Inventario_Lotezaso' : 'Inventario_Lotes';
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = isLotezaso
    ? `Inventario_Lotezaso_${dateStr}.xlsx`
    : `Inventario_Jardines_del_Sol_${dateStr}.xlsx`;

  XLSX.writeFile(workbook, fileName);
  return { fileName, count: rows.length };
}

/**
 * Parses an uploaded Excel (.xlsx / .xls) or CSV file in the official inventory format
 * and returns normalized lot objects ready to save in Supabase and render in QuoteView / LeadActivityModal.
 */
export async function parseLotInventoryFromExcel(file, project = 'JARDINES DEL SOL') {
  if (!file) {
    throw new Error('No se seleccionó ningún archivo.');
  }

  const normalizedProject = String(project).toUpperCase().includes('LOTEZASO')
    ? 'LOTEZASO'
    : 'JARDINES DEL SOL';
  const idPrefix = normalizedProject === 'LOTEZASO' ? 'lotz' : 'jds';

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('El archivo Excel no contiene hojas válidas.');
  }

  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

  if (!rawRows || rawRows.length === 0) {
    throw new Error('El archivo está vacío. Verifica que tenga datos debajo de los encabezados.');
  }

  // Validate required columns on normalized keys of first row
  const sampleNormalizedKeys = Object.keys(rawRows[0]).map(normalizeKey);
  const hasMz = sampleNormalizedKeys.some(k => ['MZ', 'MANZANA'].includes(k));
  const hasLote = sampleNormalizedKeys.some(k => ['LOTE', 'LT', 'NRO_LOTE', 'LOTE_N'].includes(k));
  const hasPrecio = sampleNormalizedKeys.some(k => ['PRECIO', 'PRECIO_LISTA', 'COSTO', 'VALOR'].includes(k));

  if (!hasMz || !hasLote || !hasPrecio) {
    throw new Error(
      'Formato de columnas no válido. El archivo debe contener al menos las columnas: ETAPA, MZ, LOTE, Metraje, REFERENCIA, PRECIO, ESTADO.'
    );
  }

  const seenIds = new Set();
  const lots = [];

  rawRows.forEach((row, idx) => {
    const normalizedRow = {};
    Object.entries(row).forEach(([k, v]) => {
      normalizedRow[normalizeKey(k)] = v;
    });

    const mz = String(normalizedRow.MZ ?? normalizedRow.MANZANA ?? '').trim().toUpperCase();
    const rawLote = String(normalizedRow.LOTE ?? normalizedRow.LT ?? normalizedRow.NRO_LOTE ?? '').trim();

    // Skip empty/trailing blank rows
    if (!mz || !rawLote) return;

    const etapa = parseNumeric(normalizedRow.ETAPA) || 1;
    const lote = /^\d+$/.test(rawLote) ? Number(rawLote) : rawLote;
    const metraje = parseNumeric(normalizedRow.METRAJE ?? normalizedRow.AREA ?? normalizedRow.M2);
    const referencia = String(
      normalizedRow.REFERENCIA ?? normalizedRow.UBICACION ?? 'ESTANDAR'
    ).trim().toUpperCase() || 'ESTANDAR';
    const precio = parseNumeric(normalizedRow.PRECIO ?? normalizedRow.PRECIO_LISTA ?? normalizedRow.COSTO ?? normalizedRow.VALOR);
    const rawEstado = String(normalizedRow.ESTADO ?? normalizedRow.STATUS ?? 'DISPONIBLE').trim().toUpperCase();
    const estado = rawEstado || 'DISPONIBLE';
    const precioM2 = metraje > 0 ? Number((precio / metraje).toFixed(2)) : 0;

    let id = normalizedProject === 'LOTEZASO'
      ? `${idPrefix}-${mz}-${lote}`
      : `${idPrefix}-${etapa}-${mz}-${lote}`;

    if (seenIds.has(id)) {
      id = `${id}-${idx + 1}`;
    }
    seenIds.add(id);

    lots.push({
      id,
      project: normalizedProject,
      etapa,
      mz,
      lote,
      metraje,
      referencia,
      precio,
      precioM2,
      estado
    });
  });

  if (lots.length === 0) {
    throw new Error('No se encontraron lotes válidos en el archivo. Revisa que MZ y LOTE tengan valores.');
  }

  const disponibles = lots.filter(l => l.estado === 'DISPONIBLE').length;
  const vendidos = lots.filter(l => l.estado === 'VENDIDO').length;
  const separados = lots.filter(l => l.estado === 'SEPARADO').length;

  return {
    lots,
    summary: {
      total: lots.length,
      disponibles,
      vendidos,
      separados
    }
  };
}
