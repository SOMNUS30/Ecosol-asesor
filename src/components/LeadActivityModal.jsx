import React, { useState, useEffect } from 'react';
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
  DollarSign,
  MapPin
} from 'lucide-react';

export default function LeadActivityModal({ isOpen, onClose, lead, onSaveActivity, currentUser }) {
  const [activityType, setActivityType] = useState('llamada');
  const [comment, setComment] = useState('');
  const [newStatus, setNewStatus] = useState(lead?.status || 'en_gestion');
  const [depositAmount, setDepositAmount] = useState(lead?.depositAmount || '');
  const [finalAmount, setFinalAmount] = useState(lead?.estimatedAmount || '');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !lead) return null;

  const handleTypeChange = (type) => {
    setActivityType(type);
    if (type === 'separacion') {
      setNewStatus('separado');
    } else if (type === 'cierre') {
      setNewStatus('cerrado');
    } else if (type === 'descartar') {
      setNewStatus('descartado');
    } else if (type === 'visita') {
      if (newStatus === 'descartado' || newStatus === 'nuevo') {
        setNewStatus('en_gestion');
      }
    } else if (newStatus === 'nuevo') {
      setNewStatus('en_gestion');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      alert('Por favor escribe un resumen o nota de la gestión realizada.');
      return;
    }

    if (newStatus === 'cerrado' || activityType === 'cierre') {
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    onSaveActivity(lead.id, {
      type: activityType,
      author: currentUser.name,
      text: comment.trim(),
      newStatus,
      depositAmount: newStatus === 'separado' ? depositAmount : lead.depositAmount,
      finalAmount: newStatus === 'cerrado' ? finalAmount : lead.estimatedAmount
    });

    onClose();
  };

  const buttonsConfig = [
    {
      id: 'llamada',
      label: 'Llamada',
      icon: PhoneCall,
      color: 'var(--primary)',
      bg: 'var(--primary-light)',
      border: 'var(--primary)'
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: MessageCircle,
      color: '#15803d',
      bg: '#f0fdf4',
      border: '#16a34a'
    },
    {
      id: 'visita',
      label: 'Visita a Campo',
      icon: MapPin,
      color: '#b45309',
      bg: '#fffbeb',
      border: '#d97706'
    },
    {
      id: 'separacion',
      label: 'Separó Lote',
      icon: Bookmark,
      color: '#7e22ce',
      bg: '#faf5ff',
      border: '#9333ea'
    },
    {
      id: 'cierre',
      label: '¡Lote Vendido!',
      icon: Award,
      color: '#047857',
      bg: '#ecfdf5',
      border: '#059669'
    },
    {
      id: 'descartar',
      label: 'Descartar',
      icon: XCircle,
      color: '#dc2626',
      bg: '#fef2f2',
      border: '#dc2626'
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
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <span className="badge badge-asesor" style={{ fontSize: '0.72rem' }}>
                Gestión Comercial
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Cliente: <strong>{lead.clientName}</strong>
              </span>
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Registrar Acción o Cambio de Estado
            </h2>
          </div>
          <button
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '50%', width: '32px', height: '32px', padding: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Quick Action Type Selector */}
            <div className="form-group">
              <label className="form-label">Tipo de Interacción Realizada</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {buttonsConfig.map((btn) => {
                  const Icon = btn.icon;
                  const isActive = activityType === btn.id;

                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => handleTypeChange(btn.id)}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '10px',
                        border: isActive ? `2px solid ${btn.border}` : '1px solid var(--border-color)',
                        background: isActive ? btn.bg : '#ffffff',
                        color: isActive ? btn.color : 'var(--slate-600)',
                        fontWeight: isActive ? 700 : 500,
                        fontSize: '0.82rem',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '5px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: isActive ? '0 2px 8px rgba(0, 0, 0, 0.08)' : 'none'
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) e.currentTarget.style.background = 'var(--slate-50)';
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) e.currentTarget.style.background = '#ffffff';
                      }}
                    >
                      <Icon size={18} />
                      <span>{btn.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status change selector */}
            <div className="form-group">
              <label className="form-label">Actualizar Estado del Lead</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="form-select"
                style={{ fontWeight: 600 }}
              >
                <option value="nuevo">🟡 Nuevo / Por Contactar</option>
                <option value="en_gestion">🔵 En Gestión / Contactado</option>
                <option value="separado">🟣 Separado (Adelanto de Reserva)</option>
                <option value="cerrado">🟢 Venta Cerrada (Completada)</option>
                <option value="descartado">⚪ Descartado / No Interesado</option>
              </select>
            </div>

            {/* Conditional fields for Separation */}
            {newStatus === 'separado' && (
              <div className="form-group" style={{ background: '#fdf4ff', padding: '12px', borderRadius: '10px', border: '1px solid #f5d0fe' }}>
                <label className="form-label" style={{ color: '#c026d3' }}>
                  Monto de Seña / Separación (S/.) *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number"
                    required
                    placeholder="ej: 1500"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '36px' }}
                  />
                  <DollarSign size={16} color="#c026d3" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                </div>
              </div>
            )}

            {/* Conditional fields for Closed Sale */}
            {newStatus === 'cerrado' && (
              <div className="form-group" style={{ background: '#ecfdf5', padding: '12px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                <label className="form-label" style={{ color: '#059669' }}>
                  Monto Total de Venta Cerrada (S/.) *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number"
                    required
                    placeholder="ej: 16500"
                    value={finalAmount}
                    onChange={(e) => setFinalAmount(e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '36px' }}
                  />
                  <DollarSign size={16} color="#059669" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                </div>
              </div>
            )}

            {/* Detailed notes */}
            <div className="form-group">
              <label className="form-label">Detalle o Bitácora de la Gestión *</label>
              <textarea
                rows={3}
                required
                placeholder="ej: Conversé con el cliente sobre los lotes de 120m², agendamos visita al terreno para este sábado..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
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
              Guardar Gestión
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
