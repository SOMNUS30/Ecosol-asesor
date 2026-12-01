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
      backgroundColor: 'var(--bg-app)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px'
    }}>
      <div className="clean-card" style={{
        width: '100%',
        maxWidth: '440px',
        padding: '36px',
        borderRadius: '28px',
        boxShadow: 'var(--shadow-modal)',
        animation: 'fadeIn 0.22s ease-out'
      }}>
        {/* Brand */}
        <div style={{ marginBottom: '28px', textAlign: 'center' }}>
          {companyInfo?.logo ? (
            <div style={{
              height: '56px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <img
                src={companyInfo.logo}
                alt="Logo"
                style={{
                  maxHeight: '100%',
                  maxWidth: '190px',
                  objectFit: 'contain'
                }}
              />
            </div>
          ) : (
            <div 
              className="squircle squircle-lg squircle-emerald"
              style={{
                margin: '0 auto 16px auto',
                boxShadow: '0 4px 12px rgba(15, 118, 110, 0.15)'
              }}
            >
              <Sun size={26} strokeWidth={2.4} />
            </div>
          )}
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
            {companyInfo?.commercialName || 'ECOSOL CRM'}
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '4px' }}>
            {companyInfo?.slogan || 'Accede al CRM de Distribución y Gestión de Lotes'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleManualLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div style={{
              background: '#fff1f2',
              color: '#be123c',
              border: '1px solid #fecdd3',
              padding: '10px 14px',
              borderRadius: '14px',
              fontSize: '0.82rem',
              fontWeight: 600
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
              style={{ borderRadius: '14px' }}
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
              style={{ borderRadius: '14px' }}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', borderRadius: '14px', marginTop: '6px', fontSize: '0.9rem' }}
          >
            <span>Acceder</span>
            <ArrowRight size={16} strokeWidth={2.4} />
          </button>
        </form>

        {/* Divider */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          margin: '28px 0 18px 0',
          color: 'var(--slate-400)',
          fontSize: '0.72rem',
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.06em'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
          <span>Accesos Rápidos Demo</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
        </div>

        {/* Fast Login Pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {admins.map(admin => (
            <button
              key={admin.id}
              type="button"
              onClick={() => onLoginSuccess(admin)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: '16px',
                border: '1px solid var(--border-color)',
                background: '#ffffff',
                textAlign: 'left',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: 'var(--shadow-xs)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f8fafc';
                e.currentTarget.style.borderColor = 'var(--border-hover)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.borderColor = 'var(--border-color)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div 
                  className="squircle"
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: admin.avatarColor || 'var(--primary)',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.75rem'
                  }}
                >
                  {admin.photo ? (
                    <img src={admin.photo} alt={admin.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    admin.name.charAt(0)
                  )}
                </div>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {admin.name}
                </span>
              </div>
              <span className="badge badge-admin">
                <span className="badge-dot"></span>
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
                padding: '10px 14px',
                borderRadius: '16px',
                border: `1px solid ${adv.active ? 'var(--border-color)' : '#fecdd3'}`,
                background: adv.active ? '#ffffff' : '#fff1f2',
                textAlign: 'left',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                opacity: adv.active ? 1 : 0.75,
                boxShadow: 'var(--shadow-xs)'
              }}
              onMouseEnter={(e) => {
                if (adv.active) {
                  e.currentTarget.style.background = '#f8fafc';
                  e.currentTarget.style.borderColor = 'var(--border-hover)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={(e) => {
                if (adv.active) {
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div 
                  className="squircle"
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: adv.avatarColor || '#0284c7',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.75rem'
                  }}
                >
                  {adv.photo ? (
                    <img src={adv.photo} alt={adv.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    adv.name.charAt(0)
                  )}
                </div>
                <div>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {adv.name}
                  </span>
                  {!adv.active && (
                    <span style={{ fontSize: '0.68rem', color: '#e11d48', marginLeft: '6px', fontWeight: 700 }}>
                      (Revocado)
                    </span>
                  )}
                </div>
              </div>
              <span className={`badge ${adv.active ? 'badge-asesor' : 'badge-descartado'}`}>
                <span className="badge-dot"></span>
                {adv.active ? 'Asesor →' : 'Bloqueado'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
