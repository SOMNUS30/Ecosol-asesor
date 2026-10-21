import React from 'react';
import { 
  Sun, 
  Users, 
  LayoutDashboard, 
  LogOut, 
  UserCheck, 
  RotateCcw,
  Sparkles,
  PhoneCall
} from 'lucide-react';

export default function Navbar({ 
  currentUser, 
  onLogout, 
  currentTab, 
  setCurrentTab, 
  allUsers, 
  onSwitchUser, 
  onResetData 
}) {
  const isAdmin = currentUser?.role === 'admin';

  return (
    <header style={{
      background: '#ffffff',
      borderBottom: '1px solid var(--border-light)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '0 24px',
        height: '70px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '20px'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 10px rgba(16, 185, 129, 0.3)'
            }}>
              <Sun size={24} strokeWidth={2.5} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                  ECOSOL
                </span>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: '1px solid var(--primary-border)'
                }}>
                  CRM ASESOR
                </span>
              </div>
              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1 }}>
                Distribución y Gestión Comercial
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav style={{ display: 'flex', gap: '6px' }}>
            {isAdmin ? (
              <>
                <button
                  onClick={() => setCurrentTab('leads')}
                  className="btn"
                  style={{
                    padding: '8px 16px',
                    fontSize: '0.88rem',
                    borderRadius: '8px',
                    fontWeight: 600,
                    background: currentTab === 'leads' ? 'var(--primary-light)' : 'transparent',
                    color: currentTab === 'leads' ? 'var(--primary)' : 'var(--text-muted)',
                    border: currentTab === 'leads' ? '1px solid var(--primary-border)' : '1px solid transparent'
                  }}
                >
                  <LayoutDashboard size={17} />
                  Leads & Asignaciones
                </button>
                <button
                  onClick={() => setCurrentTab('users')}
                  className="btn"
                  style={{
                    padding: '8px 16px',
                    fontSize: '0.88rem',
                    borderRadius: '8px',
                    fontWeight: 600,
                    background: currentTab === 'users' ? 'var(--primary-light)' : 'transparent',
                    color: currentTab === 'users' ? 'var(--primary)' : 'var(--text-muted)',
                    border: currentTab === 'users' ? '1px solid var(--primary-border)' : '1px solid transparent'
                  }}
                >
                  <Users size={17} />
                  Gestión de Usuarios
                </button>
              </>
            ) : (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                background: 'var(--bg-subtle)',
                borderRadius: '8px',
                fontSize: '0.85rem',
                color: 'var(--text-muted)',
                fontWeight: 600
              }}>
                <PhoneCall size={16} color="var(--primary)" />
                Bandeja Comercial del Asesor
              </div>
            )}
          </nav>
        </div>

        {/* Right side: User profile & Quick Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {/* Quick role switcher dropdown for testing */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'var(--bg-subtle)',
            padding: '4px 10px',
            borderRadius: '10px',
            border: '1px solid var(--border-light)'
          }}>
            <Sparkles size={15} color="var(--warning)" />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Simular usuario:
            </span>
            <select
              value={currentUser?.id || ''}
              onChange={(e) => {
                const target = allUsers.find(u => u.id === e.target.value);
                if (target) onSwitchUser(target);
              }}
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                background: '#ffffff',
                border: '1px solid var(--border-light)',
                borderRadius: '6px',
                padding: '4px 8px',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              {allUsers.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role === 'admin' ? 'Admin' : 'Asesor'})
                </option>
              ))}
            </select>
          </div>

          {/* Current user badge */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            paddingLeft: '10px',
            borderLeft: '1px solid var(--border-light)'
          }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: currentUser?.avatarColor || 'var(--primary)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.88rem'
            }}>
              {currentUser?.name?.charAt(0) || 'U'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.2 }}>
                {currentUser?.name}
              </span>
              <span className={`badge ${currentUser?.role === 'admin' ? 'badge-admin' : 'badge-asesor'}`} style={{ marginTop: '3px', alignSelf: 'flex-start', padding: '1px 6px', fontSize: '0.68rem' }}>
                <UserCheck size={11} />
                {currentUser?.role === 'admin' ? 'Administrador' : 'Asesor de Ventas'}
              </span>
            </div>
          </div>

          {/* Reset Demo Data */}
          <button
            onClick={onResetData}
            title="Restablecer datos de prueba"
            className="btn btn-secondary"
            style={{ padding: '8px 10px', borderRadius: '8px' }}
          >
            <RotateCcw size={15} />
          </button>

          {/* Logout */}
          <button
            onClick={onLogout}
            title="Cerrar Sesión"
            className="btn btn-secondary"
            style={{ padding: '8px 10px', borderRadius: '8px', color: 'var(--danger)' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
