import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, AlertTriangle, X } from 'lucide-react';
import { formatWhatsAppDisplay } from '../services/storage';

export default function ConfirmDeleteModal({ 
  isOpen, 
  lead, 
  onClose, 
  onConfirm 
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !lead) return null;

  const handleConfirm = () => {
    onConfirm(lead.id);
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
        style={{ maxWidth: '460px', width: '100%', margin: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div className="squircle squircle-md squircle-rose">
              <AlertTriangle size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em', margin: 0 }}>
                ¿Eliminar este lead?
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500, margin: '2px 0 0 0' }}>
                Esta acción eliminará los datos permanentemente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '12px', width: '32px', height: '32px', padding: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Lead Summary Box */}
          <div style={{
            background: '#f8fafc',
            border: '1px solid var(--border-color)',
            borderRadius: '18px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-main)' }}>
                {lead.clientName}
              </strong>
              <span className={`badge badge-${lead.status}`}>
                {lead.status === 'nuevo' ? 'Nuevo' : lead.status === 'en_gestion' ? 'En Seguimiento' : lead.status === 'separado' ? 'Separado' : lead.status === 'cerrado' ? 'Venta Cerrada' : 'Descartado'}
              </span>
            </div>
            <div style={{
              fontSize: '0.8rem',
              color: (lead.phone && lead.phone.startsWith('@')) ? '#047857' : 'var(--slate-600)',
              fontFamily: 'monospace',
              fontWeight: 700
            }}>
              {formatWhatsAppDisplay(lead.phone)}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--slate-700)' }}>
              <strong>Proyecto:</strong> {lead.interest}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)', fontWeight: 600 }}>
              Asesor: {lead.advisorName || 'Sin Asignar'}
            </div>
          </div>

          <p style={{ fontSize: '0.84rem', color: 'var(--slate-600)', fontWeight: 500, margin: 0, lineHeight: 1.5 }}>
            ¿Estás seguro de que deseas eliminar este prospecto? Se borrará todo su historial de notas, visitas a terreno, registro de separaciones y tareas de seguimiento.
          </p>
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
            type="button"
            onClick={handleConfirm}
            className="btn btn-danger"
            style={{
              padding: '10px 18px',
              borderRadius: '14px',
              fontWeight: 700,
              fontSize: '0.86rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Trash2 size={16} />
            <span>Sí, Eliminar Lead</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
