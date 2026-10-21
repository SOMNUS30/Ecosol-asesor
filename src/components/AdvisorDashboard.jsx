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
  Trash2
} from 'lucide-react';

export default function AdvisorDashboard({ 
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

  // Filter only leads assigned to this advisor
  const myLeads = leads.filter(l => l.advisorId === currentUser.id);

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
      l.interest?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '14px',
          alignItems: 'start'
        }}>
          {[
            { id: 'nuevo', title: 'Nuevos por Contactar', countColor: '#166534' },
            { id: 'en_gestion', title: 'En Seguimiento', countColor: '#b45309' },
            { id: 'separado', title: 'Separados (Seña)', countColor: '#7e22ce' },
            { id: 'cerrado', title: 'Ventas Cerradas', countColor: '#047857' },
            { id: 'descartado', title: 'Descartados', countColor: '#64748b' }
          ].map(col => {
            const colLeads = myLeads.filter(l => l.status === col.id);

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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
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
                          padding: '2px'
                        }}
                      >
                        <Plus size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {colLeads.length === 0 ? (
                    <div style={{
                      padding: '24px 12px',
                      textAlign: 'center',
                      fontSize: '0.75rem',
                      color: 'var(--slate-400)',
                      border: '1px dashed var(--border-color)',
                      borderRadius: '6px'
                    }}>
                      Sin prospectos en esta fase
                    </div>
                  ) : (
                    colLeads.map(lead => (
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
                            <span>+{lead.phone.replace(/[^0-9]/g, '')}</span>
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
                          <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Gestionar →</span>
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
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Advisor Minimalist Stats Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '12px'
      }}>
        <div className="clean-card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Mis Lotes Asignados
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
            {myLeads.length}
          </div>
        </div>

        <div className="clean-card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#166534', textTransform: 'uppercase' }}>
            Por Contactar
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#166534', marginTop: '2px' }}>
            {nuevosCount}
          </div>
        </div>

        <div className="clean-card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#b45309', textTransform: 'uppercase' }}>
            En Seguimiento / Visitas
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#b45309', marginTop: '2px' }}>
            {enGestionCount}
          </div>
        </div>

        <div className="clean-card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#7e22ce', textTransform: 'uppercase' }}>
            Lotes Separados (Señas)
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#7e22ce', marginTop: '2px' }}>
            {separadosCount}
          </div>
        </div>

        <div className="clean-card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--primary)', textTransform: 'uppercase' }}>
            Lotes Vendidos
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>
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
              style={{ paddingLeft: '34px' }}
            />
            <Search size={15} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '10px' }} />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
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
            gap: '6px',
            padding: '8px 16px',
            fontSize: '0.84rem',
            fontWeight: 700,
            borderRadius: '8px',
            boxShadow: 'var(--shadow-sm)'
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
                <th style={{ padding: '12px 14px' }}>Teléfono</th>
                <th style={{ padding: '12px 14px' }}>Lote / Proyecto de Interés</th>
                <th style={{ padding: '12px 14px' }}>Estado</th>
                <th style={{ padding: '12px 14px' }}>Precio Lote / Seña</th>
                <th style={{ padding: '12px 14px' }}>Última Nota / Visita</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredMyLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center' }}>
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
                  const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
                  const greeting = `Hola ${lead.clientName}, te saluda ${currentUser.name} de Ecosol Inmobiliaria. Te escribo con respecto a tu consulta sobre los lotes de terreno en venta. ¿En qué podemos ayudarte el día de hoy?`;
                  const wspUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(greeting)}`;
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
                        <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--slate-700)' }}>
                          +{cleanPhone}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px', maxWidth: '240px' }}>
                        <div style={{ fontSize: '0.82rem', color: 'var(--slate-700)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {lead.interest}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        {getStatusBadge(lead.status)}
                      </td>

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
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <a
                            href={wspUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-wsp btn-sm"
                            title="Abrir WhatsApp con cliente"
                            style={{ textDecoration: 'none', padding: '4px 8px' }}
                          >
                            <MessageCircle size={14} />
                            <span>WhatsApp</span>
                          </a>

                          <button
                            onClick={() => onOpenActivityModal(lead)}
                            className="btn btn-secondary btn-sm"
                            title="Registrar llamada, nota o cambio de estado"
                            style={{ padding: '4px 8px' }}
                          >
                            + Gestión
                          </button>

                          <button
                            onClick={() => onSelectLead(lead)}
                            className="btn btn-secondary btn-sm"
                            title="Ver detalles"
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
