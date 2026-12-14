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
  AlertCircle
} from 'lucide-react';
import { 
  getCampaignBadgeStyle, 
  formatWhatsAppDisplay, 
  getWhatsAppUrl,
  matchesContactSearch
} from '../services/storage';
import DateFilterPopover, { matchesDateFilter, formatDateFilterLabel } from './DateFilterPopover';
import { resolveSingleLeadProject } from '../services/convenioPdfService';
import { hasCompletedInitial } from '../services/expedientePdfService';

const getOperationDate = (lead) => {
  const targetStatus = lead.status;
  const targetType = targetStatus === 'cerrado' ? 'cierre' : 'separacion';
  const acts = Array.isArray(lead.activities) ? lead.activities : [];
  const match = acts.find(a => a.type === targetType || a.newStatus === targetStatus);
  return match?.date || lead.updatedAt || lead.createdAt;
};

export default function SalesView({
  leads = [],
  users = [],
  currentUser,
  onSelectLead,
  onOpenActivityModal,
  onOpenRegisterModal,
  onOpenChecklistModal,
  onOpenConvenioModal,
  onOpenExpedienteModal
}) {
  const isAdmin = currentUser?.role === 'admin';

  // State filters
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'cerrado' | 'separado'
  const [projectFilter, setProjectFilter] = useState('all');
  const [advisorFilter, setAdvisorFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState({ month: '', from: '', to: '' });
  const hasDateFilter = Boolean(dateFilter.month || dateFilter.from || dateFilter.to);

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

  // Operations scoped by selected date / month (powers KPIs and sub-tab counts)
  const dateScopedOperations = useMemo(() => {
    return baseOperations.filter(lead => matchesDateFilter(getOperationDate(lead), dateFilter));
  }, [baseOperations, dateFilter]);

  // Filtered operations
  const filteredOperations = useMemo(() => {
    return dateScopedOperations.filter(lead => {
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
        const term = searchTerm.trim().toLowerCase();
        const matchesName = lead.clientName?.toLowerCase().includes(term);
        const matchesPhone = matchesContactSearch(lead.phone, searchTerm);
        const matchesInterest = lead.interest?.toLowerCase().includes(term);
        const matchesCampaign = lead.campaign?.toLowerCase().includes(term);
        const matchesAdvisor = lead.advisorName?.toLowerCase().includes(term);
        const lotLabel = lead.mz && lead.lote ? `mz ${lead.mz} lote ${lead.lote}`.toLowerCase() : '';
        const matchesLot = lotLabel.includes(term);
        if (!matchesName && !matchesPhone && !matchesInterest && !matchesCampaign && !matchesAdvisor && !matchesLot) {
          return false;
        }
      }

      return true;
    });
  }, [dateScopedOperations, typeFilter, projectFilter, advisorFilter, searchTerm, isAdmin]);

  // Aggregated KPIs (reflect selected month/date range dynamically)
  const metrics = useMemo(() => {
    const ventas = dateScopedOperations.filter(l => l.status === 'cerrado');
    const separaciones = dateScopedOperations.filter(l => l.status === 'separado');

    const totalVentasMonto = ventas.reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
    const totalSeparacionesMonto = separaciones.reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);
    const totalComprometido = totalVentasMonto + totalSeparacionesMonto;
    const totalComisiones = ventas.reduce((sum, l) => sum + (Number(l.commissionData?.advisorAmount) || 500), 0);
    const comisionesPagadas = ventas.reduce(
      (sum, l) => (l.commissionData?.advisorStatus === 'pagado' ? sum + (Number(l.commissionData?.advisorAmount) || 500) : sum),
      0
    );
    const comisionesPendientes = Math.max(0, totalComisiones - comisionesPagadas);

    return {
      ventasCount: ventas.length,
      separacionesCount: separaciones.length,
      totalCount: dateScopedOperations.length,
      totalVentasMonto,
      totalSeparacionesMonto,
      totalComprometido,
      totalComisiones,
      comisionesPagadas,
      comisionesPendientes
    };
  }, [dateScopedOperations]);

  // Render project badge
  const renderProjectBadge = (lead) => {
    const project = (lead.project || lead.interest || '').toUpperCase();
    const baseStyle = {
      fontSize: '0.65rem',
      fontWeight: 800,
      color: '#ffffff',
      padding: '2px 8px',
      borderRadius: '9999px',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      whiteSpace: 'nowrap',
      lineHeight: 1.2
    };
    if (project.includes('JARDINES DEL SOL') && project.includes('LOTEZASO')) {
      return <span style={{ ...baseStyle, background: '#7e22ce' }}>Ambos</span>;
    }
    if (project.includes('JARDINES DEL SOL')) {
      return <span style={{ ...baseStyle, background: '#047857' }}>Jardines del Sol</span>;
    }
    if (project.includes('LOTEZASO')) {
      return <span style={{ ...baseStyle, background: '#c2410c' }}>Lotezaso</span>;
    }
    return null;
  };

  // Render campaign badge
  const renderCampaignBadge = (lead) => {
    if (!lead.campaign) return null;
    const styleDef = getCampaignBadgeStyle(lead.campaign);
    return (
      <span style={{
        fontSize: '0.65rem',
        fontWeight: 800,
        background: styleDef.bg,
        color: styleDef.text,
        padding: '2px 8px',
        borderRadius: '9999px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        whiteSpace: 'nowrap',
        lineHeight: 1.2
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
                {hasDateFilter ? ` • ${formatDateFilterLabel(dateFilter)}` : ''}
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

      {/* 2. Top KPI Cards (Compactas) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
        
        {/* Card 1: Mis Comisiones (S/ 500 por lote vendido) */}
        <div className="clean-card" style={{ padding: '11px 14px', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--slate-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isAdmin ? 'Comisiones por Ventas' : 'Mis Comisiones'}
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 900, color: '#047857', letterSpacing: '-0.02em', lineHeight: 1.2, marginTop: '2px' }}>
              S/ {metrics.totalComisiones.toLocaleString('es-PE')}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--slate-600)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '2px', fontWeight: 700 }}>
              <span style={{ color: '#047857' }}>Pagado: S/ {metrics.comisionesPagadas.toLocaleString('es-PE')}</span>
              <span style={{ color: '#b45309' }}>Pendiente: S/ {metrics.comisionesPendientes.toLocaleString('es-PE')}</span>
            </div>
          </div>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#047857', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Award size={17} strokeWidth={2.3} />
          </div>
        </div>

        {/* Card 2: Total Recaudado en Separaciones */}
        <div className="clean-card" style={{ padding: '11px 14px', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--slate-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Separaciones de Lotes
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 900, color: '#7e22ce', letterSpacing: '-0.02em', lineHeight: 1.2, marginTop: '2px' }}>
              S/ {metrics.totalSeparacionesMonto.toLocaleString('es-PE')}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--slate-500)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
              <Clock size={11} color="#9333ea" />
              <span><strong>{metrics.separacionesCount}</strong> {metrics.separacionesCount === 1 ? 'separación activa' : 'separaciones activas'}</span>
            </div>
          </div>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#7e22ce', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <BookmarkCheck size={17} strokeWidth={2.3} />
          </div>
        </div>

        {/* Card 3: Resumen de Operaciones (Lotes) */}
        <div className="clean-card" style={{ padding: '11px 14px', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--slate-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isAdmin ? 'Total Operaciones' : 'Mis Operaciones'}
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 900, color: '#1d4ed8', letterSpacing: '-0.02em', lineHeight: 1.2, marginTop: '2px' }}>
              {metrics.totalCount} {metrics.totalCount === 1 ? 'lote' : 'lotes'}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--slate-500)', marginTop: '2px', fontWeight: 600 }}>
              {metrics.ventasCount} ventas • {metrics.separacionesCount} separaciones
            </div>
          </div>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Handshake size={17} strokeWidth={2.3} />
          </div>
        </div>
      </div>

      {/* 3. Barra de Filtros Compacta y Ordenada (1 sola fila) */}
      <div className="clean-card" style={{ padding: '9px 12px', borderRadius: '13px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap'
        }}>
          {/* Sub-tabs: Todas | Ventas | Separaciones */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: 'var(--slate-100)', padding: '3px', borderRadius: '10px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              style={{
                border: 'none',
                background: typeFilter === 'all' ? '#ffffff' : 'transparent',
                color: typeFilter === 'all' ? 'var(--text-main)' : 'var(--slate-600)',
                fontWeight: 700,
                fontSize: '0.73rem',
                height: '26px',
                padding: '0 9px',
                borderRadius: '7px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                boxShadow: typeFilter === 'all' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <span>Todas</span>
              <span style={{
                fontSize: '0.65rem',
                background: typeFilter === 'all' ? 'var(--slate-100)' : 'rgba(0,0,0,0.06)',
                padding: '1px 5px',
                borderRadius: '999px',
                fontWeight: 800
              }}>
                {metrics.totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTypeFilter('cerrado')}
              style={{
                border: 'none',
                background: typeFilter === 'cerrado' ? '#ffffff' : 'transparent',
                color: typeFilter === 'cerrado' ? '#047857' : 'var(--slate-600)',
                fontWeight: 700,
                fontSize: '0.73rem',
                height: '26px',
                padding: '0 9px',
                borderRadius: '7px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                boxShadow: typeFilter === 'cerrado' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <Award size={12} color="#059669" />
              <span>Ventas</span>
              <span style={{
                fontSize: '0.65rem',
                background: typeFilter === 'cerrado' ? '#ecfdf5' : 'rgba(0,0,0,0.06)',
                color: '#047857',
                padding: '1px 5px',
                borderRadius: '999px',
                fontWeight: 800
              }}>
                {metrics.ventasCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTypeFilter('separado')}
              style={{
                border: 'none',
                background: typeFilter === 'separado' ? '#ffffff' : 'transparent',
                color: typeFilter === 'separado' ? '#7e22ce' : 'var(--slate-600)',
                fontWeight: 700,
                fontSize: '0.73rem',
                height: '26px',
                padding: '0 9px',
                borderRadius: '7px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                boxShadow: typeFilter === 'separado' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <BookmarkCheck size={12} color="#9333ea" />
              <span>Separaciones</span>
              <span style={{
                fontSize: '0.65rem',
                background: typeFilter === 'separado' ? '#faf5ff' : 'rgba(0,0,0,0.06)',
                color: '#7e22ce',
                padding: '1px 5px',
                borderRadius: '999px',
                fontWeight: 800
              }}>
                {metrics.separacionesCount}
              </span>
            </button>
          </div>

          {/* Buscador */}
          <div style={{ position: 'relative', flex: '1 1 170px', minWidth: '150px' }}>
            <input
              type="text"
              placeholder="Buscar cliente, lote, teléfono..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ width: '100%', height: '32px', borderRadius: '9px', fontSize: '0.75rem', padding: '0 10px 0 30px' }}
            />
            <Search size={13} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          </div>

          {/* Filtro Mes / Fecha */}
          <DateFilterPopover
            value={dateFilter}
            onChange={setDateFilter}
            placeholder="Mes / Fecha"
            title="Filtrar por Fecha de Venta / Sep."
          />

          {/* Filtro Proyecto */}
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', height: '32px', padding: '0 26px 0 9px', fontSize: '0.74rem', borderRadius: '9px', fontWeight: 700 }}
          >
            <option value="all">Todos los Proyectos</option>
            <option value="JARDINES DEL SOL">Jardines del Sol</option>
            <option value="LOTEZASO">Lotezaso</option>
          </select>

          {/* Admin: Filtro Asesor */}
          {isAdmin && (
            <select
              value={advisorFilter}
              onChange={(e) => setAdvisorFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', height: '32px', padding: '0 26px 0 9px', fontSize: '0.74rem', borderRadius: '9px', fontWeight: 700 }}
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

      {/* 4. Tabla de Ventas y Separaciones */}
      <div className="clean-card" style={{ overflow: 'hidden', borderRadius: '18px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.67rem', textTransform: 'uppercase', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                <th style={{ padding: '8px 12px' }}>Cliente</th>
                <th style={{ padding: '8px 10px' }}>Contacto</th>
                <th style={{ padding: '8px 10px', textAlign: 'center' }}>Proyecto</th>
                <th style={{ padding: '8px 10px', textAlign: 'center' }}>Campaña</th>
                <th style={{ padding: '8px 10px', textAlign: 'center' }}>Operación</th>
                <th style={{ padding: '8px 10px' }}>Monto (S/.)</th>
                {isAdmin ? (
                  <th style={{ padding: '8px 10px' }}>Asesor</th>
                ) : (
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Comisión</th>
                )}
                <th style={{ padding: '8px 10px' }}>Fecha</th>
                <th style={{ padding: '8px 12px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredOperations.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '60px 20px', textAlign: 'center' }}>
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
                  const singleProject = resolveSingleLeadProject(lead);
                  const projectDocLabel = singleProject === 'lotezaso' ? 'Lotezaso' : 'Jardines del Sol';
                  const canOpenExpediente = Boolean(singleProject && hasCompletedInitial(lead) && onOpenExpedienteModal);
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
                      style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.1s ease' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--slate-50)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                    >
                      {/* Cliente */}
                      <td style={{ padding: '6px 12px', maxWidth: '185px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.78rem', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={lead.clientName}>
                          {lead.clientName}
                        </div>
                        <div style={{ fontSize: '0.66rem', color: 'var(--slate-500)', lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '1px' }}>
                          {lead.origin}
                        </div>
                      </td>

                      {/* WhatsApp / Contacto */}
                      <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                        <div style={{
                          fontFamily: 'monospace',
                          fontSize: '0.76rem',
                          color: isUsername ? '#047857' : 'var(--slate-700)',
                          fontWeight: isUsername ? 700 : 500
                        }}>
                          {contactDisplay}
                        </div>
                      </td>

                      {/* Proyecto */}
                      <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center' }}>
                          {renderProjectBadge(lead) || (
                            <span style={{ fontSize: '0.74rem', color: 'var(--slate-700)', fontWeight: 600 }}>
                              {lead.interest || 'Ecosol'}
                            </span>
                          )}
                          {lead.mz && lead.lote && (
                            <div style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              color: 'var(--slate-600)',
                              lineHeight: 1.1,
                              whiteSpace: 'nowrap'
                            }}>
                              Mz {lead.mz} - Lt {lead.lote}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Campaña */}
                      <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {renderCampaignBadge(lead) || (
                          <span style={{ fontSize: '0.68rem', color: 'var(--slate-400)', fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                            Sin campaña
                          </span>
                        )}
                      </td>

                      {/* Tipo de Operación */}
                      <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {isVenta ? (
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            background: '#047857',
                            color: '#ffffff',
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            whiteSpace: 'nowrap',
                            lineHeight: 1.2
                          }}>
                            Venta Cerrada
                          </span>
                        ) : (
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            background: '#7e22ce',
                            color: '#ffffff',
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            whiteSpace: 'nowrap',
                            lineHeight: 1.2
                          }}>
                            Separado
                          </span>
                        )}
                      </td>

                      {/* Monto Registrado (S/.) */}
                      <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                        {(() => {
                          const listPrice = Number(lead.lotPrice || 0);
                          const soldPrice = Number(lead.estimatedAmount || listPrice || 0);
                          const hasDiffPrice = listPrice > 0 && soldPrice > 0 && listPrice !== soldPrice;

                          if (isVenta) {
                            return (
                              <div>
                                <div style={{ fontSize: '0.77rem', fontWeight: 800, color: '#047857', lineHeight: 1.15 }}>
                                  S/ {soldPrice.toLocaleString('es-PE')}
                                </div>
                                {listPrice > 0 && (
                                  <div style={{
                                    fontSize: '0.64rem',
                                    color: 'var(--slate-500)',
                                    fontWeight: 600,
                                    textDecoration: hasDiffPrice ? 'line-through' : 'none',
                                    lineHeight: 1.1
                                  }}>
                                    Lista: S/ {listPrice.toLocaleString('es-PE')}
                                  </div>
                                )}
                                {lead.saleType !== 'contado' && Number(lead.initialPayment) > 0 && (
                                  <div style={{ fontSize: '0.64rem', color: '#0f172a', fontWeight: 700, lineHeight: 1.1 }}>
                                    Inicial: S/ {Number(lead.initialPayment).toLocaleString('es-PE')}
                                  </div>
                                )}
                                {lead.saleType === 'contado' && (
                                  <div style={{ fontSize: '0.64rem', color: '#0f766e', fontWeight: 700, lineHeight: 1.1 }}>
                                    Al contado
                                  </div>
                                )}
                                {lead.depositAmount > 0 && (
                                  <div style={{ fontSize: '0.64rem', color: '#7e22ce', fontWeight: 600, lineHeight: 1.1 }}>
                                    Sep: S/ {lead.depositAmount.toLocaleString('es-PE')}
                                  </div>
                                )}
                              </div>
                            );
                          }

                          return (
                            <div>
                              <div style={{ fontSize: '0.77rem', fontWeight: 800, color: '#7e22ce', lineHeight: 1.15 }}>
                                Sep: S/ {(lead.depositAmount || 0).toLocaleString('es-PE')}
                              </div>
                              {soldPrice > 0 && (
                                <div style={{ fontSize: '0.65rem', color: '#047857', fontWeight: 700, lineHeight: 1.1 }}>
                                  Pactado: S/ {soldPrice.toLocaleString('es-PE')}
                                </div>
                              )}
                              {listPrice > 0 && (
                                <div style={{
                                  fontSize: '0.64rem',
                                  color: 'var(--slate-500)',
                                  fontWeight: 600,
                                  textDecoration: hasDiffPrice ? 'line-through' : 'none',
                                  lineHeight: 1.1
                                }}>
                                  Lista: S/ {listPrice.toLocaleString('es-PE')}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Asesor Comercial (Admin) o Estado de Comisión solo lectura (Asesor) */}
                      {isAdmin ? (
                        <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 600, color: 'var(--slate-800)', fontSize: '0.74rem' }}>
                            {lead.advisorName || 'Sin Asignar'}
                          </div>
                        </td>
                      ) : (
                        <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {isVenta ? (
                            (() => {
                              const isPaid = lead.commissionData?.advisorStatus === 'pagado';
                              const amt = Number(lead.commissionData?.advisorAmount) || 500;
                              const paidDateRaw = lead.commissionData?.advisorUpdatedAt;
                              let dateLabel = '';
                              if (paidDateRaw && /^\d{4}-\d{2}-\d{2}$/.test(String(paidDateRaw))) {
                                const [yy, mm, dd] = String(paidDateRaw).split('-').map(Number);
                                dateLabel = new Date(yy, mm - 1, dd).toLocaleDateString('es-PE', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                });
                              }
                              const tooltip = isPaid
                                ? `Comisión S/ ${amt.toLocaleString('es-PE')} pagada${dateLabel ? ` el ${dateLabel}` : ''}`
                                : `Comisión S/ ${amt.toLocaleString('es-PE')} pendiente de pago`;

                              return (
                                <span
                                  title={tooltip}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    height: '22px',
                                    padding: '0 8px',
                                    borderRadius: '9999px',
                                    background: isPaid ? '#047857' : '#b45309',
                                    color: '#ffffff',
                                    fontSize: '0.67rem',
                                    fontWeight: 800,
                                    whiteSpace: 'nowrap',
                                    cursor: 'default',
                                    userSelect: 'none'
                                  }}
                                >
                                  {isPaid ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                                  <span>{isPaid ? 'Pagado' : 'Pendiente'}</span>
                                </span>
                              );
                            })()
                          ) : (
                            <span
                              title="La comisión aplica al cerrar la venta"
                              style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8' }}
                            >
                              —
                            </span>
                          )}
                        </td>
                      )}

                      {/* Fecha de Venta / Separación */}
                      <td style={{ padding: '6px 10px', color: 'var(--slate-500)', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={11} color="var(--slate-400)" />
                          <span>
                            {new Date(getOperationDate(lead)).toLocaleDateString('es-PE', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Acciones */}
                      <td style={{ padding: '6px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <a
                            href={wspUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm"
                            title="Abrir WhatsApp"
                            style={{
                              width: '27px',
                              height: '27px',
                              padding: 0,
                              borderRadius: '8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textDecoration: 'none'
                            }}
                          >
                            <MessageCircle size={13} color="#16a34a" />
                          </a>

                          {singleProject && onOpenConvenioModal && (
                            <button
                              type="button"
                              onClick={() => onOpenConvenioModal(lead)}
                              className="btn btn-secondary btn-sm"
                              title={`Convenio ${projectDocLabel} (PDF)`}
                              style={{
                                minWidth: '30px',
                                height: '27px',
                                padding: '0 6px',
                                borderRadius: '8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                letterSpacing: '0.02em',
                                background: '#7e22ce',
                                color: '#ffffff',
                                border: 'none',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer'
                              }}
                            >
                              CV
                            </button>
                          )}

                          {singleProject && isVenta && onOpenChecklistModal && (
                            <button
                              type="button"
                              onClick={() => onOpenChecklistModal(lead)}
                              className="btn btn-secondary btn-sm"
                              title={`Check List ${projectDocLabel} (PDF)`}
                              style={{
                                minWidth: '30px',
                                height: '27px',
                                padding: '0 6px',
                                borderRadius: '8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                letterSpacing: '0.02em',
                                background: '#c2410c',
                                color: '#ffffff',
                                border: 'none',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer'
                              }}
                            >
                              CL
                            </button>
                          )}

                          {canOpenExpediente && (
                            <button
                              type="button"
                              onClick={() => onOpenExpedienteModal(lead)}
                              className="btn btn-secondary btn-sm"
                              title={`Editor PDF ${projectDocLabel} (Convenio + Check List + Anexos A4)`}
                              style={{
                                minWidth: '34px',
                                height: '27px',
                                padding: '0 7px',
                                borderRadius: '8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                letterSpacing: '0.02em',
                                background: '#1d4ed8',
                                color: '#ffffff',
                                border: 'none',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer'
                              }}
                            >
                              PDF
                            </button>
                          )}

                          <button
                            onClick={() => onOpenActivityModal(lead)}
                            className="btn btn-secondary btn-sm"
                            title="Registrar nota o gestión"
                            style={{
                              height: '27px',
                              padding: '0 8px',
                              borderRadius: '8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.72rem',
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
                              width: '27px',
                              height: '27px',
                              padding: 0,
                              borderRadius: '8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Eye size={13} />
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
