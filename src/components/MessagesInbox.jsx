import React, { useState } from 'react';
import { 
  Bell, 
  MessageSquare, 
  CheckCheck, 
  Clock, 
  ArrowRight, 
  MessageCircle, 
  Eye, 
  Trash2, 
  Filter,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

export default function MessagesInbox({ 
  messages, 
  onMarkAsRead, 
  onMarkAllAsRead, 
  onDeleteMessage, 
  onSelectLeadById, 
  currentUser 
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  const userMessages = currentUser?.role === 'admin' 
    ? messages 
    : messages.filter(m => m.advisorId === currentUser?.id);

  const unreadCount = userMessages.filter(m => !m.read).length;

  const filteredMessages = userMessages.filter(m => {
    if (filter === 'unread') return !m.read;
    return true;
  });

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Banner / Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            background: 'var(--primary-light)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Bell size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Bandeja de Mensajes de Asignación
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
              Notificaciones de números y prospectos asignados para contactar
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Unread Filter */}
          <div style={{ display: 'flex', background: 'var(--slate-100)', borderRadius: '6px', padding: '2px' }}>
            <button
              onClick={() => setFilter('all')}
              className="btn btn-sm"
              style={{
                borderRadius: '5px',
                background: filter === 'all' ? '#ffffff' : 'transparent',
                boxShadow: filter === 'all' ? 'var(--shadow-xs)' : 'none',
                color: filter === 'all' ? 'var(--text-main)' : 'var(--slate-500)',
                fontWeight: 600,
                fontSize: '0.78rem'
              }}
            >
              Todos ({userMessages.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className="btn btn-sm"
              style={{
                borderRadius: '5px',
                background: filter === 'unread' ? '#ffffff' : 'transparent',
                boxShadow: filter === 'unread' ? 'var(--shadow-xs)' : 'none',
                color: filter === 'unread' ? 'var(--primary)' : 'var(--slate-500)',
                fontWeight: 600,
                fontSize: '0.78rem'
              }}
            >
              Sin leer ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={() => onMarkAllAsRead(currentUser.role === 'admin' ? null : currentUser.id)}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.78rem' }}
            >
              <CheckCheck size={14} />
              <span>Marcar todas leídas</span>
            </button>
          )}
        </div>
      </div>

      {/* Messages List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {filteredMessages.length === 0 ? (
          <div className="clean-card" style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: 'var(--slate-100)',
              color: 'var(--slate-400)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px'
            }}>
              <CheckCircle2 size={22} />
            </div>
            <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
              No tienes mensajes pendientes
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
              Cuando se registre o reasigne un nuevo número de WhatsApp, aparecerá aquí de inmediato.
            </p>
          </div>
        ) : (
          filteredMessages.map(msg => {
            const cleanPhone = msg.phone ? msg.phone.replace(/[^0-9]/g, '') : '';
            const wspUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hola ${msg.leadName}, te saluda ${currentUser.name} de Ecosol.`)}`;

            return (
              <div
                key={msg.id}
                className="clean-card"
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  background: msg.read ? '#ffffff' : 'var(--slate-50)',
                  borderLeft: msg.read ? '1px solid var(--border-color)' : '3px solid var(--primary)',
                  transition: 'border-color 0.15s ease'
                }}
              >
                {/* Left content */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0 }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: msg.read ? 'var(--slate-100)' : 'var(--primary-light)',
                    color: msg.read ? 'var(--slate-500)' : 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px'
                  }}>
                    <MessageSquare size={16} />
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '2px' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {msg.leadName}
                      </span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--slate-600)', fontFamily: 'monospace' }}>
                        +{cleanPhone}
                      </span>
                      {msg.origin && (
                        <span style={{ fontSize: '0.68rem', background: '#ffffff', border: '1px solid var(--border-color)', padding: '1px 6px', borderRadius: '4px' }}>
                          {msg.origin}
                        </span>
                      )}
                      {!msg.read && (
                        <span style={{
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          background: 'var(--primary)',
                          color: '#ffffff',
                          padding: '1px 6px',
                          borderRadius: '999px'
                        }}>
                          Nuevo para gestionar
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: '0.84rem', color: 'var(--slate-700)', margin: '4px 0 6px 0', lineHeight: 1.4 }}>
                      {msg.text}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.72rem', color: 'var(--slate-400)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={11} />
                        {new Date(msg.date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Action buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  <a
                    href={wspUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-wsp btn-sm"
                    style={{ textDecoration: 'none', padding: '5px 10px' }}
                    onClick={() => onMarkAsRead(msg.id)}
                    title="Abrir WhatsApp directo"
                  >
                    <MessageCircle size={14} />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    onClick={() => {
                      onMarkAsRead(msg.id);
                      onSelectLeadById(msg.leadId);
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '5px 10px' }}
                    title="Ver ficha del lead y gestionar"
                  >
                    <Eye size={14} />
                    <span>Gestionar</span>
                  </button>

                  <button
                    onClick={() => onDeleteMessage(msg.id)}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '5px 8px', color: 'var(--slate-400)' }}
                    title="Descartar mensaje"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
