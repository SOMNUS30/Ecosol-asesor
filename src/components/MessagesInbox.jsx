import React, { useState } from 'react';
import { 
  Bell, 
  MessageSquare, 
  CheckCheck, 
  Clock, 
  MessageCircle, 
  Eye, 
  Trash2, 
  CheckCircle2,
  User
} from 'lucide-react';
import { formatWhatsAppDisplay, getWhatsAppUrl } from '../services/storage';

function MessagesInbox({ 
  messages, 
  users = [],
  leads = [],
  onMarkAsRead, 
  onMarkAllAsRead, 
  onDeleteMessage, 
  onSelectLeadById, 
  currentUser 
}) {
  const isAdmin = currentUser?.role === 'admin';
  const [filter, setFilter] = useState(isAdmin ? 'mine' : 'all'); // 'mine' | 'unread' | 'all'

  const isAdvisorLeadAlert = (msg) =>
    (isAdmin && msg.advisorId === currentUser?.id) ||
    /El asesor .+ (agregó|registró)/i.test(msg.text || '');

  const myAdminMessages = isAdmin
    ? messages.filter(isAdvisorLeadAlert)
    : messages.filter(m => m.advisorId === currentUser?.id);

  const userMessages = isAdmin ? messages : myAdminMessages;
  const unreadCount = myAdminMessages.filter(m => !m.read).length;

  const filteredMessages = (() => {
    if (filter === 'mine') return myAdminMessages;
    if (filter === 'unread') return myAdminMessages.filter(m => !m.read);
    return userMessages;
  })();

  // Formatea el texto según quién lo lee (para que al Admin nunca le diga "Has registrado" ni "Se te asignó")
  const formatMessageText = (msg, advisorName) => {
    const raw = msg.text || '';
    const isOwnMessage = msg.advisorId === currentUser?.id;

    if (isAdmin && !isOwnMessage) {
      if (raw.startsWith('¡Has registrado un nuevo prospecto propio!')) {
        return raw.replace(
          /^¡Has registrado un nuevo prospecto propio!\s*/i,
          `El asesor ${advisorName} registró un nuevo prospecto propio: `
        );
      }
      if (raw.startsWith('¡Nuevo número para gestionar! Se te asignó a ')) {
        return raw.replace(
          /^¡Nuevo número para gestionar! Se te asignó a\s*/i,
          `Se asignó a ${advisorName} el prospecto `
        );
      }
      if (raw.startsWith('¡Reasignación de lead! Se te ha reasignado a ')) {
        return raw.replace(
          /^¡Reasignación de lead! Se te ha reasignado a\s*/i,
          `Reasignación: se asignó a ${advisorName} el prospecto `
        );
      }
    }
    return raw;
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Top Banner / Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div className="squircle squircle-md squircle-amber">
            <Bell size={22} strokeWidth={2.4} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
              Bandeja de Mensajes de Asignación
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500, margin: '2px 0 0 0' }}>
              Notificaciones inmediatas de números y prospectos asignados para contactar
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Unread Filter Pill Selector */}
          <div style={{ 
            display: 'flex', 
            background: '#ffffff', 
            border: '1px solid var(--border-color)', 
            borderRadius: '16px', 
            padding: '4px',
            boxShadow: 'var(--shadow-xs)' 
          }}>
            {isAdmin && (
              <button
                onClick={() => setFilter('mine')}
                className="btn btn-sm"
                style={{
                  borderRadius: '12px',
                  background: filter === 'mine' ? '#1d4ed8' : 'transparent',
                  color: filter === 'mine' ? '#ffffff' : 'var(--slate-500)',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  padding: '6px 14px'
                }}
              >
                Leads de Asesores ({myAdminMessages.length})
              </button>
            )}
            <button
              onClick={() => setFilter('unread')}
              className="btn btn-sm"
              style={{
                borderRadius: '12px',
                background: filter === 'unread' ? '#0f172a' : 'transparent',
                color: filter === 'unread' ? '#ffffff' : 'var(--slate-500)',
                fontWeight: 700,
                fontSize: '0.8rem',
                padding: '6px 14px'
              }}
            >
              Sin leer ({unreadCount})
            </button>
            <button
              onClick={() => setFilter('all')}
              className="btn btn-sm"
              style={{
                borderRadius: '12px',
                background: filter === 'all' ? '#f1f5f9' : 'transparent',
                boxShadow: filter === 'all' ? '0 1px 3px rgba(15, 23, 42, 0.06)' : 'none',
                color: filter === 'all' ? 'var(--text-main)' : 'var(--slate-500)',
                fontWeight: 700,
                fontSize: '0.8rem',
                padding: '6px 14px'
              }}
            >
              {isAdmin ? `Historial (${userMessages.length})` : `Todos (${userMessages.length})`}
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={() => onMarkAllAsRead(currentUser.id)}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.8rem', borderRadius: '14px', padding: '8px 14px' }}
            >
              <CheckCheck size={15} />
              <span>Marcar todas leídas</span>
            </button>
          )}
        </div>
      </div>

      {/* Messages List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredMessages.length === 0 ? (
          <div className="clean-card" style={{ padding: '64px 20px', textAlign: 'center' }}>
            <div className="squircle squircle-lg squircle-emerald" style={{ margin: '0 auto 16px auto' }}>
              <CheckCircle2 size={26} strokeWidth={2.4} />
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
              No tienes mensajes pendientes
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 500, margin: 0 }}>
              Cuando se registre o reasigne un nuevo número de WhatsApp, aparecerá aquí de inmediato.
            </p>
          </div>
        ) : (
          filteredMessages.map(msg => {
            const isUsername = msg.phone && (msg.phone.startsWith('@') || /[a-zA-Z]/.test(msg.phone));
            const contactDisplay = formatWhatsAppDisplay(msg.phone);
            const greetingName = msg.leadName && msg.leadName !== 'SIN NOMBRE' ? `Hola ${msg.leadName}` : 'Hola';
            const wspUrl = getWhatsAppUrl(msg.phone, `${greetingName}, te saluda ${currentUser.name} de Ecosol.`);
            const advisorObj = users.find(u => u.id === msg.advisorId);
            const linkedLead = leads.find(l => l.id === msg.leadId);
            const isFromAdvisor = isAdvisorLeadAlert(msg);
            const parsedAdvisorFromText = (msg.text || '').match(/El asesor\s+(.+?)\s+(?:agregó|registró)/i)?.[1];
            const advisorName = isFromAdvisor
              ? (linkedLead?.advisorName || parsedAdvisorFromText || 'Asesor')
              : (advisorObj?.name || linkedLead?.advisorName || 'Asesor');
            const displayText = formatMessageText(msg, advisorName);

            return (
              <div
                key={msg.id}
                className="clean-card"
                style={{
                  padding: '18px 22px',
                  borderRadius: '20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  background: msg.read ? '#ffffff' : '#f8fafc',
                  borderLeft: msg.read ? '1px solid var(--border-color)' : '4px solid var(--primary)'
                }}
              >
                {/* Left content */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0 }}>
                  <div className={`squircle squircle-md ${msg.read ? 'squircle-slate' : 'squircle-emerald'}`} style={{ marginTop: '2px' }}>
                    <MessageSquare size={18} strokeWidth={2.2} />
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {msg.leadName}
                      </span>
                      <span style={{
                        fontSize: '0.78rem',
                        color: isUsername ? '#047857' : 'var(--slate-600)',
                        fontFamily: 'monospace',
                        fontWeight: 700
                      }}>
                        {contactDisplay}
                      </span>
                      {isAdmin && isFromAdvisor && (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: '#1d4ed8',
                          color: '#ffffff',
                          padding: '2px 9px',
                          borderRadius: '9999px',
                          fontSize: '0.68rem',
                          fontWeight: 800
                        }}>
                          Lead Propio
                        </span>
                      )}
                      {isAdmin && (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: '#1e293b',
                          color: '#ffffff',
                          padding: '2px 9px',
                          borderRadius: '9999px',
                          fontSize: '0.7rem',
                          fontWeight: 700
                        }}>
                          <User size={11} />
                          <span>Asesor: {advisorName}</span>
                        </span>
                      )}
                      {msg.origin && (
                        <span className="badge badge-admin" style={{ padding: '2px 8px', fontSize: '0.7rem' }}>
                          {msg.origin}
                        </span>
                      )}
                      {!msg.read && (
                        <span className="badge badge-nuevo">
                          <span className="badge-dot"></span>
                          Nuevo para gestionar
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: '0.85rem', color: 'var(--slate-700)', fontWeight: 500, margin: '4px 0 8px 0', lineHeight: 1.45 }}>
                      {displayText}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.74rem', color: 'var(--slate-400)', fontWeight: 600 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Clock size={12} />
                        {new Date(msg.date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Action buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <a
                    href={wspUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-wsp btn-sm"
                    style={{ textDecoration: 'none', padding: '7px 12px', borderRadius: '12px' }}
                    onClick={() => onMarkAsRead(msg.id)}
                    title="Abrir WhatsApp directo"
                  >
                    <MessageCircle size={15} />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    onClick={() => {
                      onMarkAsRead(msg.id);
                      onSelectLeadById(msg.leadId);
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '7px 12px', borderRadius: '12px' }}
                    title="Ver ficha del lead y gestionar"
                  >
                    <Eye size={15} />
                    <span>Gestionar</span>
                  </button>

                  <button
                    onClick={() => onDeleteMessage(msg.id)}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '7px 10px', borderRadius: '12px', color: 'var(--slate-400)' }}
                    title="Descartar mensaje"
                  >
                    <Trash2 size={14} />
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

export default React.memo(MessagesInbox);
