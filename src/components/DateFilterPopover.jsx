import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, X } from 'lucide-react';

/**
 * Convierte cualquier ISO/Date a clave local YYYY-MM-DD (evita desfases UTC-5 en Perú).
 */
export function toLocalDateKey(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Evalúa si una fecha (ISO/Date) cumple con el filtro { month, from, to }.
 */
export function matchesDateFilter(dateInput, filter) {
  if (!filter || (!filter.month && !filter.from && !filter.to)) return true;
  const key = toLocalDateKey(dateInput);
  if (!key) return false;

  if (filter.month) {
    return key.startsWith(filter.month);
  }
  if (filter.from && key < filter.from) return false;
  if (filter.to && key > filter.to) return false;
  return true;
}

const MONTH_NAMES_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
];

export function formatDateFilterLabel(filter, placeholder = 'Fecha') {
  if (!filter) return placeholder;
  if (filter.month) {
    const [y, m] = filter.month.split('-');
    const monthLabel = MONTH_NAMES_ES[Number(m) - 1] || m;
    return `${monthLabel} ${y}`;
  }
  if (filter.from && filter.to) {
    if (filter.from === filter.to) {
      const [y, m, d] = filter.from.split('-');
      return `${d}/${m}/${y}`;
    }
    const [, m1, d1] = filter.from.split('-');
    const [, m2, d2] = filter.to.split('-');
    return `${d1}/${m1} - ${d2}/${m2}`;
  }
  if (filter.from) {
    const [y, m, d] = filter.from.split('-');
    return `Desde ${d}/${m}/${y}`;
  }
  if (filter.to) {
    const [y, m, d] = filter.to.split('-');
    return `Hasta ${d}/${m}/${y}`;
  }
  return placeholder;
}

export default function DateFilterPopover({
  value = { month: '', from: '', to: '' },
  onChange,
  placeholder = 'Filtrar fecha',
  title = 'Filtrar por Fecha',
  align = 'right'
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const popoverRef = useRef(null);

  const isActive = Boolean(value?.month || value?.from || value?.to);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popW = Math.min(288, window.innerWidth - 24);
    const popH = 290;

    let left = align === 'left' ? rect.left : rect.right - popW;
    left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));

    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - 12 && rect.top - popH - 6 > 12) {
      top = rect.top - popH - 6;
    }

    setCoords({ top, left, width: popW });
  }, [align]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onOutside = (e) => {
      const inBtn = buttonRef.current && buttonRef.current.contains(e.target);
      const inPop = popoverRef.current && popoverRef.current.contains(e.target);
      if (!inBtn && !inPop) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  const applyPreset = (preset) => {
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const curMonth = todayKey.slice(0, 7);

    if (preset === 'today') {
      onChange({ month: '', from: todayKey, to: todayKey });
    } else if (preset === 'last7') {
      const prev = new Date(now);
      prev.setDate(prev.getDate() - 6);
      onChange({ month: '', from: toLocalDateKey(prev), to: todayKey });
    } else if (preset === 'thisMonth') {
      onChange({ month: curMonth, from: '', to: '' });
    } else if (preset === 'prevMonth') {
      const prevM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      onChange({ month: toLocalDateKey(prevM).slice(0, 7), from: '', to: '' });
    }
    setOpen(false);
  };

  const handleClear = (e) => {
    if (e) e.stopPropagation();
    onChange({ month: '', from: '', to: '' });
  };

  const popoverNode = open && typeof document !== 'undefined'
    ? createPortal(
        <div
          ref={popoverRef}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width || 288}px`,
            background: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            boxShadow: '0 20px 48px rgba(15, 23, 42, 0.22)',
            padding: '14px',
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} color="#047857" />
              <span>{title}</span>
            </span>
            {isActive && (
              <button
                type="button"
                onClick={handleClear}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#b91c1c',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Accesos rápidos */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            {[
              { id: 'today', label: 'Hoy' },
              { id: 'last7', label: 'Últimos 7 días' },
              { id: 'thisMonth', label: 'Este mes' },
              { id: 'prevMonth', label: 'Mes anterior' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                style={{
                  padding: '6px 8px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  color: '#334155',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Por Mes */}
          <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '4px' }}>
              Filtrar por Mes
            </label>
            <input
              type="month"
              value={value.month || ''}
              onChange={(e) => onChange({ month: e.target.value, from: '', to: '' })}
              className="form-input"
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: '10px',
                fontSize: '0.8rem',
                fontWeight: 700
              }}
            />
          </div>

          {/* Rango Calendario Desde / Hasta */}
          <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '6px' }}>
              O elegir fecha / rango exacto
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <span style={{ display: 'block', fontSize: '0.67rem', color: '#64748b', fontWeight: 600, marginBottom: '2px' }}>Desde</span>
                <input
                  type="date"
                  value={value.from || ''}
                  onChange={(e) => onChange({ month: '', from: e.target.value, to: value.to || '' })}
                  className="form-input"
                  style={{ width: '100%', padding: '5px 7px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: 600 }}
                />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '0.67rem', color: '#64748b', fontWeight: 600, marginBottom: '2px' }}>Hasta</span>
                <input
                  type="date"
                  value={value.to || ''}
                  onChange={(e) => onChange({ month: '', from: value.from || '', to: e.target.value })}
                  className="form-input"
                  style={{ width: '100%', padding: '5px 7px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: 600 }}
                />
              </div>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          if (!open) updatePosition();
          setOpen((v) => !v);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          padding: '7px 12px',
          borderRadius: '14px',
          border: `1px solid ${isActive ? '#0f172a' : 'var(--border-color)'}`,
          background: isActive ? '#0f172a' : '#ffffff',
          color: isActive ? '#ffffff' : 'var(--slate-700)',
          fontSize: '0.8rem',
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'all 0.12s ease'
        }}
        title={title}
      >
        <Calendar size={14} />
        <span>{formatDateFilterLabel(value, placeholder)}</span>
        {isActive ? (
          <span
            onClick={handleClear}
            title="Quitar filtro de fecha"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              marginLeft: '2px'
            }}
          >
            <X size={11} />
          </span>
        ) : (
          <ChevronDown size={13} />
        )}
      </button>

      {popoverNode}
    </div>
  );
}
