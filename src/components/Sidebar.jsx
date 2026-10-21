import React from 'react';
import { 
  LayoutDashboard, 
  Inbox, 
  Kanban, 
  Users, 
  LogOut, 
  RotateCcw, 
  Sun, 
  Sparkles,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Building2
} from 'lucide-react';

export default function Sidebar({ 
  currentUser, 
  currentTab, 
  setCurrentTab, 
  leads, 
  users, 
  messages,
  companyInfo,
  isCollapsed,
  onToggleCollapse,
  onLogout, 
  onSwitchUser, 
  onResetData 
}) {
  const isAdmin = currentUser?.role === 'admin';

  // Badges
  const nuevosCount = isAdmin 
    ? leads.filter(l => l.status === 'nuevo').length
    : leads.filter(l => l.advisorId === currentUser?.id && l.status === 'nuevo').length;

  const userMessages = isAdmin 
    ? messages 
    : messages.filter(m => m.advisorId === currentUser?.id);
  const unreadMessagesCount = userMessages.filter(m => !m.read).length;

  return (
    <aside className={`crm-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Brand & Collapse Toggle Header */}
      <div style={{
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: isCollapsed ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: isCollapsed ? 'center' : 'space-between',
        padding: isCollapsed ? '16px 0 12px 0' : '18px 16px',
        gap: isCollapsed ? '10px' : '8px',
        width: '100%'
      }}>
        {isCollapsed ? (
          <>
            {/* Centered Logo in Collapsed Mode */}
            {companyInfo?.logo ? (
              <div
                onClick={onToggleCollapse}
                title="Expandir barra lateral"
                style={{
                  width: '40px',
                  height: '40px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  margin: '0 auto',
                  background: 'transparent'
                }}
              >
                <img
                  src={companyInfo.logo}
                  alt="Logo"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain'
                  }}
                />
              </div>
            ) : (
              <div
                onClick={onToggleCollapse}
                title="Expandir barra lateral"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'var(--primary)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  margin: '0 auto',
                  boxShadow: 'var(--shadow-xs)'
                }}
              >
                <Sun size={20} strokeWidth={2.4} />
              </div>
            )}

            {/* Centered Expand Button */}
            <button
              onClick={onToggleCollapse}
              title="Expandir barra lateral"
              className="btn btn-secondary btn-sm"
              style={{ padding: '6px', borderRadius: '6px', color: 'var(--slate-500)', margin: '0 auto' }}
            >
              <PanelLeftOpen size={16} />
            </button>
          </>
        ) : (
          <>
            {/* Expanded Brand Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
              {companyInfo?.logo ? (
                <div style={{
                  width: '40px',
                  height: '40px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  background: 'transparent'
                }}>
                  <img
                    src={companyInfo.logo}
                    alt="Logo"
                    style={{
                      maxWidth: '100%',
                      maxHeight: '100%',
                      objectFit: 'contain'
                    }}
                  />
                </div>
              ) : (
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  background: 'var(--primary)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Sun size={18} strokeWidth={2.4} />
                </div>
              )}

              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ 
                    fontSize: '0.92rem', 
                    fontWeight: 800, 
                    color: 'var(--text-main)', 
                    letterSpacing: '-0.01em',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {companyInfo?.commercialName || 'ECOSOL'}
                  </span>
                  <span style={{
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    background: 'var(--slate-100)',
                    color: 'var(--slate-600)',
                    padding: '1px 5px',
                    borderRadius: '4px',
                    flexShrink: 0
                  }}>
                    CRM
                  </span>
                </div>
                <p style={{ 
                  fontSize: '0.71rem', 
                  color: 'var(--text-muted)', 
                  margin: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {companyInfo?.slogan || 'Inmobiliaria • Lotes'}
                </p>
              </div>
            </div>

            {/* Collapse Button in Expanded Mode */}
            <button
              onClick={onToggleCollapse}
              title="Contraer a solo iconos"
              className="btn btn-secondary btn-sm"
              style={{ padding: '6px', borderRadius: '6px', color: 'var(--slate-500)', flexShrink: 0 }}
            >
              <PanelLeftClose size={16} />
            </button>
          </>
        )}
      </div>

      {/* Navigation Menu */}
      <div style={{ flex: 1, padding: '16px 10px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Section: Principal */}
        <div>
          <div className="section-label" style={{
            fontSize: '0.66rem',
            fontWeight: 700,
            color: 'var(--text-light)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            padding: '0 10px',
            marginBottom: '6px'
          }}>
            Principal
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {/* Resumen General */}
            <button
              onClick={() => setCurrentTab('dashboard')}
              className={`nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
              title="Resumen General"
            >
              <LayoutDashboard size={18} />
              <span className="nav-text">Resumen General</span>
            </button>

            {/* Bandeja de Mensajes (Requirement 3) */}
            <button
              onClick={() => setCurrentTab('messages')}
              className={`nav-item ${currentTab === 'messages' ? 'active' : ''}`}
              title={`Bandeja de Mensajes ${unreadMessagesCount > 0 ? `(${unreadMessagesCount} sin leer)` : ''}`}
              style={{ justifyContent: 'space-between' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Bell size={18} />
                <span className="nav-text">Bandeja de Mensajes</span>
              </div>
              {unreadMessagesCount > 0 && (
                <span className="badge-pill-counter" style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  background: '#ef4444',
                  color: '#ffffff',
                  padding: '1px 6px',
                  borderRadius: '999px'
                }}>
                  {unreadMessagesCount}
                </span>
              )}
            </button>

            {/* Leads */}
            <button
              onClick={() => setCurrentTab('leads')}
              className={`nav-item ${currentTab === 'leads' ? 'active' : ''}`}
              title={`Bandeja de Leads ${nuevosCount > 0 ? `(${nuevosCount} nuevos)` : ''}`}
              style={{ justifyContent: 'space-between' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Inbox size={18} />
                <span className="nav-text">{isAdmin ? 'Bandeja de Leads' : 'Mis Leads'}</span>
              </div>
              {nuevosCount > 0 && (
                <span className="badge-pill-counter" style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  background: 'var(--primary)',
                  color: '#ffffff',
                  padding: '1px 6px',
                  borderRadius: '999px'
                }}>
                  {nuevosCount}
                </span>
              )}
            </button>

            {/* Pipeline / Kanban */}
            <button
              onClick={() => setCurrentTab('kanban')}
              className={`nav-item ${currentTab === 'kanban' ? 'active' : ''}`}
              title="Pipeline Comercial"
            >
              <Kanban size={18} />
              <span className="nav-text">Pipeline Comercial</span>
            </button>
          </div>
        </div>

        {/* Section: Administracion */}
        {isAdmin && (
          <div>
            <div className="section-label" style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: 'var(--text-light)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              padding: '0 10px',
              marginBottom: '6px'
            }}>
              Administración
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <button
                onClick={() => setCurrentTab('users')}
                className={`nav-item ${currentTab === 'users' ? 'active' : ''}`}
                title="Gestión de Usuarios y Asesores"
                style={{ justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Users size={18} />
                  <span className="nav-text">Gestión de Usuarios</span>
                </div>
                <span className="badge-label" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {users.length}
                </span>
              </button>

              <button
                onClick={() => setCurrentTab('settings')}
                className={`nav-item ${currentTab === 'settings' ? 'active' : ''}`}
                title="Configuración de la Empresa"
              >
                <Building2 size={18} />
                <span className="nav-text">Configuración Empresa</span>
              </button>
            </div>
          </div>
        )}

        {/* Section: Simulator (Hidden when collapsed) */}
        {!isCollapsed && (
          <div>
            <div className="section-label" style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: 'var(--text-light)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              padding: '0 10px',
              marginBottom: '6px'
            }}>
              Simulación de Rol
            </div>

            <div style={{
              background: 'var(--slate-50)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '8px',
              margin: '0 2px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                <Sparkles size={12} color="var(--primary)" />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Ver como:
                </span>
              </div>
              <select
                value={currentUser?.id || ''}
                onChange={(e) => {
                  const target = users.find(u => u.id === e.target.value);
                  if (target) onSwitchUser(target);
                }}
                className="form-select"
                style={{
                  fontSize: '0.76rem',
                  padding: '4px 6px',
                  background: '#ffffff',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px'
                }}
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role === 'admin' ? 'Admin' : 'Asesor'}{!u.active ? ' - Acceso Revocado' : ''})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Footer Profile */}
      <div style={{
        padding: isCollapsed ? '14px 8px' : '14px 16px',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: isCollapsed ? 'center' : 'space-between',
        gap: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: currentUser?.avatarColor || 'var(--primary)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.8rem',
            overflow: 'hidden',
            flexShrink: 0
          }} title={`${currentUser?.name} (${currentUser?.role})`}>
            {currentUser?.photo ? (
              <img
                src={currentUser.photo}
                alt={currentUser.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              currentUser?.name?.charAt(0) || 'U'
            )}
          </div>

          <div className="profile-details" style={{ minWidth: 0 }}>
            <div style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--text-main)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {currentUser?.name}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
              {currentUser?.role === 'admin' ? 'Administrador' : 'Asesor'}
            </div>
          </div>
        </div>

        <div style={{ display: isCollapsed ? 'none' : 'flex', alignItems: 'center', gap: '3px' }}>
          <button
            onClick={onResetData}
            title="Restablecer datos demo"
            className="btn btn-secondary btn-sm"
            style={{ padding: '5px', borderRadius: '6px' }}
          >
            <RotateCcw size={13} />
          </button>
          <button
            onClick={onLogout}
            title="Cerrar sesión"
            className="btn btn-secondary btn-sm"
            style={{ padding: '5px', borderRadius: '6px', color: 'var(--slate-500)' }}
          >
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </aside>
  );
}
