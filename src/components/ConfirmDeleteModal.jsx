import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, AlertTriangle, X } from 'lucide-react';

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
        style={{ maxWidth: '440px', width: '100%', margin: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header" style={{ paddingBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: '#fef2f2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <AlertTriangle size={18} strokeWidth={2.4} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                ¿Eliminar este lead?
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                Esta acción eliminará los datos permanentemente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '50%', width: '28px', height: '28px', padding: 0 }}
          >
            <X size={14} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Lead Summary Box */}
          <div style={{
            background: 'var(--slate-50)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                {lead.clientName}
              </strong>
              <span className={`badge badge-${lead.status}`}>
                {lead.status === 'nuevo' ? 'Nuevo' : lead.status === 'en_gestion' ? 'En Seguimiento' : lead.status === 'separado' ? 'Separado' : lead.status === 'cerrado' ? 'Venta Cerrada' : 'Descartado'}
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--slate-600)', fontFamily: 'monospace' }}>
              +{lead.phone.replace(/[^0-9]/g, '')}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--slate-700)', marginTop: '2px' }}>
              <strong>Proyecto:</strong> {lead.interest}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--slate-500)' }}>
              Asesor: {lead.advisorName || 'Sin Asignar'}
            </div>
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--slate-600)', margin: 0, lineHeight: 1.45 }}>
            ¿Estás seguro de que deseas eliminar este prospecto? Se borrará todo su historial de notas, visitas a terreno, registro de señas y tareas de seguimiento.
          </p>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            style={{
              background: '#dc2626',
              color: '#ffffff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: 'var(--radius-sm)',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            <Trash2 size={15} />
            <span>Sí, Eliminar Lead</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
