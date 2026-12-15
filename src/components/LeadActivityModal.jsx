import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import { 
  PhoneCall, 
  MessageCircle, 
  Video, 
  FileText, 
  Award, 
  Bookmark, 
  XCircle, 
  Check, 
  X,
  MapPin,
  Clock,
  Sparkles,
  BookmarkCheck,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Search
} from 'lucide-react';
import { JARDINES_DEL_SOL_LOTS } from '../data/jardinesDelSolLots';
import { LOTEZASO_LOTS } from '../data/lotezasoLots';
import { resolveSingleLeadProject } from '../services/convenioPdfService';

export default function LeadActivityModal({
  isOpen,
  onClose,
  lead,
  onSaveActivity,
  currentUser,
  initialType,
  jardinesLots = JARDINES_DEL_SOL_LOTS,
  lotezasoLots = LOTEZASO_LOTS
}) {
  const jardinesData = Array.isArray(jardinesLots) && jardinesLots.length > 0 ? jardinesLots : JARDINES_DEL_SOL_LOTS;
  const lotezasoData = Array.isArray(lotezasoLots) && lotezasoLots.length > 0 ? lotezasoLots : LOTEZASO_LOTS;
  const [activityType, setActivityType] = useState('llamada');
  const [comment, setComment] = useState('');
  const [newStatus, setNewStatus] = useState('en_gestion');
  const [depositAmount, setDepositAmount] = useState('');
  const [soldPrice, setSoldPrice] = useState('');
  const [priceManuallyEdited, setPriceManuallyEdited] = useState(false);

  // Sale modality states (Financiado con Inicial vs Al Contado)
  const [saleType, setSaleType] = useState('financiado');
  const [initialPaymentAmount, setInitialPaymentAmount] = useState('');

  // Lot selection states (independent searchers)
  const [selectedProject, setSelectedProject] = useState('JARDINES DEL SOL');
  const [mzSearch, setMzSearch] = useState('');
  const [loteSearch, setLoteSearch] = useState('');
  const [selectedLot, setSelectedLot] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Proyecto bloqueado si el lead pertenece exclusivamente a Jardines del Sol o a Lotezaso
  const lockedProjectType = resolveSingleLeadProject(lead);
  const lockedProjectKey =
    lockedProjectType === 'lotezaso'
      ? 'LOTEZASO'
      : lockedProjectType === 'ecosol'
        ? 'JARDINES DEL SOL'
        : null;

  // Reset or initialize state when opening modal or lead changes
  useEffect(() => {
    if (isOpen && lead) {
      // Default activity type: initialType if explicitly passed, otherwise 'llamada'
      const actType = initialType || 'llamada';
      setActivityType(actType);

      let status = lead.status || 'en_gestion';
      if (initialType === 'separacion') status = 'separado';
      else if (initialType === 'cierre') status = 'cerrado';
      setNewStatus(status);

      // Detect project (locked to lead's single project when applicable)
      const leadProj = (lead.project || lead.interest || '').toUpperCase();
      const detectedProject =
        lockedProjectKey ||
        (leadProj.includes('LOTEZASO') ? 'LOTEZASO' : 'JARDINES DEL SOL');
      setSelectedProject(detectedProject);

      const initialMz = lead.mz ? String(lead.mz) : '';
      const initialLote = lead.lote !== undefined && lead.lote !== null ? String(lead.lote) : '';
      setMzSearch(initialMz);
      setLoteSearch(initialLote);

      // Try finding lot in detected project
      const targetLots = detectedProject === 'LOTEZASO' ? lotezasoData : jardinesData;
      const found = targetLots.find(
        l => String(l.mz).toUpperCase() === initialMz.toUpperCase() &&
             String(l.lote) === initialLote
      );
      setSelectedLot(found || null);

      setDepositAmount(lead.depositAmount ? String(lead.depositAmount) : (status === 'separado' ? '500' : ''));
      setSaleType(lead.saleType === 'contado' ? 'contado' : 'financiado');
      setInitialPaymentAmount(lead.initialPayment ? String(lead.initialPayment) : '');
      const hasExistingPrice = lead.estimatedAmount && Number(lead.estimatedAmount) > 0;
      setSoldPrice(hasExistingPrice ? String(lead.estimatedAmount) : (found ? String(found.precio) : ''));
      setPriceManuallyEdited(Boolean(hasExistingPrice && found && Number(lead.estimatedAmount) !== Number(found.precio)));
      setComment('');
    }
  }, [isOpen, lead, initialType, jardinesData, lotezasoData]);

  // Current project inventory
  const currentProjectLots = useMemo(() => {
    return selectedProject === 'LOTEZASO' ? lotezasoData : jardinesData;
  }, [selectedProject, jardinesData, lotezasoData]);

  // Dynamic filter based on search inputs
  const matchedLots = useMemo(() => {
    const qMz = mzSearch.trim().toUpperCase().replace(/['`´’]/g, "'");
    const qLote = loteSearch.trim();

    if (!qMz && !qLote) return [];

    return currentProjectLots.filter(lot => {
      if (qMz) {
        const lotMz = String(lot.mz).toUpperCase().replace(/['`´’]/g, "'");
        if (lotMz !== qMz && !lotMz.startsWith(qMz)) return false;
      }
      if (qLote) {
        if (String(lot.lote) !== qLote) return false;
      }
      return true;
    });
  }, [currentProjectLots, mzSearch, loteSearch]);

  // Automatically select lot when exact match is found
  useEffect(() => {
    const qMz = mzSearch.trim().toUpperCase().replace(/['`´’]/g, "'");
    const qLote = loteSearch.trim();

    if (qMz && qLote) {
      const exact = currentProjectLots.find(
        lot => String(lot.mz).toUpperCase().replace(/['`´’]/g, "'") === qMz &&
               String(lot.lote) === qLote
      );
      if (exact) {
        setSelectedLot(prev => {
          const changedLot = !prev || prev.id !== exact.id;
          if (changedLot && !priceManuallyEdited) {
            setSoldPrice(String(exact.precio));
          } else if (!soldPrice) {
            setSoldPrice(String(exact.precio));
          }
          return exact;
        });
        if (newStatus === 'separado' && !depositAmount) {
          setDepositAmount('500');
        }
        return;
      }
    }
    if (!qMz || !qLote) {
      setSelectedLot(null);
    }
  }, [currentProjectLots, mzSearch, loteSearch, newStatus]);

  const handleProjectChange = (proj) => {
    if (lockedProjectKey && proj !== lockedProjectKey) return;
    setSelectedProject(proj);
    setSelectedLot(null);
    setPriceManuallyEdited(false);
    const targetLots = proj === 'LOTEZASO' ? lotezasoData : jardinesData;
    const qMz = mzSearch.trim().toUpperCase().replace(/['`´’]/g, "'");
    const qLote = loteSearch.trim();
    if (qMz && qLote) {
      const found = targetLots.find(
        l => String(l.mz).toUpperCase().replace(/['`´’]/g, "'") === qMz &&
             String(l.lote) === qLote
      );
      if (found) {
        setSelectedLot(found);
        setSoldPrice(String(found.precio));
      }
    }
  };

  const handlePickLotFromList = (lot) => {
    setMzSearch(String(lot.mz));
    setLoteSearch(String(lot.lote));
    setSelectedLot(lot);
    setSoldPrice(String(lot.precio));
    setPriceManuallyEdited(false);
    if (newStatus === 'separado' && !depositAmount) {
      setDepositAmount('500');
    }
  };

  if (!isOpen || !lead) return null;

  // Fully dynamic interaction type change
  const handleTypeChange = (type) => {
    setActivityType(type);
    if (type === 'separacion') {
      setNewStatus('separado');
      if (!depositAmount) setDepositAmount('500');
      if (selectedLot && (!soldPrice || soldPrice === '0')) {
        setSoldPrice(String(selectedLot.precio));
      }
    } else if (type === 'cierre') {
      setNewStatus('cerrado');
      if (selectedLot && (!soldPrice || soldPrice === '0')) {
        setSoldPrice(String(selectedLot.precio));
      }
    } else if (type === 'descartar') {
      setNewStatus('descartado');
    } else {
      // type is 'llamada', 'whatsapp', or 'visita'
      // Retain already closed or separated status on lead
      if (lead.status === 'cerrado') {
        setNewStatus('cerrado');
      } else if (lead.status === 'separado') {
        setNewStatus('separado');
      } else {
        setNewStatus('en_gestion');
      }
    }
  };

  // Fully dynamic status dropdown change
  const handleStatusChange = (status) => {
    setNewStatus(status);
    if (status === 'separado') {
      setActivityType('separacion');
      if (!depositAmount) setDepositAmount('500');
      if (selectedLot && (!soldPrice || soldPrice === '0')) {
        setSoldPrice(String(selectedLot.precio));
      }
    } else if (status === 'cerrado') {
      setActivityType('cierre');
      if (selectedLot && (!soldPrice || soldPrice === '0')) {
        setSoldPrice(String(selectedLot.precio));
      }
    } else if (status === 'descartado') {
      setActivityType('descartar');
    } else {
      // status is 'nuevo' or 'en_gestion'
      if (activityType === 'separacion' || activityType === 'cierre' || activityType === 'descartar') {
        setActivityType('llamada');
      }
    }
  };

  const isEnteringSeparation = activityType === 'separacion';
  const isEnteringCierre = activityType === 'cierre';
  const requiresLotSelection = isEnteringSeparation || isEnteringCierre;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      alert('Por favor escribe un resumen o nota de la gestión realizada.');
      return;
    }

    if (isEnteringSeparation) {
      if (!selectedLot) {
        alert(`Por favor usa los buscadores para seleccionar un lote válido de ${selectedProject === 'JARDINES DEL SOL' ? 'Jardines del Sol' : 'Lotezaso'}.`);
        return;
      }
      if (String(selectedLot.estado || '').toUpperCase() === 'BLOQUEADO') {
        alert('Este lote está BLOQUEADO por Administración y no puede ser separado.');
        return;
      }
      if (!soldPrice || Number(soldPrice) <= 0) {
        alert('Por favor ingresa un Precio de Venta válido en Soles (S/.).');
        return;
      }
      if (!depositAmount || Number(depositAmount) <= 0) {
        alert('Por favor ingresa un monto válido de separación en Soles (S/.).');
        return;
      }
    }

    if (isEnteringCierre) {
      if (!selectedLot) {
        alert(`Por favor usa los buscadores para seleccionar un lote válido de ${selectedProject === 'JARDINES DEL SOL' ? 'Jardines del Sol' : 'Lotezaso'}.`);
        return;
      }
      if (String(selectedLot.estado || '').toUpperCase() === 'BLOQUEADO') {
        alert('Este lote está BLOQUEADO por Administración y no puede ser vendido hasta ser desbloqueado.');
        return;
      }
      if (!soldPrice || Number(soldPrice) <= 0) {
        alert('Por favor ingresa un Precio Vendido válido en Soles (S/.).');
        return;
      }
      if (saleType === 'financiado' && (!initialPaymentAmount || Number(initialPaymentAmount) <= 0)) {
        alert('Por favor ingresa el monto de la cuota inicial entregada por el cliente.');
        return;
      }
    }

    if (isEnteringCierre) {
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    const shouldUpdateLot = (isEnteringSeparation || isEnteringCierre) && selectedLot;
    const parsedSoldPrice = Number(soldPrice) || (selectedLot ? Number(selectedLot.precio) : Number(lead.estimatedAmount || 0));

    const lotMeta = shouldUpdateLot ? {
      project: selectedProject,
      mz: selectedLot.mz,
      lote: Number(selectedLot.lote) || selectedLot.lote,
      lotDetails: `Mz ${selectedLot.mz} - Lote ${selectedLot.lote}`,
      interest: `${selectedProject} - Mz ${selectedLot.mz} Lote ${selectedLot.lote}`,
      lotId: selectedLot.id,
      lotMetraje: selectedLot.metraje,
      lotPrice: Number(selectedLot.precio)
    } : {};

    const resolvedSoldPrice = shouldUpdateLot ? parsedSoldPrice : lead.estimatedAmount;

    onSaveActivity(lead.id, {
      type: activityType,
      author: currentUser.name,
      text: comment.trim(),
      newStatus,
      depositAmount: isEnteringSeparation ? Number(depositAmount) : lead.depositAmount,
      finalAmount: resolvedSoldPrice,
      ...(isEnteringCierre ? {
        saleType,
        initialPayment: saleType === 'financiado' ? Number(initialPaymentAmount) : parsedSoldPrice
      } : {}),
      ...lotMeta
    });

    onClose();
  };

  // State-aware button configuration:
  // If lead is already cerrado, do NOT show 'separacion' or 'cierre'
  // If lead is already separado, do NOT show 'separacion', only show 'cierre' (next step)
  const buttonsConfig = [
    {
      id: 'llamada',
      label: 'Llamada',
      icon: PhoneCall,
      solidBg: '#0f766e'
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: MessageCircle,
      solidBg: '#16a34a'
    },
    {
      id: 'visita',
      label: 'Visita Campo',
      icon: MapPin,
      solidBg: '#2563eb'
    },
    ...(lead.status !== 'separado' && lead.status !== 'cerrado' ? [{
      id: 'separacion',
      label: 'Separó Lote',
      icon: Bookmark,
      solidBg: '#7e22ce'
    }] : []),
    ...(lead.status !== 'cerrado' ? [{
      id: 'cierre',
      label: '¡Vendido!',
      icon: Award,
      solidBg: '#047857'
    }] : []),
    {
      id: 'descartar',
      label: 'Descartar',
      icon: XCircle,
      solidBg: '#dc2626'
    }
  ];

  return createPortal(
    <div 
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="modal-card"
        style={{ maxWidth: '580px', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: '#0f766e',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(15, 118, 110, 0.25)'
            }}>
              <Clock size={22} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  background: '#0f766e',
                  color: '#ffffff',
                  padding: '2px 8px',
                  borderRadius: '6px'
                }}>
                  Gestión Comercial
                </span>
                <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
                  Cliente: <strong style={{ color: '#0f172a' }}>{lead.clientName}</strong>
                </span>
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', margin: 0 }}>
                {isEnteringSeparation ? 'Registrar Separación de Lote' : isEnteringCierre ? 'Registrar Venta de Lote' : 'Registrar Gestión Comercial'}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '12px', width: '32px', height: '32px', padding: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            
            {/* 1. Selector de Tipo de Interacción con Colores Sólidos */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontWeight: 800, color: '#334155' }}>
                Tipo de Interacción Realizada
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${buttonsConfig.length <= 4 ? buttonsConfig.length : 3}, 1fr)`, gap: '10px' }}>
                {buttonsConfig.map((btn) => {
                  const Icon = btn.icon;
                  const isActive = activityType === btn.id;

                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => handleTypeChange(btn.id)}
                      style={{
                        padding: '12px 10px',
                        borderRadius: '14px',
                        border: isActive ? `2px solid ${btn.solidBg}` : '1.5px solid #cbd5e1',
                        background: isActive ? btn.solidBg : '#ffffff',
                        color: isActive ? '#ffffff' : '#334155',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: isActive ? `0 4px 14px ${btn.solidBg}40` : 'none'
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = '#f1f5f9';
                          e.currentTarget.style.borderColor = '#94a3b8';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = '#ffffff';
                          e.currentTarget.style.borderColor = '#cbd5e1';
                        }
                      }}
                    >
                      <Icon size={19} strokeWidth={2.4} color={isActive ? '#ffffff' : '#475569'} />
                      <span>{btn.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Selector de Estado del Lead (Sincronizado dinámicamente) */}
            <div className="form-group" style={{ margin: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label className="form-label" style={{ margin: 0, fontWeight: 800, color: '#334155' }}>
                  Actualizar Estado del Lead
                </label>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', fontWeight: 800 }}>
                  {newStatus === 'nuevo' && (
                    <span style={{ background: '#d97706', color: '#ffffff', padding: '2px 8px', borderRadius: '6px' }}>
                      Nuevo
                    </span>
                  )}
                  {newStatus === 'en_gestion' && (
                    <span style={{ background: '#2563eb', color: '#ffffff', padding: '2px 8px', borderRadius: '6px' }}>
                      En Gestión
                    </span>
                  )}
                  {newStatus === 'separado' && (
                    <span style={{ background: '#7e22ce', color: '#ffffff', padding: '2px 8px', borderRadius: '6px' }}>
                      Separado
                    </span>
                  )}
                  {newStatus === 'cerrado' && (
                    <span style={{ background: '#047857', color: '#ffffff', padding: '2px 8px', borderRadius: '6px' }}>
                      Venta Cerrada
                    </span>
                  )}
                  {newStatus === 'descartado' && (
                    <span style={{ background: '#64748b', color: '#ffffff', padding: '2px 8px', borderRadius: '6px' }}>
                      Descartado
                    </span>
                  )}
                </div>
              </div>
              <select
                value={newStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="form-select"
                style={{ fontWeight: 700, borderRadius: '12px', border: '1.5px solid #cbd5e1', color: '#0f172a' }}
              >
                {lead.status === 'cerrado' ? (
                  <>
                    <option value="cerrado">Venta Cerrada (Completada)</option>
                    <option value="descartado">Descartado / Anulado</option>
                  </>
                ) : lead.status === 'separado' ? (
                  <>
                    <option value="separado">Separado (Adelanto de Reserva)</option>
                    <option value="cerrado">Venta Cerrada (Completada)</option>
                    <option value="en_gestion">En Gestión / Seguimiento</option>
                    <option value="descartado">Descartado / Anulado</option>
                  </>
                ) : (
                  <>
                    <option value="nuevo">Nuevo / Por Contactar</option>
                    <option value="en_gestion">En Gestión / Contactado</option>
                    <option value="separado">Separado (Adelanto de Reserva)</option>
                    <option value="cerrado">Venta Cerrada (Completada)</option>
                    <option value="descartado">Descartado / No Interesado</option>
                  </>
                )}
              </select>
            </div>

            {/* Si el lead ya tiene un lote asignado y solo está registrando una llamada o visita */}
            {!requiresLotSelection && (lead.mz || selectedLot) && (
              <div style={{
                background: '#f8fafc',
                border: '1.5px solid #cbd5e1',
                borderRadius: '12px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                  Lote asignado al cliente:
                </span>
                <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                  {lead.project || selectedProject}: Mz {lead.mz || selectedLot?.mz} - Lote {lead.lote || selectedLot?.lote}
                </span>
              </div>
            )}

            {/* 3. SECCIÓN DINÁMICA DE INVENTARIO: SÓLO APARECE AL ENTRAR A SEPARAR O CERRAR VENTA */}
            {requiresLotSelection && (
              <div style={{
                background: '#ffffff',
                border: '2px solid #cbd5e1',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: isEnteringCierre ? '#047857' : '#7e22ce',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Layers size={16} />
                    </div>
                    <span style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#0f172a',
                      textTransform: 'uppercase',
                      letterSpacing: '0.02em'
                    }}>
                      {isEnteringCierre ? 'Lote de Venta Cerrada *' : 'Lote a Separar *'}
                    </span>
                  </div>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: '#ffffff',
                    background: '#0f172a',
                    padding: '3px 8px',
                    borderRadius: '6px'
                  }}>
                    Inventario Oficial
                  </span>
                </div>

                {/* Proyecto Inmobiliario: si el lead pertenece a un proyecto único, mostrar SOLO ese inventario */}
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '6px', display: 'block' }}>
                    Proyecto Inmobiliario
                  </label>
                  {lockedProjectKey ? (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: '12px',
                        border: `2px solid ${lockedProjectKey === 'LOTEZASO' ? '#c2410c' : '#047857'}`,
                        background: lockedProjectKey === 'LOTEZASO' ? '#c2410c' : '#047857',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        textAlign: 'center',
                        boxShadow: lockedProjectKey === 'LOTEZASO'
                          ? '0 3px 10px rgba(194, 65, 12, 0.28)'
                          : '0 3px 10px rgba(4, 120, 87, 0.28)'
                      }}
                    >
                      {lockedProjectKey === 'LOTEZASO'
                        ? `Lotezaso (${lotezasoData.length} lotes)`
                        : `Jardines del Sol (${jardinesData.length} lotes)`}
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => handleProjectChange('JARDINES DEL SOL')}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '12px',
                          border: '2px solid #047857',
                          background: selectedProject === 'JARDINES DEL SOL' ? '#047857' : '#ffffff',
                          color: selectedProject === 'JARDINES DEL SOL' ? '#ffffff' : '#047857',
                          fontWeight: 800,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.15s ease',
                          boxShadow: selectedProject === 'JARDINES DEL SOL' ? '0 3px 10px rgba(4, 120, 87, 0.3)' : 'none'
                        }}
                      >
                        Jardines del Sol ({jardinesData.length} lotes)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProjectChange('LOTEZASO')}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '12px',
                          border: '2px solid #c2410c',
                          background: selectedProject === 'LOTEZASO' ? '#c2410c' : '#ffffff',
                          color: selectedProject === 'LOTEZASO' ? '#ffffff' : '#c2410c',
                          fontWeight: 800,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.15s ease',
                          boxShadow: selectedProject === 'LOTEZASO' ? '0 3px 10px rgba(194, 65, 12, 0.3)' : 'none'
                        }}
                      >
                        Lotezaso ({lotezasoData.length} lotes)
                      </button>
                    </div>
                  )}
                </div>

                {/* Buscadores independientes de Manzana y Lote */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#334155', marginBottom: '4px', display: 'block' }}>
                      Buscar Manzana *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        placeholder="ej: A, B, K1, Ñ"
                        value={mzSearch}
                        onChange={(e) => setMzSearch(e.target.value.toUpperCase())}
                        className="form-input"
                        style={{
                          paddingLeft: '34px',
                          paddingRight: mzSearch ? '30px' : '12px',
                          height: '42px',
                          borderRadius: '12px',
                          border: '2px solid #cbd5e1',
                          fontWeight: 800,
                          fontSize: '0.88rem',
                          color: '#0f172a',
                          textTransform: 'uppercase'
                        }}
                      />
                      <Search size={16} style={{ position: 'absolute', left: '11px', top: '13px', color: '#64748b' }} />
                      {mzSearch && (
                        <button
                          type="button"
                          onClick={() => setMzSearch('')}
                          style={{
                            position: 'absolute',
                            right: '8px',
                            top: '11px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#64748b',
                            padding: '2px'
                          }}
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#334155', marginBottom: '4px', display: 'block' }}>
                      Buscar Lote *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        placeholder="ej: 1, 2, 5"
                        value={loteSearch}
                        onChange={(e) => setLoteSearch(e.target.value.trim())}
                        className="form-input"
                        style={{
                          paddingLeft: '34px',
                          paddingRight: loteSearch ? '30px' : '12px',
                          height: '42px',
                          borderRadius: '12px',
                          border: '2px solid #cbd5e1',
                          fontWeight: 800,
                          fontSize: '0.88rem',
                          color: '#0f172a'
                        }}
                      />
                      <Search size={16} style={{ position: 'absolute', left: '11px', top: '13px', color: '#64748b' }} />
                      {loteSearch && (
                        <button
                          type="button"
                          onClick={() => setLoteSearch('')}
                          style={{
                            position: 'absolute',
                            right: '8px',
                            top: '11px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#64748b',
                            padding: '2px'
                          }}
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Previsualización del lote encontrado con estilo sólido y limpio */}
                {selectedLot ? (
                  <div style={{
                    background: '#f8fafc',
                    border: `2px solid ${selectedProject === 'LOTEZASO' ? '#c2410c' : '#047857'}`,
                    borderRadius: '14px',
                    padding: '12px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                          Mz {selectedLot.mz} - Lote {selectedLot.lote}
                        </span>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          background: selectedProject === 'LOTEZASO' ? '#c2410c' : '#047857',
                          color: '#ffffff',
                          padding: '2px 8px',
                          borderRadius: '6px'
                        }}>
                          {selectedProject === 'LOTEZASO' ? 'Lotezaso' : 'Jardines del Sol'}
                        </span>
                      </div>
                      {String(selectedLot.estado).toUpperCase() === 'VENDIDO' ? (
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#ffffff', background: '#dc2626', padding: '3px 8px', borderRadius: '6px' }}>
                          Figura Vendido
                        </span>
                      ) : String(selectedLot.estado).toUpperCase() === 'BLOQUEADO' ? (
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#ffffff', background: '#7e22ce', padding: '3px 8px', borderRadius: '6px' }}>
                          Bloqueado
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#ffffff', background: '#047857', padding: '3px 8px', borderRadius: '6px' }}>
                          ✓ Disponible
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.84rem', color: '#475569', flexWrap: 'wrap' }}>
                      <span>Metraje: <strong style={{ color: '#0f172a' }}>{selectedLot.metraje} m²</strong></span>
                      <span>Precio de Lista: <strong style={{ color: '#334155' }}>S/. {Number(selectedLot.precio).toLocaleString('es-PE')}</strong></span>
                      {selectedLot.etapa && <span>Etapa: <strong style={{ color: '#0f172a' }}>{selectedLot.etapa}</strong></span>}
                    </div>
                    {String(selectedLot.estado).toUpperCase() === 'VENDIDO' && (
                      <div style={{ fontSize: '0.74rem', color: '#dc2626', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                        <AlertTriangle size={14} />
                        <span>Advertencia: Este lote figura como vendido en el inventario.</span>
                      </div>
                    )}
                    {String(selectedLot.estado).toUpperCase() === 'BLOQUEADO' && (
                      <div style={{ fontSize: '0.74rem', color: '#7e22ce', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                        <AlertTriangle size={14} />
                        <span>Este lote está bloqueado por Administración. No se puede separar ni vender hasta desbloquearlo.</span>
                      </div>
                    )}

                    {/* Dual Price Box: Precio de Lista (read-only) vs Precio Vendido / Pactado (editable) */}
                    <div
                      className="responsive-grid-2"
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '10px',
                        marginTop: '8px',
                        paddingTop: '10px',
                        borderTop: '1px solid #e2e8f0'
                      }}
                    >
                      <div style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '10px 12px'
                      }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                          Precio de Lista
                        </div>
                        <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#334155', marginTop: '4px' }}>
                          S/. {Number(selectedLot.precio).toLocaleString('es-PE')}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>
                          Precio oficial del inventario
                        </div>
                      </div>

                      <div style={{
                        background: '#ffffff',
                        border: '1.5px solid #047857',
                        borderRadius: '10px',
                        padding: '8px 12px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase' }}>
                            {isEnteringCierre ? 'Precio Vendido (S/.) *' : 'Precio de Venta Pactado (S/.) *'}
                          </label>
                          {Number(soldPrice) !== Number(selectedLot.precio) && (
                            <button
                              type="button"
                              onClick={() => {
                                setSoldPrice(String(selectedLot.precio));
                                setPriceManuallyEdited(false);
                              }}
                              style={{
                                fontSize: '0.66rem',
                                fontWeight: 700,
                                color: '#475569',
                                textDecoration: 'underline',
                                cursor: 'pointer',
                                background: 'none',
                                border: 'none',
                                padding: 0
                              }}
                            >
                              Usar lista
                            </button>
                          )}
                        </div>
                        <div style={{ position: 'relative' }}>
                          <input
                            type="number"
                            required
                            min="1"
                            step="any"
                            placeholder={String(selectedLot.precio)}
                            value={soldPrice}
                            onChange={(e) => {
                              setSoldPrice(e.target.value);
                              setPriceManuallyEdited(true);
                            }}
                            className="form-input"
                            style={{
                              paddingLeft: '36px',
                              paddingTop: '6px',
                              paddingBottom: '6px',
                              borderRadius: '8px',
                              fontWeight: 800,
                              fontSize: '0.96rem',
                              color: '#0f172a',
                              border: '1px solid #cbd5e1'
                            }}
                          />
                          <span style={{ position: 'absolute', left: '10px', top: '7px', fontSize: '0.84rem', fontWeight: 800, color: '#047857', userSelect: 'none' }}>S/.</span>
                        </div>
                        {Number(soldPrice) > 0 && Number(soldPrice) !== Number(selectedLot.precio) && (
                          <div style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            marginTop: '4px',
                            color: Number(soldPrice) < Number(selectedLot.precio) ? '#047857' : '#334155'
                          }}>
                            {Number(soldPrice) < Number(selectedLot.precio)
                              ? `Descuento: -S/. ${(Number(selectedLot.precio) - Number(soldPrice)).toLocaleString('es-PE')} (${(((Number(selectedLot.precio) - Number(soldPrice)) / Number(selectedLot.precio)) * 100).toFixed(1)}%)`
                              : `Ajuste sobre lista: +S/. ${(Number(soldPrice) - Number(selectedLot.precio)).toLocaleString('es-PE')}`}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    {matchedLots.length > 0 ? (
                      <div style={{
                        background: '#f8fafc',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '12px',
                        padding: '10px 12px',
                        maxHeight: '140px',
                        overflowY: 'auto'
                      }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>
                          Lotes coincidentes ({matchedLots.length}) — Haz clic para seleccionar:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {matchedLots.slice(0, 18).map(lot => {
                            const isBlocked = String(lot.estado || '').toUpperCase() === 'BLOQUEADO';
                            return (
                              <button
                                key={lot.id || `${lot.mz}-${lot.lote}`}
                                type="button"
                                onClick={() => handlePickLotFromList(lot)}
                                style={{
                                  border: `1.5px solid ${isBlocked ? '#7e22ce' : '#cbd5e1'}`,
                                  background: isBlocked ? '#7e22ce' : '#ffffff',
                                  borderRadius: '8px',
                                  padding: '4px 8px',
                                  fontSize: '0.76rem',
                                  fontWeight: 800,
                                  color: isBlocked ? '#ffffff' : '#334155',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease'
                                }}
                                onMouseEnter={(e) => {
                                  if (!isBlocked) {
                                    e.currentTarget.style.borderColor = '#0f766e';
                                    e.currentTarget.style.background = '#0f766e';
                                    e.currentTarget.style.color = '#ffffff';
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  if (!isBlocked) {
                                    e.currentTarget.style.borderColor = '#cbd5e1';
                                    e.currentTarget.style.background = '#ffffff';
                                    e.currentTarget.style.color = '#334155';
                                  }
                                }}
                              >
                                Mz {lot.mz} - Lote {lot.lote} ({lot.metraje}m²){isBlocked ? ' • BLOQUEADO' : ''}
                              </button>
                            );
                          })}
                          {matchedLots.length > 18 && (
                            <span style={{ fontSize: '0.72rem', color: '#64748b', alignSelf: 'center', fontWeight: 700 }}>
                              +{matchedLots.length - 18} más...
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (mzSearch || loteSearch) ? (
                      <div style={{
                        background: '#ffffff',
                        border: '2px solid #dc2626',
                        color: '#dc2626',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <AlertTriangle size={16} />
                        <span>No se encontró ningún lote con Mz "{mzSearch}" y Lote "{loteSearch}" en {selectedProject === 'LOTEZASO' ? 'Lotezaso' : 'Jardines del Sol'}.</span>
                      </div>
                    ) : (
                      <div style={{
                        background: '#f8fafc',
                        border: '1.5px dashed #cbd5e1',
                        padding: '12px',
                        borderRadius: '12px',
                        fontSize: '0.78rem',
                        color: '#64748b',
                        textAlign: 'center',
                        fontWeight: 600
                      }}>
                        Escribe la Manzana y Lote en los buscadores de arriba para consultar el lote en el inventario.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 4. Campo de Monto de Separación */}
            {isEnteringSeparation && (
              <div className="form-group" style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '16px', border: '2px solid #cbd5e1', margin: 0 }}>
                <label className="form-label" style={{ color: '#7e22ce', fontWeight: 800 }}>
                  Monto de Separación (S/.) *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="ej: 500"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '44px', borderRadius: '12px', border: '2px solid #cbd5e1', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}
                  />
                  <span style={{ position: 'absolute', left: '14px', top: '12px', fontSize: '0.9rem', fontWeight: 800, color: '#7e22ce', userSelect: 'none' }}>S/.</span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '6px', fontWeight: 600 }}>
                  Monto entregado como adelanto o reserva del lote.
                </div>
              </div>
            )}

            {/* 5. Venta Cerrada: Financiada (Con Inicial) vs Al Contado */}
            {isEnteringCierre && (
              <div className="form-group" style={{ background: '#ffffff', padding: '16px', borderRadius: '16px', border: '2px solid #cbd5e1', margin: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label className="form-label" style={{ color: '#047857', fontWeight: 800, marginBottom: '6px' }}>
                    Modalidad de Venta *
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setSaleType('financiado')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '2px solid #047857',
                        background: saleType === 'financiado' ? '#047857' : '#ffffff',
                        color: saleType === 'financiado' ? '#ffffff' : '#047857',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Financiado (Con Inicial)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSaleType('contado');
                        if (selectedLot && (!soldPrice || soldPrice === '0')) setSoldPrice(String(selectedLot.precio));
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '2px solid #0f766e',
                        background: saleType === 'contado' ? '#0f766e' : '#ffffff',
                        color: saleType === 'contado' ? '#ffffff' : '#0f766e',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Venta al Contado
                    </button>
                  </div>
                </div>

                {saleType === 'financiado' ? (
                  <div>
                    <label className="form-label" style={{ color: '#047857', fontWeight: 800, marginBottom: '6px' }}>
                      Monto de Cuota Inicial Pagada (S/.) *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        required
                        min="1"
                        placeholder="ej: 2500"
                        value={initialPaymentAmount}
                        onChange={(e) => setInitialPaymentAmount(e.target.value)}
                        className="form-input"
                        style={{ paddingLeft: '44px', borderRadius: '12px', border: '2px solid #cbd5e1', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}
                      />
                      <span style={{ position: 'absolute', left: '14px', top: '12px', fontSize: '0.9rem', fontWeight: 800, color: '#047857', userSelect: 'none' }}>S/.</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem', color: '#64748b', marginTop: '6px', fontWeight: 600, flexWrap: 'wrap', gap: '6px' }}>
                      <span>Monto entregado como cuota inicial de la compra.</span>
                      {Number(soldPrice) > 0 && (
                        <span style={{ color: '#0f172a', fontWeight: 800 }}>
                          Precio vendido: S/. {Number(soldPrice).toLocaleString('es-PE')}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="form-label" style={{ color: '#047857', fontWeight: 800, marginBottom: '6px' }}>
                      Monto Total Pagado al Contado (S/.) *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        required
                        min="1"
                        step="any"
                        placeholder="ej: 25780"
                        value={soldPrice}
                        onChange={(e) => {
                          setSoldPrice(e.target.value);
                          setPriceManuallyEdited(true);
                        }}
                        className="form-input"
                        style={{ paddingLeft: '44px', borderRadius: '12px', border: '2px solid #cbd5e1', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}
                      />
                      <span style={{ position: 'absolute', left: '14px', top: '12px', fontSize: '0.9rem', fontWeight: 800, color: '#047857', userSelect: 'none' }}>S/.</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem', color: '#64748b', marginTop: '6px', fontWeight: 600, flexWrap: 'wrap', gap: '6px' }}>
                      <span>Pago completo del valor pactado al contado.</span>
                      {selectedLot && (
                        <span style={{ color: '#475569', fontWeight: 700 }}>
                          Precio de lista: S/. {Number(selectedLot.precio).toLocaleString('es-PE')}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. Detalle o Bitácora de la Gestión */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontWeight: 800, color: '#334155' }}>
                Detalle o Bitácora de la Gestión *
              </label>
              <textarea
                rows={3}
                required
                placeholder={
                  isEnteringSeparation
                    ? "ej: Cliente realizó el depósito de separación para reservar la Mz A Lote 5..."
                    : isEnteringCierre
                    ? (saleType === 'financiado'
                        ? "ej: Cliente abonó cuota inicial de S/. 2,500 para la compra financiada de Mz O' Lote 4..."
                        : "ej: Venta al contado cancelada en su totalidad para Mz O' Lote 4...")
                    : "ej: Conversé con el cliente sobre las facilidades de pago, agendamos visita..."
                }
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="form-textarea"
                style={{ borderRadius: '12px', border: '1.5px solid #cbd5e1', fontWeight: 600, color: '#0f172a' }}
              />
            </div>
          </div>

          {/* Modal Footer con botón sólido */}
          <div className="modal-footer" style={{ borderTop: '1px solid #e2e8f0', marginTop: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
              style={{ borderRadius: '12px', fontWeight: 700 }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              style={{
                borderRadius: '12px',
                padding: '10px 22px',
                background: '#047857',
                border: 'none',
                fontWeight: 800,
                boxShadow: '0 4px 12px rgba(4, 120, 87, 0.25)'
              }}
            >
              <Check size={18} strokeWidth={2.4} />
              <span>Guardar Gestión</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}