import React, { useState, useRef } from 'react';
import { 
  Building2, 
  Upload, 
  Camera, 
  Trash2, 
  Check, 
  Save, 
  RotateCcw, 
  FileText, 
  Phone, 
  Mail, 
  Globe, 
  MapPin, 
  DollarSign, 
  Compass, 
  MessageSquare, 
  Clock, 
  ShieldCheck, 
  Sparkles,
  ExternalLink,
  Info
} from 'lucide-react';
import { firebaseService, isFirebaseConfigured } from '../services/firebase';

export default function CompanySettings({ 
  companyInfo, 
  onSaveCompanyInfo, 
  onResetCompanyInfo 
}) {
  const [formData, setFormData] = useState({
    commercialName: companyInfo?.commercialName || 'ECOSOL Inmobiliaria',
    businessName: companyInfo?.businessName || 'ECOSOL DESARROLLOS INMOBILIARIOS S.A.C.',
    ruc: companyInfo?.ruc || '20608945123',
    slogan: companyInfo?.slogan || 'Inmobiliaria • Venta de Lotes',
    logo: companyInfo?.logo || '',
    address: companyInfo?.address || 'Av. Las Palmeras 1040, San Isidro',
    city: companyInfo?.city || 'Lima, Perú',
    phone: companyInfo?.phone || '+51 987 654 321',
    email: companyInfo?.email || 'informes@ecosol.pe',
    website: companyInfo?.website || 'https://www.ecosol.pe',
    currency: companyInfo?.currency || 'PEN',
    defaultLotSize: companyInfo?.defaultLotSize || '120 m²',
    reservationDays: companyInfo?.reservationDays || 7,
    welcomeWhatsAppMessage: companyInfo?.welcomeWhatsAppMessage || '¡Hola! Gracias por contactar a Ecosol Inmobiliaria. En breve un asesor te compartirá el plano matriz de lotes y las facilidades de financiamiento.'
  });

  const [activeTab, setActiveTab] = useState('identity'); // 'identity' | 'contact' | 'commercial'
  const [hasChanges, setHasChanges] = useState(false);
  const fileInputRef = useRef(null);

  const presetLogos = [
    {
      label: 'Sol & Verde (Default)',
      url: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80'
    },
    {
      label: 'Arquitectura Minimal',
      url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=150&q=80'
    },
    {
      label: 'Naturaleza & Lote',
      url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=150&q=80'
    }
  ];

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert('El logo seleccionado excede los 3MB. Por favor selecciona una imagen más ligera (PNG, SVG o JPG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      handleChange('logo', event.target.result);
    };
    reader.readAsDataURL(file);

    if (isFirebaseConfigured()) {
      try {
        const publicUrl = await firebaseService.uploadFile(file, 'logos');
        if (publicUrl) {
          handleChange('logo', publicUrl);
        }
      } catch (err) {
        console.warn('Subida a Firebase Storage diferida, usando preview local:', err);
      }
    }
  };

  const handleRemoveLogo = () => {
    handleChange('logo', '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.commercialName.trim() || !formData.ruc.trim()) {
      alert('Por favor ingresa al menos el Nombre Comercial y el RUC de la empresa.');
      return;
    }

    if (formData.ruc.replace(/\D/g, '').length !== 11) {
      alert('El RUC debe tener exactamente 11 dígitos numéricos.');
      return;
    }

    onSaveCompanyInfo(formData);
    setHasChanges(false);
  };

  const handleReset = () => {
    if (confirm('¿Deseas restablecer la información de la empresa a los valores iniciales predeterminados?')) {
      onResetCompanyInfo();
      setHasChanges(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* 1. Header Banner & Live Identity Card */}
      <div className="clean-card" style={{
        background: 'linear-gradient(135deg, #0f766e 0%, #115e59 100%)',
        color: '#ffffff',
        padding: '24px 28px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative background circle */}
        <div style={{
          position: 'absolute',
          right: '-20px',
          top: '-40px',
          width: '240px',
          height: '240px',
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.05)',
          pointerEvents: 'none'
        }} />

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
          position: 'relative',
          zIndex: 2
        }}>
          {/* Logo & Company Identity Summary */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{
              width: '74px',
              height: '74px',
              borderRadius: '16px',
              background: '#ffffff',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 20px -5px rgba(0, 0, 0, 0.2)',
              overflow: 'hidden',
              flexShrink: 0,
              border: '3px solid rgba(255, 255, 255, 0.4)'
            }}>
              {formData.logo ? (
                <img
                  src={formData.logo}
                  alt={formData.commercialName}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }}
                />
              ) : (
                <Building2 size={36} strokeWidth={2.2} />
              )}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, letterSpacing: '-0.01em' }}>
                  {formData.commercialName || 'Nombre de la Empresa'}
                </h2>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backdropFilter: 'blur(4px)'
                }}>
                  RUC: {formData.ruc || '20XXXXXXXXX'}
                </span>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.85)', margin: '3px 0 0 0', fontWeight: 500 }}>
                {formData.businessName || 'Razón Social Oficial'}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '6px', fontSize: '0.76rem', color: 'rgba(255, 255, 255, 0.75)' }}>
                <span>📍 {formData.city || 'Perú'}</span>
                <span>📞 {formData.phone || '+51'}</span>
                <span>✉️ {formData.email || 'contacto@empresa.pe'}</span>
              </div>
            </div>
          </div>

          {/* Quick Status / Save Notification */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {hasChanges && (
              <span style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                background: '#fef08a',
                color: '#854d0e',
                padding: '4px 10px',
                borderRadius: '6px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}>
                <Sparkles size={12} />
                Cambios pendientes sin guardar
              </span>
            )}
            <button
              onClick={handleSubmit}
              className="btn"
              style={{
                background: '#ffffff',
                color: 'var(--primary)',
                fontWeight: 700,
                fontSize: '0.86rem',
                padding: '10px 18px',
                borderRadius: 'var(--radius-sm)',
                boxShadow: 'var(--shadow-sm)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px'
              }}
            >
              <Save size={16} />
              <span>Guardar Configuración</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Navigation Tabs */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '2px'
      }}>
        <button
          onClick={() => setActiveTab('identity')}
          style={{
            padding: '10px 16px',
            fontSize: '0.85rem',
            fontWeight: activeTab === 'identity' ? 700 : 500,
            color: activeTab === 'identity' ? 'var(--primary)' : 'var(--slate-600)',
            borderBottom: activeTab === 'identity' ? '2px solid var(--primary)' : '2px solid transparent',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'none'
          }}
        >
          <Building2 size={16} />
          <span>Identidad & Marca</span>
        </button>

        <button
          onClick={() => setActiveTab('contact')}
          style={{
            padding: '10px 16px',
            fontSize: '0.85rem',
            fontWeight: activeTab === 'contact' ? 700 : 500,
            color: activeTab === 'contact' ? 'var(--primary)' : 'var(--slate-600)',
            borderBottom: activeTab === 'contact' ? '2px solid var(--primary)' : '2px solid transparent',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'none'
          }}
        >
          <MapPin size={16} />
          <span>Contacto & Sede Fiscal</span>
        </button>

        <button
          onClick={() => setActiveTab('commercial')}
          style={{
            padding: '10px 16px',
            fontSize: '0.85rem',
            fontWeight: activeTab === 'commercial' ? 700 : 500,
            color: activeTab === 'commercial' ? 'var(--primary)' : 'var(--slate-600)',
            borderBottom: activeTab === 'commercial' ? '2px solid var(--primary)' : '2px solid transparent',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'none'
          }}
        >
          <Compass size={16} />
          <span>Parámetros de Lotes & WhatsApp</span>
        </button>
      </div>

      {/* 3. Form Body */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* TAB 1: IDENTIDAD & LOGO */}
        {activeTab === 'identity' && (
          <div className="clean-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Logotipo y Datos Fiscales de la Empresa
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
                Estos datos se mostrarán en la barra lateral del CRM, recibos de separación y cotizaciones a clientes
              </p>
            </div>

            {/* Logo Upload Box */}
            <div style={{
              background: 'var(--slate-50)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '18px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                <div style={{
                  width: '68px',
                  height: '68px',
                  borderRadius: '14px',
                  background: '#ffffff',
                  border: '2px solid var(--border-color)',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0
                }}>
                  {formData.logo ? (
                    <img src={formData.logo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }} />
                  ) : (
                    <Building2 size={30} color="var(--slate-400)" />
                  )}
                </div>

                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    Logo Oficial de la Inmobiliaria
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 8px 0' }}>
                    Recomendado: PNG con fondo transparente o SVG (máx. 3MB). Se adapta al sidebar.
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      onChange={handleLogoUpload}
                      style={{ display: 'none' }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      <Upload size={14} />
                      <span>Subir Nuevo Logo</span>
                    </button>

                    {formData.logo && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#dc2626', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      >
                        <Trash2 size={13} />
                        <span>Quitar Logo</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Preset Logos */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                  O elige un estilo sugerido:
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {presetLogos.map((preset, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleChange('logo', preset.url)}
                      title={preset.label}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        border: formData.logo === preset.url ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                        transform: formData.logo === preset.url ? 'scale(1.08)' : 'scale(1)',
                        transition: 'transform 0.1s ease',
                        background: '#ffffff'
                      }}
                    >
                      <img src={preset.url} alt={preset.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Inputs Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Nombre Comercial *</label>
                <input
                  type="text"
                  required
                  placeholder="ej: ECOSOL Inmobiliaria"
                  value={formData.commercialName}
                  onChange={(e) => handleChange('commercialName', e.target.value)}
                  className="form-input"
                />
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Nombre principal visible en la aplicación y comunicaciones.
                </span>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Razón Social Legal *</label>
                <input
                  type="text"
                  required
                  placeholder="ej: ECOSOL DESARROLLOS INMOBILIARIOS S.A.C."
                  value={formData.businessName}
                  onChange={(e) => handleChange('businessName', e.target.value)}
                  className="form-input"
                />
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Razón social registrada ante SUNAT para contratos y recibos.
                </span>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">RUC (Registro Único de Contribuyente) *</label>
                <input
                  type="text"
                  required
                  maxLength={11}
                  placeholder="ej: 20608945123"
                  value={formData.ruc}
                  onChange={(e) => handleChange('ruc', e.target.value.replace(/\D/g, ''))}
                  className="form-input"
                  style={{ fontFamily: 'monospace', letterSpacing: '0.05em', fontWeight: 600 }}
                />
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Debe contener exactamente 11 dígitos numéricos.
                </span>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Slogan o Especialidad Inmobiliaria</label>
                <input
                  type="text"
                  placeholder="ej: Inmobiliaria • Venta de Lotes Urbanizados"
                  value={formData.slogan}
                  onChange={(e) => handleChange('slogan', e.target.value)}
                  className="form-input"
                />
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Acompaña al logo en la barra lateral superior.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CONTACTO & SEDE FISCAL */}
        {activeTab === 'contact' && (
          <div className="clean-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Sede Central y Canales de Atención
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
                Información de contacto oficial para visitas a terreno, atención a clientes y correspondencia legal
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Dirección de Oficina / Sede Central</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="ej: Av. Las Palmeras 1040, San Isidro"
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '34px' }}
                  />
                  <MapPin size={15} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Ciudad / Región / País</label>
                <input
                  type="text"
                  placeholder="ej: Lima, Perú"
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Teléfono Central / WhatsApp de Atención</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="ej: +51 987 654 321"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '34px' }}
                  />
                  <Phone size={15} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Correo Electrónico Corporativo</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    placeholder="ej: informes@ecosol.pe"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '34px' }}
                  />
                  <Mail size={15} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                <label className="form-label">Sitio Web Oficial</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="url"
                    placeholder="ej: https://www.ecosol.pe"
                    value={formData.website}
                    onChange={(e) => handleChange('website', e.target.value)}
                    className="form-input"
                    style={{ paddingLeft: '34px' }}
                  />
                  <Globe size={15} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PARÁMETROS DE LOTES & WHATSAPP */}
        {activeTab === 'commercial' && (
          <div className="clean-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Parámetros Comerciales de Venta de Lotes
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
                Valores por defecto para registro de ventas, separaciones y respuestas por WhatsApp
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Moneda Principal de Cotización</label>
                <select
                  value={formData.currency}
                  onChange={(e) => handleChange('currency', e.target.value)}
                  className="form-select"
                >
                  <option value="PEN">Soles Peruanos (S/.)</option>
                  <option value="USD">Dólares Americanos ($ USD)</option>
                </select>
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Moneda usada en los tableros de facturación y metas de asesores.
                </span>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Metraje Promedio de Lotes</label>
                <input
                  type="text"
                  placeholder="ej: 120 m²"
                  value={formData.defaultLotSize}
                  onChange={(e) => handleChange('defaultLotSize', e.target.value)}
                  className="form-input"
                />
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Tamaño de lote sugerido automáticamente al registrar nuevos prospectos.
                </span>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Plazo de Separación (Días de Reserva)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  placeholder="ej: 7"
                  value={formData.reservationDays}
                  onChange={(e) => handleChange('reservationDays', Number(e.target.value) || 7)}
                  className="form-input"
                />
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Días calendario que un lote reservado se mantiene bloqueado para el cliente.
                </span>
              </div>

              <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                <label className="form-label">Mensaje Predefinido de WhatsApp para Nuevos Prospectos</label>
                <textarea
                  rows={3}
                  placeholder="Mensaje de bienvenida y entrega de plano matriz..."
                  value={formData.welcomeWhatsAppMessage}
                  onChange={(e) => handleChange('welcomeWhatsAppMessage', e.target.value)}
                  className="form-textarea"
                />
                <span style={{ fontSize: '0.71rem', color: 'var(--slate-400)', marginTop: '3px', display: 'block' }}>
                  Plantilla que los asesores pueden enviar al primer contacto por WhatsApp.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 4. Action Buttons Footer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingTop: '6px'
        }}>
          <button
            type="button"
            onClick={handleReset}
            className="btn btn-secondary btn-sm"
            style={{ color: '#b91c1c', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <RotateCcw size={14} />
            <span>Restablecer Valores Predeterminados</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ padding: '10px 22px', fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <Check size={16} />
              <span>Guardar Cambios de la Empresa</span>
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}
