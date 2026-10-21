import React, { useState } from 'react';
import { 
  Users, 
  MessageCircle, 
  Phone, 
  Search, 
  Filter, 
  DollarSign, 
  TrendingUp, 
  Plus, 
  Eye, 
  Clock, 
  Award, 
  Bookmark, 
  ArrowRight,
  Sparkles,
  Trash2
} from 'lucide-react';

export default function AdminDashboard({ 
  currentTab,
  leads, 
  users, 
  onOpenRegisterModal, 
  onSelectLead, 
  onOpenActivityModal, 
  onReassignLead,
  onRequestDelete,
  currentUser 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [advisorFilter, setAdvisorFilter] = useState('all');

  const activeAdvisors = users.filter(u => u.role === 'asesor' && u.active);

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
    const matchesSearch = 
      lead.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.phone.includes(searchTerm) ||
      lead.interest?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const matchesAdvisor = advisorFilter === 'all' || lead.advisorId === advisorFilter;

    return matchesSearch && matchesStatus && matchesAdvisor;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'nuevo':
        return <span className="badge badge-nuevo">Nuevo</span>;
      case 'en_gestion':
        return <span className="badge badge-en-gestion">En Gestión</span>;
      case 'separado':
        return <span className="badge badge-separado">Separado</span>;
      case 'cerrado':
        return <span className="badge badge-cerrado">Cerrado</span>;
      case 'descartado':
        return <span className="badge badge-descartado">Descartado</span>;
      default:
        return <span className="badge">{status}</span>;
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
              Separados con Seña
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
              style={{ paddingLeft: '34px' }}
            />
            <Search size={15} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '10px' }} />
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
            >
              <option value="all">Todos los Estados</option>
              <option value="nuevo">Nuevos</option>
              <option value="en_gestion">En Negociación / Visitas</option>
              <option value="separado">Lotes Separados</option>
              <option value="cerrado">Lotes Vendidos</option>
              <option value="descartado">Descartados</option>
            </select>

            <select
              value={advisorFilter}
              onChange={(e) => setAdvisorFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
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

        {/* Minimalist Table */}
        <div className="clean-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  <th style={{ padding: '12px 16px' }}>Cliente</th>
                  <th style={{ padding: '12px 14px' }}>Teléfono</th>
                  <th style={{ padding: '12px 14px' }}>Lote / Proyecto de Interés</th>
                  <th style={{ padding: '12px 14px' }}>Asesor Asignado</th>
                  <th style={{ padding: '12px 14px' }}>Estado</th>
                  <th style={{ padding: '12px 14px' }}>Precio Lote / Seña</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--slate-400)' }}>
                      No hay prospectos que coincidan con los criterios.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map(lead => {
                    const cleanPhone = lead.phone.replace(/[^0-9]/g, '');

                    return (
                      <tr
                        key={lead.id}
                        style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.1s ease' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--slate-50)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                      >
                        {/* Name & Origin */}
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                            {lead.clientName}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--slate-400)', marginTop: '1px' }}>
                            {lead.origin}
                          </div>
                        </td>

                        {/* Phone */}
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--slate-700)' }}>
                            +{cleanPhone}
                          </div>
                        </td>

                        {/* Project */}
                        <td style={{ padding: '12px 14px', maxWidth: '240px' }}>
                          <div style={{ fontSize: '0.82rem', color: 'var(--slate-700)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {lead.interest}
                          </div>
                        </td>

                        {/* Asesor Reassignment Dropdown */}
                        <td style={{ padding: '12px 14px' }}>
                          <select
                            value={lead.advisorId}
                            onChange={(e) => onReassignLead(lead.id, e.target.value)}
                            style={{
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              background: 'transparent',
                              border: '1px solid transparent',
                              borderRadius: '6px',
                              padding: '3px 6px',
                              cursor: 'pointer',
                              outline: 'none',
                              color: 'var(--slate-800)'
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
                        <td style={{ padding: '12px 14px' }}>
                          {getStatusBadge(lead.status)}
                        </td>

                        {/* Presupuesto */}
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.82rem' }}>
                            S/ {(lead.estimatedAmount || 0).toLocaleString('es-PE')}
                          </div>
                          {lead.depositAmount > 0 && (
                            <div style={{ fontSize: '0.72rem', color: '#7e22ce', fontWeight: 600 }}>
                              Seña: S/ {(lead.depositAmount || 0).toLocaleString('es-PE')}
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <a
                              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hola ${lead.clientName}, te saluda ${currentUser.name} de Ecosol.`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-secondary btn-sm"
                              title="Abrir WhatsApp"
                              style={{ textDecoration: 'none', padding: '4px 8px' }}
                            >
                              <MessageCircle size={14} color="#16a34a" />
                            </a>

                            <button
                              onClick={() => onOpenActivityModal(lead)}
                              className="btn btn-secondary btn-sm"
                              title="Registrar nota o cambio de estado"
                              style={{ padding: '4px 8px' }}
                            >
                              + Gestión
                            </button>

                            <button
                              onClick={() => onSelectLead(lead)}
                              className="btn btn-secondary btn-sm"
                              title="Ver ficha completa"
                              style={{ padding: '4px 8px' }}
                            >
                              <Eye size={14} />
                            </button>

                            <button
                              onClick={() => onRequestDelete(lead)}
                              className="btn btn-secondary btn-sm"
                              title="Eliminar prospecto"
                              style={{ padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                            >
                              <Trash2 size={14} />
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
     VISTA 3: PIPELINE KANBAN (MINIMALISTA)
  ========================================================== */
  return (
    <div className="animate-fade-in" style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
      gap: '14px',
      alignItems: 'start'
    }}>
      {[
        { id: 'nuevo', title: 'Nuevos', countColor: '#166534' },
        { id: 'en_gestion', title: 'En Gestión', countColor: '#b45309' },
        { id: 'separado', title: 'Separados', countColor: '#7e22ce' },
        { id: 'cerrado', title: 'Ventas Cerradas', countColor: '#047857' },
        { id: 'descartado', title: 'Descartados', countColor: '#64748b' }
      ].map(col => {
        const colLeads = leads.filter(l => l.status === col.id);

        return (
          <div
            key={col.id}
            style={{
              background: 'var(--slate-100)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px',
              border: '1px solid var(--border-color)',
              minHeight: '450px'
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '10px',
              paddingBottom: '8px',
              borderBottom: '1px solid var(--border-color)'
            }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {col.title}
              </span>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                background: '#ffffff',
                padding: '1px 6px',
                borderRadius: '999px',
                border: '1px solid var(--border-color)',
                color: col.countColor
              }}>
                {colLeads.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {colLeads.map(lead => (
                <div
                  key={lead.id}
                  className="clean-card"
                  style={{
                    padding: '12px',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease'
                  }}
                  onClick={() => onSelectLead(lead)}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)' }}>
                      {lead.clientName}
                    </span>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary)' }}>
                      S/ {(lead.estimatedAmount || 0).toLocaleString('es-PE')}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 8px 0', lineHeight: 1.3 }}>
                    {lead.interest}
                  </p>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.72rem',
                    color: 'var(--slate-500)',
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '6px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>{lead.advisorName}</span>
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
                          padding: '2px',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Ver →</span>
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
