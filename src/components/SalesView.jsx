import React, { useState, useMemo } from 'react';
import { 
  Handshake, 
  Award, 
  BookmarkCheck, 
  TrendingUp, 
  Search, 
  Filter, 
  MessageCircle, 
  Eye, 
  Clock, 
  CheckCircle2, 
  SunMedium, 
  Landmark, 
  Megaphone,
  PlusCircle,
  FileSpreadsheet,
  AlertCircle,
  FileText
} from 'lucide-react';
import { 
  getCampaignBadgeStyle, 
  formatWhatsAppDisplay, 
  getWhatsAppUrl 
} from '../services/storage';

export default function SalesView({
  leads = [],
  users = [],
  currentUser,
  onSelectLead,
  onOpenActivityModal,
  onOpenRegisterModal,
  onOpenChecklistModal
}) {
  const isAdmin = currentUser?.role === 'admin';

  // State filters
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'cerrado' | 'separado'
  const [projectFilter, setProjectFilter] = useState('all');
  const [advisorFilter, setAdvisorFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Active advisors for filtering
  const activeAdvisors = useMemo(() => {
    return users.filter(u => u.role === 'asesor' && u.active);
  }, [users]);

  // Base sales and reservations
  const baseOperations = useMemo(() => {
    return leads.filter(lead => {
      const isSaleOrSep = lead.status === 'cerrado' || lead.status === 'separado';
      if (!isSaleOrSep) return false;
      if (isAdmin) return true;
      return lead.advisorId === currentUser?.id;
    });
  }, [leads, isAdmin, currentUser]);

  // Filtered operations
  const filteredOperations = useMemo(() => {
    return baseOperations.filter(lead => {
      // Type filter
      if (typeFilter !== 'all' && lead.status !== typeFilter) return false;

      // Project filter
      if (projectFilter !== 'all') {
        const proj = (lead.project || lead.interest || '').toUpperCase();
        if (!proj.includes(projectFilter.toUpperCase())) return false;
      }

      // Advisor filter (Admin only)
      if (isAdmin && advisorFilter !== 'all' && lead.advisorId !== advisorFilter) {
        return false;
      }

      // Search filter
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesName = lead.clientName?.toLowerCase().includes(term);
        const matchesPhone = lead.phone?.toLowerCase().includes(term);
        const matchesInterest = lead.interest?.toLowerCase().includes(term);
        const matchesCampaign = lead.campaign?.toLowerCase().includes(term);
        const matchesAdvisor = lead.advisorName?.toLowerCase().includes(term);
        if (!matchesName && !matchesPhone && !matchesInterest && !matchesCampaign && !matchesAdvisor) {
          return false;
        }
      }

      return true;
    });
  }, [baseOperations, typeFilter, projectFilter, advisorFilter, searchTerm, isAdmin]);

  // Aggregated KPIs
  const metrics = useMemo(() => {
    const ventas = baseOperations.filter(l => l.status === 'cerrado');
    const separaciones = baseOperations.filter(l => l.status === 'separado');

    const totalVentasMonto = ventas.reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
    const totalSeparacionesMonto = separaciones.reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);
    const totalComprometido = totalVentasMonto + totalSeparacionesMonto;
    const totalComisiones = ventas.length * 500;

    return {
      ventasCount: ventas.length,
      separacionesCount: separaciones.length,
      totalCount: baseOperations.length,
      totalVentasMonto,
      totalSeparacionesMonto,
      totalComprometido,
      totalComisiones
    };
  }, [baseOperations]);

  // Render project badge
  const renderProjectBadge = (lead) => {
    const project = (lead.project || lead.interest || '').toUpperCase();
    if (project.includes('JARDINES DEL SOL') && project.includes('LOTEZASO')) {
      return (
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 800,
          background: '#7e22ce',
          color: '#ffffff',
          padding: '3px 10px',
          borderRadius: '9999px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          lineHeight: 1.25
        }}>
          Ambos Proyectos
        </span>
      );
    }
    if (project.includes('JARDINES DEL SOL')) {
      return (
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 800,
          background: '#047857',
          color: '#ffffff',
          padding: '3px 10px',
          borderRadius: '9999px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          lineHeight: 1.25
        }}>
          Jardines del Sol
        </span>
      );
    }
    if (project.includes('LOTEZASO')) {
      return (
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 800,
          background: '#c2410c',
          color: '#ffffff',
          padding: '3px 10px',
          borderRadius: '9999px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          lineHeight: 1.25
        }}>
          Lotezaso
        </span>
      );
    }
    return null;
  };

  // Render campaign badge
  const renderCampaignBadge = (lead) => {
    if (!lead.campaign) return null;
    const styleDef = getCampaignBadgeStyle(lead.campaign);
    return (
      <span style={{
        fontSize: '0.68rem',
        fontWeight: 800,
        background: styleDef.bg,
        color: styleDef.text,
        padding: '3px 10px',
        borderRadius: '9999px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        lineHeight: 1.25
      }}>
        {lead.campaign}
      </span>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* 1. Header Banner e Intro */}
      <div className="clean-card" style={{
        padding: '22px 26px',
        borderRadius: '20px',
        background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
        border: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="squircle squircle-lg squircle-emerald">
            <Handshake size={26} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-asesor'}`}>
                <span className="badge-dot"></span>
                {isAdmin ? 'Módulo Gerencial' : `Cartera Comercial • ${currentUser?.name}`}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                {metrics.totalCount} {metrics.totalCount === 1 ? 'operación registrada' : 'operaciones registradas'}
              </span>
            </div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
              {isAdmin ? 'Control de Ventas y Separaciones' : 'Mis Ventas y Separaciones'}
            </h1>
            <p style={{ fontSize: '0.82rem', color: 'var(--slate-500)', margin: '2px 0 0 0', fontWeight: 500 }}>
              {isAdmin 
                ? 'Monitoreo de ingresos por separaciones y facturación de lotes cerrados por el equipo.'
                : 'Historial de tus lotes vendidos y adelantos de separación confirmados en Soles peruanos (S/).'}
            </p>
          </div>
        </div>

        {/* Quick Summary Pill */}
        <div style={{
          background: '#ffffff',
          border: '1px solid var(--border-color)',
          borderRadius: '16px',
          padding: '10px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          boxShadow: 'var(--shadow-xs)'
        }}>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase' }}>
              {isAdmin ? 'Comisiones Totales' : 'Mis Comisiones'}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#047857' }}>
              S/ {metrics.totalComisiones.toLocaleString('es-PE')}
            </div>
          </div>
          <div style={{ width: '1px', height: '28px', background: 'var(--border-color)' }}></div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase' }}>
              Separaciones
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#7e22ce' }}>
              {metrics.separacionesCount} reservas
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        
        {/* Card 1: Mis Comisiones (S/ 500 por lote vendido) */}
        <div className="clean-card" style={{ padding: '20px 22px', borderRadius: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--slate-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isAdmin ? 'Comisiones por Ventas' : 'Mis Comisiones'}
            </span>
            <div className="squircle squircle-sm squircle-emerald">
              <Award size={15} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#047857', letterSpacing: '-0.02em', marginBottom: '4px' }}>
            S/ {metrics.totalComisiones.toLocaleString('es-PE')}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--slate-600)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
            <CheckCircle2 size={13} color="#059669" />
            <span>S/ 500 por lote vendido • <strong>{metrics.ventasCount}</strong> {metrics.ventasCount === 1 ? 'lote vendido' : 'lotes vendidos'}</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--slate-400)', fontWeight: 600 }}>
            Valor facturado en lotes: S/ {metrics.totalVentasMonto.toLocaleString('es-PE')}
          </div>
        </div>

        {/* Card 2: Total Recaudado en Separaciones */}
        <div className="clean-card" style={{ padding: '20px 22px', borderRadius: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--slate-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Separaciones de Lotes
            </span>
            <div className="squircle squircle-sm squircle-purple">
              <BookmarkCheck size={15} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#7e22ce', letterSpacing: '-0.02em', marginBottom: '4px' }}>
            S/ {metrics.totalSeparacionesMonto.toLocaleString('es-PE')}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={13} color="#9333ea" />
            <span><strong>{metrics.separacionesCount}</strong> separaciones activas registradas</span>
          </div>
        </div>

        {/* Card 3: Monto Total Movilizado */}
        <div className="clean-card" style={{ padding: '20px 22px', borderRadius: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--slate-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Volumen Comprometido
            </span>
            <div className="squircle squircle-sm squircle-blue">
              <TrendingUp size={15} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#1d4ed8', letterSpacing: '-0.02em', marginBottom: '4px' }}>
            S/ {metrics.totalComprometido.toLocaleString('es-PE')}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
            Ventas cerradas + separaciones registradas
          </div>
        </div>
      </div>

      {/* 3. Filters y Sub-navigation */}
      <div className="clean-card" style={{ padding: '16px 20px', borderRadius: '18px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          {/* Sub-tabs: Todas | Ventas | Separaciones */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--slate-100)', padding: '4px', borderRadius: '14px' }}>
            <button
              onClick={() => setTypeFilter('all')}
              style={{
                border: 'none',
                background: typeFilter === 'all' ? '#ffffff' : 'transparent',
                color: typeFilter === 'all' ? 'var(--text-main)' : 'var(--slate-600)',
                fontWeight: 700,
                fontSize: '0.8rem',
                padding: '6px 14px',
                borderRadius: '10px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: typeFilter === 'all' ? '0 2px 5px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <span>Todas</span>
              <span style={{
                fontSize: '0.68rem',
                background: typeFilter === 'all' ? 'var(--slate-100)' : 'rgba(0,0,0,0.05)',
                padding: '1px 6px',
                borderRadius: '999px',
                fontWeight: 800
              }}>
                {metrics.totalCount}
              </span>
            </button>

            <button
              onClick={() => setTypeFilter('cerrado')}
              style={{
                border: 'none',
                background: typeFilter === 'cerrado' ? '#ffffff' : 'transparent',
                color: typeFilter === 'cerrado' ? '#047857' : 'var(--slate-600)',
                fontWeight: 700,
                fontSize: '0.8rem',
                padding: '6px 14px',
                borderRadius: '10px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: typeFilter === 'cerrado' ? '0 2px 5px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Award size={13} color="#059669" />
              <span>Ventas Cerradas</span>
              <span style={{
                fontSize: '0.68rem',
                background: typeFilter === 'cerrado' ? '#ecfdf5' : 'rgba(0,0,0,0.05)',
                color: '#047857',
                padding: '1px 6px',
                borderRadius: '999px',
                fontWeight: 800
              }}>
                {metrics.ventasCount}
              </span>
            </button>

            <button
              onClick={() => setTypeFilter('separado')}
              style={{
                border: 'none',
                background: typeFilter === 'separado' ? '#ffffff' : 'transparent',
                color: typeFilter === 'separado' ? '#7e22ce' : 'var(--slate-600)',
                fontWeight: 700,
                fontSize: '0.8rem',
                padding: '6px 14px',
                borderRadius: '10px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: typeFilter === 'separado' ? '0 2px 5px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <BookmarkCheck size={13} color="#9333ea" />
              <span>Separaciones</span>
              <span style={{
                fontSize: '0.68rem',
                background: typeFilter === 'separado' ? '#faf5ff' : 'rgba(0,0,0,0.05)',
                color: '#7e22ce',
                padding: '1px 6px',
                borderRadius: '999px',
                fontWeight: 800
              }}>
                {metrics.separacionesCount}
              </span>
            </button>
          </div>

          {/* Right Filters: Project + Search + Admin Advisor */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
            
            {/* Search Input */}
            <div style={{ position: 'relative', minWidth: '220px', flex: 1, maxWidth: '280px' }}>
              <input
                type="text"
                placeholder="Buscar cliente, lote, teléfono..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '36px', borderRadius: '14px', fontSize: '0.82rem', padding: '7px 12px 7px 34px' }}
              />
              <Search size={14} color="var(--slate-400)" style={{ position: 'absolute', left: '11px', top: '10px' }} />
            </div>

            {/* Project Filter */}
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '7px 12px', fontSize: '0.82rem', borderRadius: '14px', fontWeight: 600 }}
            >
              <option value="all">Todos los Proyectos</option>
              <option value="JARDINES DEL SOL">Jardines del Sol</option>
              <option value="LOTEZASO">Lotezaso</option>
            </select>

            {/* Admin: Advisor Filter */}
            {isAdmin && (
              <select
                value={advisorFilter}
                onChange={(e) => setAdvisorFilter(e.target.value)}
                className="form-select"
                style={{ width: 'auto', padding: '7px 12px', fontSize: '0.82rem', borderRadius: '14px', fontWeight: 600 }}
              >
                <option value="all">Todos los Asesores</option>
                {activeAdvisors.map(adv => (
                  <option key={adv.id} value={adv.id}>
                    {adv.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* 4. Tabla de Ventas y Separaciones */}
      <div className="clean-card" style={{ overflow: 'hidden', borderRadius: '20px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                <th style={{ padding: '14px 16px' }}>Cliente</th>
                <th style={{ padding: '14px 14px' }}>WhatsApp / Contacto</th>
                <th style={{ padding: '14px 14px', textAlign: 'center' }}>Proyecto</th>
                <th style={{ padding: '14px 14px', textAlign: 'center' }}>Campaña</th>
                <th style={{ padding: '14px 14px', textAlign: 'center' }}>Tipo de Operación</th>
                <th style={{ padding: '14px 14px' }}>Monto Registrado (S/.)</th>
                {isAdmin && <th style={{ padding: '14px 14px' }}>Asesor Comercial</th>}
                <th style={{ padding: '14px 14px' }}>Fecha</th>
                <th style={{ padding: '14px 16px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredOperations.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} style={{ padding: '60px 20px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                      <div className="squircle squircle-lg squircle-emerald" style={{ opacity: 0.6 }}>
                        <Handshake size={28} />
                      </div>
                      <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {baseOperations.length === 0 
                          ? 'Aún no se han registrado separaciones ni ventas'
                          : 'No se encontraron operaciones con los filtros seleccionados'}
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, maxWidth: '400px', lineHeight: 1.5 }}>
                        {baseOperations.length === 0
                          ? 'Cuando un prospecto cambie a estado "Separado" o "Venta Cerrada" desde la gestión de leads, su monto registrado en Soles (S/) aparecerá automáticamente aquí.'
                          : 'Prueba cambiando los filtros de proyecto, asesor o limpiando la barra de búsqueda.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredOperations.map(lead => {
                  const isVenta = lead.status === 'cerrado';
                  const isSeparado = lead.status === 'separado';
                  const isUsername = lead.phone && (lead.phone.startsWith('@') || /[a-zA-Z]/.test(lead.phone));
                  const contactDisplay = formatWhatsAppDisplay(lead.phone);
                  const greetingName = lead.clientName && lead.clientName !== 'SIN NOMBRE' ? `Hola ${lead.clientName}` : 'Hola';
                  const wspUrl = getWhatsAppUrl(
                    lead.phone, 
                    isVenta 
                      ? `${greetingName}, te saluda ${currentUser.name} de Ecosol Inmobiliaria. Te escribo con respecto a tu lote adquirido en ${lead.project || 'el proyecto'}.`
                      : `${greetingName}, te saluda ${currentUser.name} de Ecosol. Te escribo sobre tu separación del lote en ${lead.project || 'el proyecto'}.`
                  );

                  return (
                    <tr
                      key={lead.id}
                      style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.1s ease' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--slate-50)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                    >
                      {/* Cliente */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.88rem' }}>
                          {lead.clientName}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--slate-500)', marginTop: '2px' }}>
                          {lead.origin}
                        </div>
                      </td>

                      {/* WhatsApp / Contacto */}
                      <td style={{ padding: '14px 14px' }}>
                        <div style={{
                          fontFamily: 'monospace',
                          fontSize: '0.82rem',
                          color: isUsername ? '#047857' : 'var(--slate-700)',
                          fontWeight: isUsername ? 700 : 600
                        }}>
                          {contactDisplay}
                        </div>
                      </td>

                      {/* Proyecto */}
                      <td style={{ padding: '14px 14px', maxWidth: '240px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'center' }}>
                          {renderProjectBadge(lead) || (
                            <span style={{ fontSize: '0.8rem', color: 'var(--slate-700)', fontWeight: 600 }}>
                              {lead.interest || 'Ecosol'}
                            </span>
                          )}
                          {lead.mz && lead.lote && (
                            <div style={{
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: 'var(--slate-600)',
                              marginTop: '3px',
                              whiteSpace: 'nowrap'
                            }}>
                              Mz {lead.mz} - Lote {lead.lote}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Campaña */}
                      <td style={{ padding: '14px 14px', textAlign: 'center' }}>
                        {renderCampaignBadge(lead) || (
                          <span style={{ fontSize: '0.74rem', color: 'var(--slate-400)', fontStyle: 'italic' }}>
                            Directo / Orgánico
                          </span>
                        )}
                      </td>

                      {/* Tipo de Operación */}
                      <td style={{ padding: '14px 14px', textAlign: 'center' }}>
                        {isVenta ? (
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: '#047857',
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            lineHeight: 1.25
                          }}>
                            Venta Cerrada
                          </span>
                        ) : (
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: '#7e22ce',
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            lineHeight: 1.25
                          }}>
                            Lote Separado
                          </span>
                        )}
                      </td>

                      {/* Monto Registrado (S/.) */}
                      <td style={{ padding: '14px 14px' }}>
                        {(() => {
                          const listPrice = Number(lead.lotPrice || 0);
                          const soldPrice = Number(lead.estimatedAmount || listPrice || 0);
                          const hasDiffPrice = listPrice > 0 && soldPrice > 0 && listPrice !== soldPrice;

                          if (isVenta) {
                            return (
                              <div>
                                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#047857' }}>
                                  Vendido: S/ {soldPrice.toLocaleString('es-PE')}
                                </div>
                                {listPrice > 0 && (
                                  <div style={{
                                    fontSize: '0.68rem',
                                    color: 'var(--slate-500)',
                                    fontWeight: 600,
                                    textDecoration: hasDiffPrice ? 'line-through' : 'none'
                                  }}>
                                    Lista: S/ {listPrice.toLocaleString('es-PE')}
                                  </div>
                                )}
                                {lead.saleType !== 'contado' && Number(lead.initialPayment) > 0 && (
                                  <div style={{ fontSize: '0.68rem', color: '#0f172a', fontWeight: 700, marginTop: '1px' }}>
                                    Inicial: S/ {Number(lead.initialPayment).toLocaleString('es-PE')}
                                  </div>
                                )}
                                {lead.saleType === 'contado' && (
                                  <div style={{ fontSize: '0.68rem', color: '#0f766e', fontWeight: 700, marginTop: '1px' }}>
                                    Pago al contado
                                  </div>
                                )}
                                {lead.depositAmount > 0 && (
                                  <div style={{ fontSize: '0.68rem', color: '#7e22ce', fontWeight: 600, marginTop: '1px' }}>
                                    Sep: S/ {lead.depositAmount.toLocaleString('es-PE')}
                                  </div>
                                )}
                              </div>
                            );
                          }

                          return (
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#7e22ce' }}>
                                Separación: S/ {(lead.depositAmount || 0).toLocaleString('es-PE')}
                              </div>
                              {soldPrice > 0 && (
                                <div style={{ fontSize: '0.7rem', color: '#047857', fontWeight: 700, marginTop: '1px' }}>
                                  Pactado: S/ {soldPrice.toLocaleString('es-PE')}
                                </div>
                              )}
                              {listPrice > 0 && (
                                <div style={{
                                  fontSize: '0.68rem',
                                  color: 'var(--slate-500)',
                                  fontWeight: 600,
                                  textDecoration: hasDiffPrice ? 'line-through' : 'none'
                                }}>
                                  Lista: S/ {listPrice.toLocaleString('es-PE')}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Asesor Comercial (Admin only) */}
                      {isAdmin && (
                        <td style={{ padding: '14px 14px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--slate-800)', fontSize: '0.82rem' }}>
                            {lead.advisorName || 'Sin Asignar'}
                          </div>
                        </td>
                      )}

                      {/* Fecha */}
                      <td style={{ padding: '14px 14px', color: 'var(--slate-500)', fontSize: '0.76rem', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} color="var(--slate-400)" />
                          <span>
                            {new Date(lead.updatedAt || lead.createdAt).toLocaleDateString('es-PE', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Acciones */}
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <a
                            href={wspUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm"
                            title="Abrir WhatsApp"
                            style={{
                              width: '32px',
                              height: '32px',
                              padding: 0,
                              borderRadius: '10px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textDecoration: 'none'
                            }}
                          >
                            <MessageCircle size={15} color="#16a34a" />
                          </a>

                          {isVenta && onOpenChecklistModal && (
                            <button
                              type="button"
                              onClick={() => onOpenChecklistModal(lead)}
                              className="btn btn-secondary btn-sm"
                              title="Generar Check List Oficial (PDF)"
                              style={{
                                height: '32px',
                                padding: '0 10px',
                                borderRadius: '10px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                background: '#c2410c',
                                color: '#ffffff',
                                border: 'none',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer'
                              }}
                            >
                              <FileText size={14} />
                              <span>Check List</span>
                            </button>
                          )}

                          <button
                            onClick={() => onOpenActivityModal(lead)}
                            className="btn btn-secondary btn-sm"
                            title="Registrar nota o gestión"
                            style={{
                              height: '32px',
                              padding: '0 10px',
                              borderRadius: '10px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            + Gestión
                          </button>

                          <button
                            onClick={() => onSelectLead(lead)}
                            className="btn btn-secondary btn-sm"
                            title="Ver ficha completa de venta"
                            style={{
                              width: '32px',
                              height: '32px',
                              padding: 0,
                              borderRadius: '10px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Eye size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
