import React from 'react';
import { Plus, Bell, FileSpreadsheet, Menu } from 'lucide-react';

function TopHeader({ 
  currentTab, 
  setCurrentTab,
  currentUser, 
  onToggleMobileMenu,
  onOpenRegisterModal,
  onOpenExportModal,
  leadsCount,
  unreadMessagesCount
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
      case 'sales':
        return isAdmin ? 'Control de Ventas y Separaciones' : 'Mis Ventas y Separaciones';
      case 'quote':
        return 'Cotizador de Lotes Inmobiliarios';
      case 'plans':
        return 'Planos Interactivos';
      case 'commissions':
        return 'Comisiones';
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
      case 'sales':
        return isAdmin
          ? 'Auditoría consolidada de lotes vendidos y separaciones registradas'
          : 'Registro de mis lotes vendidos y montos de separación confirmados en Soles (S/)';
      case 'quote':
        return 'Consulta precios, aplica descuentos y simula planes de pago en cuotas para Jardines del Sol y Lotezaso';
      case 'plans':
        return '';
      case 'commissions':
        return 'Seguimiento de contratos, comisión Bartolomeo y comisión de asesores en ventas cerradas';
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
      <div className="crm-topbar-left" style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="btn btn-secondary btn-sm crm-mobile-menu-btn"
            aria-label="Abrir menú de navegación"
            title="Menú"
          >
            <Menu size={18} strokeWidth={2.3} />
          </button>
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h1 className="crm-topbar-title" style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
              {getTitle()}
            </h1>
            {leadsCount !== undefined && (currentTab === 'leads' || currentTab === 'kanban') && (
              <span className="badge badge-admin crm-topbar-count" style={{ fontSize: '0.72rem', padding: '3px 10px', whiteSpace: 'nowrap' }}>
                <span className="badge-dot" style={{ background: '#0f766e' }}></span>
                {leadsCount} prospectos
              </span>
            )}
          </div>
          {getSubtitle() && (
            <p className="crm-topbar-subtitle" style={{ fontSize: '0.79rem', color: 'var(--text-muted)', fontWeight: 500, margin: '2px 0 0 0' }}>
              {getSubtitle()}
            </p>
          )}
        </div>
      </div>

      <div className="crm-topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
        {/* WhatsApp connected pill (rounded-full capsule badge) */}
        <div className="badge badge-nuevo topbar-status-pill" style={{ padding: '6px 14px', fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
          <span className="badge-dot" style={{ width: '7px', height: '7px' }}></span>
          <span>WhatsApp Ecosol Activo</span>
        </div>

        {/* Notification Bell with Badge */}
        <button
          onClick={() => setCurrentTab('messages')}
          title={`Bandeja de Mensajes (${unreadMessagesCount} sin leer)`}
          className="btn btn-secondary btn-sm"
          style={{
            position: 'relative',
            padding: '8px 12px',
            borderRadius: '14px',
            background: currentTab === 'messages' ? 'var(--primary-light)' : '#ffffff',
            borderColor: currentTab === 'messages' ? 'var(--primary-border)' : 'var(--border-color)',
            color: currentTab === 'messages' ? 'var(--primary)' : 'var(--slate-700)'
          }}
        >
          <Bell size={17} strokeWidth={2.2} />
          {unreadMessagesCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              fontSize: '0.66rem',
              fontWeight: 800,
              background: '#f43f5e',
              color: '#ffffff',
              borderRadius: '9999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #ffffff',
              boxShadow: '0 2px 5px rgba(244, 63, 94, 0.4)'
            }}>
              {unreadMessagesCount}
            </span>
          )}
        </button>

        {/* Excel Report Generator Button */}
        <button
          onClick={onOpenExportModal}
          className="btn btn-secondary btn-sm topbar-excel-btn"
          style={{
            padding: '8px 14px',
            borderRadius: '14px',
            fontSize: '0.82rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#15803d',
            background: '#f0fdf4',
            borderColor: '#bbf7d0',
            fontWeight: 700,
            whiteSpace: 'nowrap'
          }}
          title="Generar y Exportar Reporte Excel Personalizado (.xlsx)"
        >
          <FileSpreadsheet size={16} color="#16a34a" strokeWidth={2.4} />
          <span className="topbar-excel-label">Reporte Excel</span>
        </button>

        {/* Primary Action Button (Modern SaaS elevated) */}
        <button
          onClick={onOpenRegisterModal}
          className="btn btn-primary topbar-primary-btn"
          style={{ padding: '9px 18px', borderRadius: '14px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
        >
          <Plus size={16} strokeWidth={2.8} />
          <span>{isAdmin ? 'Registrar Lead' : 'Lead Propio'}</span>
        </button>
      </div>
    </header>
  );
}

export default React.memo(TopHeader);
