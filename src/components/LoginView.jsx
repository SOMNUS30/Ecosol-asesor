import React, { useState } from 'react';
import {
  Sun,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  LayoutDashboard,
  MessageSquare,
  Users,
  Kanban,
  Handshake,
  Calculator,
  Building2,
  TrendingUp,
  Award,
  BookmarkCheck,
  Search,
  Plus
} from 'lucide-react';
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

  const navItems = [
    { icon: LayoutDashboard, label: 'Resumen General', active: true },
    { icon: MessageSquare, label: 'Mensajes' },
    { icon: Users, label: 'Bandeja de Leads' },
    { icon: Kanban, label: 'Pipeline Kanban' },
    { icon: Handshake, label: 'Mis Ventas' },
    { icon: Calculator, label: 'Cotizador de Lotes' },
    { icon: Building2, label: 'Empresa' }
  ];

  const kpiCards = [
    { label: 'PROSPECTOS ACTIVOS', value: '148', accent: '#047857', bg: '#ecfdf5', icon: Users },
    { label: 'LOTES SEPARADOS', value: '24', accent: '#7e22ce', bg: '#f5f3ff', icon: BookmarkCheck },
    { label: 'VENTAS CERRADAS', value: '39', accent: '#0f766e', bg: '#f0fdfa', icon: Award },
    { label: 'FACTURACIÓN MES', value: 'S/ 412,800', accent: '#c2410c', bg: '#fff7ed', icon: TrendingUp }
  ];

  const barHeights = [46, 68, 54, 82, 74, 92, 64, 88, 79, 96];

  return (
    <div style={{
      position: 'relative',
      minHeight: '100vh',
      width: '100%',
      overflow: 'hidden',
      backgroundColor: '#f1f5f9',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px'
    }}>
      {/* Fondo: Interfaz real del sistema CRM difuminada (sin exponer datos reales) */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: '-12px',
          display: 'flex',
          background: '#f8fafc',
          filter: 'blur(7px) saturate(1.05)',
          transform: 'scale(1.02)',
          pointerEvents: 'none',
          userSelect: 'none',
          zIndex: 0
        }}
      >
        {/* Sidebar del sistema */}
        <aside style={{
          width: '256px',
          flexShrink: 0,
          background: '#ffffff',
          borderRight: '1px solid #e2e8f0',
          padding: '22px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 8px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: '#047857',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sun size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>
                {companyInfo?.commercialName || 'ECOSOL CRM'}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                Inmobiliaria • Lotes
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    background: item.active ? '#047857' : 'transparent',
                    color: item.active ? '#ffffff' : '#475569',
                    fontSize: '0.84rem',
                    fontWeight: 700
                  }}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Área principal del sistema */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {/* Header superior */}
          <header style={{
            height: '68px',
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            padding: '0 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                Panel Ejecutivo Comercial
              </div>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                Jardines del Sol • Lotezaso
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                color: '#94a3b8',
                fontSize: '0.8rem',
                width: '220px'
              }}>
                <Search size={14} />
                <span>Buscar prospecto...</span>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '12px',
                background: '#047857',
                color: '#ffffff',
                fontSize: '0.8rem',
                fontWeight: 700
              }}>
                <Plus size={15} />
                <span>Nuevo Lead</span>
              </div>
            </div>
          </header>

          {/* Contenido del dashboard */}
          <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Tarjetas KPI */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '18px',
                      padding: '18px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', letterSpacing: '0.04em' }}>
                        {card.label}
                      </div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginTop: '6px' }}>
                        {card.value}
                      </div>
                    </div>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '14px',
                      background: card.bg,
                      color: card.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Icon size={20} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Gráficos y resumen de proyectos */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '18px',
                padding: '20px',
                height: '250px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.94rem' }}>
                  Evolución de Ventas y Separaciones
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '14px', height: '175px', padding: '0 8px' }}>
                  {barHeights.map((h, idx) => (
                    <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' }}>
                      <div style={{
                        width: '100%',
                        height: `${h}%`,
                        borderRadius: '8px 8px 4px 4px',
                        background: idx % 2 === 0 ? '#047857' : '#c2410c',
                        opacity: 0.88
                      }} />
                    </div>
                  ))}
                </div>
              </div>

              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '18px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.94rem' }}>
                  Proyectos Activos
                </div>
                <div style={{ padding: '14px', borderRadius: '14px', background: '#047857', color: '#ffffff' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.9 }}>Jardines del Sol</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '4px' }}>806 Lotes</div>
                </div>
                <div style={{ padding: '14px', borderRadius: '14px', background: '#c2410c', color: '#ffffff' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.9 }}>Lotezaso</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '4px' }}>944 Lotes</div>
                </div>
              </div>
            </div>

            {/* Tabla ilustrativa de leads */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '18px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.94rem' }}>
                Últimas Operaciones Comerciales
              </div>
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1.2fr 1fr 1fr',
                    gap: '14px',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderTop: '1px solid #f1f5f9'
                  }}
                >
                  <div style={{ height: '14px', width: '70%', borderRadius: '6px', background: '#cbd5e1' }} />
                  <div style={{ height: '22px', width: '110px', borderRadius: '9999px', background: row % 2 === 0 ? '#047857' : '#c2410c', opacity: 0.75 }} />
                  <div style={{ height: '14px', width: '65%', borderRadius: '6px', background: '#e2e8f0' }} />
                  <div style={{ height: '22px', width: '88px', borderRadius: '9999px', background: row % 2 === 0 ? '#7e22ce' : '#047857', opacity: 0.7 }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Capa suave de contraste sobre el fondo difuminado */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.28)',
          backdropFilter: 'blur(3px)',
          WebkitBackdropFilter: 'blur(3px)',
          zIndex: 1
        }}
      />

      {/* Tarjeta de Inicio de Sesión */}
      <div className="clean-card" style={{
        position: 'relative',
        zIndex: 2,
        width: '100%',
        maxWidth: '420px',
        padding: '36px',
        borderRadius: '28px',
        background: 'rgba(255, 255, 255, 0.96)',
        boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35)',
        border: '1px solid rgba(255, 255, 255, 0.85)',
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
                maxLength={10}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value.slice(0, 10))}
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
