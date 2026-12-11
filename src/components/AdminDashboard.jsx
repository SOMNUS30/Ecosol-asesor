import React, { useState } from 'react';
import { 
  Users, 
  MessageCircle, 
  Phone, 
  Search, 
  Filter, 
  TrendingUp, 
  Plus, 
  Eye, 
  Clock, 
  Award, 
  Bookmark, 
  ArrowRight,
  Sparkles,
  Trash2,
  SunMedium,
  Landmark,
  Megaphone,
  FileSignature
} from 'lucide-react';
import { getCampaignBadgeStyle, formatWhatsAppDisplay, getWhatsAppUrl, matchesContactSearch } from '../services/storage';
import DateFilterPopover, { matchesDateFilter } from './DateFilterPopover';

function AdminDashboard({ 
  currentTab,
  leads, 
  users, 
  onOpenRegisterModal, 
  onSelectLead, 
  onOpenActivityModal, 
  onReassignLead,
  onRequestDelete,
  onOpenConvenioModal,
  currentUser 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [advisorFilter, setAdvisorFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState({ month: '', from: '', to: '' });

  const activeAdvisors = users.filter(u => u.role === 'asesor' && u.active);
  const allCampaigns = Array.from(new Set(leads.map(l => l.campaign).filter(Boolean)));

  // KPIs
  const totalLeads = leads.length;
  const nuevosLeads = leads.filter(l => l.status === 'nuevo').length;
  const enGestionLeads = leads.filter(l => l.status === 'en_gestion').length;
  const separadosLeads = leads.filter(l => l.status === 'separado');
  const cerradosLeads = leads.filter(l => l.status === 'cerrado');

  const totalSeparadoAmount = separadosLeads.reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);
  const totalCerradoAmount = cerradosLeads.reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
  const conversionRate = totalLeads > 0 ? Math.round((cerradosLeads.length / totalLeads) * 100) : 0;

  // Filtered Leads
  const filteredLeads = leads.filter(lead => {
    const q = searchTerm.trim().toLowerCase();
    const lotLabel = lead.mz && lead.lote ? `mz ${lead.mz} lote ${lead.lote}` : '';
    const matchesSearch = !q ||
      (lead.clientName || '').toLowerCase().includes(q) ||
      matchesContactSearch(lead.phone, searchTerm) ||
      (lead.interest || '').toLowerCase().includes(q) ||
      (lead.campaign || '').toLowerCase().includes(q) ||
      lotLabel.toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const matchesAdvisor = advisorFilter === 'all' || lead.advisorId === advisorFilter;
    const matchesProject = projectFilter === 'all' || 
      (lead.project && lead.project.toUpperCase().includes(projectFilter.toUpperCase())) ||
      (lead.interest && lead.interest.toUpperCase().includes(projectFilter.toUpperCase()));
    const matchesCampaign = campaignFilter === 'all' || lead.campaign === campaignFilter;
    const matchesSource =
      sourceFilter === 'all' ||
      (sourceFilter === 'propio' ? Boolean(lead.isSelfGenerated) : !lead.isSelfGenerated);
    const matchesDate = matchesDateFilter(lead.createdAt, dateFilter);

    return matchesSearch && matchesStatus && matchesAdvisor && matchesProject && matchesCampaign && matchesSource && matchesDate;
  });

  const renderSourceBadge = (lead) => {
    const isPropio = Boolean(lead.isSelfGenerated);
    return (
      <span
        style={{
          fontSize: '0.64rem',
          fontWeight: 800,
          background: isPropio ? '#1d4ed8' : '#334155',
          color: '#ffffff',
          padding: '2px 8px',
          borderRadius: '9999px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          whiteSpace: 'nowrap',
          lineHeight: 1.2
        }}
        title={isPropio ? 'Creado por el asesor' : 'Derivado / asignado por administración'}
      >
        {isPropio ? 'Propio' : 'Derivado'}
      </span>
    );
  };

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

  const getStatusBadge = (status) => {
    const compactStyle = { fontSize: '0.68rem', padding: '2px 8px', whiteSpace: 'nowrap', lineHeight: 1.2 };
    switch (status) {
      case 'nuevo':
        return <span className="badge badge-nuevo" style={compactStyle}>Nuevo</span>;
      case 'en_gestion':
        return <span className="badge badge-en-gestion" style={compactStyle}>En Gestión</span>;
      case 'separado':
        return <span className="badge badge-separado" style={compactStyle}>Separado</span>;
      case 'cerrado':
        return <span className="badge badge-cerrado" style={compactStyle}>Cerrado</span>;
      case 'descartado':
        return <span className="badge badge-descartado" style={compactStyle}>Descartado</span>;
      default:
        return <span className="badge" style={compactStyle}>{status}</span>;
    }
  };

  /* ==========================================================
     VISTA 1: RESUMEN GENERAL (DASHBOARD)
  ========================================================== */
  if (currentTab === 'dashboard') {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* KPI Cards Row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px'
        }}>
          <div className="clean-card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Leads Recibidos
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
              {totalLeads}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)', marginTop: '4px' }}>
              {nuevosLeads} por contactar
            </div>
          </div>

          <div className="clean-card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              En Gestión Activa
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
              {enGestionLeads}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)', marginTop: '4px' }}>
              En seguimiento telefónico / WSP
            </div>
          </div>

          <div className="clean-card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Lotes Separados
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
              {separadosLeads.length}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#7e22ce', fontWeight: 600, marginTop: '4px' }}>
              S/ {totalSeparadoAmount.toLocaleString('es-PE')} en reservas
            </div>
          </div>

          <div className="clean-card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ventas Concretadas
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
              {cerradosLeads.length}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600, marginTop: '4px' }}>
              S/ {totalCerradoAmount.toLocaleString('es-PE')} facturado
            </div>
          </div>

          <div className="clean-card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tasa de Conversión
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
              {conversionRate}%
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)', marginTop: '4px' }}>
              De lead ingresado a venta
            </div>
          </div>
        </div>

        {/* Advisor Performance Summary */}
        <div className="clean-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Rendimiento Comercial por Asesor
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                Balance de leads repartidos y ventas cerradas
              </p>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Asesor</th>
                  <th style={{ padding: '10px 14px' }}>Leads Asignados</th>
                  <th style={{ padding: '10px 14px' }}>En Gestión</th>
                  <th style={{ padding: '10px 14px' }}>Separados</th>
                  <th style={{ padding: '10px 14px' }}>Cerrados</th>
                  <th style={{ padding: '10px 14px' }}>Monto Generado</th>
                  <th style={{ padding: '10px 14px' }}>Conversión</th>
                </tr>
              </thead>
              <tbody>
                {activeAdvisors.map(adv => {
                  const advLeads = leads.filter(l => l.advisorId === adv.id);
                  const advCerrados = advLeads.filter(l => l.status === 'cerrado').length;
                  const advSeparados = advLeads.filter(l => l.status === 'separado').length;
                  const advGestion = advLeads.filter(l => l.status === 'en_gestion').length;
                  const advMonto = advLeads
                    .filter(l => l.status === 'cerrado')
                    .reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
                  const rate = advLeads.length > 0 ? Math.round((advCerrados / advLeads.length) * 100) : 0;

                  return (
                    <tr key={adv.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ width: '26px', height: '26px', borderRadius: '6px', background: adv.avatarColor || 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>
                            {adv.name.charAt(0)}
                          </span>
                          <span>{adv.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{advLeads.length}</td>
                      <td style={{ padding: '12px 14px', color: '#b45309' }}>{advGestion}</td>
                      <td style={{ padding: '12px 14px', color: '#7e22ce', fontWeight: 600 }}>{advSeparados}</td>
                      <td style={{ padding: '12px 14px', color: 'var(--primary)', fontWeight: 700 }}>{advCerrados}</td>
                      <td style={{ padding: '12px 14px', fontWeight: 700 }}>S/ {advMonto.toLocaleString('es-PE')}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ fontWeight: 700, color: rate > 30 ? 'var(--primary)' : 'var(--slate-600)' }}>
                          {rate}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="clean-card" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '14px' }}>
            Últimas Gestiones Registradas
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {leads.flatMap(l => (l.activities || []).map(a => ({ ...a, leadName: l.clientName, leadId: l.id })))
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .slice(0, 5)
              .map(act => (
                <div key={act.id} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--slate-50)', borderRadius: '8px', border: '1px solid var(--border-color)', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>{act.author}</strong>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>en prospecto <strong>{act.leadName}</strong></span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--slate-600)', margin: '4px 0 0 0' }}>
                      {act.text}
                    </p>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--slate-400)', whiteSpace: 'nowrap' }}>
                    {new Date(act.date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================
     VISTA 2: BANDEJA DE LEADS (TABLA MINIMALISTA)
  ========================================================== */
  if (currentTab === 'leads') {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Search & Filter Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          {/* Search Input */}
          <div style={{ position: 'relative', flex: 1, minWidth: '240px', maxWidth: '380px' }}>
            <input
              type="text"
              placeholder="Buscar por cliente, teléfono o lote..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '38px', borderRadius: '16px' }}
            />
            <Search size={16} color="var(--slate-400)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem', borderRadius: '16px', fontWeight: 600 }}
            >
              <option value="all">Todos los Proyectos</option>
              <option value="JARDINES DEL SOL">Jardines del Sol</option>
              <option value="LOTEZASO">Lotezaso</option>
            </select>

            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem', borderRadius: '16px', fontWeight: 600 }}
            >
              <option value="all">Todas las Campañas</option>
              {allCampaigns.map(camp => (
                <option key={camp} value={camp}>
                  {camp}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem', borderRadius: '16px', fontWeight: 600 }}
            >
              <option value="all">Todos los Estados</option>
              <option value="nuevo">Nuevos</option>
              <option value="en_gestion">En Negociación / Visitas</option>
              <option value="separado">Lotes Separados</option>
              <option value="cerrado">Lotes Vendidos</option>
              <option value="descartado">Descartados</option>
            </select>

            <DateFilterPopover
              value={dateFilter}
              onChange={setDateFilter}
              placeholder="Fecha creación"
              title="Fecha de Creación del Lead"
            />

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem', borderRadius: '16px', fontWeight: 600 }}
            >
              <option value="all">Todos (Derivado / Propio)</option>
              <option value="derivado">Derivado (Admin)</option>
              <option value="propio">Propio (Asesor)</option>
            </select>

            <select
              value={advisorFilter}
              onChange={(e) => setAdvisorFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem', borderRadius: '16px', fontWeight: 600 }}
            >
              <option value="all">Todos los Asesores</option>
              {activeAdvisors.map(adv => (
                <option key={adv.id} value={adv.id}>
                  {adv.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Minimalist Compact Table */}
        <div className="clean-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.67rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  <th style={{ padding: '8px 12px', whiteSpace: 'nowrap' }}>Cliente</th>
                  <th style={{ padding: '8px 8px', textAlign: 'center', whiteSpace: 'nowrap' }}>Tipo</th>
                  <th style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>WhatsApp</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>Proyecto</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>Campaña</th>
                  <th style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>Asesor</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>Estado</th>
                  <th style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>Precio / Sep.</th>
                  <th style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>Fecha</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: '32px', textAlign: 'center', color: 'var(--slate-400)' }}>
                      No hay prospectos que coincidan con los criterios.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map(lead => {
                    const isUsername = lead.phone && (lead.phone.startsWith('@') || /[a-zA-Z]/.test(lead.phone));
                    const contactDisplay = formatWhatsAppDisplay(lead.phone);
                    const greetingName = lead.clientName && lead.clientName !== 'SIN NOMBRE' ? `Hola ${lead.clientName}` : 'Hola';
                    const wspUrl = getWhatsAppUrl(lead.phone, `${greetingName}, te saluda ${currentUser.name} de Ecosol.`);

                    return (
                      <tr
                        key={lead.id}
                        style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.1s ease' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--slate-50)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                      >
                        {/* Name & Origin */}
                        <td style={{ padding: '6px 12px', maxWidth: '190px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.78rem', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={lead.clientName}>
                            {lead.clientName}
                          </div>
                          <div style={{ fontSize: '0.66rem', color: 'var(--slate-500)', lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '1px' }}>
                            {lead.origin}
                          </div>
                        </td>

                        {/* Tipo: Derivado vs Propio */}
                        <td style={{ padding: '6px 8px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {renderSourceBadge(lead)}
                        </td>

                        {/* WhatsApp / Phone */}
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

                        {/* Project */}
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

                        {/* Campaign */}
                        <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {renderCampaignBadge(lead) || (
                            <span style={{ fontSize: '0.68rem', color: 'var(--slate-400)', fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                              Directo / Orgánico
                            </span>
                          )}
                        </td>

                        {/* Asesor Reassignment Dropdown */}
                        <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                          <select
                            value={lead.advisorId}
                            onChange={(e) => onReassignLead(lead.id, e.target.value)}
                            style={{
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              background: 'transparent',
                              border: '1px solid transparent',
                              borderRadius: '6px',
                              padding: '2px 4px',
                              cursor: 'pointer',
                              outline: 'none',
                              color: 'var(--slate-800)',
                              maxWidth: '150px'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.border = '1px solid var(--border-color)';
                              e.currentTarget.style.background = '#ffffff';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.border = '1px solid transparent';
                              e.currentTarget.style.background = 'transparent';
                            }}
                            title="Cambiar asesor asignado"
                          >
                            {activeAdvisors.map(adv => (
                              <option key={adv.id} value={adv.id}>
                                {adv.name}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Status */}
                        <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {getStatusBadge(lead.status)}
                        </td>

                        {/* Presupuesto */}
                        <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.77rem', lineHeight: 1.15 }}>
                            S/ {(lead.estimatedAmount || 0).toLocaleString('es-PE')}
                          </div>
                          {lead.lotPrice > 0 && Number(lead.lotPrice) !== Number(lead.estimatedAmount) && (
                            <div style={{ fontSize: '0.65rem', color: 'var(--slate-500)', fontWeight: 600, textDecoration: 'line-through', lineHeight: 1.1 }}>
                              Lista: S/ {Number(lead.lotPrice).toLocaleString('es-PE')}
                            </div>
                          )}
                          {lead.depositAmount > 0 && (
                            <div style={{ fontSize: '0.65rem', color: '#7e22ce', fontWeight: 600, lineHeight: 1.1 }}>
                              Sep: S/ {(lead.depositAmount || 0).toLocaleString('es-PE')}
                            </div>
                          )}
                        </td>

                        {/* Fecha creación */}
                        <td style={{ padding: '6px 10px', color: 'var(--slate-500)', fontSize: '0.71rem', whiteSpace: 'nowrap' }}>
                          {lead.createdAt
                            ? new Date(lead.createdAt).toLocaleDateString('es-PE', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })
                            : '-'}
                        </td>

                        {/* Actions */}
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

                            {lead.status === 'separado' && onOpenConvenioModal && (
                              <button
                                type="button"
                                onClick={() => onOpenConvenioModal(lead)}
                                className="btn btn-secondary btn-sm"
                                title="Generar Convenio Privado de Reservación (PDF)"
                                style={{
                                  height: '27px',
                                  padding: '0 8px',
                                  borderRadius: '8px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  background: '#7e22ce',
                                  color: '#ffffff',
                                  border: 'none',
                                  whiteSpace: 'nowrap',
                                  cursor: 'pointer'
                                }}
                              >
                                <FileSignature size={12} />
                                <span>Convenio</span>
                              </button>
                            )}

                            <button
                              onClick={() => onOpenActivityModal(lead)}
                              className="btn btn-secondary btn-sm"
                              title="Registrar nota o cambio de estado"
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
                              title="Ver ficha completa"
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

                            <button
                              onClick={() => onRequestDelete(lead)}
                              className="btn btn-secondary btn-sm"
                              title="Eliminar prospecto"
                              style={{
                                width: '27px',
                                height: '27px',
                                padding: 0,
                                borderRadius: '8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#dc2626',
                                borderColor: '#fca5a5'
                              }}
                            >
                              <Trash2 size={13} />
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

  /* ==========================================================
     VISTA 3: PIPELINE KANBAN (Soft Elevated UI)
  ========================================================== */
  return (
    <div className="animate-fade-in" style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
      gap: '18px',
      alignItems: 'start'
    }}>
      {[
        { id: 'nuevo', title: 'Nuevos', countColor: '#065f46', badgeClass: 'badge-nuevo' },
        { id: 'en_gestion', title: 'En Gestión', countColor: '#92400e', badgeClass: 'badge-en-gestion' },
        { id: 'separado', title: 'Separados', countColor: '#6b21a8', badgeClass: 'badge-separado' },
        { id: 'cerrado', title: 'Ventas Cerradas', countColor: '#14532d', badgeClass: 'badge-cerrado' },
        { id: 'descartado', title: 'Descartados', countColor: '#475569', badgeClass: 'badge-descartado' }
      ].map(col => {
        const colLeads = leads.filter(l => l.status === col.id);

        return (
          <div
            key={col.id}
            style={{
              background: '#f8fafc',
              borderRadius: '24px',
              padding: '16px',
              border: '1px solid var(--border-color)',
              minHeight: '480px',
              boxShadow: 'var(--shadow-card)'
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
              paddingBottom: '10px',
              borderBottom: '1px solid var(--border-color)'
            }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
                {col.title}
              </span>
              <span className={`badge ${col.badgeClass}`}>
                {colLeads.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {colLeads.map(lead => (
                <div
                  key={lead.id}
                  className="clean-card"
                  style={{
                    padding: '16px',
                    borderRadius: '18px',
                    cursor: 'pointer'
                  }}
                  onClick={() => onSelectLead(lead)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-main)' }}>
                      {lead.clientName}
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--primary)' }}>
                      S/ {(lead.estimatedAmount || 0).toLocaleString('es-PE')}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    {renderSourceBadge(lead)}
                    {renderProjectBadge(lead)}
                    {renderCampaignBadge(lead)}
                  </div>

                  {lead.mz && lead.lote && (
                    <p style={{ fontSize: '0.77rem', color: 'var(--slate-600)', fontWeight: 700, margin: '0 0 10px 0', lineHeight: 1.35 }}>
                      Mz {lead.mz} - Lote {lead.lote}
                    </p>
                  )}

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.74rem',
                    color: 'var(--slate-500)',
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="badge badge-admin" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                        {lead.advisorName}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRequestDelete(lead);
                        }}
                        title="Eliminar lead"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#dc2626',
                          cursor: 'pointer',
                          padding: '3px',
                          display: 'flex',
                          alignItems: 'center',
                          borderRadius: '6px'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <span style={{ color: 'var(--primary)', fontWeight: 700 }}>Ver →</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default React.memo(AdminDashboard);
