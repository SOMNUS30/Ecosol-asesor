import React from 'react';
import { Plus, Bell, PanelLeftClose, PanelLeftOpen, FileSpreadsheet } from 'lucide-react';

export default function TopHeader({ 
  currentTab, 
  setCurrentTab,
  currentUser, 
  onOpenRegisterModal,
  onOpenExportModal,
  leadsCount,
  unreadMessagesCount,
  isCollapsed,
  onToggleCollapse
}) {
  const isAdmin = currentUser?.role === 'admin';

  const getTitle = () => {
    switch (currentTab) {
      case 'dashboard':
        return 'Resumen General';
      case 'messages':
        return 'Bandeja de Mensajes';
      case 'leads':
        return isAdmin ? 'Bandeja de Leads' : 'Mis Leads Asignados';
      case 'kanban':
        return 'Pipeline Comercial';
      case 'users':
        return 'Gestión de Usuarios y Asesores';
      case 'settings':
        return 'Configuración de la Empresa';
      default:
        return 'Panel CRM';
    }
  };

  const getSubtitle = () => {
    switch (currentTab) {
      case 'dashboard':
        return isAdmin 
          ? 'Control gerencial de facturación, lotes separados y conversión de asesores' 
          : 'Mi desempeño personal, lotes separados y meta mensual de ventas';
      case 'messages':
        return 'Nuevos números de clientes asignados para compra o visita a terreno';
      case 'leads':
        return isAdmin 
          ? 'Distribución y reasignación de prospectos WhatsApp para venta de lotes' 
          : 'Contacta, agenda visitas a campo y registra tus ventas de lotes';
      case 'kanban':
        return 'Embudo inmobiliario: Consultas → Visitas → Lotes Separados → Vendidos';
      case 'users':
        return 'Administración del equipo comercial de asesores inmobiliarios';
      case 'settings':
        return 'Identidad corporativa, RUC, razón social, logo oficial y parámetros de venta de lotes';
      default:
        return 'Ecosol Inmobiliaria • Venta de Lotes';
    }
  };

  return (
    <header className="crm-topbar">
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h1 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em', margin: 0 }}>
            {getTitle()}
          </h1>
          {leadsCount !== undefined && (currentTab === 'leads' || currentTab === 'kanban') && (
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              background: 'var(--slate-100)',
              color: 'var(--slate-600)',
              padding: '1px 7px',
              borderRadius: '999px',
              border: '1px solid var(--border-color)'
            }}>
              {leadsCount} prospectos
            </span>
          )}
        </div>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
          {getSubtitle()}
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* WhatsApp connected pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '0.74rem',
          color: 'var(--slate-600)',
          background: 'var(--slate-50)',
          border: '1px solid var(--border-color)',
          padding: '5px 10px',
          borderRadius: '999px'
        }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981' }}></span>
          <span>WhatsApp Ecosol Activo</span>
        </div>

        {/* Notification Bell with Badge */}
        <button
          onClick={() => setCurrentTab('messages')}
          title={`Bandeja de Mensajes (${unreadMessagesCount} sin leer)`}
          className="btn btn-secondary btn-sm"
          style={{
            position: 'relative',
            padding: '7px 9px',
            borderRadius: '8px',
            background: currentTab === 'messages' ? 'var(--primary-light)' : '#ffffff',
            borderColor: currentTab === 'messages' ? 'var(--primary)' : 'var(--border-color)',
            color: currentTab === 'messages' ? 'var(--primary)' : 'var(--slate-700)'
          }}
        >
          <Bell size={16} />
          {unreadMessagesCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              minWidth: '17px',
              height: '17px',
              padding: '0 4px',
              fontSize: '0.66rem',
              fontWeight: 800,
              background: '#ef4444',
              color: '#ffffff',
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #ffffff'
            }}>
              {unreadMessagesCount}
            </span>
          )}
        </button>

        {/* Excel Report Generator Button */}
        <button
          onClick={onOpenExportModal}
          className="btn btn-secondary btn-sm"
          style={{
            padding: '7px 11px',
            borderRadius: '8px',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: '#15803d',
            background: '#f0fdf4',
            borderColor: '#bbf7d0',
            fontWeight: 700
          }}
          title="Generar y Exportar Reporte Excel Personalizado (.xlsx)"
        >
          <FileSpreadsheet size={15} color="#16a34a" strokeWidth={2.3} />
          <span>Reporte Excel</span>
        </button>

        {/* Primary Action Button */}
        <button
          onClick={onOpenRegisterModal}
          className="btn btn-primary"
          style={{ padding: '8px 14px', borderRadius: '8px', fontSize: '0.84rem' }}
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>{isAdmin ? 'Registrar Lead' : '+ Lead Propio'}</span>
        </button>
      </div>
    </header>
  );
}
