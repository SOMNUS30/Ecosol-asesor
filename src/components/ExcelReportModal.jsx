import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  FileSpreadsheet, 
  X, 
  Download, 
  Filter, 
  Calendar, 
  CheckSquare, 
  Square, 
  Users, 
  CheckCircle2, 
  Bookmark, 
  Clock, 
  Sparkles 
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { OFFICIAL_CHANNELS, normalizeOriginChannel, formatWhatsAppDisplay } from '../services/storage';

export default function ExcelReportModal({
  isOpen,
  onClose,
  leads = [],
  users = [],
  currentUser
}) {
  const isAdmin = currentUser?.role === 'admin';

  // Base dataset: Admin sees all leads, Advisor sees their own leads
  const baseLeads = useMemo(() => {
    return isAdmin ? leads : leads.filter(l => l.advisorId === currentUser?.id);
  }, [isAdmin, leads, currentUser]);

  const now = new Date();
  const currentMonthName = now.toLocaleDateString('es-PE', { month: 'long' });
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthName = prevMonthDate.toLocaleDateString('es-PE', { month: 'long' });

  // Filter States
  const [statusFilter, setStatusFilter] = useState('todos'); // 'todos' | 'cerrado' | 'separado' | 'en_gestion' | 'nuevo' | 'descartado'
  const [timeFilter, setTimeFilter] = useState('todo'); // 'todo' | 'este_mes' | 'mes_anterior' | 'semana' | 'mes_especifico' | 'personalizado'
  const [selectedMonth, setSelectedMonth] = useState(() => (new Date().getMonth() + 1).toString().padStart(2, '0'));
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear().toString());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [channelFilter, setChannelFilter] = useState('todos');
  const [advisorFilter, setAdvisorFilter] = useState('todos');

  // Columns to include in Excel
  const AVAILABLE_COLUMNS = [
    { key: 'id', label: 'Código Lead', default: true },
    { key: 'clientName', label: 'Cliente', default: true },
    { key: 'phone', label: 'WhatsApp / Teléfono', default: true },
    { key: 'project', label: 'Proyecto Inmobiliario', default: true },
    { key: 'campaign', label: 'Campaña Publicitaria', default: true },
    { key: 'lot', label: 'Lote Asignado', default: true },
    { key: 'origin', label: 'Canal de Origen', default: true },
    { key: 'statusText', label: 'Estado Comercial', default: true },
    { key: 'lotPrice', label: 'Precio Lista (S/.)', default: true },
    { key: 'estimatedAmount', label: 'Precio Vendido (S/.)', default: true },
    { key: 'depositAmount', label: 'Separación (S/.)', default: true },
    { key: 'advisorName', label: 'Asesor Comercial', default: true },
    { key: 'createdAtFormatted', label: 'Fecha Registro', default: true },
    { key: 'updatedAtFormatted', label: 'Última Gestión', default: true },
    { key: 'lastNote', label: 'Última Nota / Actividad', default: false }
  ];

  const [selectedColumns, setSelectedColumns] = useState(() => {
    return AVAILABLE_COLUMNS.reduce((acc, col) => {
      acc[col.key] = col.default;
      return acc;
    }, {});
  });

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Filtered Leads calculation
  const filteredLeads = useMemo(() => {
    return baseLeads.filter(lead => {
      // 1. Status Filter
      if (statusFilter !== 'todos' && lead.status !== statusFilter) {
        return false;
      }

      // 2. Channel Filter
      if (channelFilter !== 'todos') {
        const norm = normalizeOriginChannel(lead.origin);
        if (norm !== channelFilter) return false;
      }

      // 3. Advisor Filter (Admin only)
      if (isAdmin && advisorFilter !== 'todos' && lead.advisorId !== advisorFilter) {
        return false;
      }

      // 4. Time Filter
      const created = new Date(lead.createdAt || Date.now());
      const now = new Date();

      if (timeFilter === 'este_mes') {
        if (created.getMonth() !== now.getMonth() || created.getFullYear() !== now.getFullYear()) {
          return false;
        }
      } else if (timeFilter === 'mes_anterior') {
        const prevMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        if (created.getMonth() !== prevMonth || created.getFullYear() !== prevYear) {
          return false;
        }
      } else if (timeFilter === 'semana') {
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        if (created < oneWeekAgo) return false;
      } else if (timeFilter === 'mes_especifico') {
        const leadMonth = (created.getMonth() + 1).toString().padStart(2, '0');
        const leadYear = created.getFullYear().toString();
        if (leadMonth !== selectedMonth || leadYear !== selectedYear) {
          return false;
        }
      } else if (timeFilter === 'personalizado') {
        if (startDate && new Date(startDate) > created) return false;
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (created > end) return false;
        }
      }

      return true;
    });
  }, [baseLeads, statusFilter, channelFilter, advisorFilter, timeFilter, selectedMonth, selectedYear, startDate, endDate, isAdmin]);

  // Aggregate metrics
  const totalAmount = useMemo(() => {
    return filteredLeads.reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
  }, [filteredLeads]);

  const totalDeposits = useMemo(() => {
    return filteredLeads.reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);
  }, [filteredLeads]);

  const totalClosedCount = useMemo(() => {
    return filteredLeads.filter(l => l.status === 'cerrado').length;
  }, [filteredLeads]);

  const toggleColumn = (key) => {
    setSelectedColumns(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSelectAllColumns = () => {
    setSelectedColumns(AVAILABLE_COLUMNS.reduce((acc, c) => ({ ...acc, [c.key]: true }), {}));
  };

  const handleSelectEssentialColumns = () => {
    setSelectedColumns(AVAILABLE_COLUMNS.reduce((acc, c) => ({ ...acc, [c.key]: c.default }), {}));
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'nuevo': return 'Nuevos por Contactar';
      case 'en_gestion': return 'En Seguimiento';
      case 'separado': return 'Lotes Separados';
      case 'cerrado': return 'Ventas Cerradas';
      case 'descartado': return 'Descartados';
      default: return status;
    }
  };

  const handleExportExcel = () => {
    if (filteredLeads.length === 0) {
      alert('No hay registros que coincidan con los filtros seleccionados.');
      return;
    }

    // Build Row Data
    const excelRows = filteredLeads.map((lead, index) => {
      const row = {};
      const activities = lead.activities || [];
      const lastAct = activities.length > 0 ? activities[activities.length - 1] : null;

      if (selectedColumns.id) row['ID'] = lead.id || `LEAD-${index + 1}`;
      if (selectedColumns.clientName) row['CLIENTE'] = lead.clientName || 'Sin Nombre';
      if (selectedColumns.phone) row['WHATSAPP'] = formatWhatsAppDisplay(lead.phone);
      if (selectedColumns.project) row['PROYECTO'] = lead.project || (lead.interest?.toUpperCase().includes('JARDINES') ? 'JARDINES DEL SOL' : (lead.interest?.toUpperCase().includes('LOTEZASO') ? 'LOTEZASO' : 'Ecosol Inmobiliaria'));
      if (selectedColumns.campaign) row['CAMPAÑA PUBLICITARIA'] = lead.campaign || 'Orgánico / General';
      if (selectedColumns.origin) row['CANAL ORIGEN'] = normalizeOriginChannel(lead.origin);
      if (selectedColumns.lot) row['LOTE ASIGNADO'] = (lead.mz && lead.lote) ? `Mz ${lead.mz} - Lote ${lead.lote}` : '-';
      if (selectedColumns.statusText) row['ESTADO COMERCIAL'] = getStatusLabel(lead.status);
      if (selectedColumns.lotPrice) row['PRECIO LISTA (S/.)'] = Number(lead.lotPrice || lead.estimatedAmount) || 0;
      if (selectedColumns.estimatedAmount) row['PRECIO VENDIDO (S/.)'] = Number(lead.estimatedAmount) || 0;
      if (selectedColumns.depositAmount) row['SEPARACIÓN (S/.)'] = Number(lead.depositAmount) || 0;
      if (selectedColumns.advisorName) row['ASESOR'] = lead.advisorName || 'Sin Asignar';
      if (selectedColumns.createdAtFormatted) row['FECHA REGISTRO'] = lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('es-PE') : '';
      if (selectedColumns.updatedAtFormatted) row['ULTIMA GESTIÓN'] = lead.updatedAt ? new Date(lead.updatedAt).toLocaleDateString('es-PE') : '';
      if (selectedColumns.lastNote) row['ULTIMA NOTA / GESTIÓN'] = lastAct ? `${lastAct.author || ''}: ${lastAct.text || ''}` : 'Sin notas';

      return row;
    });

    // Create Workbook
    const wb = XLSX.utils.book_new();

    // Sheet 1: Detalle de Prospectos y Ventas
    const ws = XLSX.utils.json_to_sheet(excelRows);

    // Auto-fit column widths
    const colWidths = Object.keys(excelRows[0] || {}).map(key => {
      const maxLen = Math.max(
        key.length,
        ...excelRows.map(r => (r[key] ? r[key].toString().length : 0))
      );
      return { wch: Math.min(Math.max(maxLen + 3, 12), 40) };
    });
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, 'Prospectos y Ventas');

    // Sheet 2: Resumen Ejecutivo KPI
    const summaryData = [
      { 'MÉTRICA': 'Empresa / Proyecto', 'VALOR': 'Ecosol Inmobiliaria' },
      { 'MÉTRICA': 'Fecha de Emisión del Reporte', 'VALOR': new Date().toLocaleString('es-PE') },
      { 'MÉTRICA': 'Generado Por', 'VALOR': `${currentUser?.name} (${isAdmin ? 'Administrador' : 'Asesor Comercial'})` },
      { 'MÉTRICA': 'Filtro de Estado Aplicado', 'VALOR': statusFilter === 'todos' ? 'Todos los Estados' : getStatusLabel(statusFilter) },
      { 'MÉTRICA': 'Filtro Temporal', 'VALOR': timeFilter.toUpperCase().replace('_', ' ') },
      { 'MÉTRICA': 'Canal Seleccionado', 'VALOR': channelFilter === 'todos' ? 'Todos los Canales' : channelFilter },
      { 'MÉTRICA': 'Total Registros Exportados', 'VALOR': filteredLeads.length },
      { 'MÉTRICA': 'Ventas Cerradas (Minutas)', 'VALOR': totalClosedCount },
      { 'MÉTRICA': 'Monto Total Facturado / Estimado (S/.)', 'VALOR': `S/ ${totalAmount.toLocaleString('es-PE')}` },
      { 'MÉTRICA': 'Monto Total en Separaciones (S/.)', 'VALOR': `S/ ${totalDeposits.toLocaleString('es-PE')}` }
    ];

    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    wsSummary['!cols'] = [{ wch: 35 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen Ejecutivo');

    // Filename generation
    const cleanDate = new Date().toISOString().split('T')[0];
    const roleSlug = isAdmin ? 'Admin_General' : (currentUser?.name ? currentUser.name.replace(/\s+/g, '_') : 'Asesor');
    const statusSlug = statusFilter === 'todos' ? 'Cartera_Completa' : statusFilter;
    const fileName = `Ecosol_Reporte_${statusSlug}_${roleSlug}_${cleanDate}.xlsx`;

    XLSX.writeFile(wb, fileName);
    onClose();
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        style={{ maxWidth: '800px', width: '95%' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div className="squircle squircle-md squircle-emerald">
              <FileSpreadsheet size={22} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-asesor'}`}>
                  <span className="badge-dot"></span>
                  {isAdmin ? 'Exportación Gerencial' : `Reporte Personal • ${currentUser?.name}`}
                </span>
                <span className="badge badge-nuevo">
                  Formato .XLSX
                </span>
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
                Generador de Reporte en Excel
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '12px', width: '32px', height: '32px', padding: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>
          
          {/* Section 1: Criterio de Selección Rápida */}
          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '10px' }}>
              <Filter size={16} color="var(--primary)" />
              1. ¿Qué datos deseas incluir en el reporte? (Estado del Lead)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
              {[
                { id: 'todos', label: 'Todos los Registros', icon: Users, color: 'var(--text-main)' },
                { id: 'cerrado', label: 'Ventas Cerradas (Minutas)', icon: CheckCircle2, color: '#047857' },
                { id: 'separado', label: 'Lotes Separados', icon: Bookmark, color: '#7e22ce' },
                { id: 'en_gestion', label: 'En Seguimiento / Visitas', icon: Clock, color: '#b45309' },
                { id: 'nuevo', label: 'Nuevos por Contactar', icon: Sparkles, color: '#065f46' },
                { id: 'descartado', label: 'Solo Descartados', icon: X, color: '#64748b' }
              ].map(opt => {
                const isSelected = statusFilter === opt.id;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '11px 14px',
                      borderRadius: '16px',
                      fontSize: '0.82rem',
                      fontWeight: isSelected ? 800 : 600,
                      border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      background: isSelected ? 'var(--primary-light)' : '#ffffff',
                      color: isSelected ? 'var(--primary)' : 'var(--slate-700)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                      boxShadow: isSelected ? '0 4px 12px rgba(15, 118, 110, 0.12)' : 'var(--shadow-xs)'
                    }}
                  >
                    <Icon size={16} strokeWidth={2.2} color={isSelected ? 'var(--primary)' : opt.color} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Filtros de Fecha y Período */}
          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
              <Calendar size={15} color="var(--primary)" />
              2. Período de Tiempo
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginBottom: '10px' }}>
              {[
                { id: 'todo', label: 'Todo el Histórico' },
                { id: 'este_mes', label: `Este Mes (${currentMonthName})` },
                { id: 'mes_anterior', label: `Mes Anterior (${prevMonthName})` },
                { id: 'semana', label: 'Últimos 7 días' },
                { id: 'mes_especifico', label: 'Mes Específico...' },
                { id: 'personalizado', label: 'Rango de Fechas...' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeFilter(t.id)}
                  className="btn btn-sm"
                  style={{
                    borderRadius: '6px',
                    fontSize: '0.76rem',
                    fontWeight: timeFilter === t.id ? 700 : 500,
                    background: timeFilter === t.id ? 'var(--slate-800)' : '#ffffff',
                    color: timeFilter === t.id ? '#ffffff' : 'var(--slate-700)',
                    border: '1px solid var(--border-color)',
                    textTransform: 'capitalize'
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Condicional de Mes Específico */}
            {timeFilter === 'mes_especifico' && (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', background: 'var(--bg-main)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '150px' }}>
                  <label className="form-label" style={{ fontSize: '0.74rem' }}>Mes:</label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="form-select"
                  >
                    {[
                      { val: '01', name: 'Enero' },
                      { val: '02', name: 'Febrero' },
                      { val: '03', name: 'Marzo' },
                      { val: '04', name: 'Abril' },
                      { val: '05', name: 'Mayo' },
                      { val: '06', name: 'Junio' },
                      { val: '07', name: 'Julio' },
                      { val: '08', name: 'Agosto' },
                      { val: '09', name: 'Setiembre' },
                      { val: '10', name: 'Octubre' },
                      { val: '11', name: 'Noviembre' },
                      { val: '12', name: 'Diciembre' }
                    ].map(m => (
                      <option key={m.val} value={m.val}>{m.name}</option>
                    ))}
                  </select>
                </div>

                <div style={{ width: '120px' }}>
                  <label className="form-label" style={{ fontSize: '0.74rem' }}>Año:</label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="form-select"
                  >
                    {Array.from({ length: 6 }, (_, i) => {
                      const y = (new Date().getFullYear() - 2 + i).toString();
                      return <option key={y} value={y}>{y}</option>;
                    })}
                  </select>
                </div>
              </div>
            )}

            {/* Condicional de Rango Personalizado */}
            {timeFilter === 'personalizado' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: 'var(--bg-main)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.74rem' }}>Fecha Desde:</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.74rem' }}>Fecha Hasta:</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Canales y Asesor */}
          <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '1fr 1fr' : '1fr', gap: '14px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>Canal de Origen</label>
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="form-select"
              >
                <option value="todos">Todos los Canales Oficiales</option>
                {OFFICIAL_CHANNELS.map(ch => (
                  <option key={ch} value={ch}>{ch}</option>
                ))}
              </select>
            </div>

            {isAdmin && (
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>Asesor Comercial</label>
                <select
                  value={advisorFilter}
                  onChange={(e) => setAdvisorFilter(e.target.value)}
                  className="form-select"
                >
                  <option value="todos">Todos los Asesores</option>
                  {users.filter(u => u.role === 'asesor').map(adv => (
                    <option key={adv.id} value={adv.id}>{adv.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Section 4: Selector de Columnas a incluir */}
          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700, margin: 0 }}>
                3. Columnas a Incluir en el Archivo Excel
              </label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={handleSelectAllColumns}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                >
                  Seleccionar Todas
                </button>
                <button
                  type="button"
                  onClick={handleSelectEssentialColumns}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                >
                  Solo Esenciales
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              {AVAILABLE_COLUMNS.map(col => {
                const checked = !!selectedColumns[col.key];
                return (
                  <div
                    key={col.key}
                    onClick={() => toggleColumn(col.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '7px 10px',
                      borderRadius: '6px',
                      background: checked ? 'var(--slate-50)' : '#ffffff',
                      border: checked ? '1px solid #cbd5e1' : '1px solid var(--border-color)',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      userSelect: 'none'
                    }}
                  >
                    {checked ? (
                      <CheckSquare size={16} color="var(--primary)" />
                    ) : (
                      <Square size={16} color="var(--slate-400)" />
                    )}
                    <span style={{ fontWeight: checked ? 600 : 400, color: checked ? 'var(--text-main)' : 'var(--slate-500)' }}>
                      {col.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 5: Vista Previa en Vivo de Resultados */}
          <div style={{
            background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)',
            border: '1px solid #bbf7d0',
            borderRadius: '10px',
            padding: '14px 18px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <span style={{ fontSize: '0.72rem', color: '#15803d', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Resumen de lo que se va a exportar
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#166534', marginTop: '2px' }}>
                  {filteredLeads.length} {filteredLeads.length === 1 ? 'prospecto coincidente' : 'prospectos coincidentes'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--slate-500)', fontWeight: 600 }}>MONTO TOTAL LOTES</div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f766e' }}>
                    S/ {totalAmount.toLocaleString('es-PE')}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--slate-500)', fontWeight: 600 }}>SEPARACIONES EN CUSTODIA</div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#7e22ce' }}>
                    S/ {totalDeposits.toLocaleString('es-PE')}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick table preview (First 3 items) */}
            {filteredLeads.length > 0 && (
              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid rgba(187, 247, 208, 0.7)' }}>
                <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 700 }}>
                  Primeros registros de muestra:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                  {filteredLeads.slice(0, 3).map((l, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '0.72rem',
                        background: '#ffffff',
                        border: '1px solid #bbf7d0',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        color: 'var(--slate-700)'
                      }}
                    >
                      <strong>{l.clientName}</strong> ({getStatusLabel(l.status)} - S/ {(l.estimatedAmount || 0).toLocaleString()})
                    </span>
                  ))}
                  {filteredLeads.length > 3 && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--slate-500)', alignSelf: 'center' }}>
                      y {filteredLeads.length - 3} más...
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px' }}>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
            style={{ fontSize: '0.84rem' }}
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredLeads.length === 0}
            className="btn btn-primary"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 18px',
              fontSize: '0.86rem',
              fontWeight: 700,
              background: '#16a34a',
              borderColor: '#15803d',
              opacity: filteredLeads.length === 0 ? 0.6 : 1,
              cursor: filteredLeads.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            <Download size={16} strokeWidth={2.4} />
            <span>Descargar Reporte Excel (.xlsx)</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
