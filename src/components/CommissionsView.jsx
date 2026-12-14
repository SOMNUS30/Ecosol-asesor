import React, { useState, useMemo } from 'react';
import {
  Wallet,
  FileSignature,
  Building,
  CheckCircle2,
  Clock,
  History,
  Search,
  X,
  ArrowRight,
  UserCheck,
  RotateCcw,
  Calendar,
  Edit3,
  Trash2
} from 'lucide-react';
import DateFilterPopover, { matchesDateFilter, formatDateFilterLabel } from './DateFilterPopover';

const CONTRACT_OPTIONS = [
  { value: 'pendiente', label: 'Contrato Pendiente', shortLabel: 'Pendiente', bg: '#b45309' },
  { value: 'enviado', label: 'Contrato Enviado', shortLabel: 'Enviado', bg: '#1d4ed8' },
  { value: 'recibido', label: 'Contrato Recibido', shortLabel: 'Recibido', bg: '#7e22ce' },
  { value: 'entregado', label: 'Contrato Entregado', shortLabel: 'Entregado', bg: '#047857' }
];

const CONTRACT_MAP = Object.fromEntries(CONTRACT_OPTIONS.map((o) => [o.value, o]));

const PAYMENT_OPTIONS = [
  { value: 'pendiente', label: 'Pendiente', bg: '#b45309' },
  { value: 'pagado', label: 'Pagado', bg: '#047857' }
];

const ADVISOR_COMMISSION_AMOUNT = 500;
const BARTOLOMEO_RATE = 0.30;
const BARTOLOMEO_PART1_FIXED = 3000;

const formatSoles = (amount) => {
  const num = Number(amount) || 0;
  const hasDecimals = Math.abs(num - Math.round(num)) > 0.001;
  return `S/ ${num.toLocaleString('es-PE', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  })}`;
};

const isLotezasoLead = (lead) => {
  if (!lead) return false;
  const proj = String(lead.project || '').toUpperCase();
  if (proj.includes('LOTEZASO') && !proj.includes('JARDINES')) return true;
  if (proj.includes('JARDINES')) return false;
  const lotId = String(lead.lotId || '').toLowerCase();
  if (lotId.startsWith('lotz-')) return true;
  if (lotId.startsWith('jds-')) return false;
  const interest = String(lead.interest || '').toUpperCase();
  return interest.includes('LOTEZASO') && !interest.includes('JARDINES');
};

const computeBartolomeoAmounts = (lead) => {
  if (!isLotezasoLead(lead)) {
    return { salePrice: 0, total30: 0, part1: 0, part2: 0 };
  }
  const salePrice = Number(lead.estimatedAmount || lead.lotPrice || 0);
  const total30 = Math.round(salePrice * BARTOLOMEO_RATE * 100) / 100;
  const part1 = Math.min(BARTOLOMEO_PART1_FIXED, total30);
  const part2 = Math.max(0, Math.round((total30 - part1) * 100) / 100);
  return { salePrice, total30, part1, part2 };
};

const getTodayLocalYMD = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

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
    bartolomeo1Date: data.bartolomeo1Date || null,
    bartolomeo2,
    bartolomeo2Date: data.bartolomeo2Date || null,
    bartolomeoStatus,
    bartolomeoUpdatedAt: data.bartolomeoUpdatedAt || null,
    bartolomeoHistory: Array.isArray(data.bartolomeoHistory) ? data.bartolomeoHistory : [],
    advisorAmount: Number(data.advisorAmount) || ADVISOR_COMMISSION_AMOUNT,
    advisorStatus,
    advisorUpdatedAt: data.advisorUpdatedAt || null,
    advisorHistory: Array.isArray(data.advisorHistory) ? data.advisorHistory : []
  };
};

const formatDisplayDate = (dateVal) => {
  if (!dateVal) return '—';
  // Handle YYYY-MM-DD cleanly without UTC timezone day-shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateVal))) {
    const [y, m, d] = String(dateVal).split('-').map(Number);
    const localDate = new Date(y, m - 1, d);
    return localDate.toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
  const parsed = new Date(dateVal);
  if (Number.isNaN(parsed.getTime())) return String(dateVal);
  return parsed.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const toDateInputValue = (dateVal) => {
  if (!dateVal) return getTodayLocalYMD();
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateVal))) return String(dateVal);
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return getTodayLocalYMD();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatCompactLot = (lead) => {
  const mz = String(lead.mz || '').trim();
  const lote = String(lead.lote || '').trim();
  if (mz && lote) return `${mz} ${lote}`;
  if (mz) return mz;
  if (lote) return lote;
  return '—';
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

  // History modal state
  const [historyLeadId, setHistoryLeadId] = useState(null);
  const [historyTab, setHistoryTab] = useState('all'); // 'all' | 'contract' | 'bartolomeo' | 'advisor'
  const [confirmClearScope, setConfirmClearScope] = useState(null);

  // Confirmation modal state for manual status + calendar date updates
  // { leadId, field: 'contract' | 'bartolomeo1' | 'bartolomeo2' | 'advisor', selectedValue, selectedDate }
  const [editModal, setEditModal] = useState(null);

  const hasDateFilter = Boolean(dateFilter.month || dateFilter.from || dateFilter.to);
  const hasAnyFilter = Boolean(
    searchTerm.trim() ||
    advisorFilter !== 'all' ||
    contractFilter !== 'all' ||
    bartolomeoFilter !== 'all' ||
    advisorPayFilter !== 'all' ||
    hasDateFilter
  );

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

  // All closed sales enriched with normalized commission data, close date & Bartolomeo 30% breakdown (Lotezaso only)
  const closedSales = useMemo(() => {
    return leads
      .filter((l) => l.status === 'cerrado')
      .map((lead) => {
        const isLotezaso = isLotezasoLead(lead);
        return {
          lead,
          isLotezaso,
          saleDate: getSaleCloseDate(lead),
          commission: normalizeCommissionData(lead.commissionData),
          bartolomeoAmounts: computeBartolomeoAmounts(lead)
        };
      })
      .sort((a, b) => new Date(b.saleDate || 0).getTime() - new Date(a.saleDate || 0).getTime());
  }, [leads]);

  const dateScopedSales = useMemo(() => {
    return closedSales.filter((row) => matchesDateFilter(row.saleDate, dateFilter));
  }, [closedSales, dateFilter]);

  const filteredRows = useMemo(() => {
    return dateScopedSales.filter(({ lead, isLotezaso, commission }) => {
      if (advisorFilter !== 'all' && lead.advisorId !== advisorFilter) return false;
      if (contractFilter !== 'all' && commission.contractStatus !== contractFilter) return false;
      if (bartolomeoFilter !== 'all') {
        if (!isLotezaso) return false;
        if (commission.bartolomeoStatus !== bartolomeoFilter) return false;
      }
      if (advisorPayFilter !== 'all' && commission.advisorStatus !== advisorPayFilter) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const advisor = (lead.advisorName || '').toLowerCase();
        const client = (lead.clientName || '').toLowerCase();
        const lotStr = `${lead.mz || ''} ${lead.lote || ''} ${formatCompactLot(lead)}`.toLowerCase();
        const proj = (lead.project || lead.interest || '').toLowerCase();
        if (!advisor.includes(q) && !client.includes(q) && !lotStr.includes(q) && !proj.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [dateScopedSales, advisorFilter, contractFilter, bartolomeoFilter, advisorPayFilter, searchTerm]);

  const metrics = useMemo(() => {
    let contratosEntregados = 0;
    let bartolomeoRecibido = 0;
    let bartolomeoPendiente = 0;
    let totalBartolomeoMonto = 0;
    let cobradoBartolomeoMonto = 0;
    let totalComisionAsesor = 0;
    let pagadoComisionAsesor = 0;

    dateScopedSales.forEach(({ isLotezaso, commission, bartolomeoAmounts }) => {
      if (commission.contractStatus === 'entregado') contratosEntregados += 1;

      // Comisión Bartolomeo aplica únicamente a ventas de Lotezaso
      if (isLotezaso) {
        if (commission.bartolomeoStatus === 'recibido') bartolomeoRecibido += 1;
        else bartolomeoPendiente += 1;

        totalBartolomeoMonto += bartolomeoAmounts.total30;
        if (commission.bartolomeo1 === 'pagado') cobradoBartolomeoMonto += bartolomeoAmounts.part1;
        if (commission.bartolomeo2 === 'pagado') cobradoBartolomeoMonto += bartolomeoAmounts.part2;
      }

      const amt = commission.advisorAmount || ADVISOR_COMMISSION_AMOUNT;
      totalComisionAsesor += amt;
      if (commission.advisorStatus === 'pagado') {
        pagadoComisionAsesor += amt;
      }
    });

    totalBartolomeoMonto = Math.round(totalBartolomeoMonto * 100) / 100;
    cobradoBartolomeoMonto = Math.round(cobradoBartolomeoMonto * 100) / 100;
    const pendienteBartolomeoMonto = Math.max(0, Math.round((totalBartolomeoMonto - cobradoBartolomeoMonto) * 100) / 100);

    return {
      totalVentas: dateScopedSales.length,
      contratosEntregados,
      bartolomeoRecibido,
      bartolomeoPendiente,
      totalBartolomeoMonto,
      cobradoBartolomeoMonto,
      pendienteBartolomeoMonto,
      totalComisionAsesor,
      pagadoComisionAsesor,
      pendienteComisionAsesor: totalComisionAsesor - pagadoComisionAsesor
    };
  }, [dateScopedSales]);

  const authorName = currentUser?.name || 'Administrador';

  const openEditModal = (lead, commission, field) => {
    if ((field === 'bartolomeo1' || field === 'bartolomeo2') && !isLotezasoLead(lead)) {
      return;
    }
    let currentValue = 'pendiente';
    let currentDate = getTodayLocalYMD();

    if (field === 'contract') {
      currentValue = commission.contractStatus;
      currentDate = commission.contractUpdatedAt ? toDateInputValue(commission.contractUpdatedAt) : getTodayLocalYMD();
    } else if (field === 'bartolomeo1') {
      currentValue = commission.bartolomeo1;
      currentDate = commission.bartolomeo1Date ? toDateInputValue(commission.bartolomeo1Date) : getTodayLocalYMD();
    } else if (field === 'bartolomeo2') {
      currentValue = commission.bartolomeo2;
      currentDate = commission.bartolomeo2Date ? toDateInputValue(commission.bartolomeo2Date) : getTodayLocalYMD();
    } else if (field === 'advisor') {
      currentValue = commission.advisorStatus;
      currentDate = commission.advisorUpdatedAt ? toDateInputValue(commission.advisorUpdatedAt) : getTodayLocalYMD();
    }

    setEditModal({
      leadId: lead.id,
      field,
      selectedValue: currentValue,
      selectedDate: currentDate
    });
  };

  const activeEditRow = useMemo(() => {
    if (!editModal?.leadId) return null;
    return closedSales.find((r) => r.lead.id === editModal.leadId) || null;
  }, [editModal, closedSales]);

  const handleConfirmStatusSave = (e) => {
    e.preventDefault();
    if (!editModal || !activeEditRow || !onUpdateLeadCommission) return;

    const { lead, commission } = activeEditRow;
    const { field, selectedValue, selectedDate } = editModal;
    const chosenDate = selectedDate || getTodayLocalYMD();
    const recordedAt = new Date().toISOString();

    if (field === 'contract') {
      const entry = {
        id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        from: commission.contractStatus,
        to: selectedValue,
        date: chosenDate,
        recordedAt,
        author: authorName
      };
      const nextData = {
        ...commission,
        contractStatus: selectedValue,
        contractUpdatedAt: chosenDate,
        contractHistory: [entry, ...commission.contractHistory]
      };
      const label = CONTRACT_MAP[selectedValue]?.label || selectedValue;
      onUpdateLeadCommission(lead.id, nextData, `${lead.clientName}: ${label} (${formatDisplayDate(chosenDate)})`);
    } else if (field === 'bartolomeo1' || field === 'bartolomeo2') {
      const partNum = field === 'bartolomeo1' ? 1 : 2;
      const partAmount = partNum === 1 ? activeEditRow.bartolomeoAmounts.part1 : activeEditRow.bartolomeoAmounts.part2;
      const prevVal = partNum === 1 ? commission.bartolomeo1 : commission.bartolomeo2;
      const nextB1 = partNum === 1 ? selectedValue : commission.bartolomeo1;
      const nextB2 = partNum === 2 ? selectedValue : commission.bartolomeo2;
      const nextOverall = nextB1 === 'pagado' && nextB2 === 'pagado' ? 'recibido' : 'pendiente';

      const entry = {
        id: `bh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        part: partNum,
        amount: partAmount,
        from: prevVal,
        to: selectedValue,
        resultingStatus: nextOverall,
        date: chosenDate,
        recordedAt,
        author: authorName
      };

      const nextData = {
        ...commission,
        bartolomeo1: nextB1,
        bartolomeo1Date: partNum === 1 ? chosenDate : commission.bartolomeo1Date,
        bartolomeo2: nextB2,
        bartolomeo2Date: partNum === 2 ? chosenDate : commission.bartolomeo2Date,
        bartolomeoStatus: nextOverall,
        bartolomeoUpdatedAt: chosenDate,
        bartolomeoHistory: [entry, ...commission.bartolomeoHistory]
      };

      const msg =
        nextOverall === 'recibido'
          ? `Comisión Bartolomeo RECIBIDA (${formatSoles(activeEditRow.bartolomeoAmounts.total30)}) — ${lead.clientName}`
          : `Bartolomeo ${partNum} (${formatSoles(partAmount)}): ${selectedValue === 'pagado' ? 'Pagado' : 'Pendiente'} (${formatDisplayDate(chosenDate)})`;
      onUpdateLeadCommission(lead.id, nextData, msg);
    } else if (field === 'advisor') {
      const amt = commission.advisorAmount || ADVISOR_COMMISSION_AMOUNT;
      const entry = {
        id: `ah-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        from: commission.advisorStatus,
        to: selectedValue,
        amount: amt,
        date: chosenDate,
        recordedAt,
        author: authorName
      };

      const nextData = {
        ...commission,
        advisorAmount: amt,
        advisorStatus: selectedValue,
        advisorUpdatedAt: chosenDate,
        advisorHistory: [entry, ...commission.advisorHistory]
      };

      onUpdateLeadCommission(
        lead.id,
        nextData,
        `Comisión Asesor S/ ${amt}: ${selectedValue === 'pagado' ? 'Pagado' : 'Pendiente'} (${formatDisplayDate(chosenDate)})`
      );
    }

    setEditModal(null);
  };

  const handleClearLeadHistory = (scope = 'all') => {
    if (!activeHistoryRow || !onUpdateLeadCommission) return;
    const { lead, commission } = activeHistoryRow;

    const nextData = {
      ...commission,
      contractHistory: scope === 'all' || scope === 'contract' ? [] : commission.contractHistory,
      bartolomeoHistory: scope === 'all' || scope === 'bartolomeo' ? [] : commission.bartolomeoHistory,
      advisorHistory: scope === 'all' || scope === 'advisor' ? [] : commission.advisorHistory
    };

    const scopeLabel =
      scope === 'contract'
        ? 'de Contrato'
        : scope === 'bartolomeo'
          ? 'de Comisión Bartolomeo'
          : scope === 'advisor'
            ? 'de Comisión Asesor'
            : 'completo';

    onUpdateLeadCommission(lead.id, nextData, `Historial ${scopeLabel} limpiado — ${lead.clientName}`);
    setConfirmClearScope(null);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setAdvisorFilter('all');
    setContractFilter('all');
    setBartolomeoFilter('all');
    setAdvisorPayFilter('all');
    setDateFilter({ month: '', from: '', to: '' });
  };

  const activeHistoryRow = useMemo(() => {
    if (!historyLeadId) return null;
    return closedSales.find((r) => r.lead.id === historyLeadId) || null;
  }, [historyLeadId, closedSales]);

  const combinedHistory = useMemo(() => {
    if (!activeHistoryRow) return [];
    const { commission, isLotezaso } = activeHistoryRow;
    const list = [
      ...commission.contractHistory.map((h) => ({ ...h, category: 'contract' })),
      ...(isLotezaso ? commission.bartolomeoHistory.map((h) => ({ ...h, category: 'bartolomeo' })) : []),
      ...commission.advisorHistory.map((h) => ({ ...h, category: 'advisor' }))
    ];
    list.sort((a, b) => {
      const tA = new Date(a.recordedAt || a.date || 0).getTime();
      const tB = new Date(b.recordedAt || b.date || 0).getTime();
      return tB - tA;
    });
    if (historyTab === 'all') return list;
    return list.filter((item) => item.category === historyTab);
  }, [activeHistoryRow, historyTab]);

  const renderProjectBadge = (lead) => {
    const p = (lead.project || lead.interest || '').toUpperCase();
    if (p.includes('LOTEZASO')) {
      return (
        <span style={{ fontSize: '0.62rem', fontWeight: 800, background: '#c2410c', color: '#ffffff', padding: '2px 7px', borderRadius: '9999px', whiteSpace: 'nowrap' }}>
          Lotezaso
        </span>
      );
    }
    if (p.includes('JARDINES')) {
      return (
        <span style={{ fontSize: '0.62rem', fontWeight: 800, background: '#047857', color: '#ffffff', padding: '2px 7px', borderRadius: '9999px', whiteSpace: 'nowrap' }}>
          Jardines del Sol
        </span>
      );
    }
    return (
      <span style={{ fontSize: '0.62rem', fontWeight: 800, background: '#475569', color: '#ffffff', padding: '2px 7px', borderRadius: '9999px', whiteSpace: 'nowrap' }}>
        Proyecto
      </span>
    );
  };

  const getEditModalTitle = (field) => {
    if (field === 'contract') return 'Actualizar Estado de Contrato';
    if (field === 'bartolomeo1') return 'Actualizar Comisión Bartolomeo 1';
    if (field === 'bartolomeo2') return 'Actualizar Comisión Bartolomeo 2';
    return 'Actualizar Estado Comisión Asesor';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* 1. Compact KPI Summary Strip (zero dollar symbols, Soles S/ only) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))', gap: '10px' }}>
        <div className="clean-card" style={{ padding: '11px 14px', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ventas Cerradas
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '2px' }}>
              {metrics.totalVentas}
            </div>
            <div style={{ fontSize: '0.67rem', color: '#64748b', fontWeight: 600 }}>
              {hasDateFilter ? formatDateFilterLabel(dateFilter) : 'Todas las fechas'}
            </div>
          </div>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#0f172a', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Wallet size={17} />
          </div>
        </div>

        <div className="clean-card" style={{ padding: '11px 14px', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Contratos Entregados
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, color: '#1d4ed8', lineHeight: 1.2, marginTop: '2px' }}>
              {metrics.contratosEntregados} <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 700 }}>/ {metrics.totalVentas}</span>
            </div>
            <div style={{ fontSize: '0.67rem', color: '#64748b', fontWeight: 600 }}>
              {metrics.totalVentas - metrics.contratosEntregados} pendientes o en proceso
            </div>
          </div>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FileSignature size={17} />
          </div>
        </div>

        <div className="clean-card" style={{ padding: '11px 14px', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Comisión Bartolomeo (Lotezaso 30%)
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, color: '#047857', lineHeight: 1.2, marginTop: '2px' }}>
              {formatSoles(metrics.totalBartolomeoMonto)}
            </div>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ color: '#047857' }}>Cobrado: {formatSoles(metrics.cobradoBartolomeoMonto)}</span>
              <span style={{ color: '#b45309' }}>Por cobrar: {formatSoles(metrics.pendienteBartolomeoMonto)}</span>
            </div>
          </div>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#047857', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Building size={17} />
          </div>
        </div>

        <div className="clean-card" style={{ padding: '11px 14px', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Comisión Asesores (S/ 500)
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, color: '#b45309', lineHeight: 1.2, marginTop: '2px' }}>
              S/ {metrics.totalComisionAsesor.toLocaleString('es-PE')}
            </div>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ color: '#047857' }}>Pagado: S/ {metrics.pagadoComisionAsesor.toLocaleString('es-PE')}</span>
              <span style={{ color: '#b45309' }}>Por pagar: S/ {metrics.pendienteComisionAsesor.toLocaleString('es-PE')}</span>
            </div>
          </div>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#b45309', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <UserCheck size={17} />
          </div>
        </div>
      </div>

      {/* 2. Compact Filter Bar */}
      <div
        className="clean-card"
        style={{
          padding: '10px 12px',
          borderRadius: '13px',
          display: 'flex',
          alignItems: 'center',
          gap: '7px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '175px' }}>
          <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar asesor, cliente, proyecto o lote..."
            className="form-input"
            style={{ width: '100%', height: '32px', paddingLeft: '30px', paddingRight: '10px', borderRadius: '9px', fontSize: '0.75rem' }}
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
          style={{ width: 'auto', height: '32px', padding: '0 9px', borderRadius: '9px', fontSize: '0.74rem', fontWeight: 700 }}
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
          style={{ width: 'auto', height: '32px', padding: '0 9px', borderRadius: '9px', fontSize: '0.74rem', fontWeight: 700 }}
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
          style={{ width: 'auto', height: '32px', padding: '0 9px', borderRadius: '9px', fontSize: '0.74rem', fontWeight: 700 }}
        >
          <option value="all">Bartolomeo: Todos</option>
          <option value="recibido">Bartolomeo: Recibido</option>
          <option value="pendiente">Bartolomeo: Pendiente</option>
        </select>

        <select
          value={advisorPayFilter}
          onChange={(e) => setAdvisorPayFilter(e.target.value)}
          className="form-select"
          style={{ width: 'auto', height: '32px', padding: '0 9px', borderRadius: '9px', fontSize: '0.74rem', fontWeight: 700 }}
        >
          <option value="all">Pago Asesor: Todos</option>
          <option value="pagado">Pago Asesor: Pagado</option>
          <option value="pendiente">Pago Asesor: Pendiente</option>
        </select>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="btn btn-secondary btn-sm"
            style={{ height: '32px', padding: '0 9px', borderRadius: '9px', fontSize: '0.73rem' }}
            title="Limpiar filtros"
          >
            <RotateCcw size={12} />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      {/* 3. Ultra-Compact Commissions Table (10 Clean Columns) */}
      <div className="clean-card" style={{ borderRadius: '14px', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1020px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                <th style={thStyle}>Asesor</th>
                <th style={thStyle}>Cliente</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Proyecto / Lote</th>
                <th style={thStyle}>Estado Contrato</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Com. Bartolomeo (30%)</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Bartolomeo 1</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Bartolomeo 2</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Com. Asesor</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Estado Asesor</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Historial</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: '36px 20px', textAlign: 'center', color: '#64748b', fontSize: '0.82rem', fontWeight: 600 }}>
                    {closedSales.length === 0
                      ? 'Aún no hay ventas cerradas registradas. Cuando se cierre una venta, aparecerá automáticamente aquí con su comisión de S/ 500.'
                      : 'No hay ventas cerradas que coincidan con los filtros aplicados.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map(({ lead, isLotezaso, commission, bartolomeoAmounts }) => {
                  const contractMeta = CONTRACT_MAP[commission.contractStatus] || CONTRACT_OPTIONS[0];
                  const isBartolomeoRecibido = commission.bartolomeoStatus === 'recibido';
                  const isB1Paid = commission.bartolomeo1 === 'pagado';
                  const isB2Paid = commission.bartolomeo2 === 'pagado';
                  const isAdvisorPagado = commission.advisorStatus === 'pagado';
                  const totalHistoryCount =
                    commission.contractHistory.length +
                    (isLotezaso ? commission.bartolomeoHistory.length : 0) +
                    commission.advisorHistory.length;

                  return (
                    <tr
                      key={lead.id}
                      style={{
                        borderBottom: '1px solid var(--border-light)',
                        transition: 'background-color 0.1s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; }}
                    >
                      {/* 1. Asesor (limpio, solo nombre) */}
                      <td style={tdStyle}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {lead.advisorName || 'Sin asignar'}
                        </span>
                      </td>

                      {/* 2. Cliente (limpio, solo nombre) */}
                      <td style={tdStyle}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {lead.clientName}
                        </span>
                      </td>

                      {/* 3. Proyecto arriba + Manzana/Lote debajo compacto (ej: Lotezaso / O' 5) */}
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '2px', lineHeight: 1.1 }}>
                          {renderProjectBadge(lead)}
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#334155', whiteSpace: 'nowrap' }}>
                            {formatCompactLot(lead)}
                          </span>
                        </div>
                      </td>

                      {/* 4. Estado de Contrato (abre aviso con selector + fecha calendario) */}
                      <td style={tdStyle}>
                        <button
                          type="button"
                          onClick={() => openEditModal(lead, commission, 'contract')}
                          title={
                            commission.contractUpdatedAt
                              ? `Última fecha: ${formatDisplayDate(commission.contractUpdatedAt)} • Clic para actualizar`
                              : 'Clic para actualizar estado de contrato'
                          }
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            height: '23px',
                            padding: '0 8px',
                            borderRadius: '7px',
                            border: 'none',
                            background: contractMeta.bg,
                            color: '#ffffff',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <span>{contractMeta.label}</span>
                          <Edit3 size={10} />
                        </button>
                      </td>

                      {/* 5. Estado General Comisión Bartolomeo (solo Lotezaso: 30% del precio vendido + Recibido/Pendiente) */}
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        {isLotezaso ? (
                          <div
                            style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '2px', lineHeight: 1.1 }}
                            title={`30% sobre venta de ${formatSoles(bartolomeoAmounts.salePrice)}`}
                          >
                            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                              {formatSoles(bartolomeoAmounts.total30)}
                            </span>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                height: '18px',
                                padding: '0 7px',
                                borderRadius: '9999px',
                                fontSize: '0.63rem',
                                fontWeight: 800,
                                background: isBartolomeoRecibido ? '#047857' : '#b45309',
                                color: '#ffffff',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {isBartolomeoRecibido ? <CheckCircle2 size={9} /> : <Clock size={9} />}
                              <span>{isBartolomeoRecibido ? 'Recibido' : 'Pendiente'}</span>
                            </span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#94a3b8' }} title="Solo aplica para Lotezaso">
                            —
                          </span>
                        )}
                      </td>

                      {/* 6. Bartolomeo 1 (solo Lotezaso: S/ 3,000 fijo + botón independiente con fecha calendario) */}
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        {isLotezaso ? (
                          <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '2px', lineHeight: 1.1 }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                              {formatSoles(bartolomeoAmounts.part1)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditModal(lead, commission, 'bartolomeo1')}
                              title={
                                commission.bartolomeo1Date
                                  ? `Fecha: ${formatDisplayDate(commission.bartolomeo1Date)} • Clic para actualizar`
                                  : 'Clic para actualizar Comisión Bartolomeo 1'
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                height: '19px',
                                padding: '0 7px',
                                borderRadius: '6px',
                                border: isB1Paid ? '1px solid #047857' : '1px solid #cbd5e1',
                                background: isB1Paid ? '#047857' : '#ffffff',
                                color: isB1Paid ? '#ffffff' : '#475569',
                                fontSize: '0.64rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              <span>{isB1Paid ? 'Pagado' : 'Pendiente'}</span>
                              <Edit3 size={8} />
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#94a3b8' }} title="Solo aplica para Lotezaso">
                            —
                          </span>
                        )}
                      </td>

                      {/* 7. Bartolomeo 2 (solo Lotezaso: Saldo restante del 30% + botón independiente con fecha calendario) */}
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        {isLotezaso ? (
                          <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '2px', lineHeight: 1.1 }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                              {formatSoles(bartolomeoAmounts.part2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditModal(lead, commission, 'bartolomeo2')}
                              title={
                                commission.bartolomeo2Date
                                  ? `Fecha: ${formatDisplayDate(commission.bartolomeo2Date)} • Clic para actualizar`
                                  : 'Clic para actualizar Comisión Bartolomeo 2'
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                height: '19px',
                                padding: '0 7px',
                                borderRadius: '6px',
                                border: isB2Paid ? '1px solid #047857' : '1px solid #cbd5e1',
                                background: isB2Paid ? '#047857' : '#ffffff',
                                color: isB2Paid ? '#ffffff' : '#475569',
                                fontSize: '0.64rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              <span>{isB2Paid ? 'Pagado' : 'Pendiente'}</span>
                              <Edit3 size={8} />
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#94a3b8' }} title="Solo aplica para Lotezaso">
                            —
                          </span>
                        )}
                      </td>

                      {/* 8. Comisión Asesor — Monto (S/ 500 automático) */}
                      <td style={{ ...tdStyle, textAlign: 'right' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          S/ {(commission.advisorAmount || ADVISOR_COMMISSION_AMOUNT).toLocaleString('es-PE')}
                        </span>
                      </td>

                      {/* 9. Comisión Asesor — Estado (abre aviso con fecha calendario) */}
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => openEditModal(lead, commission, 'advisor')}
                          title={
                            commission.advisorUpdatedAt
                              ? `Fecha: ${formatDisplayDate(commission.advisorUpdatedAt)} • Clic para actualizar`
                              : 'Clic para actualizar pago de comisión al asesor'
                          }
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            height: '23px',
                            padding: '0 9px',
                            borderRadius: '9999px',
                            border: 'none',
                            background: isAdvisorPagado ? '#047857' : '#b45309',
                            color: '#ffffff',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {isAdvisorPagado ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                          <span>{isAdvisorPagado ? 'Pagado' : 'Pendiente'}</span>
                        </button>
                      </td>

                      {/* 10. Historial */}
                      <td style={{ ...tdStyle, textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setHistoryLeadId(lead.id);
                            setHistoryTab('all');
                            setConfirmClearScope(null);
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{
                            height: '24px',
                            padding: '0 8px',
                            borderRadius: '7px',
                            fontSize: '0.69rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <History size={12} />
                          <span>Ver</span>
                          {totalHistoryCount > 0 && (
                            <span style={{ background: '#0f172a', color: '#ffffff', borderRadius: '9999px', padding: '0 5px', fontSize: '0.62rem', fontWeight: 800 }}>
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

      {/* 4. Confirmation Modal for Status Update + Manual Calendar Date */}
      {editModal && activeEditRow && (
        <div
          onClick={() => setEditModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 9600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <form
            onSubmit={handleConfirmStatusSave}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '430px',
              background: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
              border: '1px solid var(--border-color)',
              overflow: 'hidden'
            }}
          >
            {/* Header */}
            <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#0f172a' }}>
                  {getEditModalTitle(editModal.field)}
                </h3>
                <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '0.74rem', color: '#475569', fontWeight: 600 }}>
                  <strong style={{ color: '#0f172a' }}>{activeEditRow.lead.clientName}</strong>
                  <span>•</span>
                  {renderProjectBadge(activeEditRow.lead)}
                  <strong style={{ color: '#0f172a' }}>{formatCompactLot(activeEditRow.lead)}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditModal(null)}
                style={{ width: '28px', height: '28px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Status Options */}
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '7px' }}>
                  Seleccionar nuevo estado
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: editModal.field === 'contract' ? '1fr 1fr' : '1fr 1fr', gap: '7px' }}>
                  {(editModal.field === 'contract' ? CONTRACT_OPTIONS : PAYMENT_OPTIONS).map((opt) => {
                    const selected = editModal.selectedValue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setEditModal((prev) => ({ ...prev, selectedValue: opt.value }))}
                        style={{
                          height: '36px',
                          padding: '0 10px',
                          borderRadius: '9px',
                          border: selected ? `2px solid ${opt.bg}` : '1px solid #cbd5e1',
                          background: selected ? opt.bg : '#f8fafc',
                          color: selected ? '#ffffff' : '#334155',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        {selected && <CheckCircle2 size={13} />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Manual Calendar Date Picker */}
              <div>
                <label
                  htmlFor="commission-manual-date"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '6px' }}
                >
                  <Calendar size={13} color="#047857" />
                  <span>Fecha de actualización (Calendario)</span>
                </label>
                <input
                  id="commission-manual-date"
                  type="date"
                  required
                  value={editModal.selectedDate}
                  onChange={(e) => setEditModal((prev) => ({ ...prev, selectedDate: e.target.value }))}
                  className="form-input"
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '10px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    cursor: 'pointer'
                  }}
                />
              </div>

              {(editModal.field === 'bartolomeo1' || editModal.field === 'bartolomeo2') && (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 12px', fontSize: '0.74rem', color: '#334155', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Venta lote ({formatSoles(activeEditRow.bartolomeoAmounts.salePrice)}) • 30%:</span>
                    <strong style={{ color: '#0f172a' }}>{formatSoles(activeEditRow.bartolomeoAmounts.total30)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{editModal.field === 'bartolomeo1' ? 'Monto Parte 1:' : 'Monto Parte 2 (saldo restante):'}</span>
                    <strong style={{ color: '#047857' }}>
                      {formatSoles(editModal.field === 'bartolomeo1' ? activeEditRow.bartolomeoAmounts.part1 : activeEditRow.bartolomeoAmounts.part2)}
                    </strong>
                  </div>
                </div>
              )}

              {editModal.field === 'advisor' && (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 12px', fontSize: '0.75rem', color: '#334155', fontWeight: 600, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Monto comisión asesor ({activeEditRow.lead.advisorName}):</span>
                  <strong style={{ color: '#0f172a' }}>S/ {(activeEditRow.commission.advisorAmount || ADVISOR_COMMISSION_AMOUNT).toLocaleString('es-PE')}</strong>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '12px 18px', background: '#f8fafc', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="btn btn-secondary btn-sm"
                style={{ height: '34px', padding: '0 14px', borderRadius: '9px', fontSize: '0.76rem', fontWeight: 700 }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                style={{
                  height: '34px',
                  padding: '0 16px',
                  borderRadius: '9px',
                  border: 'none',
                  background: '#047857',
                  color: '#ffffff',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Guardar Cambio
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. History Audit Trail Modal */}
      {activeHistoryRow && (
        <div
          onClick={() => {
            setHistoryLeadId(null);
            setConfirmClearScope(null);
          }}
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
            <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
                    Historial de Seguimiento
                  </h3>
                  {renderProjectBadge(activeHistoryRow.lead)}
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>
                    {formatCompactLot(activeHistoryRow.lead)}
                  </span>
                </div>
                <p style={{ margin: '3px 0 0 0', fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>
                  Cliente: <strong style={{ color: '#0f172a' }}>{activeHistoryRow.lead.clientName}</strong> • Asesor: <strong style={{ color: '#0f172a' }}>{activeHistoryRow.lead.advisorName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setHistoryLeadId(null);
                  setConfirmClearScope(null);
                }}
                style={{ width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Current Status Snapshot */}
            <div style={{ padding: '10px 18px', borderBottom: '1px solid var(--border-light)', display: 'grid', gridTemplateColumns: activeHistoryRow.isLotezaso ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: '8px', background: '#ffffff' }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '7px 9px' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Contrato</div>
                <div style={{ fontSize: '0.73rem', fontWeight: 800, color: CONTRACT_MAP[activeHistoryRow.commission.contractStatus]?.bg || '#0f172a', marginTop: '2px' }}>
                  {CONTRACT_MAP[activeHistoryRow.commission.contractStatus]?.label}
                </div>
              </div>
              {activeHistoryRow.isLotezaso && (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '7px 9px' }}>
                  <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Bartolomeo (30%)</div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 800, color: activeHistoryRow.commission.bartolomeoStatus === 'recibido' ? '#047857' : '#b45309', marginTop: '2px' }}>
                    {formatSoles(activeHistoryRow.bartolomeoAmounts.total30)} — {activeHistoryRow.commission.bartolomeoStatus === 'recibido' ? 'Recibido' : 'Pendiente'}
                  </div>
                  <div style={{ fontSize: '0.64rem', color: '#64748b', fontWeight: 600, marginTop: '1px' }}>
                    1: {formatSoles(activeHistoryRow.bartolomeoAmounts.part1)} • 2: {formatSoles(activeHistoryRow.bartolomeoAmounts.part2)}
                  </div>
                </div>
              )}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '7px 9px' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Comisión Asesor</div>
                <div style={{ fontSize: '0.73rem', fontWeight: 800, color: activeHistoryRow.commission.advisorStatus === 'pagado' ? '#047857' : '#b45309', marginTop: '2px' }}>
                  S/ {activeHistoryRow.commission.advisorAmount} — {activeHistoryRow.commission.advisorStatus === 'pagado' ? 'Pagado' : 'Pendiente'}
                </div>
              </div>
            </div>

            {/* Filter Tabs + Clear History Action */}
            <div style={{ padding: '9px 18px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  {
                    id: 'all',
                    label: 'Todo',
                    count:
                      activeHistoryRow.commission.contractHistory.length +
                      (activeHistoryRow.isLotezaso ? activeHistoryRow.commission.bartolomeoHistory.length : 0) +
                      activeHistoryRow.commission.advisorHistory.length
                  },
                  { id: 'contract', label: 'Contrato', count: activeHistoryRow.commission.contractHistory.length },
                  ...(activeHistoryRow.isLotezaso
                    ? [{ id: 'bartolomeo', label: 'Com. Bartolomeo', count: activeHistoryRow.commission.bartolomeoHistory.length }]
                    : []),
                  { id: 'advisor', label: 'Com. Asesor', count: activeHistoryRow.commission.advisorHistory.length }
                ].map((t) => {
                  const active = historyTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setHistoryTab(t.id);
                        setConfirmClearScope(null);
                      }}
                      style={{
                        height: '26px',
                        padding: '0 10px',
                        borderRadius: '9999px',
                        border: active ? '1px solid #0f172a' : '1px solid #e2e8f0',
                        background: active ? '#0f172a' : '#f8fafc',
                        color: active ? '#ffffff' : '#334155',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      {t.label} ({t.count})
                    </button>
                  );
                })}
              </div>

              {combinedHistory.length > 0 && !confirmClearScope && (
                <button
                  type="button"
                  onClick={() => setConfirmClearScope(historyTab)}
                  style={{
                    height: '26px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                  title="Limpiar historial registrado en esta pestaña"
                >
                  <Trash2 size={12} />
                  <span>{historyTab === 'all' ? 'Limpiar historial' : 'Limpiar pestaña'}</span>
                </button>
              )}
            </div>

            {/* Inline Clear Confirmation Banner */}
            {confirmClearScope && (
              <div style={{ padding: '10px 18px', background: '#fef2f2', borderBottom: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#991b1b' }}>
                  ¿Limpiar {confirmClearScope === 'all' ? 'todo el historial de este lead' : `el historial de ${confirmClearScope === 'contract' ? 'Contrato' : confirmClearScope === 'bartolomeo' ? 'Com. Bartolomeo' : 'Com. Asesor'}`}? Los estados actuales se mantendrán.
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setConfirmClearScope(null)}
                    style={{ height: '26px', padding: '0 10px', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClearLeadHistory(confirmClearScope)}
                    style={{ height: '26px', padding: '0 10px', borderRadius: '7px', border: 'none', background: '#dc2626', color: '#ffffff', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Sí, limpiar
                  </button>
                </div>
              </div>
            )}

            {/* Timeline Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {combinedHistory.length === 0 ? (
                <div style={{ padding: '24px 12px', textAlign: 'center', color: '#64748b', fontSize: '0.78rem', fontWeight: 600 }}>
                  Aún no hay actualizaciones registradas en esta categoría.
                </div>
              ) : (
                combinedHistory.map((item) => {
                  const isContract = item.category === 'contract';
                  const isBartolomeo = item.category === 'bartolomeo';

                  const catBadge = isContract
                    ? { label: 'Contrato', bg: '#1d4ed8' }
                    : isBartolomeo
                      ? {
                          label: item.amount !== undefined
                            ? `Bartolomeo ${item.part} (${formatSoles(item.amount)})`
                            : `Bartolomeo ${item.part}`,
                          bg: '#047857'
                        }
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
                        borderRadius: '10px',
                        padding: '8px 11px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.66rem', fontWeight: 800, background: catBadge.bg, color: '#ffffff', padding: '1px 8px', borderRadius: '9999px' }}>
                          {catBadge.label}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.69rem', color: '#334155', fontWeight: 700 }}>
                          <Calendar size={11} color="#047857" />
                          <span>{formatDisplayDate(item.date)}</span>
                          <span style={{ color: '#94a3b8' }}>•</span>
                          <span style={{ color: '#64748b', fontWeight: 600 }}>{item.author || 'Administrador'}</span>
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '0.75rem', fontWeight: 700, color: '#0f172a' }}>
                        <span style={{ color: '#64748b' }}>{fromText}</span>
                        <ArrowRight size={12} color="#64748b" />
                        <span style={{ color: '#0f172a', fontWeight: 800 }}>{toText}</span>
                        {isBartolomeo && item.resultingStatus && (
                          <span
                            style={{
                              marginLeft: '4px',
                              fontSize: '0.65rem',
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
  padding: '8px 9px',
  textAlign: 'left',
  fontSize: '0.64rem',
  fontWeight: 800,
  color: '#64748b',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  whiteSpace: 'nowrap'
};

const tdStyle = {
  padding: '5px 8px',
  verticalAlign: 'middle'
};
