import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Calculator, 
  Search, 
  Filter, 
  RotateCcw, 
  Copy, 
  Check, 
  Share2, 
  Sparkles, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  TrendingDown, 
  Coins, 
  Calendar, 
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Building2,
  Tag,
  Landmark,
  ArrowRight,
  Download,
  Upload,
  FileSpreadsheet,
  AlertCircle,
  Ban,
  Unlock
} from 'lucide-react';
import { JARDINES_DEL_SOL_LOTS } from '../data/jardinesDelSolLots';
import { LOTEZASO_LOTS } from '../data/lotezasoLots';
import { exportLotInventoryToExcel, parseLotInventoryFromExcel } from '../services/lotInventoryExcel';

export default function QuoteView({
  currentUser,
  jardinesLots = JARDINES_DEL_SOL_LOTS,
  lotezasoLots = LOTEZASO_LOTS,
  inventoryMeta = {},
  onUpdateLotInventory,
  onToggleLotBlocked,
  preselectedLot = null,
  onClearPreselectedLot
}) {
  const isAdmin = currentUser?.role === 'admin';
  const jardinesData = Array.isArray(jardinesLots) && jardinesLots.length > 0 ? jardinesLots : JARDINES_DEL_SOL_LOTS;
  const lotezasoData = Array.isArray(lotezasoLots) && lotezasoLots.length > 0 ? lotezasoLots : LOTEZASO_LOTS;

  // Project Tabs: 'jardines' | 'lotezaso'
  const [activeProjectTab, setActiveProjectTab] = useState('jardines');

  // Admin Excel Import/Export state
  const excelInputRef = useRef(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [isSavingInventory, setIsSavingInventory] = useState(false);

  // Filters for Jardines del Sol (Independent Manzana and Lote search)
  const [mzSearch, setMzSearch] = useState('');
  const [loteSearch, setLoteSearch] = useState('');
  const [etapaFilter, setEtapaFilter] = useState('all');
  const [estadoFilter, setEstadoFilter] = useState('all');
  const [referenciaFilter, setReferenciaFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  // Selected Lot for Quotation Simulator
  const [selectedLot, setSelectedLot] = useState(null);

  // Sync lot sent directly from the interactive Plans viewer (Jardines del Sol o Lotezaso)
  useEffect(() => {
    if (!preselectedLot) return;
    const norm = (v) => String(v || '').trim().toUpperCase().replace(/[´’`]/g, "'");
    const targetMz = norm(preselectedLot.mz);
    const targetLote = Number(preselectedLot.lote);
    const isLotezasoPlan = String(preselectedLot.project || '').toUpperCase().includes('LOTEZASO');

    if (isLotezasoPlan) {
      setActiveProjectTab('lotezaso');
      const found =
        lotezasoData.find((l) => l.id === preselectedLot.id) ||
        lotezasoData.find((l) => norm(l.mz) === targetMz && Number(l.lote) === targetLote) ||
        preselectedLot.invLot ||
        {
          id: preselectedLot.id,
          project: 'LOTEZASO',
          mz: preselectedLot.mz,
          lote: preselectedLot.lote,
          metraje: preselectedLot.metraje || preselectedLot.planArea || 10000,
          precio: preselectedLot.precio || 14490,
          estado: preselectedLot.estado || 'DISPONIBLE'
        };
      setSelectedLotezasoLot(found);
      setLotezasoMz(String(found.mz));
      setLotezasoLote(String(found.lote));
      setLotezasoMetraje(String(found.metraje || 10000));
      setLotezasoPrecio(String(found.precio || 14490));
      setLotezasoMzSearch(String(found.mz));
      setLotezasoLoteSearch(String(found.lote));
      setLotezasoAreaFilter('all');
      setLotezasoCurrentPage(1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setActiveProjectTab('jardines');
      const found =
        jardinesData.find((l) => l.id === preselectedLot.id) ||
        jardinesData.find((l) => norm(l.mz) === targetMz && Number(l.lote) === targetLote) ||
        preselectedLot.invLot ||
        null;
      if (found) {
        setSelectedLot(found);
        setMzSearch(String(found.mz));
        setLoteSearch(String(found.lote));
        setEtapaFilter('all');
        setEstadoFilter('all');
        setReferenciaFilter('all');
        setCurrentPage(1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    if (onClearPreselectedLot) onClearPreselectedLot();
  }, [preselectedLot, jardinesData, lotezasoData, onClearPreselectedLot]);

  // Quotation Financial Parameters
  const [discountType, setDiscountType] = useState('amount'); // 'amount' (S/.) or 'percent' (%)
  const [discountValue, setDiscountValue] = useState('');
  const [separationAmount, setSeparationAmount] = useState('500'); // Separación independiente (ej. S/ 500)
  const [initialPayment, setInitialPayment] = useState('1000'); // Cuota inicial independiente (ej. S/ 1000)
  const [installments, setInstallments] = useState(36); // Default 36 cuotas
  const [customInstallments, setCustomInstallments] = useState('');

  // Free/Manual Calculator & State for Lotezaso
  const [lotezasoMz, setLotezasoMz] = useState('A');
  const [lotezasoLote, setLotezasoLote] = useState('1');
  const [lotezasoMetraje, setLotezasoMetraje] = useState('10000');
  const [lotezasoPrecio, setLotezasoPrecio] = useState('14490');
  const [lotezasoDiscountType, setLotezasoDiscountType] = useState('amount');
  const [lotezasoDiscountValue, setLotezasoDiscountValue] = useState('');
  const [lotezasoSeparationAmount, setLotezasoSeparationAmount] = useState('500'); // Separación independiente
  const [lotezasoInitialPayment, setLotezasoInitialPayment] = useState('1000'); // Cuota inicial independiente
  const [lotezasoInstallments, setLotezasoInstallments] = useState(36);
  const [lotezasoCustomInstallments, setLotezasoCustomInstallments] = useState('');
  const [selectedLotezasoLot, setSelectedLotezasoLot] = useState(null);

  // Filters for Lotezaso (Independent Manzana & Lote search)
  const [lotezasoMzSearch, setLotezasoMzSearch] = useState('');
  const [lotezasoLoteSearch, setLotezasoLoteSearch] = useState('');
  const [lotezasoAreaFilter, setLotezasoAreaFilter] = useState('all');
  const [lotezasoCurrentPage, setLotezasoCurrentPage] = useState(1);

  // Copy success indicator
  const [copied, setCopied] = useState(false);

  // Extract unique Manzanas and Referencias for dropdown filters
  const uniqueManzanas = useMemo(() => {
    const set = new Set(jardinesData.map(l => l.mz));
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [jardinesData]);

  const uniqueEtapas = useMemo(() => {
    const set = new Set(jardinesData.map(l => String(l.etapa)).filter(Boolean));
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [jardinesData]);

  const uniqueReferencias = useMemo(() => {
    const set = new Set(jardinesData.map(l => l.referencia));
    return Array.from(set).sort();
  }, [jardinesData]);

  // Filtered lots with independent Manzana & Lote search
  const filteredLots = useMemo(() => {
    return jardinesData.filter(lot => {
      // 1. Manzana Search (independiente)
      if (mzSearch.trim()) {
        const queryMz = mzSearch.trim().toUpperCase().replace(/['`´’]/g, "'");
        const lotMz = lot.mz.toUpperCase().replace(/['`´’]/g, "'");
        if (lotMz !== queryMz && !lotMz.startsWith(queryMz)) {
          return false;
        }
      }

      // 2. Lote Search (independiente)
      if (loteSearch.trim()) {
        const queryLote = loteSearch.trim();
        const lotLoteStr = String(lot.lote);
        if (lotLoteStr !== queryLote) {
          return false;
        }
      }

      // 3. Etapa
      if (etapaFilter !== 'all' && String(lot.etapa) !== String(etapaFilter)) {
        return false;
      }

      // 4. Estado
      if (estadoFilter !== 'all' && lot.estado !== estadoFilter) {
        return false;
      }

      // 5. Referencia
      if (referenciaFilter !== 'all' && lot.referencia !== referenciaFilter) {
        return false;
      }

      return true;
    });
  }, [jardinesData, mzSearch, loteSearch, etapaFilter, estadoFilter, referenciaFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredLots.length / pageSize) || 1;
  const paginatedLots = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLots.slice(start, start + pageSize);
  }, [filteredLots, currentPage, pageSize]);

  // Reset page when filters change
  const handleFilterChange = (setter, value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setMzSearch('');
    setLoteSearch('');
    setEtapaFilter('all');
    setEstadoFilter('all');
    setReferenciaFilter('all');
    setCurrentPage(1);
  };

  // KPIs
  const totalLots = jardinesData.length;
  const disponiblesCount = jardinesData.filter(l => l.estado === 'DISPONIBLE').length;
  const vendidosCount = jardinesData.filter(l => l.estado === 'VENDIDO').length;
  const minPrice = totalLots > 0 ? Math.min(...jardinesData.map(l => l.precio)) : 0;
  const maxPrice = totalLots > 0 ? Math.max(...jardinesData.map(l => l.precio)) : 0;

  // Auto-select first available lot if none selected (always synced with live inventory state)
  const liveSelectedLot = selectedLot
    ? (jardinesData.find(l => l.id === selectedLot.id) || selectedLot)
    : null;
  const currentActiveLot = liveSelectedLot || jardinesData.find(l => l.estado === 'DISPONIBLE') || jardinesData[0];

  // Calculation for Jardines del Sol active lot
  const basePrice = currentActiveLot ? currentActiveLot.precio : 0;
  const numDiscountVal = parseFloat(discountValue) || 0;
  const calculatedDiscountAmount = discountType === 'percent'
    ? (basePrice * (numDiscountVal / 100))
    : Math.min(numDiscountVal, basePrice);
  const finalPrice = Math.max(0, basePrice - calculatedDiscountAmount);
  
  const numSeparation = parseFloat(separationAmount) || 0;
  const numInitial = parseFloat(initialPayment) || 0;
  const totalUpfront = numSeparation + numInitial;
  const effectiveUpfront = Math.min(totalUpfront, finalPrice);
  const remainingBalance = Math.max(0, finalPrice - effectiveUpfront);

  const effectiveInstallments = customInstallments ? (parseInt(customInstallments, 10) || 1) : installments;
  const monthlyInstallment = effectiveInstallments > 0 ? (remainingBalance / effectiveInstallments) : 0;

  // Calculation for Lotezaso
  const lotezasoBasePrice = parseFloat(lotezasoPrecio) || 0;
  const numLotezasoDiscountVal = parseFloat(lotezasoDiscountValue) || 0;
  const lotezasoCalculatedDiscount = lotezasoDiscountType === 'percent'
    ? (lotezasoBasePrice * (numLotezasoDiscountVal / 100))
    : Math.min(numLotezasoDiscountVal, lotezasoBasePrice);
  const lotezasoFinalPrice = Math.max(0, lotezasoBasePrice - lotezasoCalculatedDiscount);
  
  const numLotezasoSeparation = parseFloat(lotezasoSeparationAmount) || 0;
  const numLotezasoInitial = parseFloat(lotezasoInitialPayment) || 0;
  const lotezasoTotalUpfront = numLotezasoSeparation + numLotezasoInitial;
  const lotezasoRemainingBalance = Math.max(0, lotezasoFinalPrice - lotezasoTotalUpfront);
  const effectiveLotezasoInstallments = lotezasoCustomInstallments ? (parseInt(lotezasoCustomInstallments, 10) || 1) : lotezasoInstallments;
  const lotezasoMonthlyInstallment = effectiveLotezasoInstallments > 0 ? (lotezasoRemainingBalance / effectiveLotezasoInstallments) : 0;

  // Lotezaso KPIs
  const totalLotezasoLots = lotezasoData.length;
  const lotezasoDisponiblesCount = lotezasoData.filter(l => (l.estado || 'DISPONIBLE') === 'DISPONIBLE').length;
  const minLotezasoArea = totalLotezasoLots > 0 ? Math.min(...lotezasoData.map(l => l.metraje)) : 0;
  const maxLotezasoArea = totalLotezasoLots > 0 ? Math.max(...lotezasoData.map(l => l.metraje)) : 0;
  const minLotezasoPrice = totalLotezasoLots > 0 ? Math.min(...lotezasoData.map(l => l.precio)) : 0;
  const maxLotezasoPrice = totalLotezasoLots > 0 ? Math.max(...lotezasoData.map(l => l.precio)) : 0;

  // Filtered lots for Lotezaso (Independent Manzana & Lote search)
  const filteredLotezasoLots = useMemo(() => {
    return lotezasoData.filter(lot => {
      // 1. Manzana Search (independiente)
      if (lotezasoMzSearch.trim()) {
        const queryMz = lotezasoMzSearch.trim().toUpperCase().replace(/['`´’]/g, "'");
        const lotMz = lot.mz.toUpperCase().replace(/['`´’]/g, "'");
        if (lotMz !== queryMz && !lotMz.startsWith(queryMz)) {
          return false;
        }
      }

      // 2. Lote Search (independiente)
      if (lotezasoLoteSearch.trim()) {
        const queryLote = lotezasoLoteSearch.trim();
        const lotLoteStr = String(lot.lote);
        if (lotLoteStr !== queryLote) {
          return false;
        }
      }

      // 3. Area Filter
      if (lotezasoAreaFilter === '2000') {
        if (lot.metraje > 3000) return false;
      } else if (lotezasoAreaFilter === '10000') {
        if (lot.metraje < 3000) return false;
      }

      return true;
    });
  }, [lotezasoData, lotezasoMzSearch, lotezasoLoteSearch, lotezasoAreaFilter]);

  const totalLotezasoPages = Math.ceil(filteredLotezasoLots.length / pageSize) || 1;
  const paginatedLotezasoLots = useMemo(() => {
    const start = (lotezasoCurrentPage - 1) * pageSize;
    return filteredLotezasoLots.slice(start, start + pageSize);
  }, [filteredLotezasoLots, lotezasoCurrentPage, pageSize]);

  const handleLotezasoFilterChange = (setter, value) => {
    setter(value);
    setLotezasoCurrentPage(1);
  };

  const handleResetLotezasoFilters = () => {
    setLotezasoMzSearch('');
    setLotezasoLoteSearch('');
    setLotezasoAreaFilter('all');
    setLotezasoCurrentPage(1);
  };

  const handleSelectLotezasoLot = (lot) => {
    setSelectedLotezasoLot(lot);
    setLotezasoMz(lot.mz);
    setLotezasoLote(String(lot.lote));
    setLotezasoMetraje(String(lot.metraje));
    setLotezasoPrecio(String(lot.precio));
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  // Generate Quotation Text for WhatsApp / Clipboard
  const generateQuoteText = (isLotezaso = false) => {
    if (isLotezaso) {
      return `🏡 *COTIZACIÓN DE LOTE - PROYECTO LOTEZASO*
📍 *Ubicación:* Manzana ${lotezasoMz} • Lote ${lotezasoLote}
📐 *Metraje:* ${Number(lotezasoMetraje).toLocaleString('es-PE')} m²
🏷️ *Estado:* DISPONIBLE

💵 *Precio de Lista:* S/ ${lotezasoBasePrice.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
${lotezasoCalculatedDiscount > 0 ? `🏷️ *Descuento Especial:* -S/ ${lotezasoCalculatedDiscount.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` : ''}✨ *Precio Final de Venta:* S/ ${lotezasoFinalPrice.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}

🤝 *Separación:* S/ ${numLotezasoSeparation.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
💵 *Cuota Inicial:* S/ ${numLotezasoInitial.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
💰 *Total Pago Inicial (Separación + Inicial):* S/ ${lotezasoTotalUpfront.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
💳 *Saldo a Financiar:* S/ ${lotezasoRemainingBalance.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
📅 *Plan de Pagos Directo:* *${effectiveLotezasoInstallments} cuotas de S/ ${lotezasoMonthlyInstallment.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} al mes*

👤 *Asesor Comercial:* ${currentUser?.name || 'Ecosol Inmobiliaria'}
📲 *Contacto:* ${currentUser?.phone ? `+${currentUser.phone}` : 'Ecosol Inmobiliaria'}`;
    }

    if (!currentActiveLot) return '';

    return `🏡 *COTIZACIÓN DE LOTE - JARDINES DEL SOL*
📍 *Ubicación:* Etapa ${currentActiveLot.etapa} • Manzana ${currentActiveLot.mz} • Lote ${currentActiveLot.lote}
📐 *Metraje:* ${currentActiveLot.metraje} m²
📌 *Referencia:* ${currentActiveLot.referencia}
🏷️ *Estado:* ${currentActiveLot.estado}

💵 *Precio de Lista:* S/ ${basePrice.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
${calculatedDiscountAmount > 0 ? `🏷️ *Descuento Especial:* -S/ ${calculatedDiscountAmount.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` : ''}✨ *Precio Final de Venta:* S/ ${finalPrice.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}

🤝 *Separación:* S/ ${numSeparation.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
💵 *Cuota Inicial:* S/ ${numInitial.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
💰 *Total Pago Inicial (Separación + Inicial):* S/ ${effectiveUpfront.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
💳 *Saldo a Financiar:* S/ ${remainingBalance.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
📅 *Plan de Pagos Directo:* *${effectiveInstallments} cuotas de S/ ${monthlyInstallment.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} al mes*

👤 *Asesor Comercial:* ${currentUser?.name || 'Ecosol Inmobiliaria'}
📲 *Contacto:* ${currentUser?.phone ? `+${currentUser.phone}` : 'Ecosol Inmobiliaria'}`;
  };

  const handleCopyQuote = (isLotezaso = false) => {
    const text = generateQuoteText(isLotezaso);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleShareWhatsApp = (isLotezaso = false) => {
    const text = generateQuoteText(isLotezaso);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  // --- ADMIN: Descargar y Subir Inventario en Excel ---
  const activeProjectKey = activeProjectTab === 'lotezaso' ? 'LOTEZASO' : 'JARDINES DEL SOL';
  const activeProjectLabel = activeProjectTab === 'lotezaso' ? 'Lotezaso' : 'Jardines del Sol';
  const activeProjectLots = activeProjectTab === 'lotezaso' ? lotezasoData : jardinesData;
  const activeMeta = inventoryMeta?.[activeProjectKey];

  const handleDownloadInventoryExcel = () => {
    setImportError('');
    try {
      const { fileName, count } = exportLotInventoryToExcel(activeProjectLots, activeProjectKey);
      setImportSuccess(`Descargado "${fileName}" con ${count} lotes de ${activeProjectLabel}.`);
      setTimeout(() => setImportSuccess(''), 4000);
    } catch (err) {
      console.error('Error exportando inventario a Excel:', err);
      setImportError('No se pudo generar el archivo Excel del inventario.');
    }
  };

  const handleExcelFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImportSuccess('');

    try {
      const parsed = await parseLotInventoryFromExcel(file, activeProjectKey);
      setPendingImport({
        projectKey: activeProjectKey,
        projectLabel: activeProjectLabel,
        fileName: file.name,
        lots: parsed.lots,
        summary: parsed.summary
      });
    } catch (err) {
      setImportError(err?.message || 'Error al leer el archivo Excel. Verifica las columnas.');
      setPendingImport(null);
    } finally {
      if (excelInputRef.current) excelInputRef.current.value = '';
    }
  };

  const handleConfirmImportInventory = async () => {
    if (!pendingImport || !onUpdateLotInventory) return;
    setIsSavingInventory(true);
    setImportError('');
    try {
      await onUpdateLotInventory(pendingImport.projectKey, pendingImport.lots);
      if (pendingImport.projectKey === 'JARDINES DEL SOL') {
        setSelectedLot(null);
        setCurrentPage(1);
      } else {
        setSelectedLotezasoLot(null);
        setLotezasoCurrentPage(1);
      }
      setImportSuccess(
        `Inventario de ${pendingImport.projectLabel} actualizado con ${pendingImport.summary.total} lotes (${pendingImport.summary.disponibles} disponibles, ${pendingImport.summary.vendidos} vendidos).`
      );
      setPendingImport(null);
      setTimeout(() => setImportSuccess(''), 5500);
    } catch (err) {
      console.error('Error guardando inventario:', err);
      setImportError(err?.message || 'No se pudo guardar el inventario en Supabase.');
    } finally {
      setIsSavingInventory(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* 1. Header con Pestañas de Proyectos */}
      <div style={{
        background: '#ffffff',
        border: '1px solid var(--border-color)',
        borderRadius: '20px',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="squircle squircle-md squircle-teal">
            <Calculator size={22} strokeWidth={2.4} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
              Cotizador de Lotes Inmobiliarios
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, fontWeight: 500 }}>
              Consulta inventario en tiempo real, aplica descuentos y simula planes de pago fraccionados en cuotas
            </p>
          </div>
        </div>

        {/* Project Selector Pills */}
        <div style={{
          display: 'inline-flex',
          background: 'var(--slate-100)',
          padding: '4px',
          borderRadius: '14px',
          gap: '4px'
        }}>
          <button
            onClick={() => {
              setActiveProjectTab('jardines');
              setPendingImport(null);
              setImportError('');
            }}
            style={{
              padding: '8px 18px',
              borderRadius: '10px',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: 'none',
              transition: 'all 0.15s ease',
              background: activeProjectTab === 'jardines' ? '#047857' : 'transparent',
              color: activeProjectTab === 'jardines' ? '#ffffff' : 'var(--slate-700)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeProjectTab === 'jardines' ? '0 2px 6px rgba(4, 120, 87, 0.25)' : 'none'
            }}
          >
            <span>Jardines del Sol</span>
            <span style={{
              fontSize: '0.68rem',
              padding: '1px 6px',
              borderRadius: '9999px',
              background: activeProjectTab === 'jardines' ? 'rgba(255, 255, 255, 0.25)' : 'var(--slate-200)',
              color: activeProjectTab === 'jardines' ? '#ffffff' : 'var(--slate-600)',
              fontWeight: 800
            }}>
              {totalLots} lotes
            </span>
          </button>

          <button
            onClick={() => {
              setActiveProjectTab('lotezaso');
              setPendingImport(null);
              setImportError('');
            }}
            style={{
              padding: '8px 18px',
              borderRadius: '10px',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: 'none',
              transition: 'all 0.15s ease',
              background: activeProjectTab === 'lotezaso' ? '#c2410c' : 'transparent',
              color: activeProjectTab === 'lotezaso' ? '#ffffff' : 'var(--slate-700)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeProjectTab === 'lotezaso' ? '0 2px 6px rgba(194, 65, 12, 0.25)' : 'none'
            }}
          >
            <span>Lotezaso</span>
            <span style={{
              fontSize: '0.68rem',
              padding: '1px 6px',
              borderRadius: '9999px',
              background: activeProjectTab === 'lotezaso' ? 'rgba(255, 255, 255, 0.25)' : 'var(--slate-200)',
              color: activeProjectTab === 'lotezaso' ? '#ffffff' : 'var(--slate-600)',
              fontWeight: 800
            }}>
              {totalLotezasoLots} lotes
            </span>
          </button>
        </div>
      </div>

      {/* Barra de Gestión de Inventario en Excel (Solo Administrador) */}
      {isAdmin && (
        <div style={{
          background: '#ffffff',
          border: '1px solid var(--border-color)',
          borderRadius: '16px',
          padding: '14px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: 'var(--shadow-xs)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: activeProjectTab === 'lotezaso' ? '#c2410c' : '#047857',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <FileSpreadsheet size={18} />
              </div>
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Gestión de Inventario Excel • {activeProjectLabel}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  Descarga la plantilla actual en Excel, edítala y vuelve a subirla para actualizar todos los lotes en vivo.
                  {activeMeta?.updatedAt && (
                    <span style={{ marginLeft: '6px', color: 'var(--slate-600)', fontWeight: 600 }}>
                      (Última carga: {new Date(activeMeta.updatedAt).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelFileSelected}
                style={{ display: 'none' }}
              />

              <button
                type="button"
                onClick={handleDownloadInventoryExcel}
                className="btn btn-secondary btn-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 700
                }}
              >
                <Download size={15} />
                <span>Descargar Excel ({activeProjectLots.length})</span>
              </button>

              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                className="btn btn-primary btn-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: activeProjectTab === 'lotezaso' ? '#c2410c' : '#047857',
                  border: 'none'
                }}
              >
                <Upload size={15} />
                <span>Subir Excel Actualizado</span>
              </button>
            </div>
          </div>

          {/* Vista previa / confirmación antes de aplicar el Excel subido */}
          {pendingImport && (
            <div style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a' }}>
                  Archivo listo para importar en {pendingImport.projectLabel}: {pendingImport.fileName}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>
                  Total: <strong>{pendingImport.summary.total} lotes</strong> — Disponibles: <strong style={{ color: '#047857' }}>{pendingImport.summary.disponibles}</strong> — Vendidos: <strong>{pendingImport.summary.vendidos}</strong>
                  {pendingImport.summary.separados > 0 ? ` — Separados: ${pendingImport.summary.separados}` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  disabled={isSavingInventory}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '7px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700 }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImportInventory}
                  disabled={isSavingInventory}
                  className="btn btn-primary btn-sm"
                  style={{
                    padding: '7px 14px',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    background: '#047857',
                    border: 'none',
                    cursor: isSavingInventory ? 'wait' : 'pointer'
                  }}
                >
                  {isSavingInventory ? 'Actualizando...' : 'Confirmar y Actualizar Inventario'}
                </button>
              </div>
            </div>
          )}

          {importError && (
            <div style={{
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              color: '#be123c',
              borderRadius: '10px',
              padding: '9px 12px',
              fontSize: '0.78rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle size={15} />
              <span>{importError}</span>
            </div>
          )}

          {importSuccess && (
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              borderRadius: '10px',
              padding: '9px 12px',
              fontSize: '0.78rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <CheckCircle2 size={15} />
              <span>{importSuccess}</span>
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          PESTAÑA 1: JARDINES DEL SOL (CON INVENTARIO COMPLETO)
         ======================================================== */}
      {activeProjectTab === 'jardines' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Tarjetas KPI de Inventario */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '14px'
          }}>
            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-teal">
                <Layers size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Total Lotes
                </div>
                <div style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>
                  {totalLots}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--slate-500)', fontWeight: 600, marginTop: '2px' }}>
                  Etapas 1 y 2
                </div>
              </div>
            </div>

            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-emerald">
                <CheckCircle2 size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Disponibles
                </div>
                <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#047857', lineHeight: 1.15 }}>
                  {disponiblesCount}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                  {((disponiblesCount / totalLots) * 100).toFixed(1)}% del inventario
                </div>
              </div>
            </div>

            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-slate">
                <XCircle size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--slate-600)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Vendidos
                </div>
                <div style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--slate-700)', lineHeight: 1.15 }}>
                  {vendidosCount}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                  {((vendidosCount / totalLots) * 100).toFixed(1)}% colocado
                </div>
              </div>
            </div>

            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-purple">
                <Coins size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#7e22ce', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Precios desde
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>
                  S/ {minPrice.toLocaleString('es-PE')}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                  Hasta S/ {maxPrice.toLocaleString('es-PE')}
                </div>
              </div>
            </div>
          </div>

          {/* SIMULADOR DE COTIZACIÓN Y FINANCIAMIENTO */}
          {currentActiveLot && (
            <div style={{
              background: '#ffffff',
              borderRadius: '20px',
              border: '2px solid #0284c7',
              boxShadow: '0 8px 24px -6px rgba(2, 132, 199, 0.15)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px'
            }}>
              {/* Header del Simulador */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    background: '#0284c7',
                    color: '#ffffff',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <Calculator size={16} />
                    <span>SIMULADOR DE FINANCIAMIENTO</span>
                  </div>
                  <span style={{ fontSize: '0.85rem', color: 'var(--slate-600)', fontWeight: 600 }}>
                    Lote seleccionado para cotizar:
                  </span>
                </div>

                {/* Badge del Lote Seleccionado */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--slate-50)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '6px 14px'
                }}>
                  <span style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.88rem' }}>
                    Etapa {currentActiveLot.etapa} • Mz {currentActiveLot.mz} - Lote {currentActiveLot.lote}
                  </span>
                  <span style={{ fontSize: '0.74rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                    ({currentActiveLot.metraje} m²)
                  </span>
                  <span style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    background: currentActiveLot.estado === 'DISPONIBLE'
                      ? '#047857'
                      : currentActiveLot.estado === 'BLOQUEADO'
                        ? '#7e22ce'
                        : '#475569',
                    color: '#ffffff'
                  }}>
                    {currentActiveLot.estado}
                  </span>
                  {isAdmin && onToggleLotBlocked && currentActiveLot.estado !== 'VENDIDO' && (
                    <button
                      type="button"
                      onClick={() =>
                        onToggleLotBlocked(
                          'JARDINES DEL SOL',
                          currentActiveLot,
                          currentActiveLot.estado !== 'BLOQUEADO'
                        )
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 9px',
                        borderRadius: '8px',
                        border: 'none',
                        background: currentActiveLot.estado === 'BLOQUEADO' ? '#0f172a' : '#7e22ce',
                        color: '#ffffff',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                      title={currentActiveLot.estado === 'BLOQUEADO' ? 'Desbloquear lote' : 'Bloquear lote'}
                    >
                      {currentActiveLot.estado === 'BLOQUEADO' ? <Unlock size={11} /> : <Ban size={11} />}
                      <span>{currentActiveLot.estado === 'BLOQUEADO' ? 'Desbloquear' : 'Bloquear'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Panel de Entradas de Cotización (Descuento, Inicial, Cuotas) */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                gap: '18px',
                alignItems: 'start'
              }}>
                
                {/* 1. Precio Base y Descuento */}
                <div style={{
                  background: 'var(--slate-50)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--slate-600)', textTransform: 'uppercase' }}>
                      Precio de Lista
                    </span>
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      S/ {basePrice.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--slate-700)', display: 'block', marginBottom: '6px' }}>
                      Descuento al Cliente (Opcional)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <div style={{ display: 'inline-flex', background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '2px' }}>
                        <button
                          type="button"
                          onClick={() => setDiscountType('amount')}
                          style={{
                            padding: '4px 10px',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            background: discountType === 'amount' ? '#0284c7' : 'transparent',
                            color: discountType === 'amount' ? '#ffffff' : 'var(--slate-600)'
                          }}
                        >
                          S/ (Monto)
                        </button>
                        <button
                          type="button"
                          onClick={() => setDiscountType('percent')}
                          style={{
                            padding: '4px 10px',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            background: discountType === 'percent' ? '#0284c7' : 'transparent',
                            color: discountType === 'percent' ? '#ffffff' : 'var(--slate-600)'
                          }}
                        >
                          % (Porc.)
                        </button>
                      </div>

                      <input
                        type="number"
                        min="0"
                        step={discountType === 'percent' ? '1' : '100'}
                        placeholder={discountType === 'percent' ? 'ej. 5' : 'ej. 1000'}
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="form-input"
                        style={{ flex: 1, padding: '7px 12px', fontSize: '0.85rem', borderRadius: '10px' }}
                      />
                    </div>
                  </div>

                  {calculatedDiscountAmount > 0 && (
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: '#ecfdf5',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      fontSize: '0.76rem',
                      color: '#047857',
                      fontWeight: 700
                    }}>
                      <span>Descuento aplicado:</span>
                      <span>-S/ {calculatedDiscountAmount.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}

                  <div style={{
                    borderTop: '1px dashed var(--border-color)',
                    paddingTop: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      Precio con Descuento:
                    </span>
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#047857' }}>
                      S/ {finalPrice.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* 2. Separación y Cuota Inicial (Independientes) */}
                <div style={{
                  background: 'var(--slate-50)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  {/* A. Separación */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7e22ce', textTransform: 'uppercase' }}>
                        1. Separación del Lote (S/.)
                      </label>
                      <span style={{ fontSize: '0.74rem', color: '#7e22ce', fontWeight: 800 }}>
                        S/ {numSeparation.toLocaleString('es-PE')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        placeholder="ej. 500"
                        value={separationAmount}
                        onChange={(e) => setSeparationAmount(e.target.value)}
                        className="form-input"
                        style={{ padding: '6px 10px', fontSize: '0.85rem', borderRadius: '10px', fontWeight: 700 }}
                      />
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {[0, 500, 1000].map(amt => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setSeparationAmount(String(amt))}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '8px',
                              border: '1px solid var(--border-color)',
                              background: separationAmount === String(amt) ? '#7e22ce' : '#ffffff',
                              color: separationAmount === String(amt) ? '#ffffff' : 'var(--slate-700)',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {amt === 0 ? 'S/ 0' : `S/ ${amt}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* B. Cuota Inicial */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0369a1', textTransform: 'uppercase' }}>
                        2. Cuota Inicial (S/.)
                      </label>
                      <span style={{ fontSize: '0.74rem', color: '#0369a1', fontWeight: 800 }}>
                        S/ {numInitial.toLocaleString('es-PE')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        placeholder="ej. 1000"
                        value={initialPayment}
                        onChange={(e) => setInitialPayment(e.target.value)}
                        className="form-input"
                        style={{ padding: '6px 10px', fontSize: '0.85rem', borderRadius: '10px', fontWeight: 700 }}
                      />
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {[0, 1000, 2000, 3000].map(amt => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setInitialPayment(String(amt))}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '8px',
                              border: '1px solid var(--border-color)',
                              background: initialPayment === String(amt) ? '#0284c7' : '#ffffff',
                              color: initialPayment === String(amt) ? '#ffffff' : 'var(--slate-700)',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {amt === 0 ? 'S/ 0' : `S/ ${amt}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Total Inicial + Separación y Saldo a Financiar */}
                  <div style={{
                    marginTop: 'auto',
                    borderTop: '1px dashed var(--border-color)',
                    paddingTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                        Total Inicial (Sep. + Inicial):
                      </span>
                      <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        S/ {effectiveUpfront.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--slate-700)' }}>
                        Saldo a Financiar:
                      </span>
                      <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#7e22ce' }}>
                        S/ {remainingBalance.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Fraccionamiento en Cuotas Mensuales */}
                <div style={{
                  background: 'var(--slate-50)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--slate-700)', textTransform: 'uppercase' }}>
                      Número de Cuotas
                    </label>
                    <span style={{ fontSize: '0.8rem', color: '#0284c7', fontWeight: 800 }}>
                      {effectiveInstallments} meses
                    </span>
                  </div>

                  {/* Quick Cuota Pills */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                    {[12, 18, 24, 36, 48, 60].map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setInstallments(c);
                          setCustomInstallments('');
                        }}
                        style={{
                          padding: '6px 4px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          background: (!customInstallments && installments === c) ? '#0284c7' : '#ffffff',
                          color: (!customInstallments && installments === c) ? '#ffffff' : 'var(--slate-700)',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textAlign: 'center'
                        }}
                      >
                        {c} cuotas
                      </button>
                    ))}
                  </div>

                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'var(--slate-500)', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                      O escribe otra cantidad personalizada:
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      placeholder="ej. 30 o 40 cuotas"
                      value={customInstallments}
                      onChange={(e) => setCustomInstallments(e.target.value)}
                      className="form-input"
                      style={{ padding: '6px 10px', fontSize: '0.8rem', borderRadius: '8px' }}
                    />
                  </div>

                  <div style={{
                    marginTop: 'auto',
                    background: '#0284c7',
                    color: '#ffffff',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)'
                  }}>
                    <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 700, opacity: 0.9 }}>
                      CUOTA MENSUAL
                    </span>
                    <span style={{ fontSize: '1.45rem', fontWeight: 900, lineHeight: 1.1 }}>
                      S/ {monthlyInstallment.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span style={{ fontSize: '0.68rem', opacity: 0.85, marginTop: '2px' }}>
                      Financiamiento directo en {effectiveInstallments} meses
                    </span>
                  </div>
                </div>

              </div>

              {/* Botones de Acción para el Asesor: Copiar y Enviar WhatsApp */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
                gap: '10px',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '14px'
              }}>
                <button
                  type="button"
                  onClick={() => handleCopyQuote(false)}
                  className="btn btn-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 18px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    borderRadius: '12px'
                  }}
                >
                  {copied ? <Check size={16} color="#059669" /> : <Copy size={16} />}
                  <span>{copied ? '¡Copiado al Portapapeles!' : 'Copiar Cotización'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(false)}
                  className="btn btn-primary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 20px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    borderRadius: '12px',
                    background: '#16a34a',
                    borderColor: '#16a34a'
                  }}
                >
                  <Share2 size={16} />
                  <span>Compartir por WhatsApp</span>
                </button>
              </div>
            </div>
          )}

          {/* BARRA DE BÚSQUEDA Y FILTROS DEL INVENTARIO */}
          <div style={{
            background: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: '18px',
            padding: '16px 20px',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={16} color="var(--primary)" />
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Inventario y Búsqueda de Lotes (Jardines del Sol)
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                  ({filteredLots.length} encontrados)
                </span>
              </div>

              {(mzSearch || loteSearch || etapaFilter !== 'all' || estadoFilter !== 'all' || referenciaFilter !== 'all') && (
                <button
                  onClick={handleResetFilters}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'none',
                    border: 'none',
                    color: '#dc2626',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Limpiar Filtros</span>
                </button>
              )}
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '10px',
              alignItems: 'center'
            }}>
              {/* 1. Buscador Independiente de Manzana */}
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-400)' }} />
                <input
                  type="text"
                  placeholder="Buscar Manzana (ej: A, B, A')"
                  value={mzSearch}
                  onChange={(e) => handleFilterChange(setMzSearch, e.target.value.toUpperCase())}
                  className="form-input"
                  style={{ paddingLeft: '34px', height: '38px', borderRadius: '12px', fontSize: '0.84rem', fontWeight: 700, textTransform: 'uppercase' }}
                />
              </div>

              {/* 2. Buscador Independiente de Lote */}
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-400)' }} />
                <input
                  type="text"
                  placeholder="Buscar Lote (ej: 2, 14, 25)"
                  value={loteSearch}
                  onChange={(e) => handleFilterChange(setLoteSearch, e.target.value.trim())}
                  className="form-input"
                  style={{ paddingLeft: '34px', height: '38px', borderRadius: '12px', fontSize: '0.84rem', fontWeight: 700 }}
                />
              </div>

              {/* Filtro Etapa */}
              <div>
                <select
                  value={etapaFilter}
                  onChange={(e) => handleFilterChange(setEtapaFilter, e.target.value)}
                  className="form-select"
                  style={{ height: '38px', borderRadius: '12px', fontSize: '0.82rem', fontWeight: 600 }}
                >
                  <option value="all">Etapa: Todas</option>
                  {uniqueEtapas.map((et) => (
                    <option key={et} value={et}>Etapa {et}</option>
                  ))}
                </select>
              </div>

              {/* Filtro Estado */}
              <div>
                <select
                  value={estadoFilter}
                  onChange={(e) => handleFilterChange(setEstadoFilter, e.target.value)}
                  className="form-select"
                  style={{ height: '38px', borderRadius: '12px', fontSize: '0.82rem', fontWeight: 600 }}
                >
                  <option value="all">Estado: Todos</option>
                  <option value="DISPONIBLE">Disponibles</option>
                  <option value="BLOQUEADO">Bloqueados</option>
                  <option value="VENDIDO">Vendidos</option>
                </select>
              </div>

              {/* Filtro Referencia */}
              <div>
                <select
                  value={referenciaFilter}
                  onChange={(e) => handleFilterChange(setReferenciaFilter, e.target.value)}
                  className="form-select"
                  style={{ height: '38px', borderRadius: '12px', fontSize: '0.82rem', fontWeight: 600 }}
                >
                  <option value="all">Ubicación / Ref: Todas</option>
                  {uniqueReferencias.map(ref => (
                    <option key={ref} value={ref}>{ref}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* TABLA DE INVENTARIO DE LOTES */}
          <div className="clean-card" style={{ overflow: 'hidden', borderRadius: '20px' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Etapa</th>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Manzana</th>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Lote</th>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Metraje</th>
                    <th style={{ padding: '14px 16px' }}>Referencia / Ubicación</th>
                    <th style={{ padding: '14px 16px', textAlign: 'right' }}>Precio Lista (S/.)</th>
                    <th style={{ padding: '14px 14px', textAlign: 'right' }}>Precio m² (S/.)</th>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Estado</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLots.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: '50px 20px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                          <XCircle size={28} color="var(--slate-400)" />
                          <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                            No se encontraron lotes con estos criterios de búsqueda
                          </div>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                            Prueba cambiando los filtros de etapa, manzana o limpiando la barra de búsqueda.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedLots.map((lot) => {
                      const isSelected = selectedLot?.id === lot.id;
                      const isDisponible = lot.estado === 'DISPONIBLE';

                      return (
                        <tr
                          key={lot.id}
                          style={{
                            borderBottom: '1px solid var(--border-color)',
                            transition: 'background 0.1s ease',
                            background: isSelected ? 'rgba(2, 132, 199, 0.06)' : '#ffffff'
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) e.currentTarget.style.background = 'var(--slate-50)';
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) e.currentTarget.style.background = '#ffffff';
                          }}
                        >
                          {/* Etapa */}
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 600 }}>
                            {lot.etapa}
                          </td>

                          {/* Manzana */}
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 800, color: 'var(--text-main)', fontSize: '0.88rem' }}>
                            {lot.mz}
                          </td>

                          {/* Lote */}
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 800, color: 'var(--text-main)', fontSize: '0.88rem' }}>
                            {lot.lote}
                          </td>

                          {/* Metraje */}
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 600 }}>
                            {lot.metraje} m²
                          </td>

                          {/* Referencia */}
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              color: lot.referencia.includes('PARQUE') 
                                ? '#047857' 
                                : lot.referencia.includes('AVENIDA') 
                                ? '#b45309' 
                                : lot.referencia.includes('ESQUINA') 
                                ? '#7e22ce' 
                                : 'var(--slate-700)'
                            }}>
                              {lot.referencia}
                            </span>
                          </td>

                          {/* Precio Lista */}
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 800, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                            S/ {lot.precio.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                          </td>

                          {/* Precio m² */}
                          <td style={{ padding: '12px 14px', textAlign: 'right', fontSize: '0.78rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                            S/ {lot.precioM2.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                          </td>

                          {/* Estado Badge */}
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              background: isDisponible
                                ? '#047857'
                                : lot.estado === 'BLOQUEADO'
                                  ? '#7e22ce'
                                  : '#475569',
                              color: '#ffffff',
                              padding: '3px 10px',
                              borderRadius: '9999px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textAlign: 'center',
                              lineHeight: 1.25
                            }}>
                              {lot.estado}
                            </span>
                          </td>

                          {/* Acción: Cotizar / Bloquear (Admin) */}
                          <td style={{ padding: '12px 16px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                onClick={() => {
                                  setSelectedLot(lot);
                                  window.scrollTo({ top: 120, behavior: 'smooth' });
                                }}
                                className="btn btn-secondary btn-sm"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '5px 10px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  borderRadius: '8px',
                                  background: isSelected ? '#0284c7' : '#ffffff',
                                  color: isSelected ? '#ffffff' : 'var(--slate-700)',
                                  borderColor: isSelected ? '#0284c7' : 'var(--border-color)'
                                }}
                              >
                                <Calculator size={13} />
                                <span>{isSelected ? 'Cotizando' : 'Cotizar'}</span>
                              </button>

                              {isAdmin && onToggleLotBlocked && lot.estado !== 'VENDIDO' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleLotBlocked(
                                      'JARDINES DEL SOL',
                                      lot,
                                      lot.estado !== 'BLOQUEADO'
                                    )
                                  }
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '5px 9px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: lot.estado === 'BLOQUEADO' ? '#0f172a' : '#7e22ce',
                                    color: '#ffffff',
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap'
                                  }}
                                  title={lot.estado === 'BLOQUEADO' ? 'Desbloquear lote' : 'Bloquear lote'}
                                >
                                  {lot.estado === 'BLOQUEADO' ? <Unlock size={12} /> : <Ban size={12} />}
                                  <span>{lot.estado === 'BLOQUEADO' ? 'Desbloquear' : 'Bloquear'}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {filteredLots.length > pageSize && (
              <div style={{
                padding: '14px 20px',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                background: 'var(--slate-50)'
              }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--slate-600)', fontWeight: 600 }}>
                  Mostrando {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, filteredLots.length)} de {filteredLots.length} lotes
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 8px', borderRadius: '8px', opacity: currentPage === 1 ? 0.5 : 1 }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '0 8px' }}>
                    Página {currentPage} de {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 8px', borderRadius: '8px', opacity: currentPage === totalPages ? 0.5 : 1 }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          PESTAÑA 2: LOTEZASO (INVENTARIO OFICIAL Y SIMULADOR)
         ======================================================== */}
      {activeProjectTab === 'lotezaso' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* KPI CARDS DE LOTEZASO */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '14px'
          }}>
            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-orange" style={{ background: 'rgba(234, 88, 12, 0.12)', color: '#ea580c' }}>
                <Layers size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Total Lotes
                </div>
                <div style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>
                  {totalLotezasoLots}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--slate-500)', fontWeight: 600, marginTop: '2px' }}>
                  Proyecto Lotezaso
                </div>
              </div>
            </div>

            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-emerald">
                <CheckCircle2 size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Disponibles
                </div>
                <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#047857', lineHeight: 1.15 }}>
                  {lotezasoDisponiblesCount}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                  100% disponibles para venta
                </div>
              </div>
            </div>

            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-teal">
                <Sparkles size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#0f766e', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Metraje Mínimo
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>
                  {minLotezasoArea.toLocaleString('es-PE')} m²
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                  Lotes campestres
                </div>
              </div>
            </div>

            <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="squircle squircle-md squircle-purple">
                <Coins size={22} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#7e22ce', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Precios desde
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>
                  S/ {minLotezasoPrice.toLocaleString('es-PE')}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                  Hasta S/ {maxLotezasoPrice.toLocaleString('es-PE')}
                </div>
              </div>
            </div>
          </div>

          {/* SIMULADOR DE COTIZACIÓN - LOTEZASO */}
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            border: '2px solid #ea580c',
            boxShadow: '0 8px 24px -6px rgba(234, 88, 12, 0.15)',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px'
          }}>
            {/* Header del Simulador */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              borderBottom: '1px solid var(--border-color)',
              paddingBottom: '14px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  background: '#ea580c',
                  color: '#ffffff',
                  padding: '6px 12px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Calculator size={16} />
                  <span>SIMULADOR DE FINANCIAMIENTO - LOTEZASO</span>
                </div>
                <span style={{ fontSize: '0.82rem', color: 'var(--slate-600)', fontWeight: 600 }}>
                  Selecciona un lote de la tabla o personaliza los valores:
                </span>
              </div>

              {/* Badge del Lote Activo */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--slate-50)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '6px 14px'
              }}>
                <span style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.88rem' }}>
                  Mz {lotezasoMz} • Lote {lotezasoLote}
                </span>
                <span style={{ fontSize: '0.74rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                  ({Number(lotezasoMetraje).toLocaleString('es-PE')} m²)
                </span>
                <span style={{ fontSize: '0.8rem', color: '#ea580c', fontWeight: 800 }}>
                  S/ {lotezasoBasePrice.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </span>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  background: '#047857',
                  color: '#ffffff'
                }}>
                  DISPONIBLE
                </span>
              </div>
            </div>

            {/* Panel de Parámetros Financieros (Descuento, Inicial, Cuotas) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: '18px',
              alignItems: 'start'
            }}>
              
              {/* 1. Precio Base y Descuento */}
              <div style={{
                background: 'var(--slate-50)',
                border: '1px solid var(--border-color)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--slate-600)', textTransform: 'uppercase' }}>
                    Precio de Lista
                  </span>
                  <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    S/ {lotezasoBasePrice.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--slate-700)', display: 'block', marginBottom: '6px' }}>
                    Descuento al Cliente (Opcional)
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ display: 'inline-flex', background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '2px' }}>
                      <button
                        type="button"
                        onClick={() => setLotezasoDiscountType('amount')}
                        style={{
                          padding: '4px 10px',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: lotezasoDiscountType === 'amount' ? '#ea580c' : 'transparent',
                          color: lotezasoDiscountType === 'amount' ? '#ffffff' : 'var(--slate-600)'
                        }}
                      >
                        S/ (Monto)
                      </button>
                      <button
                        type="button"
                        onClick={() => setLotezasoDiscountType('percent')}
                        style={{
                          padding: '4px 10px',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: lotezasoDiscountType === 'percent' ? '#ea580c' : 'transparent',
                          color: lotezasoDiscountType === 'percent' ? '#ffffff' : 'var(--slate-600)'
                        }}
                      >
                        % (Porc.)
                      </button>
                    </div>

                    <input
                      type="number"
                      min="0"
                      step={lotezasoDiscountType === 'percent' ? '1' : '100'}
                      placeholder={lotezasoDiscountType === 'percent' ? 'ej. 5' : 'ej. 1000'}
                      value={lotezasoDiscountValue}
                      onChange={(e) => setLotezasoDiscountValue(e.target.value)}
                      className="form-input"
                      style={{ flex: 1, padding: '7px 12px', fontSize: '0.85rem', borderRadius: '10px' }}
                    />
                  </div>
                </div>

                {lotezasoCalculatedDiscount > 0 && (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#ecfdf5',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #a7f3d0'
                  }}>
                    <span style={{ fontSize: '0.74rem', color: '#047857', fontWeight: 700 }}>
                      Descuento aplicado:
                    </span>
                    <span style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 800 }}>
                      -S/ {lotezasoCalculatedDiscount.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

                <div style={{
                  borderTop: '1px dashed var(--border-color)',
                  paddingTop: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    Precio con Descuento:
                  </span>
                  <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#047857' }}>
                    S/ {lotezasoFinalPrice.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* 2. Separación y Cuota Inicial (Independientes) */}
              <div style={{
                background: 'var(--slate-50)',
                border: '1px solid var(--border-color)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {/* A. Separación */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7e22ce', textTransform: 'uppercase' }}>
                      1. Separación (S/.)
                    </label>
                    <span style={{ fontSize: '0.74rem', color: '#7e22ce', fontWeight: 800 }}>
                      S/ {numLotezasoSeparation.toLocaleString('es-PE')}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      placeholder="ej. 500"
                      value={lotezasoSeparationAmount}
                      onChange={(e) => setLotezasoSeparationAmount(e.target.value)}
                      className="form-input"
                      style={{ padding: '6px 10px', fontSize: '0.85rem', borderRadius: '10px', fontWeight: 700 }}
                    />
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[0, 500, 1000].map(amt => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setLotezasoSeparationAmount(String(amt))}
                          style={{
                            padding: '5px 8px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            background: lotezasoSeparationAmount === String(amt) ? '#7e22ce' : '#ffffff',
                            color: lotezasoSeparationAmount === String(amt) ? '#ffffff' : 'var(--slate-700)',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {amt === 0 ? 'S/ 0' : `S/ ${amt}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* B. Cuota Inicial */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' }}>
                      2. Cuota Inicial (S/.)
                    </label>
                    <span style={{ fontSize: '0.74rem', color: '#ea580c', fontWeight: 800 }}>
                      S/ {numLotezasoInitial.toLocaleString('es-PE')}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      placeholder="ej. 1000"
                      value={lotezasoInitialPayment}
                      onChange={(e) => setLotezasoInitialPayment(e.target.value)}
                      className="form-input"
                      style={{ padding: '6px 10px', fontSize: '0.85rem', borderRadius: '10px', fontWeight: 700 }}
                    />
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[0, 1000, 2000, 3000].map(amt => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setLotezasoInitialPayment(String(amt))}
                          style={{
                            padding: '5px 8px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            background: lotezasoInitialPayment === String(amt) ? '#ea580c' : '#ffffff',
                            color: lotezasoInitialPayment === String(amt) ? '#ffffff' : 'var(--slate-700)',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {amt === 0 ? 'S/ 0' : `S/ ${amt}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{
                  marginTop: 'auto',
                  borderTop: '1px dashed var(--border-color)',
                  paddingTop: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                      Total Inicial (Sep. + Inicial):
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      S/ {lotezasoTotalUpfront.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      Saldo a Financiar:
                    </span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#7e22ce' }}>
                      S/ {lotezasoRemainingBalance.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Cuotas */}
              <div style={{
                background: 'var(--slate-50)',
                border: '1px solid var(--border-color)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--slate-700)', textTransform: 'uppercase' }}>
                    Número de Cuotas
                  </label>
                  <span style={{ fontSize: '0.8rem', color: '#ea580c', fontWeight: 800 }}>
                    {effectiveLotezasoInstallments} meses
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {[12, 18, 24, 36, 48, 60].map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setLotezasoInstallments(c);
                        setLotezasoCustomInstallments('');
                      }}
                      style={{
                        padding: '6px 4px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        background: (!lotezasoCustomInstallments && lotezasoInstallments === c) ? '#ea580c' : '#ffffff',
                        color: (!lotezasoCustomInstallments && lotezasoInstallments === c) ? '#ffffff' : 'var(--slate-700)',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center'
                      }}
                    >
                      {c} cuotas
                    </button>
                  ))}
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--slate-500)', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                    O cuota personalizada:
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    placeholder="ej. 30 o 72 cuotas"
                    value={lotezasoCustomInstallments}
                    onChange={(e) => setLotezasoCustomInstallments(e.target.value)}
                    className="form-input"
                    style={{ padding: '6px 10px', fontSize: '0.8rem', borderRadius: '8px' }}
                  />
                </div>

                <div style={{
                  marginTop: 'auto',
                  background: '#ea580c',
                  color: '#ffffff',
                  borderRadius: '12px',
                  padding: '10px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(234, 88, 12, 0.25)'
                }}>
                  <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 700, opacity: 0.9 }}>
                    CUOTA MENSUAL
                  </span>
                  <span style={{ fontSize: '1.45rem', fontWeight: 900, lineHeight: 1.1 }}>
                    S/ {lotezasoMonthlyInstallment.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span style={{ fontSize: '0.68rem', opacity: 0.85, marginTop: '2px' }}>
                    Financiamiento directo en {effectiveLotezasoInstallments} meses
                  </span>
                </div>
              </div>

            </div>

            {/* Botones de Acción */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
              gap: '10px',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '14px'
            }}>
              <button
                type="button"
                onClick={() => handleCopyQuote(true)}
                className="btn btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 18px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: '12px'
                }}
              >
                {copied ? <Check size={16} color="#059669" /> : <Copy size={16} />}
                <span>{copied ? '¡Copiado al Portapapeles!' : 'Copiar Cotización'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleShareWhatsApp(true)}
                className="btn btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 20px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: '12px',
                  background: '#16a34a',
                  borderColor: '#16a34a'
                }}
              >
                <Share2 size={16} />
                <span>Compartir por WhatsApp</span>
              </button>
            </div>
          </div>

          {/* BARRA DE BÚSQUEDA Y FILTROS DE LOTEZASO */}
          <div style={{
            background: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: '18px',
            padding: '16px 20px',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={16} color="#ea580c" />
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Inventario de Lotes (Lotezaso)
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                  ({filteredLotezasoLots.length} encontrados)
                </span>
              </div>

              {(lotezasoMzSearch || lotezasoLoteSearch || lotezasoAreaFilter !== 'all') && (
                <button
                  onClick={handleResetLotezasoFilters}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'none',
                    border: 'none',
                    color: '#dc2626',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Limpiar Filtros</span>
                </button>
              )}
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '10px',
              alignItems: 'center'
            }}>
              {/* 1. Buscador Independiente de Manzana */}
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-400)' }} />
                <input
                  type="text"
                  placeholder="Buscar Manzana (ej: A, B, K1, Ñ)"
                  value={lotezasoMzSearch}
                  onChange={(e) => handleLotezasoFilterChange(setLotezasoMzSearch, e.target.value.toUpperCase())}
                  className="form-input"
                  style={{ paddingLeft: '34px', height: '38px', borderRadius: '12px', fontSize: '0.84rem', fontWeight: 700, textTransform: 'uppercase' }}
                />
              </div>

              {/* 2. Buscador Independiente de Lote */}
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-400)' }} />
                <input
                  type="text"
                  placeholder="Buscar Lote (ej: 1, 14, 25)"
                  value={lotezasoLoteSearch}
                  onChange={(e) => handleLotezasoFilterChange(setLotezasoLoteSearch, e.target.value.trim())}
                  className="form-input"
                  style={{ paddingLeft: '34px', height: '38px', borderRadius: '12px', fontSize: '0.84rem', fontWeight: 700 }}
                />
              </div>

              {/* 3. Filtro de Rango de Área */}
              <div>
                <select
                  value={lotezasoAreaFilter}
                  onChange={(e) => handleLotezasoFilterChange(setLotezasoAreaFilter, e.target.value)}
                  className="form-select"
                  style={{ height: '38px', borderRadius: '12px', fontSize: '0.82rem', fontWeight: 600 }}
                >
                  <option value="all">Metraje: Todos los tamaños</option>
                  <option value="2000">Lotes Campestres (~2,000 m²)</option>
                  <option value="10000">Macrolotes (~10,000 m² / 1 ha)</option>
                </select>
              </div>
            </div>
          </div>

          {/* TABLA DE INVENTARIO DE LOTEZASO */}
          <div className="clean-card" style={{ overflow: 'hidden', borderRadius: '20px' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Manzana</th>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Lote</th>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Metraje</th>
                    <th style={{ padding: '14px 16px', textAlign: 'right' }}>Precio Lista (S/.)</th>
                    <th style={{ padding: '14px 14px', textAlign: 'right' }}>Precio m² (S/.)</th>
                    <th style={{ padding: '14px 14px', textAlign: 'center' }}>Estado</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLotezasoLots.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '50px 20px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                          <XCircle size={28} color="var(--slate-400)" />
                          <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                            No se encontraron lotes con estos criterios
                          </div>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                            Prueba buscando otra manzana o lote, o limpia los filtros.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedLotezasoLots.map((lot) => {
                      const isSelected = selectedLotezasoLot?.id === lot.id || (lotezasoMz === lot.mz && lotezasoLote === String(lot.lote));

                      return (
                        <tr
                          key={lot.id}
                          style={{
                            borderBottom: '1px solid var(--border-color)',
                            transition: 'background 0.1s ease',
                            background: isSelected ? 'rgba(234, 88, 12, 0.06)' : '#ffffff'
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) e.currentTarget.style.background = 'var(--slate-50)';
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) e.currentTarget.style.background = '#ffffff';
                          }}
                        >
                          {/* Manzana (Direct value) */}
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 800, color: 'var(--text-main)', fontSize: '0.88rem' }}>
                            {lot.mz}
                          </td>

                          {/* Lote (Direct value) */}
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 800, color: 'var(--text-main)', fontSize: '0.88rem' }}>
                            {lot.lote}
                          </td>

                          {/* Metraje */}
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 600 }}>
                            {lot.metraje.toLocaleString('es-PE')} m²
                          </td>

                          {/* Precio Lista */}
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 800, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                            S/ {lot.precio.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                          </td>

                          {/* Precio m² */}
                          <td style={{ padding: '12px 14px', textAlign: 'right', fontSize: '0.78rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                            S/ {lot.precioM2.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                          </td>

                          {/* Estado Badge (Centrado) */}
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              background: lot.estado === 'BLOQUEADO'
                                ? '#7e22ce'
                                : lot.estado === 'VENDIDO'
                                  ? '#475569'
                                  : '#047857',
                              color: '#ffffff',
                              padding: '3px 10px',
                              borderRadius: '9999px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textAlign: 'center',
                              lineHeight: 1.25
                            }}>
                              {lot.estado}
                            </span>
                          </td>

                          {/* Acción: Cotizar / Bloquear (Admin) */}
                          <td style={{ padding: '12px 16px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                onClick={() => handleSelectLotezasoLot(lot)}
                                className="btn btn-secondary btn-sm"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '5px 10px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  borderRadius: '8px',
                                  background: isSelected ? '#ea580c' : '#ffffff',
                                  color: isSelected ? '#ffffff' : 'var(--slate-700)',
                                  borderColor: isSelected ? '#ea580c' : 'var(--border-color)'
                                }}
                              >
                                <Calculator size={13} />
                                <span>{isSelected ? 'Cotizando' : 'Cotizar'}</span>
                              </button>

                              {isAdmin && onToggleLotBlocked && lot.estado !== 'VENDIDO' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleLotBlocked(
                                      'LOTEZASO',
                                      lot,
                                      lot.estado !== 'BLOQUEADO'
                                    )
                                  }
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '5px 9px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: lot.estado === 'BLOQUEADO' ? '#0f172a' : '#7e22ce',
                                    color: '#ffffff',
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap'
                                  }}
                                  title={lot.estado === 'BLOQUEADO' ? 'Desbloquear lote' : 'Bloquear lote'}
                                >
                                  {lot.estado === 'BLOQUEADO' ? <Unlock size={12} /> : <Ban size={12} />}
                                  <span>{lot.estado === 'BLOQUEADO' ? 'Desbloquear' : 'Bloquear'}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Paginación Lotezaso */}
            {filteredLotezasoLots.length > pageSize && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 20px',
                borderTop: '1px solid var(--border-color)',
                background: 'var(--slate-50)',
                flexWrap: 'wrap',
                gap: '10px'
              }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Mostrando {((lotezasoCurrentPage - 1) * pageSize) + 1} - {Math.min(lotezasoCurrentPage * pageSize, filteredLotezasoLots.length)} de {filteredLotezasoLots.length} lotes
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() => setLotezasoCurrentPage(p => Math.max(1, p - 1))}
                    disabled={lotezasoCurrentPage === 1}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 8px', borderRadius: '8px', opacity: lotezasoCurrentPage === 1 ? 0.5 : 1 }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '0 8px' }}>
                    Página {lotezasoCurrentPage} de {totalLotezasoPages}
                  </span>
                  <button
                    onClick={() => setLotezasoCurrentPage(p => Math.min(totalLotezasoPages, p + 1))}
                    disabled={lotezasoCurrentPage === totalLotezasoPages}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 8px', borderRadius: '8px', opacity: lotezasoCurrentPage === totalLotezasoPages ? 0.5 : 1 }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
