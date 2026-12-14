import React from 'react';
import { AlertTriangle, Save, X } from 'lucide-react';

export default function UnsavedChangesDialog({
  isOpen,
  documentLabel = 'documento',
  onContinueEditing,
  onDiscardAndClose,
  onSaveAndClose
}) {
  if (!isOpen) return null;

  return (
    <div
      onClick={onContinueEditing}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100050,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '410px',
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.35)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            padding: '15px 18px',
            background: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: '#fef3c7',
                color: '#b45309',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <AlertTriangle size={17} />
            </div>
            <h3 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 800, color: '#0f172a' }}>
              ¿Seguro que no quieres guardar?
            </h3>
          </div>
          <button
            type="button"
            onClick={onContinueEditing}
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#475569',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={14} />
          </button>
        </div>

        <div style={{ padding: '15px 18px', fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
          Realizaste cambios en este <strong>{documentLabel}</strong>. Si sales ahora sin guardar, las modificaciones se descartarán y se mantendrá la versión anterior.
        </div>

        <div
          style={{
            padding: '12px 18px',
            background: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '8px',
            flexWrap: 'wrap'
          }}
        >
          <button
            type="button"
            onClick={onContinueEditing}
            style={{
              height: '34px',
              padding: '0 12px',
              borderRadius: '9px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Seguir editando
          </button>

          <button
            type="button"
            onClick={onDiscardAndClose}
            style={{
              height: '34px',
              padding: '0 13px',
              borderRadius: '9px',
              border: 'none',
              background: '#dc2626',
              color: '#ffffff',
              fontSize: '0.76rem',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            Salir sin guardar
          </button>

          <button
            type="button"
            onClick={onSaveAndClose}
            style={{
              height: '34px',
              padding: '0 14px',
              borderRadius: '9px',
              border: 'none',
              background: '#047857',
              color: '#ffffff',
              fontSize: '0.76rem',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer'
            }}
          >
            <Save size={13} />
            <span>Guardar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
