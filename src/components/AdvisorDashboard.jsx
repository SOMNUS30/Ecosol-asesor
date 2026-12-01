import React, { useState } from 'react';
import { 
  MessageCircle, 
  Phone, 
  Clock, 
  PlusCircle, 
  Eye, 
  Search, 
  TrendingUp, 
  AlertCircle,
  Plus,
  UserPlus,
  Trash2,
  SunMedium,
  Landmark,
  Megaphone
} from 'lucide-react';
import { getCampaignBadgeStyle, formatWhatsAppDisplay, getWhatsAppUrl } from '../services/storage';

function AdvisorDashboard({ 
  currentTab,
  currentUser, 
  leads, 
  onSelectLead, 
  onOpenActivityModal,
  onOpenRegisterModal,
  onRequestDelete
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');

  // Filter only leads assigned to this advisor
  const myLeads = leads.filter(l => l.advisorId === currentUser.id);
  const allCampaigns = Array.from(new Set(myLeads.map(l => l.campaign).filter(Boolean)));

  const nuevosCount = myLeads.filter(l => l.status === 'nuevo').length;
  const enGestionCount = myLeads.filter(l => l.status === 'en_gestion').length;
  const separadosCount = myLeads.filter(l => l.status === 'separado').length;
  const cerradosCount = myLeads.filter(l => l.status === 'cerrado').length;

  const totalCerradoAmount = myLeads
    .filter(l => l.status === 'cerrado')
    .reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);

  const totalSeparadoAmount = myLeads
    .filter(l => l.status === 'separado')
    .reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);

  const filteredMyLeads = myLeads.filter(l => {
    const matchesSearch = 
      l.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm) ||
      l.interest?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.campaign?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    const matchesProject = projectFilter === 'all' || 
      (l.project && l.project.toUpperCase().includes(projectFilter.toUpperCase())) ||
      (l.interest && l.interest.toUpperCase().includes(projectFilter.toUpperCase()));
    const matchesCampaign = campaignFilter === 'all' || l.campaign === campaignFilter;

    return matchesSearch && matchesStatus && matchesProject && matchesCampaign;
  });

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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'nuevo':
        return <span className="badge badge-nuevo">Nuevo</span>;
      case 'en_gestion':
        return <span className="badge badge-en-gestion">En Seguimiento</span>;
      case 'separado':
        return <span className="badge badge-separado">Separado</span>;
      case 'cerrado':
        return <span className="badge badge-cerrado">Venta Cerrada</span>;
      case 'descartado':
        return <span className="badge badge-descartado">Descartado</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  /* Kanban View for Advisor */
  if (currentTab === 'kanban') {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Kanban Top Action Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div>
            <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Pipeline Inmobiliario de Mi Cartera
            </h3>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
              Arrastra o gestiona el progreso de cada cliente desde la consulta hasta la firma de minuta
            </p>
          </div>

          <button
            onClick={onOpenRegisterModal}
            className="btn btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              fontSize: '0.82rem',
              fontWeight: 700,
              borderRadius: '8px'
            }}
          >
            <UserPlus size={15} />
            <span>+ Añadir Lead Propio</span>
          </button>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '18px',
          alignItems: 'start'
        }}>
          {[
            { id: 'nuevo', title: 'Nuevos por Contactar', badgeClass: 'badge-nuevo' },
            { id: 'en_gestion', title: 'En Seguimiento', badgeClass: 'badge-en-gestion' },
            { id: 'separado', title: 'Lotes Separados', badgeClass: 'badge-separado' },
            { id: 'cerrado', title: 'Ventas Cerradas', badgeClass: 'badge-cerrado' },
            { id: 'descartado', title: 'Descartados', badgeClass: 'badge-descartado' }
          ].map(col => {
            const colLeads = myLeads.filter(l => l.status === col.id);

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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`badge ${col.badgeClass}`}>
                      {colLeads.length}
                    </span>
                    {col.id === 'nuevo' && (
                      <button
                        onClick={onOpenRegisterModal}
                        title="Añadir nuevo lead a esta etapa"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '3px'
                        }}
                      >
                        <Plus size={15} />
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {colLeads.length === 0 ? (
                    <div style={{
                      padding: '28px 14px',
                      textAlign: 'center',
                      fontSize: '0.76rem',
                      color: 'var(--slate-400)',
                      border: '1px dashed var(--border-color)',
                      borderRadius: '16px',
                      background: '#ffffff'
                    }}>
                      Sin prospectos en esta fase
                    </div>
                  ) : (
                    colLeads.map(lead => (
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

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '6px' }}>
                          {renderProjectBadge(lead)}
                          {renderCampaignBadge(lead)}
                        </div>

                        {(() => {
                          const rawInterest = (lead.interest || '').trim();
                          const cleanDetail = rawInterest
                            .replace(/jardines del sol/gi, '')
                            .replace(/lotezaso/gi, '')
                            .replace(/[•/&\-–]/g, '')
                            .trim();
                          if (!cleanDetail) return null;
                          return (
                            <p style={{ fontSize: '0.77rem', color: 'var(--text-muted)', fontWeight: 500, margin: '0 0 10px 0', lineHeight: 1.35 }}>
                              {cleanDetail}
                            </p>
                          );
                        })()}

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
                              +{lead.phone.replace(/[^0-9]/g, '')}
                            </span>
                            {lead.isSelfGenerated && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRequestDelete(lead);
                                }}
                                title="Eliminar prospecto propio"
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
                            )}
                          </div>
                          <span style={{ color: 'var(--primary)', fontWeight: 700 }}>Gestionar →</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* Default View: My Leads List */
  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Advisor Modern SaaS KPI Cards Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px'
      }}>
        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div className="squircle squircle-sm squircle-slate">
              <Eye size={16} strokeWidth={2.4} />
            </div>
            <span className="badge badge-admin">
              Total
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Mis Lotes Asignados
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px', lineHeight: 1.15 }}>
            {myLeads.length}
          </div>
        </div>

        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div className="squircle squircle-sm squircle-emerald">
              <Clock size={16} strokeWidth={2.4} />
            </div>
            <span className="badge badge-nuevo">
              Nuevos
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#065f46', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Por Contactar
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#047857', marginTop: '4px', lineHeight: 1.15 }}>
            {nuevosCount}
          </div>
        </div>

        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div className="squircle squircle-sm squircle-amber">
              <Phone size={16} strokeWidth={2.4} />
            </div>
            <span className="badge badge-en-gestion">
              En Trámite
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            En Seguimiento / Visitas
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#b45309', marginTop: '4px', lineHeight: 1.15 }}>
            {enGestionCount}
          </div>
        </div>

        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div className="squircle squircle-sm squircle-purple">
              <TrendingUp size={16} strokeWidth={2.4} />
            </div>
            <span className="badge badge-separado">
              Separaciones
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#6b21a8', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Lotes Separados
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#7e22ce', marginTop: '4px', lineHeight: 1.15 }}>
            {separadosCount}
          </div>
        </div>

        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div className="squircle squircle-sm squircle-teal">
              <PlusCircle size={16} strokeWidth={2.4} />
            </div>
            <span className="badge badge-cerrado">
              Firmados
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Lotes Vendidos
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--primary)', marginTop: '4px', lineHeight: 1.15 }}>
            {cerradosCount}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar with the "+ Añadir Lead Propio" Action */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '260px' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '380px' }}>
            <input
              type="text"
              placeholder="Buscar entre mis clientes de lotes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '38px', borderRadius: '16px' }}
            />
            <Search size={16} color="var(--slate-400)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
          </div>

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
            <option value="en_gestion">En Seguimiento / Visitas</option>
            <option value="separado">Lotes Separados</option>
            <option value="cerrado">Lotes Vendidos</option>
            <option value="descartado">Descartados</option>
          </select>
        </div>

        {/* Primary "+ Añadir Lead Propio" button in the "Mis Leads" section */}
        <button
          onClick={onOpenRegisterModal}
          className="btn btn-primary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '9px 18px',
            fontSize: '0.85rem',
            fontWeight: 700,
            borderRadius: '16px'
          }}
        >
          <UserPlus size={16} />
          <span>+ Añadir Mi Lead Propio</span>
        </button>
      </div>

      {/* Leads Table */}
      <div className="clean-card" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                <th style={{ padding: '12px 16px' }}>Cliente</th>
                <th style={{ padding: '12px 14px' }}>WhatsApp / Contacto</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>Proyecto</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>Campaña</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>Estado</th>
                <th style={{ padding: '12px 14px' }}>Precio Lote / Separación</th>
                <th style={{ padding: '12px 14px' }}>Última Nota / Visita</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredMyLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '48px 20px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <AlertCircle size={28} color="var(--slate-300)" />
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {myLeads.length === 0 
                          ? 'Aún no tienes prospectos en tu cartera' 
                          : 'No se encontraron prospectos con este filtro'}
                      </div>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0 0 10px 0', maxWidth: '340px' }}>
                        {myLeads.length === 0
                          ? 'Los prospectos asignados por administración o generados por tu propia prospección aparecerán aquí.'
                          : 'Prueba cambiando el término de búsqueda o seleccionando otro estado.'}
                      </p>
                      {myLeads.length === 0 && (
                        <button
                          onClick={onOpenRegisterModal}
                          className="btn btn-primary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <UserPlus size={14} />
                          <span>+ Registrar Mi Primer Lead</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredMyLeads.map(lead => {
                  const isUsername = lead.phone && (lead.phone.startsWith('@') || /[a-zA-Z]/.test(lead.phone));
                  const contactDisplay = formatWhatsAppDisplay(lead.phone);
                  const greeting = `Hola ${lead.clientName}, te saluda ${currentUser.name} de Ecosol Inmobiliaria. Te escribo con respecto a tu consulta sobre los lotes de terreno en venta. ¿En qué podemos ayudarte el día de hoy?`;
                  const wspUrl = getWhatsAppUrl(lead.phone, greeting);
                  const lastActivity = lead.activities?.[0];

                  return (
                    <tr
                      key={lead.id}
                      style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.1s ease' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--slate-50)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                    >
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                          {lead.clientName}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--slate-400)' }}>
                          {lead.origin}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <div style={{
                          fontFamily: 'monospace',
                          fontSize: '0.82rem',
                          color: isUsername ? '#047857' : 'var(--slate-700)',
                          fontWeight: isUsername ? 700 : 500
                        }}>
                          {contactDisplay}
                        </div>
                      </td>

                      {/* Project */}
                      <td style={{ padding: '12px 14px', maxWidth: '240px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'center' }}>
                          {renderProjectBadge(lead) || (
                            <span style={{ fontSize: '0.8rem', color: 'var(--slate-700)', fontWeight: 600 }}>
                              {lead.interest || 'Ecosol'}
                            </span>
                          )}
                          {lead.mz && lead.lote ? (
                            <div style={{
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: 'var(--slate-600)',
                              marginTop: '3px',
                              whiteSpace: 'nowrap'
                            }}>
                              Mz {lead.mz} - Lote {lead.lote}
                            </div>
                          ) : (
                            (() => {
                              const rawInterest = (lead.interest || '').trim();
                              const cleanDetail = rawInterest
                                .replace(/jardines del sol/gi, '')
                                .replace(/lotezaso/gi, '')
                                .replace(/ambos proyectos/gi, '')
                                .replace(/[•/&\-–]/g, '')
                                .trim();
                              if (!cleanDetail || /^(sin detalles?|ningun[oa]|ecosol|-)$/i.test(cleanDetail)) return null;
                              return (
                                <div style={{ fontSize: '0.73rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                                  {cleanDetail}
                                </div>
                              );
                            })()
                          )}
                        </div>
                      </td>

                      {/* Campaign */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        {renderCampaignBadge(lead) || (
                          <span style={{ fontSize: '0.74rem', color: 'var(--slate-400)', fontStyle: 'italic' }}>
                            Directo / Orgánico
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        {getStatusBadge(lead.status)}
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.82rem' }}>
                          S/ {(lead.estimatedAmount || 0).toLocaleString('es-PE')}
                        </div>
                        {lead.depositAmount > 0 && (
                          <div style={{ fontSize: '0.72rem', color: '#7e22ce', fontWeight: 600 }}>
                            Separación: S/ {(lead.depositAmount || 0).toLocaleString('es-PE')}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px', maxWidth: '220px' }}>
                        {lastActivity ? (
                          <div style={{ fontSize: '0.78rem', color: 'var(--slate-600)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {lastActivity.text}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--slate-400)' }}>-</span>
                        )}
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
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

                          <button
                            onClick={() => onOpenActivityModal(lead)}
                            className="btn btn-secondary btn-sm"
                            title="Registrar llamada, nota o cambio de estado"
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
                            title="Ver detalles"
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

                          <button
                            onClick={() => onRequestDelete(lead)}
                            className="btn btn-secondary btn-sm"
                            title={!lead.isSelfGenerated && currentUser?.role !== 'admin' ? "Solo el administrador puede eliminar prospectos asignados" : "Eliminar prospecto"}
                            style={{
                              width: '32px',
                              height: '32px',
                              padding: 0,
                              borderRadius: '10px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#dc2626',
                              borderColor: '#fca5a5'
                            }}
                          >
                            <Trash2 size={15} />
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

export default React.memo(AdvisorDashboard);
