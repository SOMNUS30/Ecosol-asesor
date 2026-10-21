import React, { useState } from 'react';
import { Sun, Shield, User, ArrowRight, Lock } from 'lucide-react';

export default function LoginView({ users, onLoginSuccess, companyInfo }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleManualLogin = (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Por favor ingresa un correo.');
      return;
    }

    const found = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      setError('Usuario no registrado. Usa un acceso rápido abajo.');
      return;
    }

    if (!found.active) {
      setError('Acceso denegado: El acceso de este usuario ha sido revocado por la administración.');
      return;
    }

    onLoginSuccess(found);
  };

  const admins = users.filter(u => u.role === 'admin');
  const advisors = users.filter(u => u.role === 'asesor');

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--slate-50)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px'
    }}>
      <div className="clean-card" style={{
        width: '100%',
        maxWidth: '420px',
        padding: '32px',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        {/* Brand */}
        <div style={{ marginBottom: '24px' }}>
          {companyInfo?.logo ? (
            <div style={{
              height: '48px',
              display: 'flex',
              alignItems: 'center',
              marginBottom: '14px',
              background: 'transparent'
            }}>
              <img
                src={companyInfo.logo}
                alt="Logo"
                style={{
                  maxHeight: '100%',
                  maxWidth: '180px',
                  objectFit: 'contain'
                }}
              />
            </div>
          ) : (
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: 'var(--primary)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '14px'
            }}>
              <Sun size={20} strokeWidth={2.2} />
            </div>
          )}
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
            {companyInfo?.commercialName || 'Iniciar Sesión'}
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {companyInfo?.slogan || 'Accede al CRM de Distribución & Gestión de Lotes'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleManualLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {error && (
            <div style={{
              background: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              padding: '8px 12px',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 500
            }}>
              {error}
            </div>
          )}

          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Correo Electrónico</label>
            <input
              type="email"
              placeholder="admin@ecosol.pe o asesor@ecosol.pe"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Contraseña</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '10px', marginTop: '4px' }}
          >
            <span>Acceder</span>
            <ArrowRight size={15} />
          </button>
        </form>

        {/* Divider */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          margin: '24px 0 16px 0',
          color: 'var(--slate-400)',
          fontSize: '0.72rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.04em'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
          <span>Accesos Rápidos Demo</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
        </div>

        {/* Fast Login Pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {admins.map(admin => (
            <button
              key={admin.id}
              type="button"
              onClick={() => onLoginSuccess(admin)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'var(--slate-50)',
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.borderColor = 'var(--slate-300)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--slate-50)';
                e.currentTarget.style.borderColor = 'var(--border-color)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Shield size={14} color="var(--primary)" />
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                  {admin.name}
                </span>
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Admin →
              </span>
            </button>
          ))}

          {admins.map(admin => (
            <button
              key={admin.id}
              type="button"
              onClick={() => onLoginSuccess(admin)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'var(--slate-50)',
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.borderColor = 'var(--slate-300)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--slate-50)';
                e.currentTarget.style.borderColor = 'var(--border-color)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  background: admin.avatarColor || 'var(--primary)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.72rem',
                  fontWeight: 700
                }}>
                  {admin.photo ? (
                    <img src={admin.photo} alt={admin.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    admin.name.charAt(0)
                  )}
                </div>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                  {admin.name}
                </span>
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Admin →
              </span>
            </button>
          ))}

          {advisors.map(adv => (
            <button
              key={adv.id}
              type="button"
              onClick={() => {
                if (!adv.active) {
                  setError(`Acceso denegado: El acceso del asesor "${adv.name}" ha sido revocado por la administración.`);
                  return;
                }
                onLoginSuccess(adv);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '8px',
                border: `1px solid ${adv.active ? 'var(--border-color)' : '#fca5a5'}`,
                background: adv.active ? 'var(--slate-50)' : '#fef2f2',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                opacity: adv.active ? 1 : 0.7
              }}
              onMouseEnter={(e) => {
                if (adv.active) {
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.borderColor = 'var(--slate-300)';
                }
              }}
              onMouseLeave={(e) => {
                if (adv.active) {
                  e.currentTarget.style.background = 'var(--slate-50)';
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  background: adv.avatarColor || '#0284c7',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.72rem',
                  fontWeight: 700
                }}>
                  {adv.photo ? (
                    <img src={adv.photo} alt={adv.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    adv.name.charAt(0)
                  )}
                </div>
                <div>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                    {adv.name}
                  </span>
                  {!adv.active && (
                    <span style={{ fontSize: '0.68rem', color: '#dc2626', marginLeft: '6px', fontWeight: 600 }}>
                      (Acceso Revocado)
                    </span>
                  )}
                </div>
              </div>
              <span style={{ fontSize: '0.7rem', color: adv.active ? 'var(--text-muted)' : '#dc2626', fontWeight: 600 }}>
                {adv.active ? 'Asesor →' : 'Bloqueado'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
