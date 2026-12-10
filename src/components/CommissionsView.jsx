import React, { useState, useMemo } from 'react';
import {
  BadgeDollarSign,
  FileSignature,
  Building,
  CheckCircle2,
  Clock,
  History,
  Search,
  X,
  ArrowRight,
  UserCheck,
  RotateCcw
} from 'lucide-react';
import DateFilterPopover, { matchesDateFilter, formatDateFilterLabel } from './DateFilterPopover';

const CONTRACT_OPTIONS = [
  { value: 'pendiente', label: 'Contrato Pendiente', shortLabel: 'Pendiente', bg: '#b45309', softBg: '#fffbeb', border: '#fcd34d', text: '#92400e' },
  { value: 'enviado', label: 'Contrato Enviado', shortLabel: 'Enviado', bg: '#1d4ed8', softBg: '#eff6ff', border: '#93c5fd', text: '#1e40af' },
  { value: 'recibido', label: 'Contrato Recibido', shortLabel: 'Recibido', bg: '#7e22ce', softBg: '#faf5ff', border: '#d8b4fe', text: '#6b21a8' },
  { value: 'entregado', label: 'Contrato Entregado', shortLabel: 'Entregado', bg: '#047857', softBg: '#ecfdf5', border: '#6ee7b7', text: '#065f46' }
];

const CONTRACT_MAP = Object.fromEntries(CONTRACT_OPTIONS.map((o) => [o.value, o]));

const ADVISOR_COMMISSION_AMOUNT = 500;

const getSaleCloseDate = (lead) => {
  const acts = Array.isArray(lead.activities) ? lead.activities : [];
  const cierre = acts.find((a) => a.type === 'cierre' || a.newStatus === 'cerrado');
  return cierre?.date || lead.updatedAt || lead.createdAt;
};

const normalizeCommissionData = (raw) => {
  const data = raw && typeof raw === 'object' ? raw : {};
  const bartolomeo1 = data.bartolomeo1 === 'pagado' ? 'pagado' : 'pendiente';
  const bartolomeo2 = data.bartolomeo2 === 'pagado' ? 'pagado' : 'pendiente';
  const bartolomeoStatus = bartolomeo1 === 'pagado' && bartolomeo2 === 'pagado' ? 'recibido' : 'pendiente';
  const contractStatus = CONTRACT_MAP[data.contractStatus] ? data.contractStatus : 'pendiente';
  const advisorStatus = data.advisorStatus === 'pagado' ? 'pagado' : 'pendiente';

  return {
    contractStatus,
    contractUpdatedAt: data.contractUpdatedAt || null,
    contractHistory: Array.isArray(data.contractHistory) ? data.contractHistory : [],
    bartolomeo1,
    bartolomeo2,
    bartolomeoStatus,
    bartolomeoUpdatedAt: data.bartolomeoUpdatedAt || null,
    bartolomeoHistory: Array.isArray(data.bartolomeoHistory) ? data.bartolomeoHistory : [],
    advisorAmount: Number(data.advisorAmount) || ADVISOR_COMMISSION_AMOUNT,
    advisorStatus,
    advisorUpdatedAt: data.advisorUpdatedAt || null,
    advisorHistory: Array.isArray(data.advisorHistory) ? data.advisorHistory : []
  };
};

const formatDateTimeShort = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDateOnly = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

export default function CommissionsView({
  leads = [],
  users = [],
  currentUser,
  onUpdateLeadCommission
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [advisorFilter, setAdvisorFilter] = useState('all');
  const [contractFilter, setContractFilter] = useState('all');
  const [bartolomeoFilter, setBartolomeoFilter] = useState('all');
  const [advisorPayFilter, setAdvisorPayFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState({ month: '', from: '', to: '' });

  // History modal state (store leadId so it stays live-updated)
  const [historyLeadId, setHistoryLeadId] = useState(null);
  const [historyTab, setHistoryTab] = useState('all'); // 'all' | 'contract' | 'bartolomeo' | 'advisor'

  const hasDateFilter = Boolean(dateFilter.month || dateFilter.from || dateFilter.to);
  const hasAnyFilter = Boolean(
    searchTerm.trim() ||
    advisorFilter !== 'all' ||
    contractFilter !== 'all' ||
    bartolomeoFilter !== 'all' ||
    advisorPayFilter !== 'all' ||
    hasDateFilter
  );

  // Active advisors + any advisor present in closed sales
  const advisorOptions = useMemo(() => {
    const map = new globalThis.Map();
    users
      .filter((u) => u.role === 'asesor')
      .forEach((u) => map.set(u.id, u.name));
    leads
      .filter((l) => l.status === 'cerrado' && l.advisorId)
      .forEach((l) => {
        if (!map.has(l.advisorId)) map.set(l.advisorId, l.advisorName || 'Asesor');
      });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [users, leads]);

  // All closed sales enriched with normalized commission data & close date
  const closedSales = useMemo(() => {
    return leads
      .filter((l) => l.status === 'cerrado')
      .map((lead) => ({
        lead,
        saleDate: getSaleCloseDate(lead),
        commission: normalizeCommissionData(lead.commissionData)
      }))
      .sort((a, b) => new Date(b.saleDate || 0).getTime() - new Date(a.saleDate || 0).getTime());
  }, [leads]);

  // Date-scoped closed sales (powers KPI cards)
  const dateScopedSales = useMemo(() => {
    return closedSales.filter((row) => matchesDateFilter(row.saleDate, dateFilter));
  }, [closedSales, dateFilter]);

  // Filtered rows for table
  const filteredRows = useMemo(() => {
    return dateScopedSales.filter(({ lead, commission }) => {
      if (advisorFilter !== 'all' && lead.advisorId !== advisorFilter) return false;
      if (contractFilter !== 'all' && commission.contractStatus !== contractFilter) return false;
      if (bartolomeoFilter !== 'all' && commission.bartolomeoStatus !== bartolomeoFilter) return false;
      if (advisorPayFilter !== 'all' && commission.advisorStatus !== advisorPayFilter) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const advisor = (lead.advisorName || '').toLowerCase();
        const client = (lead.clientName || '').toLowerCase();
        const lotStr = `${lead.mz || ''} ${lead.lote || ''} mz ${lead.mz || ''} lote ${lead.lote || ''} lt ${lead.lote || ''}`.toLowerCase();
        const proj = (lead.project || lead.interest || '').toLowerCase();
        if (!advisor.includes(q) && !client.includes(q) && !lotStr.includes(q) && !proj.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [dateScopedSales, advisorFilter, contractFilter, bartolomeoFilter, advisorPayFilter, searchTerm]);

  // KPI metrics
  const metrics = useMemo(() => {
    let contratosEntregados = 0;
    let bartolomeoRecibido = 0;
    let bartolomeoPendiente = 0;
    let asesorPagadoCount = 0;
    let asesorPendienteCount = 0;
    let totalComisionAsesor = 0;
    let pagadoComisionAsesor = 0;

    dateScopedSales.forEach(({ commission }) => {
      if (commission.contractStatus === 'entregado') contratosEntregados += 1;
      if (commission.bartolomeoStatus === 'recibido') bartolomeoRecibido += 1;
      else bartolomeoPendiente += 1;

      const amt = commission.advisorAmount || ADVISOR_COMMISSION_AMOUNT;
      totalComisionAsesor += amt;
      if (commission.advisorStatus === 'pagado') {
        asesorPagadoCount += 1;
        pagadoComisionAsesor += amt;
      } else {
        asesorPendienteCount += 1;
      }
    });

    return {
      totalVentas: dateScopedSales.length,
      contratosEntregados,
      bartolomeoRecibido,
      bartolomeoPendiente,
      asesorPagadoCount,
      asesorPendienteCount,
      totalComisionAsesor,
      pagadoComisionAsesor,
      pendienteComisionAsesor: totalComisionAsesor - pagadoComisionAsesor
    };
  }, [dateScopedSales]);

  // Handlers that update commissionData + append audit history
  const authorName = currentUser?.name || 'Administrador';

  const handleContractChange = (lead, currentComm, nextStatus) => {
    if (!onUpdateLeadCommission || currentComm.contractStatus === nextStatus) return;
    const now = new Date().toISOString();
    const entry = {
      id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: currentComm.contractStatus,
      to: nextStatus,
      date: now,
      author: authorName
    };
    const nextData = {
      ...currentComm,
      contractStatus: nextStatus,
      contractUpdatedAt: now,
      contractHistory: [entry, ...currentComm.contractHistory]
    };
    const nextLabel = CONTRACT_MAP[nextStatus]?.label || nextStatus;
    onUpdateLeadCommission(lead.id, nextData, `${lead.clientName}: ${nextLabel}`);
  };

  const handleBartolomeoPartToggle = (lead, currentComm, partNum, nextVal) => {
    if (!onUpdateLeadCommission) return;
    const key = partNum === 1 ? 'bartolomeo1' : 'bartolomeo2';
    const prevVal = currentComm[key];
    if (prevVal === nextVal) return;

    const now = new Date().toISOString();
    const nextB1 = partNum === 1 ? nextVal : currentComm.bartolomeo1;
    const nextB2 = partNum === 2 ? nextVal : currentComm.bartolomeo2;
    const nextOverall = nextB1 === 'pagado' && nextB2 === 'pagado' ? 'recibido' : 'pendiente';

    const entry = {
      id: `bh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      part: partNum,
      from: prevVal,
      to: nextVal,
      resultingStatus: nextOverall,
      date: now,
      author: authorName
    };

    const nextData = {
      ...currentComm,
      bartolomeo1: nextB1,
      bartolomeo2: nextB2,
      bartolomeoStatus: nextOverall,
      bartolomeoUpdatedAt: now,
      bartolomeoHistory: [entry, ...currentComm.bartolomeoHistory]
    };

    const statusMsg =
      nextOverall === 'recibido'
        ? `Comisión Bartolomeo RECIBIDA (${lead.clientName})`
        : `Comisión Bartolomeo Parte ${partNum}: ${nextVal === 'pagado' ? 'Pagado' : 'Pendiente'} (${lead.clientName})`;
    onUpdateLeadCommission(lead.id, nextData, statusMsg);
  };

  const handleAdvisorStatusToggle = (lead, currentComm, nextVal) => {
    if (!onUpdateLeadCommission || currentComm.advisorStatus === nextVal) return;
    const now = new Date().toISOString();
    const entry = {
      id: `ah-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: currentComm.advisorStatus,
      to: nextVal,
      amount: currentComm.advisorAmount || ADVISOR_COMMISSION_AMOUNT,
      date: now,
      author: authorName
    };
    const nextData = {
      ...currentComm,
      advisorAmount: currentComm.advisorAmount || ADVISOR_COMMISSION_AMOUNT,
      advisorStatus: nextVal,
      advisorUpdatedAt: now,
      advisorHistory: [entry, ...currentComm.advisorHistory]
    };
    onUpdateLeadCommission(
      lead.id,
      nextData,
      `Comisión Asesor (S/ ${nextData.advisorAmount}): ${nextVal === 'pagado' ? 'Pagado' : 'Pendiente'} — ${lead.advisorName}`
    );
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setAdvisorFilter('all');
    setContractFilter('all');
    setBartolomeoFilter('all');
    setAdvisorPayFilter('all');
    setDateFilter({ month: '', from: '', to: '' });
  };

  // Active history modal row
  const activeHistoryRow = useMemo(() => {
    if (!historyLeadId) return null;
    return closedSales.find((r) => r.lead.id === historyLeadId) || null;
  }, [historyLeadId, closedSales]);

  const combinedHistory = useMemo(() => {
    if (!activeHistoryRow) return [];
    const { commission } = activeHistoryRow;
    const list = [
      ...commission.contractHistory.map((h) => ({ ...h, category: 'contract' })),
      ...commission.bartolomeoHistory.map((h) => ({ ...h, category: 'bartolomeo' })),
      ...commission.advisorHistory.map((h) => ({ ...h, category: 'advisor' }))
    ];
    list.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
    if (historyTab === 'all') return list;
    return list.filter((item) => item.category === historyTab);
  }, [activeHistoryRow, historyTab]);

  const renderProjectMiniTag = (lead) => {
    const p = (lead.project || lead.interest || '').toUpperCase();
    if (p.includes('LOTEZASO')) {
      return (
        <span style={{ fontSize: '0.6rem', fontWeight: 800, background: '#c2410c', color: '#ffffff', padding: '1px 6px', borderRadius: '9999px' }}>
          Lotezaso
        </span>
      );
    }
    if (p.includes('JARDINES')) {
      return (
        <span style={{ fontSize: '0.6rem', fontWeight: 800, background: '#047857', color: '#ffffff', padding: '1px 6px', borderRadius: '9999px' }}>
          Jardines del Sol
        </span>
      );
    }
    return null;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. Compact KPI Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '12px' }}>
        <div className="clean-card" style={{ padding: '14px 16px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ventas Cerradas
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
              {metrics.totalVentas}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>
              {hasDateFilter ? formatDateFilterLabel(dateFilter) : 'Todas las fechas'}
            </div>
          </div>
          <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: '#0f172a', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <BadgeDollarSign size={19} />
          </div>
        </div>

        <div className="clean-card" style={{ padding: '14px 16px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Contratos Entregados
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1d4ed8', marginTop: '2px' }}>
              {metrics.contratosEntregados} <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 700 }}>/ {metrics.totalVentas}</span>
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>
              {metrics.totalVentas - metrics.contratosEntregados} en proceso o pendiente
            </div>
          </div>
          <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FileSignature size={19} />
          </div>
        </div>

        <div className="clean-card" style={{ padding: '14px 16px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Comisión Bartolomeo
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857', marginTop: '2px' }}>
              {metrics.bartolomeoRecibido} <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#047857' }}>Recibidas</span>
            </div>
            <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 700 }}>
              {metrics.bartolomeoPendiente} pendientes de completar
            </div>
          </div>
          <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: '#047857', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Building size={19} />
          </div>
        </div>

        <div className="clean-card" style={{ padding: '14px 16px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Comisión Asesores (S/ 500)
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#b45309', marginTop: '2px' }}>
              S/ {metrics.totalComisionAsesor.toLocaleString('es-PE')}
            </div>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ color: '#047857' }}>Pagado: S/ {metrics.pagadoComisionAsesor.toLocaleString('es-PE')}</span>
              <span style={{ color: '#b45309' }}>Por pagar: S/ {metrics.pendienteComisionAsesor.toLocaleString('es-PE')}</span>
            </div>
          </div>
          <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: '#b45309', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <UserCheck size={19} />
          </div>
        </div>
      </div>

      {/* 2. Compact Filter Bar */}
      <div
        className="clean-card"
        style={{
          padding: '12px 14px',
          borderRadius: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 210px', minWidth: '185px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar asesor, cliente, Mz. o lote..."
            className="form-input"
            style={{ width: '100%', height: '34px', paddingLeft: '32px', paddingRight: '10px', borderRadius: '10px', fontSize: '0.78rem' }}
          />
        </div>

        <DateFilterPopover
          value={dateFilter}
          onChange={setDateFilter}
          label="Fecha de Venta"
        />

        <select
          value={advisorFilter}
          onChange={(e) => setAdvisorFilter(e.target.value)}
          className="form-select"
          style={{ width: 'auto', height: '34px', padding: '0 10px', borderRadius: '10px', fontSize: '0.76rem', fontWeight: 700 }}
        >
          <option value="all">Todos los Asesores</option>
          {advisorOptions.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>

        <select
          value={contractFilter}
          onChange={(e) => setContractFilter(e.target.value)}
          className="form-select"
          style={{ width: 'auto', height: '34px', padding: '0 10px', borderRadius: '10px', fontSize: '0.76rem', fontWeight: 700 }}
        >
          <option value="all">Contrato: Todos</option>
          {CONTRACT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        <select
          value={bartolomeoFilter}
          onChange={(e) => setBartolomeoFilter(e.target.value)}
          className="form-select"
          style={{ width: 'auto', height: '34px', padding: '0 10px', borderRadius: '10px', fontSize: '0.76rem', fontWeight: 700 }}
        >
          <option value="all">Bartolomeo: Todos</option>
          <option value="recibido">Bartolomeo: Recibido</option>
          <option value="pendiente">Bartolomeo: Pendiente</option>
        </select>

        <select
          value={advisorPayFilter}
          onChange={(e) => setAdvisorPayFilter(e.target.value)}
          className="form-select"
          style={{ width: 'auto', height: '34px', padding: '0 10px', borderRadius: '10px', fontSize: '0.76rem', fontWeight: 700 }}
        >
          <option value="all">Com. Asesor: Todos</option>
          <option value="pagado">Com. Asesor: Pagado</option>
          <option value="pendiente">Com. Asesor: Pendiente</option>
        </select>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="btn btn-secondary btn-sm"
            style={{ height: '34px', padding: '0 10px', borderRadius: '10px', fontSize: '0.75rem' }}
            title="Limpiar filtros"
          >
            <RotateCcw size={13} />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      {/* 3. Compact Commissions Tracking Table */}
      <div className="clean-card" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '940px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                <th style={thStyle}>Asesor</th>
                <th style={thStyle}>Cliente</th>
                <th style={thStyle}>Manzana y Lote</th>
                <th style={thStyle}>Estado de Contrato</th>
                <th style={thStyle}>Estado Comisión Bartolomeo</th>
                <th style={thStyle}>Comisión Asesor</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Historial</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '42px 20px', textAlign: 'center', color: '#64748b', fontSize: '0.84rem', fontWeight: 600 }}>
                    {closedSales.length === 0
                      ? 'Aún no hay ventas cerradas registradas. Cuando se cierre una venta, aparecerá automáticamente aquí con su comisión de S/ 500.'
                      : 'No hay ventas cerradas que coincidan con los filtros aplicados.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map(({ lead, saleDate, commission }) => {
                  const contractMeta = CONTRACT_MAP[commission.contractStatus] || CONTRACT_OPTIONS[0];
                  const paidPartsCount = (commission.bartolomeo1 === 'pagado' ? 1 : 0) + (commission.bartolomeo2 === 'pagado' ? 1 : 0);
                  const isBartolomeoRecibido = commission.bartolomeoStatus === 'recibido';
                  const isAdvisorPagado = commission.advisorStatus === 'pagado';
                  const totalHistoryCount =
                    commission.contractHistory.length +
                    commission.bartolomeoHistory.length +
                    commission.advisorHistory.length;

                  return (
                    <tr
                      key={lead.id}
                      style={{
                        borderBottom: '1px solid var(--border-light)',
                        transition: 'background-color 0.12s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; }}
                    >
                      {/* 1. Asesor */}
                      <td style={tdStyle}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {lead.advisorName || 'Sin asignar'}
                        </div>
                        <div style={{ fontSize: '0.67rem', color: '#64748b', fontWeight: 600, marginTop: '1px' }}>
                          Venta: {formatDateOnly(saleDate)}
                        </div>
                      </td>

                      {/* 2. Cliente */}
                      <td style={tdStyle}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>
                          {lead.clientName}
                        </div>
                        <div style={{ marginTop: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          {renderProjectMiniTag(lead)}
                        </div>
                      </td>

                      {/* 3. Manzana y Lote */}
                      <td style={tdStyle}>
                        {lead.mz || lead.lote ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '4px 9px', fontSize: '0.76rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            <span>Mz. {lead.mz || '—'}</span>
                            <span style={{ color: '#94a3b8' }}>•</span>
                            <span>Lote {lead.lote || '—'}</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600 }}>Sin lote asignado</span>
                        )}
                      </td>

                      {/* 4. Estado de Contrato (4 opciones + última actualización) */}
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxWidth: '180px' }}>
                          <select
                            value={commission.contractStatus}
                            onChange={(e) => handleContractChange(lead, commission, e.target.value)}
                            aria-label={`Estado de contrato de ${lead.clientName}`}
                            style={{
                              height: '30px',
                              padding: '0 8px',
                              borderRadius: '8px',
                              border: `1px solid ${contractMeta.bg}`,
                              background: contractMeta.bg,
                              color: '#ffffff',
                              fontSize: '0.73rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              outline: 'none'
                            }}
                          >
                            {CONTRACT_OPTIONS.map((opt) => (
                              <option
                                key={opt.value}
                                value={opt.value}
                                style={{ background: '#ffffff', color: '#0f172a', fontWeight: 700 }}
                              >
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {commission.contractUpdatedAt && (
                            <span style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 600 }}>
                              Act: {formatDateTimeShort(commission.contractUpdatedAt)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 5. Estado de Comisión Bartolomeo (Auto Recibido/Pendiente + Parte 1 y Parte 2) */}
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          {/* Overall Bartolomeo Status Badge */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '2px 9px',
                                borderRadius: '9999px',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                background: isBartolomeoRecibido ? '#047857' : '#b45309',
                                color: '#ffffff',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {isBartolomeoRecibido ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                              <span>{isBartolomeoRecibido ? 'Recibido' : `Pendiente (${paidPartsCount}/2)`}</span>
                            </span>
                          </div>

                          {/* Part 1 and Part 2 quick status controls */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            {[1, 2].map((part) => {
                              const val = part === 1 ? commission.bartolomeo1 : commission.bartolomeo2;
                              const isPaid = val === 'pagado';
                              return (
                                <button
                                  key={part}
                                  type="button"
                                  onClick={() =>
                                    handleBartolomeoPartToggle(lead, commission, part, isPaid ? 'pendiente' : 'pagado')
                                  }
                                  title={`Clic para marcar Comisión ${part} como ${isPaid ? 'Pendiente' : 'Pagado'}`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    height: '24px',
                                    padding: '0 8px',
                                    borderRadius: '7px',
                                    border: isPaid ? '1px solid #047857' : '1px solid #cbd5e1',
                                    background: isPaid ? '#ecfdf5' : '#ffffff',
                                    color: isPaid ? '#065f46' : '#475569',
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  <span style={{ color: '#64748b', fontWeight: 700 }}>C{part}:</span>
                                  <span>{isPaid ? 'Pagado' : 'Pendiente'}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </td>

                      {/* 6. Comisión Asesor (S/ 500 automático + Pagado/Pendiente) */}
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            S/ {(commission.advisorAmount || ADVISOR_COMMISSION_AMOUNT).toLocaleString('es-PE')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleAdvisorStatusToggle(lead, commission, isAdvisorPagado ? 'pendiente' : 'pagado')
                            }
                            title={`Clic para cambiar estado a ${isAdvisorPagado ? 'Pendiente' : 'Pagado'}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              height: '26px',
                              padding: '0 10px',
                              borderRadius: '9999px',
                              border: 'none',
                              background: isAdvisorPagado ? '#047857' : '#b45309',
                              color: '#ffffff',
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {isAdvisorPagado ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                            <span>{isAdvisorPagado ? 'Pagado' : 'Pendiente'}</span>
                          </button>
                        </div>
                        {commission.advisorUpdatedAt && (
                          <div style={{ fontSize: '0.64rem', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>
                            Act: {formatDateTimeShort(commission.advisorUpdatedAt)}
                          </div>
                        )}
                      </td>

                      {/* 7. Historial */}
                      <td style={{ ...tdStyle, textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setHistoryLeadId(lead.id);
                            setHistoryTab('all');
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{
                            height: '30px',
                            padding: '0 10px',
                            borderRadius: '9px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <History size={13} />
                          <span>Historial</span>
                          {totalHistoryCount > 0 && (
                            <span style={{ background: '#0f172a', color: '#ffffff', borderRadius: '9999px', padding: '0 6px', fontSize: '0.65rem', fontWeight: 800 }}>
                              {totalHistoryCount}
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. History Audit Trail Modal (Contrato + Comisión Bartolomeo + Comisión Asesor) */}
      {activeHistoryRow && (
        <div
          onClick={() => setHistoryLeadId(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 9500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '620px',
              maxHeight: '86dvh',
              background: '#ffffff',
              borderRadius: '18px',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div style={{ padding: '16px 20px', background: '#f8fafc', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
                    Historial de Comisiones y Contrato
                  </h3>
                  {renderProjectMiniTag(activeHistoryRow.lead)}
                </div>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
                  Cliente: <strong style={{ color: '#0f172a' }}>{activeHistoryRow.lead.clientName}</strong> • Asesor: <strong style={{ color: '#0f172a' }}>{activeHistoryRow.lead.advisorName}</strong> • Mz. {activeHistoryRow.lead.mz || '—'} Lt. {activeHistoryRow.lead.lote || '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryLeadId(null)}
                style={{ width: '32px', height: '32px', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Current Status Snapshot */}
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-light)', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', background: '#ffffff' }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 10px' }}>
                <div style={{ fontSize: '0.64rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Contrato</div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: CONTRACT_MAP[activeHistoryRow.commission.contractStatus]?.bg || '#0f172a', marginTop: '2px' }}>
                  {CONTRACT_MAP[activeHistoryRow.commission.contractStatus]?.label}
                </div>
              </div>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 10px' }}>
                <div style={{ fontSize: '0.64rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Bartolomeo</div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: activeHistoryRow.commission.bartolomeoStatus === 'recibido' ? '#047857' : '#b45309', marginTop: '2px' }}>
                  {activeHistoryRow.commission.bartolomeoStatus === 'recibido' ? 'Recibido (2/2)' : `Pendiente (C1: ${activeHistoryRow.commission.bartolomeo1 === 'pagado' ? 'Pag.' : 'Pend.'} • C2: ${activeHistoryRow.commission.bartolomeo2 === 'pagado' ? 'Pag.' : 'Pend.'})`}
                </div>
              </div>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 10px' }}>
                <div style={{ fontSize: '0.64rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Comisión Asesor</div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: activeHistoryRow.commission.advisorStatus === 'pagado' ? '#047857' : '#b45309', marginTop: '2px' }}>
                  S/ {activeHistoryRow.commission.advisorAmount} — {activeHistoryRow.commission.advisorStatus === 'pagado' ? 'Pagado' : 'Pendiente'}
                </div>
              </div>
            </div>

            {/* Filter Tabs inside Modal */}
            <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'Todo', count: activeHistoryRow.commission.contractHistory.length + activeHistoryRow.commission.bartolomeoHistory.length + activeHistoryRow.commission.advisorHistory.length },
                { id: 'contract', label: 'Contrato', count: activeHistoryRow.commission.contractHistory.length },
                { id: 'bartolomeo', label: 'Com. Bartolomeo', count: activeHistoryRow.commission.bartolomeoHistory.length },
                { id: 'advisor', label: 'Com. Asesor', count: activeHistoryRow.commission.advisorHistory.length }
              ].map((t) => {
                const active = historyTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHistoryTab(t.id)}
                    style={{
                      height: '28px',
                      padding: '0 10px',
                      borderRadius: '9999px',
                      border: active ? '1px solid #0f172a' : '1px solid #e2e8f0',
                      background: active ? '#0f172a' : '#f8fafc',
                      color: active ? '#ffffff' : '#334155',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {t.label} ({t.count})
                  </button>
                );
              })}
            </div>

            {/* Timeline Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {combinedHistory.length === 0 ? (
                <div style={{ padding: '28px 12px', textAlign: 'center', color: '#64748b', fontSize: '0.8rem', fontWeight: 600 }}>
                  Aún no se han registrado cambios en esta categoría. Cada actualización de contrato o pago quedará guardada aquí con fecha y hora exacta.
                </div>
              ) : (
                combinedHistory.map((item) => {
                  const isContract = item.category === 'contract';
                  const isBartolomeo = item.category === 'bartolomeo';

                  const catBadge = isContract
                    ? { label: 'Contrato', bg: '#1d4ed8' }
                    : isBartolomeo
                      ? { label: `Bartolomeo • Parte ${item.part}`, bg: '#047857' }
                      : { label: `Comisión Asesor (S/ ${item.amount || 500})`, bg: '#b45309' };

                  const fromText = isContract
                    ? CONTRACT_MAP[item.from]?.label || item.from
                    : item.from === 'pagado' ? 'Pagado' : 'Pendiente';
                  const toText = isContract
                    ? CONTRACT_MAP[item.to]?.label || item.to
                    : item.to === 'pagado' ? 'Pagado' : 'Pendiente';

                  return (
                    <div
                      key={item.id}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '11px',
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '5px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.67rem', fontWeight: 800, background: catBadge.bg, color: '#ffffff', padding: '2px 8px', borderRadius: '9999px' }}>
                          {catBadge.label}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>
                          {formatDateTimeShort(item.date)} • {item.author || 'Administrador'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                        <span style={{ color: '#64748b' }}>{fromText}</span>
                        <ArrowRight size={13} color="#64748b" />
                        <span style={{ color: '#0f172a', fontWeight: 800 }}>{toText}</span>
                        {isBartolomeo && item.resultingStatus && (
                          <span
                            style={{
                              marginLeft: '4px',
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '1px 7px',
                              borderRadius: '9999px',
                              background: item.resultingStatus === 'recibido' ? '#047857' : '#b45309',
                              color: '#ffffff'
                            }}
                          >
                            Bartolomeo: {item.resultingStatus === 'recibido' ? 'Recibido' : 'Pendiente'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const thStyle = {
  padding: '10px 12px',
  textAlign: 'left',
  fontSize: '0.68rem',
  fontWeight: 800,
  color: '#64748b',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  whiteSpace: 'nowrap'
};

const tdStyle = {
  padding: '9px 12px',
  verticalAlign: 'middle'
};
