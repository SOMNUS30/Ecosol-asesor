import React, { useState } from 'react';
import { Sun, ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { supabaseService, isSupabaseConfigured } from '../services/supabase';
import { hashPassword, DEFAULT_INITIAL_PASSWORD_HASH } from '../services/auth';

export default function LoginView({ users, onLoginSuccess, companyInfo, isCloudConnected = isSupabaseConfigured() }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleManualLogin = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Por favor ingresa tu correo electrónico.');
      return;
    }

    if (!password) {
      setError('Por favor ingresa tu contraseña.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isCloudConnected) {
        const result = await supabaseService.authenticateUser(cleanEmail, password);
        if (!result.ok) {
          setError(result.error || 'Correo o contraseña incorrectos.');
          return;
        }
        onLoginSuccess(result.user);
        return;
      }

      // Modo local (sin Supabase configurado): validación estricta por hash SHA-256
      const found = (users || []).find(u => (u.email || '').trim().toLowerCase() === cleanEmail);
      const enteredHash = await hashPassword(password);
      const storedHash = found?.passwordHash || DEFAULT_INITIAL_PASSWORD_HASH;

      if (!found || enteredHash !== storedHash) {
        setError('Correo o contraseña incorrectos.');
        return;
      }

      if (!found.active) {
        setError('Acceso denegado: El acceso de este usuario ha sido revocado por la administración.');
        return;
      }

      const { passwordHash: _ph, password: _p, ...safeUser } = found;
      onLoginSuccess(safeUser);
    } catch (err) {
      console.error('Error en inicio de sesión:', err);
      setError('Ocurrió un error al validar tus credenciales. Intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
        maxWidth: '420px',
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
              required
              autoComplete="username"
              placeholder="usuario@ecosol.pe"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
              style={{ borderRadius: '14px' }}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Contraseña</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                style={{ borderRadius: '14px', paddingRight: '42px' }}
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                tabIndex={-1}
                title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--slate-400)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '4px'
                }}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '14px',
              marginTop: '6px',
              fontSize: '0.9rem',
              opacity: isSubmitting ? 0.75 : 1,
              cursor: isSubmitting ? 'wait' : 'pointer'
            }}
          >
            <span>{isSubmitting ? 'Verificando...' : 'Acceder'}</span>
            <ArrowRight size={16} strokeWidth={2.4} />
          </button>
        </form>

        <div style={{
          marginTop: '24px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          fontSize: '0.74rem',
          color: 'var(--slate-400)',
          fontWeight: 600
        }}>
          <Lock size={13} />
          <span>Acceso restringido con credenciales autorizadas</span>
        </div>
      </div>
    </div>
  );
}
