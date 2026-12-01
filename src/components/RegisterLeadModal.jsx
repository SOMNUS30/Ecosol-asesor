import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquarePlus, UserCheck, Phone, Sparkles, Check, X, User, MapPin, SunMedium, Landmark, Layers, Megaphone, Plus, Edit2, Trash2, Settings2, AtSign } from 'lucide-react';
import { storage, OFFICIAL_CHANNELS, OFFICIAL_PROJECTS, CAMPAIGN_COLORS, getCampaignColorDef, getCampaignBadgeStyle, normalizeWhatsAppContact } from '../services/storage';

export default function RegisterLeadModal({ 
  isOpen, 
  onClose, 
  onSave, 
  advisors, 
  leads, 
  currentUser,
  campaigns: propCampaigns,
  onSaveCampaign,
  onDeleteCampaign
}) {
  const isAdmin = currentUser?.role === 'admin';

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [origin, setOrigin] = useState('WhatsApp Inmobiliaria');
  const [localCampaigns, setLocalCampaigns] = useState(() => storage.getCampaigns());
  const campaigns = propCampaigns || localCampaigns;
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState(null);
  const [isManagingCampaigns, setIsManagingCampaigns] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  const [newCampaignColor, setNewCampaignColor] = useState('purple');
  const [newCampaignChannels, setNewCampaignChannels] = useState([
    'Facebook Ads Lotes',
    'Instagram Ads Lotes',
    'WhatsApp Inmobiliaria'
  ]);

  const [selectedProject, setSelectedProject] = useState('JARDINES DEL SOL'); // 'JARDINES DEL SOL' | 'LOTEZASO' | 'AMBOS'
  const [lotDetails, setLotDetails] = useState('');
  const [estimatedAmount, setEstimatedAmount] = useState('');
  const [advisorId, setAdvisorId] = useState(isAdmin ? (advisors[0]?.id || '') : currentUser?.id || '');
  const [initialNote, setInitialNote] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Update defaults when modal opens or user changes
  useEffect(() => {
    if (isOpen) {
      if (!isAdmin && currentUser) {
        setAdvisorId(currentUser.id);
      } else if (isAdmin) {
        setAdvisorId(advisors[0]?.id || '');
      }
      setOrigin('WhatsApp Inmobiliaria');
    }
  }, [isOpen, isAdmin, currentUser, advisors]);

  if (!isOpen) return null;

  const activeCampaign = campaigns.find(c => c.id === selectedCampaignId);
  const availableChannels = activeCampaign?.channels?.length > 0 
    ? activeCampaign.channels 
    : OFFICIAL_CHANNELS;

  const handleStartCreateCampaign = () => {
    setEditingCampaignId(null);
    setNewCampaignName('');
    setNewCampaignColor('purple');
    setNewCampaignChannels(['Facebook Ads Lotes', 'Instagram Ads Lotes', 'WhatsApp Inmobiliaria']);
    setIsCreatingCampaign(true);
    setIsManagingCampaigns(false);
  };

  const handleStartEditCampaign = (camp) => {
    setEditingCampaignId(camp.id);
    setNewCampaignName(camp.name);
    setNewCampaignColor(camp.color || 'purple');
    setNewCampaignChannels(camp.channels && camp.channels.length > 0 ? camp.channels : ['WhatsApp Inmobiliaria']);
    setIsCreatingCampaign(true);
    setIsManagingCampaigns(false);
  };

  const handleSaveCampaign = () => {
    if (!newCampaignName.trim()) {
      alert('Por favor escribe el nombre de la campaña (ej: MES MORADO).');
      return;
    }
    if (newCampaignChannels.length === 0) {
      alert('Selecciona al menos un canal de origen para esta campaña.');
      return;
    }
    const payload = {
      name: newCampaignName.trim(),
      color: newCampaignColor,
      channels: newCampaignChannels
    };
    if (editingCampaignId) {
      payload.id = editingCampaignId;
    }
    const saved = onSaveCampaign ? onSaveCampaign(payload) : storage.saveCampaign(payload);
    if (!onSaveCampaign) {
      setLocalCampaigns(storage.getCampaigns());
    }
    if (saved) {
      setSelectedCampaignId(saved.id);
      setOrigin(saved.channels?.[0] || 'Facebook Ads Lotes');
    }
    setIsCreatingCampaign(false);
    setEditingCampaignId(null);
    setNewCampaignName('');
    setNewCampaignColor('purple');
  };

  const handleDeleteCampaign = (campId) => {
    const target = campaigns.find(c => c.id === campId);
    if (!target) return;
    if (confirm(`¿Estás seguro de eliminar la campaña "${target.name}"? Los prospectos existentes mantendrán su historial, pero no podrás seleccionarla para nuevos registros.`)) {
      if (onDeleteCampaign) {
        onDeleteCampaign(campId);
      } else {
        storage.deleteCampaign(campId);
        setLocalCampaigns(storage.getCampaigns());
      }
      if (selectedCampaignId === campId) {
        setSelectedCampaignId('');
      }
      if (editingCampaignId === campId) {
        setIsCreatingCampaign(false);
        setEditingCampaignId(null);
      }
    }
  };

  const handleCampaignSelect = (campId) => {
    setSelectedCampaignId(campId);
    if (campId) {
      const found = campaigns.find(c => c.id === campId);
      if (found && found.channels && found.channels.length > 0) {
        if (!found.channels.includes(origin)) {
          setOrigin(found.channels[0]);
        }
      }
    }
  };

  // Auto assign to advisor with fewest active leads (Admin only)
  const handleAutoAssign = () => {
    if (advisors.length === 0) return;
    
    const advisorCounts = advisors.map(adv => {
      const count = leads.filter(l => l.advisorId === adv.id && l.status !== 'cerrado' && l.status !== 'descartado').length;
      return { id: adv.id, name: adv.name, count };
    });

    advisorCounts.sort((a, b) => a.count - b.count);
    setAdvisorId(advisorCounts[0].id);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanContact = normalizeWhatsAppContact(phone);
    if (!clientName.trim() || !cleanContact) {
      alert('Por favor ingresa el nombre del cliente y su número o usuario de WhatsApp (ej. 987654321 o @usuario).');
      return;
    }

    const finalInterest = selectedProject === 'AMBOS'
      ? `Jardines del Sol y Lotezaso${lotDetails.trim() ? ` • ${lotDetails.trim()}` : ''}`
      : `${selectedProject}${lotDetails.trim() ? ` • ${lotDetails.trim()}` : ''}`;

    onSave({
      clientName: clientName.trim().toUpperCase(),
      phone: cleanContact,
      origin,
      campaign: activeCampaign ? activeCampaign.name : '',
      project: selectedProject === 'AMBOS' ? 'JARDINES DEL SOL / LOTEZASO' : selectedProject,
      interest: finalInterest,
      estimatedAmount: Number(estimatedAmount) || 0,
      advisorId: isAdmin ? advisorId : currentUser.id,
      isSelfGenerated: !isAdmin
    }, initialNote);

    // Reset Form
    setClientName('');
    setPhone('');
    setSelectedCampaignId('');
    setSelectedProject('JARDINES DEL SOL');
    setLotDetails('');
    setEstimatedAmount('');
    setInitialNote('');
    setIsCreatingCampaign(false);
    onClose();
  };

  return createPortal(
    <div 
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div className="squircle squircle-md squircle-emerald">
              <MessageSquarePlus size={22} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-asesor'}`}>
                  <span className="badge-dot"></span>
                  {isAdmin ? 'Recepción Central' : `Generación Propia • ${currentUser?.name}`}
                </span>
              </div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
                {isAdmin ? 'Registrar Nuevo Lead' : 'Añadir Nuevo Lead Propio'}
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500, margin: '2px 0 0 0' }}>
                {isAdmin 
                  ? 'Ingresa el número entrante y distribúyelo a un asesor comercial'
                  : 'Registra un cliente generado por ti para gestionarlo en tu cartera de lotes'}
              </p>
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

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Advisor Banner if self-generating */}
            {!isAdmin && (
              <div style={{
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                borderRadius: '16px',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '0.82rem',
                color: '#065f46',
                fontWeight: 600
              }}>
                <div className="squircle squircle-sm squircle-emerald">
                  <User size={15} strokeWidth={2.4} />
                </div>
                <span>
                  Este prospecto se registrará directamente en tu cartera personal a nombre de <strong>{currentUser?.name}</strong>.
                </span>
              </div>
            )}

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Nombre del Cliente / Contacto *</label>
              <input
                type="text"
                required
                placeholder="ej: CARLOS MENDOZA O MARIANA TORRES"
                value={clientName}
                onChange={(e) => setClientName(e.target.value.toUpperCase())}
                className="form-input"
                style={{ borderRadius: '14px', textTransform: 'uppercase' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="form-label" style={{ margin: 0 }}>WhatsApp (Número o @usuario) *</label>
                  {(phone.trim().startsWith('@') || /[a-zA-Z]/.test(phone)) && (
                    <span style={{ fontSize: '0.68rem', color: '#047857', fontWeight: 700 }}>
                      Usuario @WSP
                    </span>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    placeholder="ej: 987654321 o @usuario"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="form-input"
                    style={{
                      paddingLeft: '38px',
                      borderRadius: '14px',
                      fontFamily: 'monospace',
                      letterSpacing: '0.02em',
                      borderColor: (phone.trim().startsWith('@') || /[a-zA-Z]/.test(phone)) ? '#a7f3d0' : undefined,
                      background: (phone.trim().startsWith('@') || /[a-zA-Z]/.test(phone)) ? '#f0fdf4' : undefined
                    }}
                  />
                  {(phone.trim().startsWith('@') || /[a-zA-Z]/.test(phone)) ? (
                    <AtSign size={16} color="#047857" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                  ) : (
                    <Phone size={16} color="var(--slate-400)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                  )}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Acepta teléfono (ej. 987654321) o usuario (ej. @usuario)
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="form-label" style={{ margin: 0 }}>Canal de Origen *</label>
                  {activeCampaign && (
                    <span style={{ fontSize: '0.68rem', color: 'var(--primary)', fontWeight: 700 }}>
                      Filtrado por campaña
                    </span>
                  )}
                </div>
                <select
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className="form-select"
                  style={{ borderRadius: '14px', fontWeight: 600 }}
                >
                  {availableChannels.map(ch => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Campaña Publicitaria Section */}
            <div className="form-group" style={{ margin: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
                <label className="form-label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Megaphone size={15} color="var(--primary)" />
                  <span>Campaña Publicitaria (Opcional)</span>
                </label>
                {isAdmin && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setIsManagingCampaigns(!isManagingCampaigns);
                        if (!isManagingCampaigns) setIsCreatingCampaign(false);
                      }}
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: isManagingCampaigns ? '#7e22ce' : 'var(--slate-600)',
                        background: isManagingCampaigns ? '#faf5ff' : '#f8fafc',
                        border: isManagingCampaigns ? '1px solid #d8b4fe' : '1px solid var(--border-color)',
                        borderRadius: '8px',
                        padding: '3px 8px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                      title="Administrar todas las campañas existentes"
                    >
                      <Settings2 size={12} strokeWidth={2.4} />
                      <span>{isManagingCampaigns ? 'Cerrar Lista' : `Gestionar (${campaigns.length})`}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (isCreatingCampaign) {
                          setIsCreatingCampaign(false);
                        } else {
                          handleStartCreateCampaign();
                        }
                      }}
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: 'var(--primary)',
                        background: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        borderRadius: '8px',
                        padding: '3px 9px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Plus size={13} strokeWidth={2.4} />
                      <span>{isCreatingCampaign && !editingCampaignId ? 'Cerrar Creador' : '+ Crear Campaña'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Managing Campaigns List (Admin Only) */}
              {isManagingCampaigns && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '12px',
                  marginBottom: '10px',
                  maxHeight: '230px',
                  overflowY: 'auto'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      Campañas Registradas ({campaigns.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleStartCreateCampaign}
                      style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      + Nueva Campaña
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {campaigns.map(camp => {
                      const campStyle = getCampaignBadgeStyle(camp.name, campaigns);
                      return (
                        <div
                          key={camp.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            background: '#ffffff',
                            borderRadius: '12px',
                            border: '1px solid var(--border-color)',
                            gap: '8px'
                          }}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{
                                fontSize: '0.67rem',
                                fontWeight: 800,
                                background: campStyle.bg,
                                color: campStyle.text,
                                padding: '3px 10px',
                                borderRadius: '9999px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                textAlign: 'center',
                                lineHeight: 1.25
                              }}>
                                {camp.name}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--slate-500)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {camp.channels?.join(' • ') || 'Todos los canales'}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => handleStartEditCampaign(camp)}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '3px 7px', fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                              title="Editar nombre, color y canales"
                            >
                              <Edit2 size={11} />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCampaign(camp.id)}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '3px 7px', fontSize: '0.7rem', color: '#dc2626', borderColor: '#fca5a5', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                              title="Eliminar campaña"
                            >
                              <Trash2 size={11} />
                              <span>Eliminar</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Inline Form to Create / Edit Campaign */}
              {isCreatingCampaign && (
                <div style={{
                  background: '#f8fafc',
                  border: '1.5px dashed var(--primary-border)',
                  borderRadius: '16px',
                  padding: '14px',
                  marginBottom: '10px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      {editingCampaignId ? 'Editar Campaña Publicitaria' : 'Crear Nueva Campaña de Marketing'}
                    </div>
                    {editingCampaignId && (
                      <span style={{ fontSize: '0.7rem', color: '#b45309', background: '#fef3c7', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                        Modo Edición
                      </span>
                    )}
                  </div>

                  <div style={{ marginBottom: '10px' }}>
                    <input
                      type="text"
                      placeholder="Nombre de la campaña (ej: MES MORADO o CYBER LOTES)"
                      value={newCampaignName}
                      onChange={(e) => setNewCampaignName(e.target.value)}
                      className="form-input"
                      style={{ borderRadius: '12px', fontSize: '0.85rem' }}
                    />
                  </div>

                  <div style={{ marginBottom: '10px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>
                      Canales donde se publicará esta campaña:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {OFFICIAL_CHANNELS.map(ch => {
                        const isSelected = newCampaignChannels.includes(ch);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                if (newCampaignChannels.length > 1) {
                                  setNewCampaignChannels(newCampaignChannels.filter(c => c !== ch));
                                }
                              } else {
                                setNewCampaignChannels([...newCampaignChannels, ch]);
                              }
                            }}
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '4px 10px',
                              borderRadius: '9999px',
                              cursor: 'pointer',
                              border: isSelected ? '1px solid #a7f3d0' : '1px solid var(--border-color)',
                              background: isSelected ? '#ecfdf5' : '#ffffff',
                              color: isSelected ? '#065f46' : 'var(--slate-600)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            {isSelected ? <Check size={11} strokeWidth={2.5} /> : <Plus size={11} strokeWidth={2.5} />}
                            <span>{ch}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>
                      Color de la insignia en los paneles (Admin y Asesor):
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      {CAMPAIGN_COLORS.map(c => {
                        const isSelected = newCampaignColor === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setNewCampaignColor(c.id)}
                            title={c.label}
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: c.previewHex,
                              border: isSelected ? '2.5px solid #0f172a' : '2px solid #ffffff',
                              boxShadow: isSelected ? '0 0 0 2px #94a3b8' : '0 1px 3px rgba(0,0,0,0.15)',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#ffffff',
                              transition: 'transform 0.1s ease',
                              transform: isSelected ? 'scale(1.15)' : 'scale(1)'
                            }}
                          >
                            {isSelected && <Check size={13} strokeWidth={3} />}
                          </button>
                        );
                      })}
                    </div>
                    {/* Live Preview */}
                    <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--slate-400)', fontWeight: 600 }}>Vista Previa:</span>
                      {(() => {
                        const curStyle = getCampaignColorDef(newCampaignColor);
                        return (
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            background: curStyle.bg,
                            color: curStyle.text,
                            padding: '3px 10px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            lineHeight: 1.25
                          }}>
                            {newCampaignName.trim() || 'NOMBRE DE CAMPAÑA'}
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingCampaign(false);
                        setEditingCampaignId(null);
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ borderRadius: '10px', fontSize: '0.76rem', padding: '5px 12px' }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCampaign}
                      className="btn btn-primary btn-sm"
                      style={{ borderRadius: '10px', fontSize: '0.76rem', padding: '5px 14px' }}
                    >
                      {editingCampaignId ? 'Actualizar Campaña' : 'Guardar y Seleccionar'}
                    </button>
                  </div>
                </div>
              )}

              {/* Campaign Dropdown */}
              <div style={{ position: 'relative' }}>
                <select
                  value={selectedCampaignId}
                  onChange={(e) => handleCampaignSelect(e.target.value)}
                  className="form-select"
                  style={{ borderRadius: '14px', fontWeight: 600, fontSize: '0.85rem' }}
                >
                  <option value="">(Sin Campaña Específica / Orgánico)</option>
                  {campaigns.map(camp => (
                    <option key={camp.id} value={camp.id}>
                      {camp.name} ({camp.channels ? camp.channels.join(', ') : 'Todos'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick Actions for Selected Campaign (Admin Only) */}
              {isAdmin && activeCampaign && !isCreatingCampaign && !isManagingCampaigns && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '6px',
                  padding: '6px 10px',
                  background: '#f8fafc',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.74rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}>
                    {(() => {
                      const cStyle = getCampaignBadgeStyle(activeCampaign.name, campaigns);
                      return (
                        <span style={{
                          fontSize: '0.67rem',
                          fontWeight: 800,
                          background: cStyle.bg,
                          color: cStyle.text,
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          lineHeight: 1.25
                        }}>
                          {activeCampaign.name}
                        </span>
                      );
                    })()}
                    <span style={{ color: 'var(--slate-400)', whiteSpace: 'nowrap', fontSize: '0.7rem' }}>• {activeCampaign.channels?.length || 0} canales</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => handleStartEditCampaign(activeCampaign)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '2px 8px', fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                      title="Editar nombre y canales de esta campaña"
                    >
                      <Edit2 size={11} />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCampaign(activeCampaign.id)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '2px 8px', fontSize: '0.7rem', color: '#dc2626', borderColor: '#fca5a5', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                      title="Eliminar esta campaña"
                    >
                      <Trash2 size={11} />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Precio Estimado del Lote (S/.)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number"
                    placeholder="ej: 65000"
                    value={estimatedAmount}
                    onChange={(e) => setEstimatedAmount(e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '44px', borderRadius: '14px' }}
                  />
                  <span style={{
                    position: 'absolute',
                    left: '14px',
                    top: '12px',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: 'var(--slate-500)',
                    userSelect: 'none'
                  }}>
                    S/.
                  </span>
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                {isAdmin ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <label className="form-label" style={{ margin: 0 }}>Asignar Asesor *</label>
                      <button
                        type="button"
                        onClick={handleAutoAssign}
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <Sparkles size={13} /> Equilibrar
                      </button>
                    </div>
                    <select
                      value={advisorId}
                      onChange={(e) => setAdvisorId(e.target.value)}
                      className="form-select"
                      style={{ borderRadius: '14px', fontWeight: 600 }}
                      required
                    >
                      {advisors.map(adv => (
                        <option key={adv.id} value={adv.id}>
                          {adv.name}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <>
                    <label className="form-label">Asignación Comercial</label>
                    <div style={{
                      height: '42px',
                      background: '#f8fafc',
                      borderRadius: '14px',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '0 14px',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      color: 'var(--text-main)',
                      gap: '8px'
                    }}>
                      <span className="badge-dot" style={{ background: '#10b981' }}></span>
                      <span>{currentUser?.name} (Tú)</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label className="form-label" style={{ margin: 0 }}>Proyecto Inmobiliario *</label>
                <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600 }}>Selecciona el proyecto</span>
              </div>

              {/* 2 Main Project Selector Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '8px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedProject('JARDINES DEL SOL')}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '16px',
                    border: selectedProject === 'JARDINES DEL SOL' ? '2px solid #059669' : '1px solid var(--border-color)',
                    background: selectedProject === 'JARDINES DEL SOL' ? '#ecfdf5' : '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    boxShadow: selectedProject === 'JARDINES DEL SOL' ? '0 2px 10px rgba(5, 150, 105, 0.15)' : 'none'
                  }}
                >
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    background: selectedProject === 'JARDINES DEL SOL' ? '#059669' : '#f8fafc',
                    color: selectedProject === 'JARDINES DEL SOL' ? '#ffffff' : '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    border: selectedProject === 'JARDINES DEL SOL' ? 'none' : '1px solid var(--border-color)'
                  }}>
                    <SunMedium size={18} strokeWidth={2.4} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: selectedProject === 'JARDINES DEL SOL' ? '#047857' : 'var(--text-main)', whiteSpace: 'nowrap' }}>
                      JARDINES DEL SOL
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      Proyecto Campestre
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedProject('LOTEZASO')}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '16px',
                    border: selectedProject === 'LOTEZASO' ? '2px solid #ea580c' : '1px solid var(--border-color)',
                    background: selectedProject === 'LOTEZASO' ? '#fff7ed' : '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    boxShadow: selectedProject === 'LOTEZASO' ? '0 2px 10px rgba(234, 88, 12, 0.15)' : 'none'
                  }}
                >
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    background: selectedProject === 'LOTEZASO' ? '#ea580c' : '#f8fafc',
                    color: selectedProject === 'LOTEZASO' ? '#ffffff' : '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    border: selectedProject === 'LOTEZASO' ? 'none' : '1px solid var(--border-color)'
                  }}>
                    <Landmark size={18} strokeWidth={2.4} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: selectedProject === 'LOTEZASO' ? '#c2410c' : 'var(--text-main)', whiteSpace: 'nowrap' }}>
                      LOTEZASO
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      Proyecto Residencial
                    </div>
                  </div>
                </button>
              </div>

              {/* Option to select both projects */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: '8px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedProject(selectedProject === 'AMBOS' ? 'JARDINES DEL SOL' : 'AMBOS')}
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: selectedProject === 'AMBOS' ? '#7e22ce' : 'var(--slate-500)',
                    background: selectedProject === 'AMBOS' ? '#faf5ff' : 'transparent',
                    border: selectedProject === 'AMBOS' ? '1px solid #d8b4fe' : '1px dashed var(--border-color)',
                    borderRadius: '8px',
                    padding: '4px 10px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  {selectedProject === 'AMBOS' ? (
                    <>
                      <SunMedium size={12} strokeWidth={2.5} />
                      <Landmark size={12} strokeWidth={2.5} />
                      <span>Seleccionado: Ambos Proyectos</span>
                    </>
                  ) : (
                    <>
                      <Plus size={12} strokeWidth={2.5} />
                      <span>Interesado en ambos proyectos</span>
                    </>
                  )}
                </button>
              </div>

              {/* Specific lot / manzana input */}
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Detalle del lote (Opcional): ej. Mz. B Lote 08 o 200m²"
                  value={lotDetails}
                  onChange={(e) => setLotDetails(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '38px', borderRadius: '14px', fontSize: '0.85rem' }}
                />
                <MapPin size={16} color="var(--slate-400)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
              </div>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Detalles / Nota Inicial de la Prospección</label>
              <textarea
                rows={3}
                placeholder="ej: Interesado en lote campestre para casa de campo. Solicita información de inicial y facilidades..."
                value={initialNote}
                onChange={(e) => setInitialNote(e.target.value)}
                className="form-textarea"
                style={{ borderRadius: '14px' }}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
              style={{ borderRadius: '14px' }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ borderRadius: '14px' }}
            >
              <Check size={18} strokeWidth={2.4} />
              <span>{isAdmin ? 'Registrar y Asignar Lead' : 'Añadir Lead a Mi Cartera'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
