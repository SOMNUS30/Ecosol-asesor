import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquarePlus, UserCheck, Phone, DollarSign, Sparkles, Check, X, User, MapPin } from 'lucide-react';

export default function RegisterLeadModal({ 
  isOpen, 
  onClose, 
  onSave, 
  advisors, 
  leads, 
  currentUser 
}) {
  const isAdmin = currentUser?.role === 'admin';

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [origin, setOrigin] = useState(isAdmin ? 'WhatsApp Empresa' : 'Prospección Propia / Terreno');
  const [interest, setInterest] = useState('');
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
        setOrigin('Prospección Propia / Terreno');
      } else if (isAdmin) {
        setAdvisorId(advisors[0]?.id || '');
        setOrigin('WhatsApp Empresa');
      }
    }
  }, [isOpen, isAdmin, currentUser, advisors]);

  if (!isOpen) return null;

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
    if (!clientName.trim() || !phone.trim()) {
      alert('Por favor ingresa el nombre del cliente y su número de WhatsApp.');
      return;
    }

    onSave({
      clientName: clientName.trim(),
      phone: phone.trim(),
      origin,
      interest: interest.trim() || 'Consulta por Lote de Terreno en Venta',
      estimatedAmount: Number(estimatedAmount) || 0,
      advisorId: isAdmin ? advisorId : currentUser.id,
      isSelfGenerated: !isAdmin
    }, initialNote);

    // Reset Form
    setClientName('');
    setPhone('');
    setInterest('');
    setEstimatedAmount('');
    setInitialNote('');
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
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-asesor'}`}>
                {isAdmin ? 'Recepción Central' : `Generación Propia • ${currentUser?.name}`}
              </span>
            </div>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              {isAdmin ? 'Registrar Nuevo Lead (WhatsApp Empresa)' : 'Añadir Nuevo Lead Propio'}
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
              {isAdmin 
                ? 'Ingresa el número entrante y distribúyelo a un asesor comercial'
                : 'Registra un cliente generado por ti para gestionarlo en tu cartera de lotes'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '50%', width: '28px', height: '28px', padding: 0 }}
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Advisor Banner if self-generating */}
            {!isAdmin && (
              <div style={{
                background: 'var(--primary-light)',
                border: '1px solid #99f6e4',
                borderRadius: '8px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.8rem',
                color: 'var(--primary)'
              }}>
                <User size={16} />
                <span>
                  Este prospecto se registrará directamente en tu cartera asignada a <strong>{currentUser?.name}</strong>.
                </span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Nombre del Cliente / Contacto *</label>
              <input
                type="text"
                required
                placeholder="ej: Lic. Carlos Mendoza o Mariana Torres"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="form-input"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Número WhatsApp *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    placeholder="ej: 987654321 o 51987654321"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '36px' }}
                  />
                  <Phone size={16} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Canal de Origen</label>
                <select
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className="form-select"
                >
                  {isAdmin ? (
                    <>
                      <option value="WhatsApp Empresa">WhatsApp Empresa (Principal)</option>
                      <option value="Facebook Ads Lotes">Facebook Ads Lotes</option>
                      <option value="TikTok Inmobiliario">TikTok Inmobiliario</option>
                      <option value="Página Web Lotes">Página Web Inmobiliaria</option>
                      <option value="Referido / Recomendado">Referido / Recomendación</option>
                    </>
                  ) : (
                    <>
                      <option value="Prospección Propia / Terreno">Prospección Propia / Terreno</option>
                      <option value="Referido Personal">Referido Personal / Amigo</option>
                      <option value="Redes Sociales Propias">Redes Sociales Propias (FB / TikTok / IG)</option>
                      <option value="WhatsApp Directo">WhatsApp Personal Directo</option>
                      <option value="Visita a Caseta de Ventas">Visita Espontánea a Caseta</option>
                      <option value="WhatsApp Empresa">WhatsApp Empresa</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Precio Estimado del Lote (S/.)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number"
                    placeholder="ej: 65000"
                    value={estimatedAmount}
                    onChange={(e) => setEstimatedAmount(e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '36px' }}
                  />
                  <DollarSign size={16} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                </div>
              </div>

              <div className="form-group">
                {isAdmin ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <label className="form-label" style={{ margin: 0 }}>Asignar Asesor *</label>
                      <button
                        type="button"
                        onClick={handleAutoAssign}
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <Sparkles size={12} /> Equilibrar Cargas
                      </button>
                    </div>
                    <select
                      value={advisorId}
                      onChange={(e) => setAdvisorId(e.target.value)}
                      className="form-select"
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
                      height: '38px',
                      background: 'var(--slate-100)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '0 12px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: 'var(--text-main)',
                      gap: '8px'
                    }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></span>
                      <span>{currentUser?.name} (Tú)</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Proyecto Inmobiliario / Lote de Interés</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="ej: Condominio Campestre Sol de Cieneguilla - Lote 300m² (Mz. B Lote 05)"
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '34px' }}
                />
                <MapPin size={15} color="var(--text-light)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Detalles / Nota Inicial de la Prospección</label>
              <textarea
                rows={3}
                placeholder="ej: Se contactó interesado en lote campestre para casa de campo. Solicita información de inicial mínima y facilidades de pago..."
                value={initialNote}
                onChange={(e) => setInitialNote(e.target.value)}
                className="form-textarea"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
            >
              <Check size={18} />
              {isAdmin ? 'Registrar y Asignar Lead' : 'Añadir Lead a Mi Cartera'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
