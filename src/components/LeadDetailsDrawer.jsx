import { useState, useEffect } from 'react';
import { 
  X, 
  MessageCircle, 
  Phone, 
  User, 
  Calendar, 
  Clock, 
  FileText, 
  Award, 
  Bookmark, 
  Video, 
  PlusCircle, 
  ArrowRightCircle,
  Tag,
  MapPin,
  Trash2,
  Sun,
  Building2,
  SunMedium,
  Landmark,
  Megaphone,
  Check,
  Edit2,
  AtSign,
  FileSignature,
  Layers
} from 'lucide-react';
import {
  OFFICIAL_CHANNELS,
  getCampaignBadgeStyle,
  formatWhatsAppDisplay,
  getWhatsAppUrl,
  normalizeWhatsAppContact
} from '../services/storage';
import { resolveSingleLeadProject } from '../services/convenioPdfService';
import { hasCompletedInitial } from '../services/expedientePdfService';

export default function LeadDetailsDrawer({ 
  lead, 
  onClose, 
  onOpenActivityModal, 
  advisors,
  campaigns = [],
  onReassign,
  onUpdateLead,
  onRequestDelete,
  currentUser,
  onOpenChecklistModal,
  onOpenConvenioModal,
  onOpenExpedienteModal
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editOrigin, setEditOrigin] = useState('WhatsApp Inmobiliaria');
  const [editCampaign, setEditCampaign] = useState('');
  const [editProject, setEditProject] = useState('JARDINES DEL SOL');
  const [editEstimatedAmount, setEditEstimatedAmount] = useState('');

  const detectLeadProject = (targetLead) => {
    const proj = (targetLead?.project || targetLead?.interest || '').toUpperCase();
    if (proj.includes('JARDINES DEL SOL') && proj.includes('LOTEZASO')) return 'JARDINES DEL SOL / LOTEZASO';
    if (proj.includes('LOTEZASO')) return 'LOTEZASO';
    return 'JARDINES DEL SOL';
  };

  useEffect(() => {
    setIsEditing(false);
    if (lead) {
      setEditName(lead.clientName === 'SIN NOMBRE' ? '' : (lead.clientName || ''));
      setEditPhone(lead.phone || '');
      setEditOrigin(lead.origin || 'WhatsApp Inmobiliaria');
      setEditCampaign(lead.campaign || '');
      setEditProject(detectLeadProject(lead));
      setEditEstimatedAmount(lead.estimatedAmount ? String(lead.estimatedAmount) : '');
    }
  }, [lead?.id]);

  if (!lead) return null;

  const singleProject = resolveSingleLeadProject(lead);
  const projectDocLabel = singleProject === 'lotezaso' ? 'Lotezaso' : 'Jardines del Sol';
  const isAdmin = currentUser?.role === 'admin';
  const canEdit = Boolean(onUpdateLead) && (isAdmin || lead.advisorId === currentUser?.id);
  const isUnnamed = !lead.clientName || lead.clientName.trim().toUpperCase() === 'SIN NOMBRE';
  const wspGreeting = isUnnamed ? 'Hola' : `Hola ${lead.clientName}`;
  const wspUrl = getWhatsAppUrl(lead.phone, `${wspGreeting}, te saluda ${currentUser.name} de Ecosol Inmobiliaria. Te escribo con respecto a tu consulta sobre los lotes en venta.`);

  const handleOpenEdit = () => {
    setEditName(isUnnamed ? '' : (lead.clientName || ''));
    setEditPhone(lead.phone || '');
    setEditOrigin(lead.origin || 'WhatsApp Inmobiliaria');
    setEditCampaign(lead.campaign || '');
    setEditProject(detectLeadProject(lead));
    setEditEstimatedAmount(lead.estimatedAmount ? String(lead.estimatedAmount) : '');
    setIsEditing(true);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const cleanContact = normalizeWhatsAppContact(editPhone);
    if (!cleanContact) {
      alert('Por favor ingresa un número o usuario de WhatsApp válido (ej. 987654321 o @usuario).');
      return;
    }

    const finalName = editName.trim() ? editName.trim().toUpperCase() : 'SIN NOMBRE';
    const finalInterest = lead.mz && lead.lote
      ? `${editProject} - Mz ${lead.mz} Lote ${lead.lote}`
      : (editProject === 'JARDINES DEL SOL / LOTEZASO' ? 'Jardines del Sol y Lotezaso' : editProject);

    onUpdateLead(lead.id, {
      clientName: finalName,
      phone: cleanContact,
      origin: editOrigin,
      campaign: editCampaign,
      project: editProject,
      interest: finalInterest,
      estimatedAmount: Number(editEstimatedAmount) || 0
    });
    setIsEditing(false);
  };

  const channelOptions = OFFICIAL_CHANNELS.includes(editOrigin)
    ? OFFICIAL_CHANNELS
    : [editOrigin, ...OFFICIAL_CHANNELS].filter(Boolean);

  const campaignNames = campaigns.map(c => c.name);
  const hasCustomCampaign = editCampaign && !campaignNames.includes(editCampaign);

  const getStatusBadge = (status) => {
    const pillStyle = { whiteSpace: 'nowrap', fontSize: '0.72rem', padding: '4px 10px', lineHeight: 1.2 };
    switch (status) {
      case 'nuevo':
        return <span className="badge badge-nuevo" style={pillStyle}>Nuevo / Por Contactar</span>;
      case 'en_gestion':
        return <span className="badge badge-en-gestion" style={pillStyle}>En Seguimiento</span>;
      case 'separado':
        return <span className="badge badge-separado" style={pillStyle}>Lote Separado</span>;
      case 'cerrado':
        return <span className="badge badge-cerrado" style={pillStyle}>Lote Vendido</span>;
      case 'descartado':
        return <span className="badge badge-descartado" style={pillStyle}>Descartado</span>;
      default:
        return <span className="badge badge-nuevo" style={pillStyle}>{status}</span>;
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'visita':
        return (
          <div className="squircle squircle-sm squircle-amber">
            <MapPin size={15} strokeWidth={2.4} />
          </div>
        );
      case 'llamada':
        return (
          <div className="squircle squircle-sm squircle-teal">
            <Phone size={15} strokeWidth={2.4} />
          </div>
        );
      case 'whatsapp':
        return (
          <div className="squircle squircle-sm squircle-emerald">
            <MessageCircle size={15} strokeWidth={2.4} />
          </div>
        );
      case 'reunion':
        return (
          <div className="squircle squircle-sm squircle-blue">
            <Video size={15} strokeWidth={2.4} />
          </div>
        );
      case 'separacion':
        return (
          <div className="squircle squircle-sm squircle-purple">
            <Bookmark size={15} strokeWidth={2.4} />
          </div>
        );
      case 'cierre':
        return (
          <div className="squircle squircle-sm squircle-emerald">
            <Award size={15} strokeWidth={2.4} />
          </div>
        );
      default:
        return (
          <div className="squircle squircle-sm squircle-slate">
            <FileText size={15} strokeWidth={2.4} />
          </div>
        );
    }
  };

  return (
    <div className="modal-overlay" style={{ justifyContent: 'flex-end', padding: 0 }}>
      <div className="crm-lead-drawer" style={{
        background: '#ffffff',
        width: '100%',
        maxWidth: '560px',
        height: '100vh',
        boxShadow: 'var(--shadow-xl)',
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideInRight 0.25s ease-out'
      }}>
        {/* Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          background: '#f8fafc'
        }}>
          {/* Row 1: Badges + Close button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {getStatusBadge(lead.status)}
              {lead.isSelfGenerated ? (
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  background: '#1d4ed8',
                  color: '#ffffff',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.2
                }}>
                  Propio
                </span>
              ) : (
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  background: '#334155',
                  color: '#ffffff',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.2
                }}>
                  Derivado
                </span>
              )}
            </div>

            <button
              onClick={onClose}
              aria-label="Cerrar panel"
              style={{
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                padding: 0,
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#475569',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Row 2: Client Name + ID + Edit button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <h2 style={{
                fontSize: '1.28rem',
                fontWeight: 800,
                color: '#0f172a',
                margin: 0,
                lineHeight: 1.2,
                wordBreak: 'break-word'
              }}>
                {lead.clientName}
              </h2>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'monospace', marginTop: '3px' }}>
                ID: {lead.id}
              </div>
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={() => (isEditing ? setIsEditing(false) : handleOpenEdit())}
                style={{
                  borderRadius: '8px',
                  height: '34px',
                  padding: '0 14px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  cursor: 'pointer',
                  background: isEditing ? '#0f172a' : '#ffffff',
                  border: isEditing ? '1px solid #0f172a' : '1px solid #cbd5e1',
                  color: isEditing ? '#ffffff' : '#0f172a'
                }}
                title="Editar datos del prospecto"
              >
                <Edit2 size={14} />
                <span>{isEditing ? 'Editando' : 'Editar Datos'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Content body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px 24px' }}>
          {/* Prompt to complete name if unnamed (solid slate style, no orange/neon) */}
          {canEdit && isUnnamed && !isEditing && (
            <div style={{
              background: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}>
              <div style={{ fontSize: '0.8rem', color: '#334155', fontWeight: 600, lineHeight: 1.4 }}>
                Este prospecto aún no tiene nombre registrado. Puedes agregarlo cuando te responda por WhatsApp.
              </div>
              <button
                type="button"
                onClick={handleOpenEdit}
                style={{
                  background: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  height: '34px',
                  padding: '0 14px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0
                }}
              >
                Agregar Nombre
              </button>
            </div>
          )}

          {/* Inline Edit Form */}
          {canEdit && isEditing && (
            <form
              onSubmit={handleSaveEdit}
              style={{
                background: '#f8fafc',
                border: '1.5px solid #cbd5e1',
                borderRadius: '16px',
                padding: '18px',
                marginBottom: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  Editar Datos del Prospecto
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                >
                  <X size={16} />
                </button>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.76rem' }}>Nombre del Cliente (Opcional)</label>
                <input
                  type="text"
                  placeholder="ej: CARLOS MENDOZA"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value.toUpperCase())}
                  className="form-input"
                  style={{ borderRadius: '12px', textTransform: 'uppercase', fontSize: '0.86rem' }}
                />
              </div>

              <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.76rem' }}>WhatsApp (Número o @usuario) *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      required
                      placeholder="ej: 987654321 o @usuario"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="form-input"
                      style={{ paddingLeft: '34px', borderRadius: '12px', fontFamily: 'monospace', fontSize: '0.84rem' }}
                    />
                    {(editPhone.trim().startsWith('@') || /[a-zA-Z]/.test(editPhone)) ? (
                      <AtSign size={14} color="#047857" style={{ position: 'absolute', left: '11px', top: '12px' }} />
                    ) : (
                      <Phone size={14} color="var(--slate-400)" style={{ position: 'absolute', left: '11px', top: '12px' }} />
                    )}
                  </div>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.76rem' }}>
                    {lead.mz && lead.lote ? 'Precio Vendido / Pactado (S/.)' : 'Precio Estimado (S/.)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0"
                    value={editEstimatedAmount}
                    onChange={(e) => setEditEstimatedAmount(e.target.value)}
                    className="form-input"
                    style={{ borderRadius: '12px', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.76rem' }}>Canal de Origen</label>
                  <select
                    value={editOrigin}
                    onChange={(e) => setEditOrigin(e.target.value)}
                    className="form-select"
                    style={{ borderRadius: '12px', fontSize: '0.84rem', fontWeight: 600 }}
                  >
                    {channelOptions.map(ch => (
                      <option key={ch} value={ch}>{ch}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.76rem' }}>Campaña Publicitaria</label>
                  <select
                    value={editCampaign}
                    onChange={(e) => setEditCampaign(e.target.value)}
                    className="form-select"
                    style={{ borderRadius: '12px', fontSize: '0.84rem', fontWeight: 600 }}
                  >
                    <option value="">Orgánico / Directo</option>
                    {hasCustomCampaign && (
                      <option value={editCampaign}>{editCampaign}</option>
                    )}
                    {campaigns.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.76rem' }}>Proyecto de Interés</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  {[
                    { value: 'JARDINES DEL SOL', label: 'Jardines del Sol', color: '#047857', bg: '#ecfdf5' },
                    { value: 'LOTEZASO', label: 'Lotezaso', color: '#c2410c', bg: '#fff7ed' },
                    { value: 'JARDINES DEL SOL / LOTEZASO', label: 'Ambos', color: '#7e22ce', bg: '#faf5ff' }
                  ].map(opt => {
                    const active = editProject === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setEditProject(opt.value)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '10px',
                          border: active ? `2px solid ${opt.color}` : '1px solid var(--border-color)',
                          background: active ? opt.bg : '#ffffff',
                          color: active ? opt.color : 'var(--slate-600)',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="btn btn-secondary btn-sm"
                  style={{ borderRadius: '10px', padding: '8px 14px' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: '10px', padding: '8px 16px' }}
                >
                  <Check size={15} />
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </form>
          )}
          {/* Action buttons (WhatsApp & Add Activity) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <a
              href={wspUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                height: '42px',
                borderRadius: '10px',
                background: '#15803d',
                color: '#ffffff',
                border: 'none',
                textDecoration: 'none',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              <MessageCircle size={17} />
              <span>Abrir WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => onOpenActivityModal(lead)}
              style={{
                height: '42px',
                borderRadius: '10px',
                background: '#0f172a',
                color: '#ffffff',
                border: 'none',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              <PlusCircle size={17} />
              <span>Registrar Gestión</span>
            </button>
          </div>

          {/* Quick buttons for Separar and Cerrar Venta (Inteligentes según el estado) */}
          {lead.status === 'cerrado' ? (
            <div style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '12px 14px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: '#047857',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Check size={16} strokeWidth={2.5} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#047857' }}>
                      Venta Cerrada y Registrada
                    </span>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: lead.commissionData?.advisorStatus === 'pagado' ? '#047857' : '#ca8a04',
                        color: '#ffffff',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Comisión: {lead.commissionData?.advisorStatus === 'pagado' ? 'Pagado' : 'Pendiente'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    {lead.saleType === 'contado' ? 'Operación al contado completada' : 'Lote vendido con cuota inicial'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {singleProject && onOpenChecklistModal && (
                  <button
                    type="button"
                    onClick={() => onOpenChecklistModal(lead)}
                    style={{
                      height: '36px',
                      padding: '0 14px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                    title={`Generar Check List ${projectDocLabel} (PDF)`}
                  >
                    <FileText size={15} />
                    <span>Check List</span>
                  </button>
                )}

                {singleProject && hasCompletedInitial(lead) && onOpenExpedienteModal && (
                  <button
                    type="button"
                    onClick={() => onOpenExpedienteModal(lead)}
                    style={{
                      height: '36px',
                      padding: '0 14px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#1d4ed8',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                    title={`Abrir Editor PDF Completo (${projectDocLabel})`}
                  >
                    <Layers size={15} />
                    <span>Editor PDF</span>
                  </button>
                )}
              </div>
            </div>
          ) : lead.status === 'separado' ? (
            <div style={{ display: 'grid', gridTemplateColumns: singleProject && onOpenConvenioModal ? '1fr 1fr' : '1fr', gap: '10px', marginBottom: '20px' }}>
              {singleProject && onOpenConvenioModal && (
                <button
                  type="button"
                  onClick={() => onOpenConvenioModal(lead)}
                  style={{
                    width: '100%',
                    height: '42px',
                    border: 'none',
                    background: '#7e22ce',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                  title={`Generar Convenio ${projectDocLabel} (PDF)`}
                >
                  <FileSignature size={16} />
                  <span>Convenio</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenActivityModal(lead, 'cierre')}
                style={{
                  width: '100%',
                  height: '42px',
                  border: 'none',
                  background: '#047857',
                  color: '#ffffff',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Award size={17} />
                <span>Cerrar Venta de este Lote</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
              <button
                type="button"
                onClick={() => onOpenActivityModal(lead, 'separacion')}
                style={{
                  height: '42px',
                  border: 'none',
                  background: '#5b21b6',
                  color: '#ffffff',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Bookmark size={16} />
                <span>Separar Lote</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenActivityModal(lead, 'cierre')}
                style={{
                  height: '42px',
                  border: 'none',
                  background: '#047857',
                  color: '#ffffff',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Award size={16} />
                <span>Cerrar Venta</span>
              </button>
            </div>
          )}

          {/* Assigned Lot Badge Card (Clean, solid, no neon) */}
          {lead.mz && lead.lote && (
            <div style={{
              background: '#ffffff',
              border: `2px solid ${lead.project === 'LOTEZASO' ? '#c2410c' : '#047857'}`,
              borderRadius: '16px',
              padding: '16px 18px',
              marginBottom: '20px',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Lote Seleccionado - {lead.project || 'Ecosol'}
                </span>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  background: lead.status === 'cerrado' ? '#047857' : (lead.status === 'separado' ? '#7e22ce' : '#334155'),
                  color: '#ffffff',
                  padding: '3px 10px',
                  borderRadius: '6px'
                }}>
                  {lead.status === 'cerrado' ? 'Vendido' : (lead.status === 'separado' ? 'Separado' : 'Asignado')}
                </span>
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                Manzana {lead.mz} - Lote {lead.lote}
              </div>
              <div style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 600, display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                {lead.lotMetraje && <span>Área: <strong style={{ color: '#0f172a' }}>{lead.lotMetraje} m²</strong></span>}
                <span>
                  Precio de Lista:{' '}
                  <strong style={{
                    color: '#475569',
                    textDecoration: (lead.lotPrice && lead.estimatedAmount && Number(lead.estimatedAmount) !== Number(lead.lotPrice)) ? 'line-through' : 'none'
                  }}>
                    S/. {Number(lead.lotPrice || lead.estimatedAmount || 0).toLocaleString('es-PE')}
                  </strong>
                </span>
                <span>
                  {lead.status === 'cerrado' ? 'Precio Vendido:' : 'Precio Pactado:'}{' '}
                  <strong style={{ color: lead.project === 'LOTEZASO' ? '#c2410c' : '#047857' }}>
                    S/. {Number(lead.estimatedAmount || lead.lotPrice || 0).toLocaleString('es-PE')}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Quick info cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            background: 'var(--bg-subtle)',
            padding: '16px',
            borderRadius: '14px',
            marginBottom: '24px',
            border: '1px solid var(--border-light)'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Contacto WhatsApp</div>
              <div style={{
                fontSize: '0.95rem',
                fontWeight: 700,
                color: (lead.phone && lead.phone.startsWith('@')) ? '#047857' : 'var(--text-main)',
                fontFamily: 'monospace',
                marginTop: '2px'
              }}>
                {formatWhatsAppDisplay(lead.phone)}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Origen / Canal</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
                {lead.origin}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Campaña Publicitaria</div>
              {lead.campaign ? (
                (() => {
                  const styleDef = getCampaignBadgeStyle(lead.campaign);
                  return (
                    <div style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      background: styleDef.bg,
                      color: styleDef.text,
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      marginTop: '3px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      lineHeight: 1.25
                    }}>
                      {lead.campaign}
                    </div>
                  );
                })()
              ) : (
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--slate-500)', marginTop: '2px' }}>
                  Orgánico / Directo
                </div>
              )}
            </div>

            {lead.lotPrice > 0 && (
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Precio de Lista</div>
                <div style={{
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  color: '#475569',
                  marginTop: '2px',
                  textDecoration: (lead.estimatedAmount && Number(lead.estimatedAmount) !== Number(lead.lotPrice)) ? 'line-through' : 'none'
                }}>
                  S/ {Number(lead.lotPrice).toLocaleString('es-PE')}
                </div>
              </div>
            )}

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {lead.status === 'cerrado'
                  ? (lead.saleType === 'contado' ? 'Precio Vendido (Contado)' : 'Precio Vendido')
                  : (lead.status === 'separado' ? 'Precio de Venta Pactado' : 'Precio Estimado')}
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#047857', marginTop: '2px' }}>
                S/ {Number(lead.estimatedAmount || lead.lotPrice || 0).toLocaleString('es-PE')}
              </div>
              {lead.lotPrice > 0 && lead.estimatedAmount > 0 && Number(lead.estimatedAmount) < Number(lead.lotPrice) && (
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#047857', marginTop: '1px' }}>
                  Desc: -S/ {(Number(lead.lotPrice) - Number(lead.estimatedAmount)).toLocaleString('es-PE')}
                </div>
              )}
            </div>

            {/* Cuota Inicial Pagada cuando se cerró venta financiada */}
            {Number(lead.initialPayment) > 0 && lead.saleType !== 'contado' && (
              <div>
                <div style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700 }}>Cuota Inicial Pagada</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#047857', marginTop: '2px' }}>
                  S/ {Number(lead.initialPayment).toLocaleString('es-PE')}
                </div>
              </div>
            )}

            {lead.depositAmount > 0 && (
              <div>
                <div style={{ fontSize: '0.75rem', color: '#7e22ce', fontWeight: 700 }}>Monto de Separación</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#7e22ce', marginTop: '2px' }}>
                  S/ {(lead.depositAmount || 0).toLocaleString('es-PE')}
                </div>
              </div>
            )}
          </div>

          {/* Asesor Asignado (Admin can change it here) */}
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            border: '1px solid var(--border-light)',
            padding: '16px',
            marginBottom: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Asesor Responsable
              </span>
              {isAdmin && (
                <span style={{ fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 600 }}>
                  Reasignar Asesor
                </span>
              )}
            </div>

            {isAdmin ? (
              <select
                value={lead.advisorId}
                onChange={(e) => onReassign(lead.id, e.target.value)}
                className="form-select"
                style={{ fontWeight: 600 }}
              >
                {advisors.map(adv => (
                  <option key={adv.id} value={adv.id}>
                    {adv.name}
                  </option>
                ))}
              </select>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.85rem'
                }}>
                  {lead.advisorName?.charAt(0) || 'A'}
                </div>
                <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>
                  {lead.advisorName}
                </span>
              </div>
            )}
          </div>

          {/* Interest / Lote */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Proyecto de Interés
              </span>
              {(() => {
                const proj = (lead.project || lead.interest || '').toUpperCase();
                if (proj.includes('JARDINES DEL SOL') && proj.includes('LOTEZASO')) {
                  return (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#7e22ce', color: '#ffffff', padding: '3px 10px', borderRadius: '9999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: 1.25 }}>
                      Ambos Proyectos
                    </span>
                  );
                }
                if (proj.includes('JARDINES DEL SOL')) {
                  return (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#047857', color: '#ffffff', padding: '3px 10px', borderRadius: '9999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: 1.25 }}>
                      JARDINES DEL SOL
                    </span>
                  );
                }
                if (proj.includes('LOTEZASO')) {
                  return (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#c2410c', color: '#ffffff', padding: '3px 10px', borderRadius: '9999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: 1.25 }}>
                      LOTEZASO
                    </span>
                  );
                }
                return null;
              })()}
            </div>
          </div>

          {/* Timeline of activities */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)', textTransform: 'uppercase' }}>
                Bitácora de Gestiones ({lead.activities?.length || 0})
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {lead.activities?.map((act, index) => (
                <div
                  key={act.id || index}
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border-light)',
                    borderRadius: '12px',
                    padding: '14px',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {getActivityIcon(act.type)}
                      <strong style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {act.author}
                      </strong>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} />
                      {new Date(act.date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                    {act.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Danger Zone: Eliminar Lead */}
          {(currentUser?.role === 'admin' || lead.isSelfGenerated) && (
            <div style={{
              marginTop: '28px',
              paddingTop: '18px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626' }}>
                  Zona de Peligro
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {currentUser?.role === 'admin' 
                    ? 'Elimina permanentemente a este cliente del sistema'
                    : 'Eliminar este prospecto registrado por ti'}
                </div>
              </div>
              <button
                onClick={() => onRequestDelete(lead)}
                className="btn btn-secondary btn-sm"
                style={{
                  color: '#dc2626',
                  borderColor: '#fca5a5',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.78rem',
                  padding: '7px 12px',
                  borderRadius: '10px'
                }}
              >
                <Trash2 size={14} />
                <span>Eliminar Lead</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
