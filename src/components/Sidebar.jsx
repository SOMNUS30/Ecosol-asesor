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
  Building2,
  Handshake,
  Calculator,
  Map as MapIcon,
  BadgeDollarSign,
  X
} from 'lucide-react';

function Sidebar({ 
  currentUser, 
  currentTab, 
  setCurrentTab, 
  leads, 
  users, 
  messages,
  companyInfo,
  isCollapsed: isCollapsedProp,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  onLogout, 
  onSwitchUser, 
  onResetData,
  isCloudConnected = false
}) {
  const isCollapsed = isCollapsedProp && !isMobileOpen;
  const isAdmin = currentUser?.role === 'admin';

  // Badges
  const nuevosCount = isAdmin 
    ? leads.filter(l => l.status === 'nuevo').length
    : leads.filter(l => l.advisorId === currentUser?.id && l.status === 'nuevo').length;

  const userMessages = isAdmin 
    ? messages.filter(m => m.advisorId === currentUser?.id || /El asesor .+ (agregó|registró)/i.test(m.text || ''))
    : messages.filter(m => m.advisorId === currentUser?.id);
  const unreadMessagesCount = userMessages.filter(m => !m.read).length;

  const salesCount = isAdmin
    ? leads.filter(l => l.status === 'cerrado' || l.status === 'separado').length
    : leads.filter(l => l.advisorId === currentUser?.id && (l.status === 'cerrado' || l.status === 'separado')).length;

  const closedSalesCount = isAdmin
    ? leads.filter(l => l.status === 'cerrado').length
    : 0;

  return (
    <>
      {isMobileOpen && (
        <div
          className="crm-sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`crm-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
      {/* Brand & Collapse Header (70px height matches crm-topbar) */}
      {!isCollapsed ? (
        <div style={{
          height: '70px',
          padding: '0 16px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          boxSizing: 'border-box',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              padding: '3px'
            }}>
              <img
                src={companyInfo?.logo || '/ecosol-logo.png'}
                alt="Logo"
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ 
                  fontSize: '0.94rem', 
                  fontWeight: 800, 
                  color: 'var(--text-main)', 
                  letterSpacing: '-0.02em',
                  whiteSpace: 'nowrap'
                }}>
                  {companyInfo?.commercialName || 'ECOSOL'}
                </span>
                <span style={{
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  background: '#ecfdf5',
                  color: '#065f46',
                  border: '1px solid #a7f3d0',
                  padding: '1px 6px',
                  borderRadius: '9999px',
                  flexShrink: 0
                }}>
                  CRM
                </span>
              </div>
              <p style={{ 
                fontSize: '0.71rem', 
                color: 'var(--text-muted)', 
                fontWeight: 500,
                margin: 0,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {companyInfo?.slogan || 'Inmobiliaria • Lotes'}
              </p>
            </div>
          </div>

          <button
            onClick={onToggleCollapse}
            title="Contraer barra lateral"
            className="btn btn-secondary btn-sm crm-sidebar-desktop-collapse"
            style={{ 
              width: '32px', 
              height: '32px', 
              padding: 0, 
              borderRadius: '10px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              flexShrink: 0, 
              color: 'var(--slate-500)' 
            }}
          >
            <PanelLeftClose size={16} />
          </button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              title="Cerrar menú"
              aria-label="Cerrar menú"
              className="btn btn-secondary btn-sm crm-sidebar-mobile-close"
              style={{
                width: '32px',
                height: '32px',
                padding: 0,
                borderRadius: '10px',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: 'var(--slate-600)'
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
      ) : (
        <div style={{
          height: '70px',
          padding: '0',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          flexShrink: 0
        }}>
          <button
            onClick={onToggleCollapse}
            title="Expandir barra lateral"
            className="crm-collapsed-toggle-btn"
          >
            <img
              src={companyInfo?.logo || '/ecosol-logo.png'}
              alt="Logo"
              style={{ width: '28px', height: '28px', objectFit: 'contain' }}
            />
          </button>
        </div>
      )}

      {/* Navigation Menu */}
      <div style={{
        flex: 1,
        padding: isCollapsed ? '16px 0' : '16px 12px',
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: isCollapsed ? '8px' : '18px'
      }}>
        {/* Section: Principal */}
        <div>
          {!isCollapsed ? (
            <div style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              color: '#94a3b8',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '0 12px',
              marginBottom: '6px'
            }}>
              Principal
            </div>
          ) : null}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {/* 1. Resumen General */}
            {!isCollapsed ? (
              <button
                onClick={() => setCurrentTab('dashboard')}
                className={`crm-nav-item nav-dashboard ${currentTab === 'dashboard' ? 'active' : ''}`}
                title="Resumen General"
              >
                <div className="crm-nav-icon-box">
                  <LayoutDashboard size={17} strokeWidth={2.2} />
                </div>
                <span className="crm-nav-label">Resumen General</span>
              </button>
            ) : (
              <button
                onClick={() => setCurrentTab('dashboard')}
                className={`crm-nav-item-collapsed nav-dashboard ${currentTab === 'dashboard' ? 'active' : ''}`}
                title="Resumen General"
              >
                <LayoutDashboard size={19} strokeWidth={2.2} />
              </button>
            )}

            {/* 2. Bandeja de Mensajes */}
            {!isCollapsed ? (
              <button
                onClick={() => setCurrentTab('messages')}
                className={`crm-nav-item nav-messages ${currentTab === 'messages' ? 'active' : ''}`}
                title={`Bandeja de Mensajes ${unreadMessagesCount > 0 ? `(${unreadMessagesCount} sin leer)` : ''}`}
              >
                <div className="crm-nav-icon-box">
                  <Bell size={17} strokeWidth={2.2} />
                </div>
                <span className="crm-nav-label">Bandeja de Mensajes</span>
                {unreadMessagesCount > 0 && (
                  <span className="crm-nav-pill-badge" style={{
                    background: '#f43f5e',
                    color: '#ffffff',
                    boxShadow: '0 2px 6px rgba(244, 63, 94, 0.35)'
                  }}>
                    {unreadMessagesCount}
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={() => setCurrentTab('messages')}
                className={`crm-nav-item-collapsed nav-messages ${currentTab === 'messages' ? 'active' : ''}`}
                title={`Bandeja de Mensajes ${unreadMessagesCount > 0 ? `(${unreadMessagesCount} sin leer)` : ''}`}
              >
                <Bell size={19} strokeWidth={2.2} />
                {unreadMessagesCount > 0 && <span className="crm-nav-pip" />}
              </button>
            )}

            {/* 3. Bandeja de Leads */}
            {!isCollapsed ? (
              <button
                onClick={() => setCurrentTab('leads')}
                className={`crm-nav-item nav-leads ${currentTab === 'leads' ? 'active' : ''}`}
                title={`Bandeja de Leads ${nuevosCount > 0 ? `(${nuevosCount} nuevos)` : ''}`}
              >
                <div className="crm-nav-icon-box">
                  <Inbox size={17} strokeWidth={2.2} />
                </div>
                <span className="crm-nav-label">{isAdmin ? 'Bandeja de Leads' : 'Mis Leads'}</span>
                {nuevosCount > 0 && (
                  <span className="crm-nav-pill-badge" style={{
                    background: 'var(--primary)',
                    color: '#ffffff',
                    boxShadow: '0 2px 6px rgba(15, 118, 110, 0.3)'
                  }}>
                    {nuevosCount}
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={() => setCurrentTab('leads')}
                className={`crm-nav-item-collapsed nav-leads ${currentTab === 'leads' ? 'active' : ''}`}
                title={`${isAdmin ? 'Bandeja de Leads' : 'Mis Leads'} ${nuevosCount > 0 ? `(${nuevosCount} nuevos)` : ''}`}
              >
                <Inbox size={19} strokeWidth={2.2} />
                {nuevosCount > 0 && <span className="crm-nav-pip" />}
              </button>
            )}

            {/* 4. Pipeline Comercial */}
            {!isCollapsed ? (
              <button
                onClick={() => setCurrentTab('kanban')}
                className={`crm-nav-item nav-kanban ${currentTab === 'kanban' ? 'active' : ''}`}
                title="Pipeline Comercial"
              >
                <div className="crm-nav-icon-box">
                  <Kanban size={17} strokeWidth={2.2} />
                </div>
                <span className="crm-nav-label">Pipeline Comercial</span>
              </button>
            ) : (
              <button
                onClick={() => setCurrentTab('kanban')}
                className={`crm-nav-item-collapsed nav-kanban ${currentTab === 'kanban' ? 'active' : ''}`}
                title="Pipeline Comercial"
              >
                <Kanban size={19} strokeWidth={2.2} />
              </button>
            )}

            {/* 5. Mis Ventas / Ventas y Separaciones */}
            {!isCollapsed ? (
              <button
                onClick={() => setCurrentTab('sales')}
                className={`crm-nav-item nav-sales ${currentTab === 'sales' ? 'active' : ''}`}
                title={isAdmin ? "Ventas y Separaciones" : "Mis Ventas"}
              >
                <div className="crm-nav-icon-box">
                  <Handshake size={17} strokeWidth={2.2} />
                </div>
                <span className="crm-nav-label">{isAdmin ? 'Ventas y Separaciones' : 'Mis Ventas'}</span>
                {salesCount > 0 && (
                  <span className="crm-nav-pill-badge" style={{
                    background: '#7e22ce',
                    color: '#ffffff',
                    boxShadow: '0 2px 6px rgba(126, 34, 206, 0.3)'
                  }}>
                    {salesCount}
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={() => setCurrentTab('sales')}
                className={`crm-nav-item-collapsed nav-sales ${currentTab === 'sales' ? 'active' : ''}`}
                title={isAdmin ? "Ventas y Separaciones" : "Mis Ventas"}
              >
                <Handshake size={19} strokeWidth={2.2} />
                {salesCount > 0 && <span className="crm-nav-pip" style={{ background: '#7e22ce' }} />}
              </button>
            )}

            {/* 6. Cotizador de Lotes */}
            {!isCollapsed ? (
              <button
                onClick={() => setCurrentTab('quote')}
                className={`crm-nav-item nav-quote ${currentTab === 'quote' ? 'active' : ''}`}
                title="Cotizador de Lotes"
              >
                <div className="crm-nav-icon-box">
                  <Calculator size={17} strokeWidth={2.2} />
                </div>
                <span className="crm-nav-label">Cotizador</span>
                <span className="crm-nav-pill-badge" style={{
                  background: '#0284c7',
                  color: '#ffffff',
                  boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)'
                }}>
                  Lotes
                </span>
              </button>
            ) : (
              <button
                onClick={() => setCurrentTab('quote')}
                className={`crm-nav-item-collapsed nav-quote ${currentTab === 'quote' ? 'active' : ''}`}
                title="Cotizador de Lotes"
              >
                <Calculator size={19} strokeWidth={2.2} />
                <span className="crm-nav-pip" style={{ background: '#0284c7' }} />
              </button>
            )}

            {/* 7. Planos Interactivos */}
            {!isCollapsed ? (
              <button
                onClick={() => setCurrentTab('plans')}
                className={`crm-nav-item nav-plans ${currentTab === 'plans' ? 'active' : ''}`}
                title="Planos Interactivos"
              >
                <div className="crm-nav-icon-box">
                  <MapIcon size={17} strokeWidth={2.2} />
                </div>
                <span className="crm-nav-label">Planos</span>
                <span className="crm-nav-pill-badge" style={{
                  background: '#0f766e',
                  color: '#ffffff',
                  boxShadow: '0 2px 6px rgba(15, 118, 110, 0.3)'
                }}>
                  Mapa
                </span>
              </button>
            ) : (
              <button
                onClick={() => setCurrentTab('plans')}
                className={`crm-nav-item-collapsed nav-plans ${currentTab === 'plans' ? 'active' : ''}`}
                title="Planos Interactivos"
              >
                <MapIcon size={19} strokeWidth={2.2} />
                <span className="crm-nav-pip" style={{ background: '#0f766e' }} />
              </button>
            )}
          </div>
        </div>

        {/* Section: Administracion */}
        {isAdmin && (
          <div>
            {!isCollapsed ? (
              <div style={{
                fontSize: '0.68rem',
                fontWeight: 800,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding: '0 12px',
                marginBottom: '6px'
              }}>
                Administración
              </div>
            ) : (
              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '6px 14px' }} />
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {/* Comisiones (Solo Administrador) */}
              {!isCollapsed ? (
                <button
                  onClick={() => setCurrentTab('commissions')}
                  className={`crm-nav-item nav-commissions ${currentTab === 'commissions' ? 'active' : ''}`}
                  title="Comisiones y Seguimiento de Contratos"
                >
                  <div className="crm-nav-icon-box">
                    <BadgeDollarSign size={17} strokeWidth={2.2} />
                  </div>
                  <span className="crm-nav-label">Comisiones</span>
                  {closedSalesCount > 0 && (
                    <span className="crm-nav-pill-badge" style={{
                      fontSize: '0.72rem',
                      color: currentTab === 'commissions' ? '#b45309' : '#92400e',
                      background: currentTab === 'commissions' ? '#ffffff' : '#fef3c7'
                    }}>
                      {closedSalesCount}
                    </span>
                  )}
                </button>
              ) : (
                <button
                  onClick={() => setCurrentTab('commissions')}
                  className={`crm-nav-item-collapsed nav-commissions ${currentTab === 'commissions' ? 'active' : ''}`}
                  title={`Comisiones (${closedSalesCount} ventas cerradas)`}
                >
                  <BadgeDollarSign size={19} strokeWidth={2.2} />
                </button>
              )}

              {/* 5. Gestión de Usuarios */}
              {!isCollapsed ? (
                <button
                  onClick={() => setCurrentTab('users')}
                  className={`crm-nav-item nav-users ${currentTab === 'users' ? 'active' : ''}`}
                  title="Gestión de Usuarios y Asesores"
                >
                  <div className="crm-nav-icon-box">
                    <Users size={17} strokeWidth={2.2} />
                  </div>
                  <span className="crm-nav-label">Gestión de Usuarios</span>
                  <span className="crm-nav-pill-badge" style={{
                    fontSize: '0.72rem',
                    color: 'var(--slate-600)',
                    background: 'var(--slate-100)'
                  }}>
                    {users.length}
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => setCurrentTab('users')}
                  className={`crm-nav-item-collapsed nav-users ${currentTab === 'users' ? 'active' : ''}`}
                  title="Gestión de Usuarios y Asesores"
                >
                  <Users size={19} strokeWidth={2.2} />
                </button>
              )}

              {/* 6. Configuración de Empresa */}
              {!isCollapsed ? (
                <button
                  onClick={() => setCurrentTab('settings')}
                  className={`crm-nav-item nav-settings ${currentTab === 'settings' ? 'active' : ''}`}
                  title="Configuración de la Empresa"
                >
                  <div className="crm-nav-icon-box">
                    <Building2 size={17} strokeWidth={2.2} />
                  </div>
                  <span className="crm-nav-label">Configuración Empresa</span>
                </button>
              ) : (
                <button
                  onClick={() => setCurrentTab('settings')}
                  className={`crm-nav-item-collapsed nav-settings ${currentTab === 'settings' ? 'active' : ''}`}
                  title="Configuración de la Empresa"
                >
                  <Building2 size={19} strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Section: Simulator (Solo disponible en modo demo local sin Supabase) */}
        {!isCollapsed && !isCloudConnected && (
          <div>
            <div style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              color: '#94a3b8',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '0 12px',
              marginBottom: '6px'
            }}>
              Simulación de Rol
            </div>

            <div style={{
              background: '#f8fafc',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 12px',
              boxShadow: 'var(--shadow-xs)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Sparkles size={13} color="var(--primary)" />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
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
                  fontSize: '0.78rem',
                  padding: '6px 10px',
                  background: '#ffffff',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  fontWeight: 600,
                  width: '100%'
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
      {!isCollapsed ? (
        <div style={{
          padding: '12px 14px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          background: '#ffffff',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
            <div 
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '12px',
                background: currentUser?.avatarColor || 'var(--primary)',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.85rem',
                overflow: 'hidden',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)'
              }} 
              title={`${currentUser?.name} (${currentUser?.role})`}
            >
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

            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{
                fontSize: '0.84rem',
                fontWeight: 800,
                color: 'var(--text-main)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {currentUser?.name}
              </div>
              <div style={{ 
                fontSize: '0.7rem', 
                color: 'var(--text-muted)', 
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <span style={{ 
                  background: currentUser?.role === 'admin' ? '#0f766e' : '#2563eb',
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%'
                }} />
                {currentUser?.role === 'admin' ? 'Administrador' : 'Asesor'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            <button
              onClick={onResetData}
              title={isCloudConnected ? 'Sincronizar datos desde Supabase' : 'Restablecer datos demo'}
              className="btn btn-secondary btn-sm"
              style={{ width: '30px', height: '30px', padding: 0, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <RotateCcw size={14} />
            </button>
            <button
              onClick={onLogout}
              title="Cerrar sesión"
              className="btn btn-secondary btn-sm"
              style={{ width: '30px', height: '30px', padding: 0, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--slate-500)' }}
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div style={{
          padding: '12px 0',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
          background: '#ffffff',
          flexShrink: 0
        }}>
          <div 
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: currentUser?.avatarColor || 'var(--primary)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.85rem',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
              cursor: 'pointer'
            }} 
            title={`${currentUser?.name} (${currentUser?.role === 'admin' ? 'Administrador' : 'Asesor'})`}
          >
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
          <button
            onClick={onLogout}
            title="Cerrar sesión"
            className="btn btn-secondary btn-sm"
            style={{ 
              width: '34px', 
              height: '34px', 
              padding: 0, 
              borderRadius: '10px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'var(--slate-500)'
            }}
          >
            <LogOut size={15} />
          </button>
        </div>
      )}
      </aside>
    </>
  );
}

export default React.memo(Sidebar);
