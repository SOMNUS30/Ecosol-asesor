import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Download, 
  FileSpreadsheet,
  Eye,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Search,
  Loader2
} from 'lucide-react';
import { 
  generateChecklistBlobUrl, 
  downloadChecklistPdf,
  resolveTemplateType 
} from '../services/checklistPdfService';
import { lookupDniPeru } from '../services/dniService';

// Helpers for numeric parsing and calculation
const parseMoney = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return val;
  const clean = String(val).replace(/S\/\.?/gi, '').replace(/,/g, '').trim();
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
};

const parseMonths = (val) => {
  if (!val) return 0;
  const num = parseInt(String(val).replace(/\D/g, ''), 10);
  return isNaN(num) ? 0 : num;
};

const formatSoles = (amount) => {
  if (amount === undefined || amount === null || isNaN(amount)) return '';
  const num = Number(amount);
  if (num % 1 === 0) {
    return `S/. ${num.toLocaleString('es-PE')}`;
  }
  return `S/. ${num.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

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

  const altMz =
    targetMz.length === 2 && targetMz.endsWith('1')
      ? `${targetMz[0]}'`
      : targetMz.length === 2 && targetMz.endsWith("'")
        ? `${targetMz[0]}1`
        : null;

  return (
    lotsList.find((item) => {
      if (!item) return false;
      const itemMz = normMzKey(item.mz);
      const itemLote = String(item.lote ?? '').trim();
      return itemLote === targetLote && (itemMz === targetMz || (altMz && itemMz === altMz));
    }) || null
  );
};

export default function ChecklistModal({
  isOpen,
  lead,
  onClose,
  currentUser,
  onSaveChecklist,
  jardinesLots = [],
  lotezasoLots = []
}) {
  if (!isOpen || !lead) return null;

  // Selected template: 'ecosol' (Jardines del Sol) or 'lotezaso'
  const initialTemplate = lead.checklistData?._templateType || resolveTemplateType(lead.project || lead.interest || '');
  const [templateType, setTemplateType] = useState(initialTemplate);

  // Helper to compute initial state values (merges saved checklistData from Supabase if present)
  const getInitialValues = (isLotezasoTpl) => {
    const saved = lead.checklistData || {};
    const listPrice = Number(lead.lotPrice || lead.estimatedAmount || 0);
    const soldPrice = Number(lead.estimatedAmount || lead.lotPrice || 0);
    const depAmt = Number(lead.depositAmount || 0);
    const initPay = Number(lead.initialPayment || 0);
    const totalInit = depAmt + initPay;
    const isContado = lead.saleType === 'contado';

    const defaultMonths = isContado ? 'Al Contado' : (lead.installments ? String(lead.installments) : '18');
    const monthsNum = isContado ? 0 : parseMonths(defaultMonths);

    // Resolve live lot from Cotizador inventory to pull exact Ubicación / Referencia
    const inventoryList = isLotezasoTpl ? lotezasoLots : jardinesLots;
    const invLot = findInventoryLot(inventoryList, lead.mz, lead.lote, lead.lotId);
    const inventoryUbicacion = String(invLot?.referencia || '').trim();

    // Strip trailing "meses"/"mes" from legacy saved value so input only displays the number
    const normalizedSaved = { ...saved };
    if (typeof normalizedSaved.mesesFinanciado === 'string') {
      const stripped = normalizedSaved.mesesFinanciado.replace(/\s*mes(?:es)?\s*$/i, '').trim();
      if (/^\d+$/.test(stripped)) {
        normalizedSaved.mesesFinanciado = stripped;
      }
    }
    // Replace legacy hardcoded default 'Calle Principal' when inventory provides the real Ubicación / Referencia
    if (
      inventoryUbicacion &&
      (!normalizedSaved.ubicacion || String(normalizedSaved.ubicacion).trim().toLowerCase() === 'calle principal')
    ) {
      normalizedSaved.ubicacion = inventoryUbicacion;
    }

    // Price source for calculation: prioritize negotiated soldPrice when set
    const effectivePrice = soldPrice || listPrice;
    const balance = Math.max(0, effectivePrice - totalInit);
    const computedQuota = (monthsNum > 0 && balance > 0) ? formatSoles(balance / monthsNum) : (isContado ? 'S/. 0.00' : '');
    const hasCustomSoldPrice = listPrice > 0 && soldPrice > 0 && soldPrice !== listPrice;

    const conv = lead.convenioData || {};
    const convAddress = [conv.ubicacion, conv.distrito, conv.provincia, conv.departamento]
      .filter(Boolean)
      .join(', ');

    return {
      // Titular (hereda datos del Convenio si ya fue completado previamente)
      apellidosNombres: conv.apellidosNombres || lead.clientName || '',
      dni: conv.dni || lead.dni || '',
      estadoCivil: conv.estadoCivil || lead.civilStatus || 'Soltero(a)',
      celular: conv.celular || lead.phone || '',
      referenciaTelefono: '',
      correo: conv.email || lead.email || '',
      direccionLegal: convAddress || '',
      referenciaDomicilio: '',

      // Copropietario / Cónyuge
      copropietario: '',
      copropietarioDni: '',
      copropietarioEstadoCivil: '',
      copropietarioCelular: '',
      copropietarioCorreo: '',

      // Datos del Lote
      proyecto: lead.project || lead.interest || (isLotezasoTpl ? 'Lotezaso' : 'Jardines del Sol'),
      mz: lead.mz || '',
      lote: lead.lote || '',
      costoReal: isLotezasoTpl ? '' : (listPrice ? formatSoles(listPrice) : ''),
      ubicacion: inventoryUbicacion,
      etapa: '1ra Etapa',
      promocion: isLotezasoTpl
        ? (soldPrice ? formatSoles(soldPrice) : '')
        : (hasCustomSoldPrice ? formatSoles(soldPrice) : 'Precio de Lista'),
      metraje: lead.lotMetraje ? `${lead.lotMetraje} m²` : '100 m²',

      // Financiamiento
      inicial: isContado 
        ? 'Contado' 
        : (totalInit > 0 ? formatSoles(totalInit) : (initPay > 0 ? formatSoles(initPay) : '')),
      mesesFinanciado: defaultMonths,
      montoCuota: computedQuota,
      pagoContado: isContado ? formatSoles(soldPrice || listPrice || lead.estimatedAmount) : '',
      separacionFecha: depAmt > 0 ? formatSoles(depAmt) : '',
      amortizacion: 'S/. 0.00',

      // Cierre & Facturación (en blanco por defecto para llenado manual)
      tipoDocumento: '',
      banco: '',
      asesor: lead.advisorName || currentUser?.name || '',
      comentario: '',
      ...normalizedSaved
    };
  };

  const [formData, setFormData] = useState(() => getInitialValues(initialTemplate === 'lotezaso'));
  const [activeTab, setActiveTab] = useState(() => (typeof window !== 'undefined' && window.innerWidth <= 960 ? 'form' : 'both')); // 'form', 'preview', 'both'
  const [previewUrl, setPreviewUrl] = useState('');
  const [isUpdatingPreview, setIsUpdatingPreview] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [dniLookupState, setDniLookupState] = useState({ loading: false, error: '', found: '' });
  const [coDniLookupState, setCoDniLookupState] = useState({ loading: false, error: '', found: '' });
  const debounceTimerRef = useRef(null);

  // Initialize data if lead changes
  useEffect(() => {
    if (lead) {
      const resolved = resolveTemplateType(lead.project || lead.interest || '');
      setTemplateType(resolved);
      setFormData(getInitialValues(resolved === 'lotezaso'));
      setDniLookupState({ loading: false, error: '', found: '' });
      setCoDniLookupState({ loading: false, error: '', found: '' });
    }
  }, [lead, currentUser]);

  // Lookup DNI via apiperu.dev and autofill Apellidos y Nombres
  const handleLookupTitularDni = async () => {
    const clean = String(formData.dni || '').replace(/\D/g, '');
    if (clean.length !== 8) {
      setDniLookupState({ loading: false, error: 'Ingresa 8 dígitos para buscar el DNI.', found: '' });
      return;
    }
    setDniLookupState({ loading: true, error: '', found: '' });
    const res = await lookupDniPeru(clean);
    if (!res.ok) {
      setDniLookupState({ loading: false, error: res.error, found: '' });
      return;
    }
    setFormData((prev) => ({
      ...prev,
      dni: res.dni,
      apellidosNombres: res.fullName,
      ...(!prev.direccionLegal && res.direccion ? { direccionLegal: res.direccion } : {})
    }));
    setDniLookupState({ loading: false, error: '', found: '' });
  };

  const handleLookupCopropietarioDni = async () => {
    const clean = String(formData.copropietarioDni || '').replace(/\D/g, '');
    if (clean.length !== 8) {
      setCoDniLookupState({ loading: false, error: 'Ingresa 8 dígitos para buscar el DNI.', found: '' });
      return;
    }
    setCoDniLookupState({ loading: true, error: '', found: '' });
    const res = await lookupDniPeru(clean);
    if (!res.ok) {
      setCoDniLookupState({ loading: false, error: res.error, found: '' });
      return;
    }
    setFormData((prev) => ({
      ...prev,
      copropietarioDni: res.dni,
      copropietario: res.fullName
    }));
    setCoDniLookupState({ loading: false, error: '', found: '' });
  };

  // Recalculate cuota helper given current state
  const computeQuotaForData = (currentForm, overrideField = null, overrideValue = null) => {
    const updated = { ...currentForm, ...(overrideField ? { [overrideField]: overrideValue } : {}) };
    
    // Prioritize numeric Promoción (negotiated sold price), falling back to Costo Real (list price)
    const priceNum = parseMoney(updated.promocion) || parseMoney(updated.costoReal) || Number(lead.estimatedAmount || lead.lotPrice || 0);
    const initNum = parseMoney(updated.inicial);
    const monthsNum = parseMonths(updated.mesesFinanciado);

    if (monthsNum > 0 && priceNum > 0) {
      const balance = Math.max(0, priceNum - initNum);
      return formatSoles(balance / monthsNum);
    }
    return '';
  };

  // Generic change handler with smart auto-calculations
  const handleFieldChange = (field, value) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };

      // 1. If user changes Inicial, recalculate Monto de Cuota
      if (field === 'inicial') {
        const newQuota = computeQuotaForData(updated);
        if (newQuota) updated.montoCuota = newQuota;
      }

      // 2. If user changes Meses Financiado, recalculate Monto de Cuota
      if (field === 'mesesFinanciado') {
        const newQuota = computeQuotaForData(updated);
        if (newQuota) updated.montoCuota = newQuota;
      }

      // 3. If user changes Promoción or Costo Real, recalculate Monto de Cuota
      if (field === 'promocion' || field === 'costoReal') {
        const newQuota = computeQuotaForData(updated);
        if (newQuota) updated.montoCuota = newQuota;
      }

      // 4. If user changes Mz or Lote manually, sync Ubicación / Referencia from inventory
      if (field === 'mz' || field === 'lote') {
        const invList = templateType === 'lotezaso' ? lotezasoLots : jardinesLots;
        const matched = findInventoryLot(invList, updated.mz, updated.lote, null);
        if (matched?.referencia) {
          updated.ubicacion = String(matched.referencia).trim();
        }
      }

      // 5. If user changes Separación, offer smart sync for Inicial if desired
      if (field === 'separacionFecha') {
        const sepNum = parseMoney(value);
        const currentInitNum = parseMoney(prev.inicial);
        const originalSep = Number(lead.depositAmount || 0);
        const originalSaleInit = Number(lead.initialPayment || 0);

        if (originalSaleInit > 0 && sepNum > 0) {
          const newTotalInit = sepNum + originalSaleInit;
          updated.inicial = formatSoles(newTotalInit);
          const newQuota = computeQuotaForData(updated);
          if (newQuota) updated.montoCuota = newQuota;
        }
      }

      return updated;
    });
  };

  // Quick preset buttons for installments
  const handleSelectMonthsPreset = (monthsCount) => {
    const monthsStr = `${monthsCount} meses`;
    setFormData(prev => {
      const updated = { ...prev, mesesFinanciado: monthsStr };
      const newQuota = computeQuotaForData(updated);
      if (newQuota) updated.montoCuota = newQuota;
      return updated;
    });
  };

  // Switch template manually
  const handleSelectTemplate = (type) => {
    setTemplateType(type);
    const isLotezaso = type === 'lotezaso';
    const listPrice = Number(lead.lotPrice || lead.estimatedAmount || 0);
    const soldPrice = Number(lead.estimatedAmount || lead.lotPrice || 0);
    const hasCustomSoldPrice = listPrice > 0 && soldPrice > 0 && soldPrice !== listPrice;

    const invList = isLotezaso ? lotezasoLots : jardinesLots;
    const matchedLot = findInventoryLot(invList, formData.mz || lead.mz, formData.lote || lead.lote, lead.lotId);

    setFormData(prev => {
      const updated = {
        ...prev,
        proyecto: isLotezaso ? 'Lotezaso' : 'Jardines del Sol',
        costoReal: isLotezaso ? '' : (listPrice ? formatSoles(listPrice) : prev.costoReal),
        ubicacion: matchedLot?.referencia ? String(matchedLot.referencia).trim() : (isLotezaso ? '' : prev.ubicacion),
        promocion: isLotezaso
          ? (soldPrice ? formatSoles(soldPrice) : '')
          : (hasCustomSoldPrice ? formatSoles(soldPrice) : 'Precio de Lista')
      };
      const newQuota = computeQuotaForData(updated);
      if (newQuota) updated.montoCuota = newQuota;
      return updated;
    });
  };

  // Update PDF preview whenever formData or templateType changes (debounced)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsUpdatingPreview(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const url = await generateChecklistBlobUrl(formData, templateType);
        setPreviewUrl(prevUrl => {
          if (prevUrl) URL.revokeObjectURL(prevUrl);
          return url;
        });
      } catch (err) {
        console.error('Error generating PDF preview:', err);
      } finally {
        setIsUpdatingPreview(false);
      }
    }, 280);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [formData, templateType]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, []);

  // Download official PDF file (and persist checklist fields in Supabase)
  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      if (onSaveChecklist && lead?.id) {
        onSaveChecklist(lead.id, { ...formData, _templateType: templateType });
      }
      const cleanName = (formData.apellidosNombres || 'Cliente').replace(/[^a-zA-Z0-9]/g, '_');
      const prefix = templateType === 'ecosol' ? 'CHECK_LIST_ECOSOL' : 'CHECK_LIST_LOTEZASO';
      const filename = `${prefix}_${cleanName}_MZ_${formData.mz || 'X'}_LOTE_${formData.lote || '0'}.pdf`;
      await downloadChecklistPdf(formData, filename, templateType);
    } catch (err) {
      console.error('Download error:', err);
      alert('Error al descargar el PDF. Por favor intenta nuevamente.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleOpenInNewTab = () => {
    if (previewUrl) {
      window.open(previewUrl, '_blank');
    }
  };

  const isEcosol = templateType === 'ecosol';
  const effectivePrice = parseMoney(formData.promocion) || parseMoney(formData.costoReal) || Number(lead.estimatedAmount || lead.lotPrice || 0);
  const currentInit = parseMoney(formData.inicial);
  const currentMonths = parseMonths(formData.mesesFinanciado);
  const remainingBalance = Math.max(0, effectivePrice - currentInit);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.8)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999,
      padding: '16px'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '20px',
        width: '100%',
        maxWidth: '1420px',
        height: '95vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
        overflow: 'hidden'
      }}>
        {/* Header Bar */}
        <div style={{
          padding: '14px 24px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(to right, #0f172a, #1e293b)',
          color: '#ffffff',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: isEcosol ? '#047857' : '#c2410c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              transition: 'background 0.2s ease'
            }}>
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, letterSpacing: '-0.01em' }}>
                  Generador de Check List Oficial
                </h2>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  background: isEcosol ? '#047857' : '#c2410c',
                  color: '#ffffff',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  transition: 'background 0.2s ease'
                }}>
                  <ShieldCheck size={12} />
                  {isEcosol ? 'PLANTILLA ECOSOL (JARDINES)' : 'PLANTILLA LOTEZASO'}
                </span>
              </div>
              <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
                Cliente: <strong style={{ color: '#ffffff' }}>{lead.clientName}</strong> • Mz {lead.mz || '-'} Lote {lead.lote || '-'}
              </p>
            </div>
          </div>

          {/* Center: Dynamic Project Template Selector */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            padding: '4px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            <button
              type="button"
              onClick={() => handleSelectTemplate('ecosol')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.8rem',
                fontWeight: 800,
                cursor: 'pointer',
                background: isEcosol ? '#047857' : 'transparent',
                color: isEcosol ? '#ffffff' : '#cbd5e1',
                boxShadow: isEcosol ? '0 2px 8px rgba(4, 120, 87, 0.4)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isEcosol ? '#ffffff' : '#047857' }} />
              <span>Jardines del Sol (Ecosol)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTemplate('lotezaso')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.8rem',
                fontWeight: 800,
                cursor: 'pointer',
                background: !isEcosol ? '#c2410c' : 'transparent',
                color: !isEcosol ? '#ffffff' : '#cbd5e1',
                boxShadow: !isEcosol ? '0 2px 8px rgba(194, 65, 12, 0.4)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: !isEcosol ? '#ffffff' : '#c2410c' }} />
              <span>Lotezaso</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* View Mode Tabs */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              padding: '3px',
              borderRadius: '10px',
              display: 'flex',
              gap: '2px'
            }}>
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: activeTab === 'form' ? '#ffffff' : 'transparent',
                  color: activeTab === 'form' ? '#0f172a' : '#cbd5e1'
                }}
              >
                Formulario
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('both')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: activeTab === 'both' ? '#ffffff' : 'transparent',
                  color: activeTab === 'both' ? '#0f172a' : '#cbd5e1'
                }}
              >
                Dividido
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: activeTab === 'preview' ? '#ffffff' : 'transparent',
                  color: activeTab === 'preview' ? '#0f172a' : '#cbd5e1'
                }}
              >
                PDF Oficial
              </button>
            </div>

            {/* Download Button */}
            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '10px',
                border: 'none',
                background: isEcosol ? '#047857' : '#c2410c',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: isDownloading ? 'wait' : 'pointer',
                boxShadow: isEcosol 
                  ? '0 4px 12px rgba(4, 120, 87, 0.4)' 
                  : '0 4px 12px rgba(194, 65, 12, 0.4)',
                transition: 'background 0.2s ease'
              }}
            >
              <Download size={16} />
              <span>{isDownloading ? 'Guardando...' : `Descargar PDF (${isEcosol ? 'Ecosol' : 'Lotezaso'})`}</span>
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                border: 'none',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Workspace Layout */}
        <div className="checklist-split-grid" style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: activeTab === 'both' ? '470px 1fr' : '1fr',
          overflow: 'hidden',
          background: '#f8fafc'
        }}>
          {/* LEFT PANEL: Form fields */}
          {(activeTab === 'form' || activeTab === 'both') && (
            <div style={{
              overflowY: 'auto',
              padding: '20px 24px',
              background: '#ffffff',
              borderRight: activeTab === 'both' ? '1px solid #e2e8f0' : 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px'
            }}>
              <div>
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0' }}>
                  Datos del Check List • {isEcosol ? 'Jardines del Sol (Ecosol)' : 'Lotezaso'}
                </h3>
                <p style={{ fontSize: '0.78rem', color: '#64748b', margin: 0 }}>
                  {isEcosol 
                    ? 'Plantilla oficial Ecosol. El costo real del lote está precargado.'
                    : 'Plantilla Lotezaso: El precio de lista está en Promoción (S/.). Puedes editar el Costo Real manualmente.'}
                </p>
              </div>

              {/* SECCIÓN 1: DATOS DEL TITULAR */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
                  1. Datos del Titular Comprador
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* 1ro: DNI con lupa de búsqueda automática + Estado Civil */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        DNI
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={12}
                          value={formData.dni}
                          onChange={(e) => {
                            handleFieldChange('dni', e.target.value);
                            if (dniLookupState.error || dniLookupState.found) {
                              setDniLookupState({ loading: false, error: '', found: '' });
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleLookupTitularDni();
                            }
                          }}
                          placeholder="Ej. 74829104"
                          style={{
                            flex: 1,
                            minWidth: 0,
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.84rem',
                            fontWeight: 700
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleLookupTitularDni}
                          disabled={dniLookupState.loading}
                          title="Buscar DNI y completar Apellidos y Nombres"
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            border: 'none',
                            background: isEcosol ? '#047857' : '#c2410c',
                            color: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: dniLookupState.loading ? 'wait' : 'pointer',
                            flexShrink: 0,
                            opacity: dniLookupState.loading ? 0.75 : 1
                          }}
                        >
                          {dniLookupState.loading ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Search size={15} />
                          )}
                        </button>
                      </div>
                      {dniLookupState.error && (
                        <div style={{ fontSize: '0.68rem', color: '#dc2626', fontWeight: 700, marginTop: '3px' }}>
                          {dniLookupState.error}
                        </div>
                      )}
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Estado Civil
                      </label>
                      <select
                        value={formData.estadoCivil}
                        onChange={(e) => handleFieldChange('estadoCivil', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          background: '#ffffff'
                        }}
                      >
                        <option value="Soltero(a)">Soltero(a)</option>
                        <option value="Casado(a)">Casado(a)</option>
                        <option value="Conviviente">Conviviente</option>
                        <option value="Divorciado(a)">Divorciado(a)</option>
                        <option value="Viudo(a)">Viudo(a)</option>
                      </select>
                    </div>
                  </div>

                  {/* 2do: Apellidos y Nombres (se completa automáticamente al buscar DNI) */}
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Apellidos y Nombres *
                    </label>
                    <input
                      type="text"
                      value={formData.apellidosNombres}
                      onChange={(e) => handleFieldChange('apellidosNombres', e.target.value)}
                      placeholder="Se autocompleta al buscar por DNI"
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Celular Titular *
                      </label>
                      <input
                        type="text"
                        value={formData.celular}
                        onChange={(e) => handleFieldChange('celular', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        N° de Referencia
                      </label>
                      <input
                        type="text"
                        value={formData.referenciaTelefono}
                        onChange={(e) => handleFieldChange('referenciaTelefono', e.target.value)}
                        placeholder="Ej. 987654321"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Correo Electrónico
                    </label>
                    <input
                      type="email"
                      value={formData.correo}
                      onChange={(e) => handleFieldChange('correo', e.target.value)}
                      placeholder="correo@ejemplo.com"
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Dirección Legal
                    </label>
                    <input
                      type="text"
                      value={formData.direccionLegal}
                      onChange={(e) => handleFieldChange('direccionLegal', e.target.value)}
                      placeholder="Calle / Av, Distrito, Ciudad"
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Referencia Domicilio
                    </label>
                    <input
                      type="text"
                      value={formData.referenciaDomicilio}
                      onChange={(e) => handleFieldChange('referenciaDomicilio', e.target.value)}
                      placeholder="Cerca a / Frente a..."
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem'
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* SECCIÓN 2: COPROPIETARIO / CÓNYUGE */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
                  2. Copropietario(a) / Esposa(o) (Opcional)
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        DNI
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={12}
                          value={formData.copropietarioDni}
                          onChange={(e) => {
                            handleFieldChange('copropietarioDni', e.target.value);
                            if (coDniLookupState.error || coDniLookupState.found) {
                              setCoDniLookupState({ loading: false, error: '', found: '' });
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleLookupCopropietarioDni();
                            }
                          }}
                          placeholder="DNI"
                          style={{
                            flex: 1,
                            minWidth: 0,
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.84rem'
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleLookupCopropietarioDni}
                          disabled={coDniLookupState.loading}
                          title="Buscar DNI del copropietario/cónyuge"
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            border: 'none',
                            background: isEcosol ? '#047857' : '#c2410c',
                            color: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: coDniLookupState.loading ? 'wait' : 'pointer',
                            flexShrink: 0,
                            opacity: coDniLookupState.loading ? 0.75 : 1
                          }}
                        >
                          {coDniLookupState.loading ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Search size={15} />
                          )}
                        </button>
                      </div>
                      {coDniLookupState.error && (
                        <div style={{ fontSize: '0.68rem', color: '#dc2626', fontWeight: 700, marginTop: '3px' }}>
                          {coDniLookupState.error}
                        </div>
                      )}
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Estado Civil
                      </label>
                      <select
                        value={formData.copropietarioEstadoCivil}
                        onChange={(e) => handleFieldChange('copropietarioEstadoCivil', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          background: '#ffffff'
                        }}
                      >
                        <option value="">Seleccionar...</option>
                        <option value="Soltero(a)">Soltero(a)</option>
                        <option value="Casado(a)">Casado(a)</option>
                        <option value="Conviviente">Conviviente</option>
                        <option value="Divorciado(a)">Divorciado(a)</option>
                        <option value="Viudo(a)">Viudo(a)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Apellidos y Nombres Cónyuge
                    </label>
                    <input
                      type="text"
                      value={formData.copropietario}
                      onChange={(e) => handleFieldChange('copropietario', e.target.value)}
                      placeholder="Nombre completo"
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Celular
                      </label>
                      <input
                        type="text"
                        value={formData.copropietarioCelular}
                        onChange={(e) => handleFieldChange('copropietarioCelular', e.target.value)}
                        placeholder="Celular"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Correo
                      </label>
                      <input
                        type="email"
                        value={formData.copropietarioCorreo}
                        onChange={(e) => handleFieldChange('copropietarioCorreo', e.target.value)}
                        placeholder="Correo"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECCIÓN 3: DATOS DEL LOTE */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
                  3. Datos del Lote
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Manzana (Mz) *
                      </label>
                      <input
                        type="text"
                        value={formData.mz}
                        onChange={(e) => handleFieldChange('mz', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Lote N° *
                      </label>
                      <input
                        type="text"
                        value={formData.lote}
                        onChange={(e) => handleFieldChange('lote', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          fontWeight: 700
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Costo Real (S/.)
                      </label>
                      <input
                        type="text"
                        value={formData.costoReal}
                        onChange={(e) => handleFieldChange('costoReal', e.target.value)}
                        placeholder="Ej. S/. 18,000"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          color: '#0f172a',
                          background: '#ffffff'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Ubicación
                      </label>
                      <input
                        type="text"
                        value={formData.ubicacion}
                        onChange={(e) => handleFieldChange('ubicacion', e.target.value)}
                        placeholder="Ej. Frente a Parque"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Etapa
                      </label>
                      <input
                        type="text"
                        value={formData.etapa}
                        onChange={(e) => handleFieldChange('etapa', e.target.value)}
                        placeholder="1ra Etapa"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Promoción
                      </label>
                      <input
                        type="text"
                        value={formData.promocion}
                        onChange={(e) => handleFieldChange('promocion', e.target.value)}
                        placeholder="Ej. S/. 14,490"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          color: '#0f172a'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Metraje
                      </label>
                      <input
                        type="text"
                        value={formData.metraje}
                        onChange={(e) => handleFieldChange('metraje', e.target.value)}
                        placeholder="100 m²"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECCIÓN 4: FINANCIAMIENTO */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
                  4. Condiciones de Pago y Financiamiento
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Fila 1: Inicial y Meses Financiado */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Inicial (S/.) *
                      </label>
                      <input
                        type="text"
                        value={formData.inicial}
                        onChange={(e) => handleFieldChange('inicial', e.target.value)}
                        placeholder="Ej. S/. 3,000"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          color: '#0f172a'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Meses Financiado *
                      </label>
                      <input
                        type="text"
                        value={formData.mesesFinanciado}
                        onChange={(e) => handleFieldChange('mesesFinanciado', e.target.value)}
                        placeholder="Ej. 18"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          color: '#0f172a'
                        }}
                      />
                    </div>
                  </div>

                  {/* Fila 2: Monto de Cuota y Pago al Contado */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Monto de Cuota (S/.) *
                      </label>
                      <input
                        type="text"
                        value={formData.montoCuota}
                        onChange={(e) => handleFieldChange('montoCuota', e.target.value)}
                        placeholder="Ej. S/. 638.33"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          color: '#0f172a',
                          background: '#ffffff'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Pago al Contado (S/.)
                      </label>
                      <input
                        type="text"
                        value={formData.pagoContado}
                        onChange={(e) => handleFieldChange('pagoContado', e.target.value)}
                        placeholder="Ej. S/. 14,490"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                  </div>

                  {/* Fila 3: Separación y Amortización */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Separación / Fecha (S/.)
                      </label>
                      <input
                        type="text"
                        value={formData.separacionFecha}
                        onChange={(e) => handleFieldChange('separacionFecha', e.target.value)}
                        placeholder="Ej. S/. 500"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Amortización
                      </label>
                      <input
                        type="text"
                        value={formData.amortizacion}
                        onChange={(e) => handleFieldChange('amortizacion', e.target.value)}
                        placeholder="Ej. S/. 0.00"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECCIÓN 5: BANCO & CIERRE */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
                  5. Documento, Banco y Asesor
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Tipo de Dcto *
                      </label>
                      <input
                        type="text"
                        value={formData.tipoDocumento}
                        onChange={(e) => handleFieldChange('tipoDocumento', e.target.value)}
                        placeholder="Boleta de Venta / Factura"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Banco *
                      </label>
                      <input
                        type="text"
                        value={formData.banco}
                        onChange={(e) => handleFieldChange('banco', e.target.value)}
                        placeholder="BCP / BBVA / Interbank"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem'
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Asesor Comercial *
                    </label>
                    <input
                      type="text"
                      value={formData.asesor}
                      onChange={(e) => handleFieldChange('asesor', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem',
                        fontWeight: 700
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Comentario / Observaciones
                    </label>
                    <textarea
                      rows={2}
                      value={formData.comentario}
                      onChange={(e) => handleFieldChange('comentario', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem',
                        resize: 'vertical'
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* RIGHT PANEL: Exact Vector PDF Viewer */}
          {(activeTab === 'preview' || activeTab === 'both') && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              background: '#334155',
              overflow: 'hidden'
            }}>
              {/* Secondary Sub-toolbar */}
              <div style={{
                padding: '10px 20px',
                background: '#1e293b',
                borderBottom: '1px solid #475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: '#ffffff'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem' }}>
                  <Eye size={15} color="#38bdf8" />
                  <span>
                    Plantilla Activa: <strong>{isEcosol ? 'Ecosol Inmobiliaria (Jardines del Sol)' : 'Lotezaso'}</strong>
                  </span>
                  {isUpdatingPreview && (
                    <span style={{ fontSize: '0.74rem', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <RefreshCw size={12} className="animate-spin" />
                      Sincronizando...
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={handleOpenInNewTab}
                    style={{
                      background: 'rgba(255, 255, 255, 0.15)',
                      border: 'none',
                      color: '#ffffff',
                      padding: '5px 12px',
                      borderRadius: '8px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <ExternalLink size={13} />
                    <span>Abrir en Pestaña</span>
                  </button>
                </div>
              </div>

              {/* Native PDF iframe container */}
              <div style={{
                flex: 1,
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#475569'
              }}>
                {previewUrl ? (
                  <iframe
                    src={`${previewUrl}#toolbar=1&navpanes=0`}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      backgroundColor: '#525659'
                    }}
                    title={`Checklist ${isEcosol ? 'Ecosol' : 'Lotezaso'}`}
                  />
                ) : (
                  <div style={{ color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <RefreshCw size={20} className="animate-spin" />
                    <span>Cargando documento original...</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
