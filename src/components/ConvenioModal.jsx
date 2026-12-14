import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Download,
  FileSignature,
  RefreshCw,
  ExternalLink,
  Search,
  Loader2,
  Save,
  Calendar,
  X
} from 'lucide-react';
import UnsavedChangesDialog from './UnsavedChangesDialog';
import { lookupDniPeru } from '../services/dniService';
import { PERU_UBIGEO, PERU_DEPARTAMENTOS } from '../data/peruUbigeo';
import {
  generateConvenioBlobUrl,
  downloadConvenioPdf,
  parseMoneyValue,
  formatMoneyNumber,
  numberToSpanishWordsConCentavos,
  resolveSingleLeadProject
} from '../services/convenioPdfService';

const normalizeText = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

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

const getTodayLocalYMD = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const formatSolesDisplay = (amount) => {
  const num = parseMoneyValue(amount);
  if (!num) return '';
  return `S/. ${formatMoneyNumber(num)}`;
};

// Buscador incremental UBIGEO: no muestra la lista completa al enfocar; va sugiriendo conforme escribes
function UbigeoTypeahead({ label, value, onChange, options = [], disabled = false, placeholder = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = normalizeText(value);
    if (!q || disabled) return [];
    const exactMatch = options.some((opt) => normalizeText(opt) === q);
    if (exactMatch) return [];
    const starts = [];
    const contains = [];
    for (const opt of options) {
      const n = normalizeText(opt);
      if (n.startsWith(q)) starts.push(opt);
      else if (n.includes(q)) contains.push(opt);
    }
    return [...starts, ...contains].slice(0, 8);
  }, [value, options, disabled]);

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
        {label}
      </label>
      <input
        type="text"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => {
          if (value.trim().length > 0) setIsOpen(true);
        }}
        style={{
          width: '100%',
          padding: '8px 10px',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          fontSize: '0.82rem',
          background: disabled ? '#f1f5f9' : '#ffffff',
          color: disabled ? '#94a3b8' : '#0f172a',
          cursor: disabled ? 'not-allowed' : 'text'
        }}
      />
      {isOpen && suggestions.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.16)',
            zIndex: 80,
            maxHeight: '190px',
            overflowY: 'auto',
            padding: '4px'
          }}
        >
          {suggestions.map((opt) => (
            <button
              key={opt}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(opt);
                setIsOpen(false);
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '7px 10px',
                border: 'none',
                borderRadius: '7px',
                background: 'transparent',
                color: '#0f172a',
                fontSize: '0.79rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#ecfdf5'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ConvenioModal({
  isOpen,
  lead,
  onClose,
  onSaveConvenio,
  jardinesLots = [],
  lotezasoLots = []
}) {
  const projectType = resolveSingleLeadProject(lead);
  const isLotezaso = projectType === 'lotezaso';

  const buildInitialForm = (targetLead) => {
    if (!targetLead) {
      return {
        dni: '',
        apellidosNombres: '',
        estadoCivil: '',
        ocupacion: '',
        celular: '',
        email: '',
        ubicacion: '',
        departamento: '',
        provincia: '',
        distrito: '',
        lote: '',
        mz: '',
        etapa: 'I',
        area: '',
        precioTotal: '',
        plazoDias: '',
        montoSeparacion: '',
        inicial: '',
        mesesFinanciado: '',
        montoCuota: '',
        pagoContado: '',
        fechaConvenio: getTodayLocalYMD()
      };
    }

    const saved = targetLead.convenioData || {};
    const targetProjectType = resolveSingleLeadProject(targetLead);
    const isTargetLotezaso = targetProjectType === 'lotezaso';
    const invLot = findInventoryLot(
      isTargetLotezaso ? lotezasoLots : jardinesLots,
      targetLead.mz,
      targetLead.lote,
      targetLead.lotId
    );

    const soldPrice = Number(targetLead.estimatedAmount || targetLead.lotPrice || invLot?.precio || 0);
    const depAmt = Number(targetLead.depositAmount || 0);
    const initPay = Number(targetLead.initialPayment || 0);
    const autoInicial = initPay > 0 ? depAmt + initPay : depAmt;
    const isContado = targetLead.saleType === 'contado';
    const areaNum = Number(targetLead.lotMetraje || invLot?.metraje || 0);

    const initialMeses = saved.mesesFinanciado ?? '';
    const mesesNum = parseInt(String(initialMeses || '').replace(/\D/g, ''), 10) || 0;
    const initialInitNum = parseMoneyValue(saved.inicial !== undefined ? saved.inicial : autoInicial);
    const autoCuota =
      mesesNum > 0 && soldPrice > 0
        ? formatSolesDisplay(Math.max(0, soldPrice - initialInitNum) / mesesNum)
        : '';

    return {
      // Cliente ("Yo ...")
      dni: targetLead.dni || targetLead.checklistData?.dni || '',
      apellidosNombres: targetLead.checklistData?.apellidosNombres || targetLead.clientName || '',
      estadoCivil: targetLead.checklistData?.estadoCivil || '',
      ocupacion: '',
      celular: targetLead.phone || '',
      email: targetLead.email || targetLead.checklistData?.correo || '',
      ubicacion: targetLead.checklistData?.direccionLegal || '',
      departamento: '',
      provincia: '',
      distrito: '',

      // Cláusula 1, 2, 3 y 4 (lote, mz, área, precio y separación en automático)
      lote: targetLead.lote ? String(targetLead.lote) : '',
      mz: targetLead.mz ? String(targetLead.mz) : '',
      etapa: invLot?.etapa === 2 ? 'II' : 'I',
      area: areaNum > 0 ? String(areaNum) : '',
      precioTotal: soldPrice > 0 ? formatMoneyNumber(soldPrice) : '',
      plazoDias: '',
      montoSeparacion: depAmt > 0 ? formatMoneyNumber(depAmt) : '',

      // Tablita + Fecha calendario manual
      inicial: autoInicial > 0 ? formatSolesDisplay(autoInicial) : '',
      mesesFinanciado: '',
      montoCuota: autoCuota,
      pagoContado: isContado && soldPrice > 0 ? formatSolesDisplay(soldPrice) : '',
      fechaConvenio: getTodayLocalYMD(),
      ...saved
    };
  };

  const [formData, setFormData] = useState(() => buildInitialForm(lead));
  const initialSnapshotRef = useRef(JSON.stringify(formData));
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 960 ? 'form' : 'both'
  );
  const [previewUrl, setPreviewUrl] = useState('');
  const [isUpdatingPreview, setIsUpdatingPreview] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [dniLookup, setDniLookup] = useState({ loading: false, error: '' });
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    if (isOpen && lead) {
      const nextInit = buildInitialForm(lead);
      setFormData(nextInit);
      initialSnapshotRef.current = JSON.stringify(nextInit);
      setShowDiscardConfirm(false);
      setDniLookup({ loading: false, error: '' });
    }
  }, [lead?.id, isOpen]);

  // Resolve exact matching Departamento & Provincia keys in PERU_UBIGEO (accent/case insensitive)
  const matchedDepartmentKey = useMemo(() => {
    const q = normalizeText(formData.departamento);
    if (!q) return null;
    return PERU_DEPARTAMENTOS.find((d) => normalizeText(d) === q) || null;
  }, [formData.departamento]);

  const availableProvincias = useMemo(() => {
    if (!matchedDepartmentKey) return [];
    return Object.keys(PERU_UBIGEO[matchedDepartmentKey] || {}).sort((a, b) => a.localeCompare(b, 'es'));
  }, [matchedDepartmentKey]);

  const matchedProvinciaKey = useMemo(() => {
    const q = normalizeText(formData.provincia);
    if (!q || availableProvincias.length === 0) return null;
    return availableProvincias.find((p) => normalizeText(p) === q) || null;
  }, [formData.provincia, availableProvincias]);

  const availableDistritos = useMemo(() => {
    if (!matchedDepartmentKey || !matchedProvinciaKey) return [];
    return PERU_UBIGEO[matchedDepartmentKey]?.[matchedProvinciaKey] || [];
  }, [matchedDepartmentKey, matchedProvinciaKey]);

  const recalcCuota = (nextForm) => {
    const total = parseMoneyValue(nextForm.precioTotal);
    const inicial = parseMoneyValue(nextForm.inicial);
    const meses = parseInt(String(nextForm.mesesFinanciado || '').replace(/\D/g, ''), 10) || 0;
    if (total > 0 && meses > 0) {
      const saldo = Math.max(0, total - inicial);
      return formatSolesDisplay(saldo / meses);
    }
    return '';
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };

      if (field === 'departamento') {
        if (normalizeText(value) !== normalizeText(prev.departamento)) {
          updated.provincia = '';
          updated.distrito = '';
        }
      } else if (field === 'provincia') {
        if (normalizeText(value) !== normalizeText(prev.provincia)) {
          updated.distrito = '';
        }
      } else if (field === 'precioTotal' || field === 'inicial' || field === 'mesesFinanciado') {
        updated.montoCuota = recalcCuota(updated);
      }

      return updated;
    });
  };

  const handleLookupDni = async () => {
    const clean = String(formData.dni || '').replace(/\D/g, '');
    if (clean.length !== 8) {
      setDniLookup({ loading: false, error: 'Ingresa 8 dígitos para buscar el DNI.' });
      return;
    }
    setDniLookup({ loading: true, error: '' });
    const res = await lookupDniPeru(clean);
    if (!res.ok) {
      setDniLookup({ loading: false, error: res.error });
      return;
    }
    setFormData((prev) => ({
      ...prev,
      dni: res.dni,
      apellidosNombres: res.fullName,
      ...(!prev.ubicacion && res.direccion ? { ubicacion: res.direccion } : {})
    }));
    setDniLookup({ loading: false, error: '' });
  };

  // Live debounced PDF preview
  useEffect(() => {
    if (!isOpen || !lead || !projectType) return;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setIsUpdatingPreview(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const url = await generateConvenioBlobUrl(formData, projectType);
        setPreviewUrl((prevUrl) => {
          if (prevUrl) URL.revokeObjectURL(prevUrl);
          return url;
        });
      } catch (err) {
        console.error('Error generando vista previa del Convenio:', err);
      } finally {
        setIsUpdatingPreview(false);
      }
    }, 280);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [formData, isOpen, lead?.id, projectType]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  if (!isOpen || !lead || !projectType) return null;

  const handleSaveAndClose = () => {
    if (onSaveConvenio && lead?.id) {
      onSaveConvenio(lead.id, { ...formData, _templateType: projectType });
    }
    setShowDiscardConfirm(false);
    onClose();
  };

  const handleRequestClose = () => {
    const hasUnsaved = JSON.stringify(formData) !== initialSnapshotRef.current;
    if (hasUnsaved) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      if (onSaveConvenio && lead?.id) {
        onSaveConvenio(lead.id, { ...formData, _templateType: projectType });
      }
      const cleanName = (formData.apellidosNombres || 'Cliente').replace(/[^a-zA-Z0-9]/g, '_');
      const prefix = isLotezaso ? 'CONVENIO_LOTEZASO' : 'CONVENIO_JARDINES';
      const filename = `${prefix}_${cleanName}_MZ_${formData.mz || 'X'}_LT_${formData.lote || '0'}.pdf`;
      await downloadConvenioPdf(formData, filename, projectType);
    } catch (err) {
      console.error('Error descargando Convenio PDF:', err);
      alert('No se pudo descargar el PDF del convenio. Intenta nuevamente.');
    } finally {
      setIsDownloading(false);
    }
  };

  const precioNum = parseMoneyValue(formData.precioTotal);
  const inicialNum = parseMoneyValue(formData.inicial);
  const sepNum = parseMoneyValue(formData.montoSeparacion);
  const saldoFinanciar = Math.max(0, precioNum - inicialNum);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.8)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '16px'
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '1420px',
          height: '95vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
          overflow: 'hidden'
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            padding: '14px 22px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(to right, #0f172a, #1e293b)',
            color: '#ffffff',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '11px',
                background: isLotezaso ? '#c2410c' : '#047857',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}
            >
              <FileSignature size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 800, margin: 0, letterSpacing: '-0.01em' }}>
                  Convenio privado de reservación
                </h2>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    background: isLotezaso ? '#c2410c' : '#047857',
                    color: '#ffffff',
                    padding: '2px 9px',
                    borderRadius: '9999px'
                  }}
                >
                  {isLotezaso ? 'LOTEZASO' : 'JARDINES DEL SOL'}
                </span>
              </div>
              <p style={{ fontSize: '0.76rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
                Cliente: <strong style={{ color: '#ffffff' }}>{lead.clientName}</strong> • Mz {formData.mz || '-'} Lote {formData.lote || '-'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* View Mode Tabs */}
            <div style={{ background: 'rgba(255, 255, 255, 0.1)', padding: '3px', borderRadius: '10px', display: 'flex', gap: '2px' }}>
              {[
                { id: 'form', label: 'Formulario' },
                { id: 'both', label: 'Dividido' },
                { id: 'preview', label: 'PDF Oficial' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: activeTab === t.id ? '#ffffff' : 'transparent',
                    color: activeTab === t.id ? '#0f172a' : '#cbd5e1'
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Download PDF Button */}
            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '10px',
                border: 'none',
                background: '#7e22ce',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: isDownloading ? 'wait' : 'pointer'
              }}
            >
              <Download size={15} />
              <span>{isDownloading ? 'Generando...' : 'Descargar PDF'}</span>
            </button>

            {/* Guardar (botón de salida que guarda cambios y cierra) */}
            <button
              type="button"
              onClick={handleSaveAndClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 18px',
                borderRadius: '10px',
                border: 'none',
                background: '#047857',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(4, 120, 87, 0.35)'
              }}
            >
              <Save size={15} />
              <span>Guardar</span>
            </button>

            {/* Cerrar sin guardar */}
            <button
              type="button"
              onClick={handleRequestClose}
              title="Cerrar sin guardar"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                border: 'none',
                background: 'rgba(255, 255, 255, 0.12)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* Workspace Split Grid */}
        <div
          className="checklist-split-grid"
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: activeTab === 'both' ? '480px 1fr' : '1fr',
            overflow: 'hidden',
            background: '#f8fafc'
          }}
        >
          {/* LEFT PANEL: Form */}
          {(activeTab === 'form' || activeTab === 'both') && (
            <div
              style={{
                overflowY: 'auto',
                padding: '18px 22px',
                background: '#ffffff',
                borderRight: activeTab === 'both' ? '1px solid #e2e8f0' : 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}
            >
              {/* SECCIÓN 1: DATOS DEL CLIENTE ("Yo...") */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
                  1. Datos del Promitente Comprador
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  {/* 1ro: DNI con búsqueda API + Estado Civil manual */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px' }}>
                    <div>
                      <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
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
                            if (dniLookup.error) setDniLookup({ loading: false, error: '' });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleLookupDni();
                            }
                          }}
                          placeholder="Ej. 74829104"
                          style={{
                            flex: 1,
                            minWidth: 0,
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.82rem',
                            fontWeight: 700
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleLookupDni}
                          disabled={dniLookup.loading}
                          title="Buscar DNI y autocompletar nombre"
                          style={{
                            width: '35px',
                            height: '35px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#047857',
                            color: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: dniLookup.loading ? 'wait' : 'pointer',
                            flexShrink: 0
                          }}
                        >
                          {dniLookup.loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                        </button>
                      </div>
                      {dniLookup.error && (
                        <div style={{ fontSize: '0.68rem', color: '#dc2626', fontWeight: 700, marginTop: '3px' }}>
                          {dniLookup.error}
                        </div>
                      )}
                    </div>

                    <div>
                      <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Estado Civil
                      </label>
                      <select
                        value={formData.estadoCivil}
                        onChange={(e) => handleFieldChange('estadoCivil', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.82rem',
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

                  {/* Yo (Apellidos y Nombres) */}
                  <div>
                    <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Apellidos y Nombres (Yo...)
                    </label>
                    <input
                      type="text"
                      value={formData.apellidosNombres}
                      onChange={(e) => handleFieldChange('apellidosNombres', e.target.value)}
                      placeholder="Se completa automáticamente al buscar el DNI"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.82rem',
                        fontWeight: 700
                      }}
                    />
                  </div>

                  {/* Ocupación manual + Celular auto */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px' }}>
                    <div>
                      <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Ocupación
                      </label>
                      <input
                        type="text"
                        value={formData.ocupacion}
                        onChange={(e) => handleFieldChange('ocupacion', e.target.value)}
                        placeholder="Ej. Comerciante, Docente..."
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Celular (Auto)
                      </label>
                      <input
                        type="text"
                        value={formData.celular}
                        onChange={(e) => handleFieldChange('celular', e.target.value)}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>

                  {/* Email manual */}
                  <div>
                    <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      placeholder="correo@ejemplo.com"
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                    />
                  </div>

                  {/* Ubicación / Domicilio manual */}
                  <div>
                    <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Ubicación / Domicilio
                    </label>
                    <input
                      type="text"
                      value={formData.ubicacion}
                      onChange={(e) => handleFieldChange('ubicacion', e.target.value)}
                      placeholder="Av. / Calle / Urb. / N°"
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                    />
                  </div>

                  {/* UBIGEO Perú en cascada: 1. Departamento -> 2. Provincia -> 3. Distrito (sugerencias al escribir) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                    <UbigeoTypeahead
                      label="Departamento"
                      value={formData.departamento}
                      onChange={(val) => handleFieldChange('departamento', val)}
                      options={PERU_DEPARTAMENTOS}
                      placeholder="Escribe ej: Ica..."
                    />
                    <UbigeoTypeahead
                      label="Provincia"
                      value={formData.provincia}
                      onChange={(val) => handleFieldChange('provincia', val)}
                      options={availableProvincias}
                      disabled={!matchedDepartmentKey}
                      placeholder={matchedDepartmentKey ? 'Escribe provincia...' : 'Elige dpto.'}
                    />
                    <UbigeoTypeahead
                      label="Distrito"
                      value={formData.distrito}
                      onChange={(val) => handleFieldChange('distrito', val)}
                      options={availableDistritos}
                      disabled={!matchedProvinciaKey}
                      placeholder={matchedProvinciaKey ? 'Escribe distrito...' : 'Elige prov.'}
                    />
                  </div>
                </div>
              </div>

              {/* SECCIÓN 2: CLÁUSULAS 1, 2, 3 Y 4 */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
                  2. Datos del Lote y Condiciones (Cláusulas 1, 2, 3 y 4)
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: isLotezaso ? '1fr 1fr 1fr' : '1fr 1fr 0.7fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ fontSize: '0.71rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Manzana (Auto)
                      </label>
                      <input
                        type="text"
                        value={formData.mz}
                        onChange={(e) => handleFieldChange('mz', e.target.value.toUpperCase())}
                        style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 800 }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.71rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Lote (Auto)
                      </label>
                      <input
                        type="text"
                        value={formData.lote}
                        onChange={(e) => handleFieldChange('lote', e.target.value)}
                        style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 800 }}
                      />
                    </div>
                    {!isLotezaso && (
                      <div>
                        <label style={{ fontSize: '0.71rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '3px' }}>
                          Etapa
                        </label>
                        <input
                          type="text"
                          value={formData.etapa}
                          onChange={(e) => handleFieldChange('etapa', e.target.value)}
                          style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700, textAlign: 'center' }}
                        />
                      </div>
                    )}
                    <div>
                      <label style={{ fontSize: '0.71rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Área m² (Auto)
                      </label>
                      <input
                        type="text"
                        value={formData.area}
                        onChange={(e) => handleFieldChange('area', e.target.value)}
                        style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: isLotezaso ? '1fr 1fr' : '1fr 1fr 0.9fr', gap: '8px' }}>
                    <div>
                      <label style={{ fontSize: '0.71rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Precio Total S/. (Auto)
                      </label>
                      <input
                        type="text"
                        value={formData.precioTotal}
                        onChange={(e) => handleFieldChange('precioTotal', e.target.value)}
                        style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 800, color: '#047857' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.71rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Separación S/. (Auto)
                      </label>
                      <input
                        type="text"
                        value={formData.montoSeparacion}
                        onChange={(e) => handleFieldChange('montoSeparacion', e.target.value)}
                        style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 800, color: '#7e22ce' }}
                      />
                    </div>
                    {!isLotezaso && (
                      <div>
                        <label style={{ fontSize: '0.71rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '3px' }}>
                          Plazo (días) *
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formData.plazoDias}
                          onChange={(e) => handleFieldChange('plazoDias', e.target.value.replace(/\D/g, ''))}
                          placeholder="Ej. 15"
                          style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
                        />
                      </div>
                    )}
                  </div>

                  {(precioNum > 0 || sepNum > 0) && (
                    <div style={{ fontSize: '0.68rem', color: '#475569', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '7px 10px', lineHeight: 1.4 }}>
                      {precioNum > 0 && (
                        <div>
                          <strong>Cláusula 1:</strong> {numberToSpanishWordsConCentavos(precioNum)}/100 soles
                        </div>
                      )}
                      {sepNum > 0 && (
                        <div>
                          <strong>Cláusula 3:</strong> {numberToSpanishWordsConCentavos(sepNum)}/100 soles
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* SECCIÓN 3: CUADRO DE PAGOS (JARDINES) Y FECHA */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
                  {isLotezaso ? '3. Fecha del Convenio' : '3. Cuadro de Pagos y Fecha del Convenio'}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  {!isLotezaso && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px' }}>
                        <div>
                          <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Inicial (Auto)
                          </label>
                          <input
                            type="text"
                            value={formData.inicial}
                            onChange={(e) => handleFieldChange('inicial', e.target.value)}
                            placeholder="Ej. S/. 3,000"
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Meses Financiado (Manual)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formData.mesesFinanciado}
                            onChange={(e) => handleFieldChange('mesesFinanciado', e.target.value.replace(/\D/g, ''))}
                            placeholder="Ej. 18, 24, 36..."
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px' }}>
                        <div>
                          <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Monto de Cuota (Calculado)
                          </label>
                          <input
                            type="text"
                            value={formData.montoCuota}
                            onChange={(e) => handleFieldChange('montoCuota', e.target.value)}
                            placeholder="Automático al ingresar meses"
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #a7f3d0', background: '#ecfdf5', fontSize: '0.82rem', fontWeight: 800, color: '#065f46' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Pago al Contado
                          </label>
                          <input
                            type="text"
                            value={formData.pagoContado}
                            onChange={(e) => handleFieldChange('pagoContado', e.target.value)}
                            placeholder="Opcional"
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                          />
                        </div>
                      </div>

                      {precioNum > 0 && (
                        <div style={{ fontSize: '0.69rem', color: '#475569', fontWeight: 600 }}>
                          Saldo a financiar: <strong style={{ color: '#0f172a' }}>S/. {formatMoneyNumber(saldoFinanciar) || '0'}</strong> (Total menos Inicial)
                        </div>
                      )}
                    </>
                  )}

                  {/* Fecha manual en formato calendario */}
                  <div>
                    <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                      <Calendar size={13} color={isLotezaso ? '#c2410c' : '#047857'} />
                      <span>Fecha del Convenio (Calendario)</span>
                    </label>
                    <input
                      type="date"
                      value={formData.fechaConvenio}
                      onChange={(e) => handleFieldChange('fechaConvenio', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: '#0f172a',
                        cursor: 'pointer'
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* RIGHT PANEL: Live PDF Preview */}
          {(activeTab === 'preview' || activeTab === 'both') && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#334155', position: 'relative' }}>
              <div
                style={{
                  padding: '8px 16px',
                  background: '#1e293b',
                  color: '#cbd5e1',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #334155'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>
                    Vista Previa Oficial • {isLotezaso ? 'Convenio Lotezaso' : 'Convenio Jardines del Sol'}
                  </span>
                  {isUpdatingPreview && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#38bdf8' }}>
                      <RefreshCw size={12} className="animate-spin" />
                      Actualizando...
                    </span>
                  )}
                </div>
                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => window.open(previewUrl, '_blank')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: 'transparent',
                      border: 'none',
                      color: '#38bdf8',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <ExternalLink size={12} />
                    <span>Abrir en pestaña</span>
                  </button>
                )}
              </div>

              <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                {previewUrl ? (
                  <iframe
                    src={`${previewUrl}#toolbar=1&navpanes=0&view=FitH`}
                    title="Vista previa Convenio Privado de Reservación"
                    style={{ width: '100%', height: '100%', border: 'none', background: '#475569' }}
                  />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#e2e8f0', fontSize: '0.88rem', fontWeight: 600 }}>
                    Generando vista previa del convenio...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <UnsavedChangesDialog
        isOpen={showDiscardConfirm}
        documentLabel="convenio"
        onContinueEditing={() => setShowDiscardConfirm(false)}
        onDiscardAndClose={() => {
          setShowDiscardConfirm(false);
          onClose();
        }}
        onSaveAndClose={handleSaveAndClose}
      />
    </div>
  );
}
