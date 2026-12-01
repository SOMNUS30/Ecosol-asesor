import React, { useState } from 'react';
import { 
  Users, 
  TrendingUp, 
  Bookmark, 
  Award, 
  Clock, 
  ArrowUpRight, 
  BarChart3, 
  PieChart as PieChartIcon,
  Activity,
  Calendar,
  Layers,
  MapPin,
  Target,
  CheckCircle2,
  PhoneCall,
  MessageCircle,
  Eye,
  Sparkles,
  ExternalLink,
  FileText,
  Filter,
  CheckCircle,
  AlertCircle,
  Trash2,
  SunMedium,
  Landmark,
  Megaphone
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { OFFICIAL_CHANNELS, normalizeOriginChannel, getCampaignBadgeStyle, formatWhatsAppDisplay, getWhatsAppUrl } from '../services/storage';

function ExecutiveDashboard({ 
  leads, 
  users, 
  onSelectLead, 
  onRequestDelete,
  onOpenExportModal,
  currentUser 
}) {
  const [period, setPeriod] = useState('mes');
  const [evolutionView, setEvolutionView] = useState('chart'); // 'chart' | 'table'
  const [statusView, setStatusView] = useState('table'); // 'table' | 'chart' for advisor state
  const [adminCompView, setAdminCompView] = useState('chart'); // 'chart' | 'table' for admin comparison

  const isAdmin = currentUser?.role === 'admin';

  // Base dataset depending on role:
  // Admin sees all company leads. Advisor sees strictly their own assigned leads.
  const relevantLeads = isAdmin ? leads : leads.filter(l => l.advisorId === currentUser.id);

  // Computed KPIs based on the relevant dataset
  const totalLeadsCount = relevantLeads.length;
  const nuevosLeads = relevantLeads.filter(l => l.status === 'nuevo');
  const enGestionLeads = relevantLeads.filter(l => l.status === 'en_gestion');
  const separadosLeads = relevantLeads.filter(l => l.status === 'separado');
  const cerradosLeads = relevantLeads.filter(l => l.status === 'cerrado');
  const descartadosLeads = relevantLeads.filter(l => l.status === 'descartado');

  const totalCerradoAmount = cerradosLeads.reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
  const totalSeparadoAmount = separadosLeads.reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);
  const conversionRate = totalLeadsCount > 0 ? Math.round((cerradosLeads.length / totalLeadsCount) * 100) : 0;

  const renderProjectBadge = (lead) => {
    const project = (lead.project || lead.interest || '').toUpperCase();
    if (project.includes('JARDINES DEL SOL') && project.includes('LOTEZASO')) {
      return (
        <span style={{ fontSize: '0.68rem', fontWeight: 800, background: '#7e22ce', color: '#ffffff', padding: '2px 8px', borderRadius: '9999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: 1.25 }}>
          Ambos Proyectos
        </span>
      );
    }
    if (project.includes('JARDINES DEL SOL')) {
      return (
        <span style={{ fontSize: '0.68rem', fontWeight: 800, background: '#047857', color: '#ffffff', padding: '2px 8px', borderRadius: '9999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: 1.25 }}>
          Jardines del Sol
        </span>
      );
    }
    if (project.includes('LOTEZASO')) {
      return (
        <span style={{ fontSize: '0.68rem', fontWeight: 800, background: '#c2410c', color: '#ffffff', padding: '2px 8px', borderRadius: '9999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: 1.25 }}>
          Lotezaso
        </span>
      );
    }
    return null;
  };

  const renderCampaignBadge = (lead) => {
    if (!lead.campaign) return null;
    const styleDef = getCampaignBadgeStyle(lead.campaign);
    return (
      <span style={{
        fontSize: '0.68rem',
        fontWeight: 800,
        background: styleDef.bg,
        color: styleDef.text,
        padding: '2px 8px',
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

  // Chart 1: Time Series Area Chart & Table (Evolución de Leads & Lotes Vendidos)
  // Dynamically populated with 100% real lead data for both Admin and Advisor:
  const getTimelineData = () => {
    const now = new Date();

    if (period === 'semana') {
      // 7 días de la semana actual (Lunes a Domingo)
      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
      
      const currentDay = now.getDay();
      const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      monday.setHours(0, 0, 0, 0);

      const days = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        days.push({
          fecha: `${dayNames[d.getDay()]} ${d.getDate()}`,
          dateStr: d.toISOString().split('T')[0],
          dayNum: d.getDay(),
          leads: 0,
          ventas: 0,
          monto: 0
        });
      }

      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);

      relevantLeads.forEach(l => {
        const d = new Date(l.createdAt || Date.now());
        if (d >= monday && d <= sunday) {
          const dStr = d.toISOString().split('T')[0];
          const found = days.find(x => x.dateStr === dStr);
          if (found) {
            found.leads += 1;
          }
        }
        if (l.status === 'cerrado') {
          const cd = l.updatedAt ? new Date(l.updatedAt) : d;
          if (cd >= monday && cd <= sunday) {
            const cdStr = cd.toISOString().split('T')[0];
            const found = days.find(x => x.dateStr === cdStr);
            if (found) {
              found.ventas += 1;
              found.monto += Number(l.estimatedAmount) || 0;
            }
          }
        }
      });

      return days;
    } else if (period === 'mes') {
      // Semanas del mes actual dinámico
      const curMonth = now.getMonth();
      const curYear = now.getFullYear();
      const monthShort = now.toLocaleDateString('es-PE', { month: 'short' });

      const weeks = [
        { fecha: `Sem 1 (1-7 ${monthShort})`, leads: 0, ventas: 0, monto: 0 },
        { fecha: `Sem 2 (8-14 ${monthShort})`, leads: 0, ventas: 0, monto: 0 },
        { fecha: `Sem 3 (15-21 ${monthShort})`, leads: 0, ventas: 0, monto: 0 },
        { fecha: `Sem 4 (22+ ${monthShort})`, leads: 0, ventas: 0, monto: 0 }
      ];

      relevantLeads.forEach(l => {
        const d = new Date(l.createdAt || Date.now());
        if (d.getMonth() === curMonth && d.getFullYear() === curYear) {
          const dayOfMonth = d.getDate();
          const wIdx = dayOfMonth <= 7 ? 0 : dayOfMonth <= 14 ? 1 : dayOfMonth <= 21 ? 2 : 3;
          weeks[wIdx].leads += 1;
        }

        if (l.status === 'cerrado') {
          const cd = l.updatedAt ? new Date(l.updatedAt) : d;
          if (cd.getMonth() === curMonth && cd.getFullYear() === curYear) {
            const cDay = cd.getDate();
            const cwIdx = cDay <= 7 ? 0 : cDay <= 14 ? 1 : cDay <= 21 ? 2 : 3;
            weeks[cwIdx].ventas += 1;
            weeks[cwIdx].monto += Number(l.estimatedAmount) || 0;
          }
        }
      });

      return weeks;
    } else {
      // Histórico / Anual: Últimos 6 meses móviles exactos con Mes y Año
      const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
      const months = [];

      for (let i = 5; i >= 0; i--) {
        const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const m = targetDate.getMonth();
        const y = targetDate.getFullYear();
        months.push({
          fecha: `${monthNames[m]} ${String(y).slice(-2)}`,
          month: m,
          year: y,
          leads: 0,
          ventas: 0,
          monto: 0
        });
      }

      relevantLeads.forEach(l => {
        const d = new Date(l.createdAt || Date.now());
        const lm = d.getMonth();
        const ly = d.getFullYear();
        const found = months.find(x => x.month === lm && x.year === ly);
        if (found) {
          found.leads += 1;
        }

        if (l.status === 'cerrado') {
          const cd = l.updatedAt ? new Date(l.updatedAt) : d;
          const cm = cd.getMonth();
          const cy = cd.getFullYear();
          const cFound = months.find(x => x.month === cm && x.year === cy);
          if (cFound) {
            cFound.ventas += 1;
            cFound.monto += Number(l.estimatedAmount) || 0;
          }
        }
      });

      return months;
    }
  };

  const timelineData = getTimelineData();

  // Admin Data: "Rendimiento y Facturación por Asesor" con datos 100% reales
  const activeAdvisors = users.filter(u => u.role === 'asesor' && u.active);
  const adminAdvisorComparisonData = activeAdvisors.map(adv => {
    const advLeads = leads.filter(l => l.advisorId === adv.id);
    const nuevos = advLeads.filter(l => l.status === 'nuevo').length;
    const enGestion = advLeads.filter(l => l.status === 'en_gestion').length;
    const separados = advLeads.filter(l => l.status === 'separado').length;
    const cerrados = advLeads.filter(l => l.status === 'cerrado').length;
    const descartados = advLeads.filter(l => l.status === 'descartado').length;
    const monto = advLeads
      .filter(l => l.status === 'cerrado')
      .reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
    const senas = advLeads
      .filter(l => l.status === 'separado')
      .reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);
    const rate = advLeads.length > 0 ? Math.round((cerrados / advLeads.length) * 100) : 0;

    return {
      id: adv.id,
      name: adv.name.split(' ')[0],
      fullName: adv.name,
      leads: advLeads.length,
      nuevos,
      enGestion,
      separados,
      cerrados,
      descartados,
      monto,
      senas,
      rate
    };
  });

  // Advisor Data: "Estado de Mis Clientes de Lotes" - Exactamente las 5 etapas del CRM
  const advisorStagesBreakdown = [
    {
      etapa: 'Nuevos por Contactar',
      statusKey: 'nuevo',
      cantidad: nuevosLeads.length,
      porcentaje: totalLeadsCount > 0 ? Math.round((nuevosLeads.length / totalLeadsCount) * 100) : 0,
      montoTotal: nuevosLeads.reduce((s, l) => s + (Number(l.estimatedAmount) || 0), 0),
      señas: 0,
      color: '#166534',
      badgeBg: '#f0fdf4',
      accion: 'Abrir chat WhatsApp y enviar catálogo',
      icon: MessageCircle
    },
    {
      etapa: 'En Seguimiento',
      statusKey: 'en_gestion',
      cantidad: enGestionLeads.length,
      porcentaje: totalLeadsCount > 0 ? Math.round((enGestionLeads.length / totalLeadsCount) * 100) : 0,
      montoTotal: enGestionLeads.reduce((s, l) => s + (Number(l.estimatedAmount) || 0), 0),
      señas: 0,
      color: '#b45309',
      badgeBg: '#fffbeb',
      accion: 'Agendar recorrido presencial a terreno',
      icon: MapPin
    },
    {
      etapa: 'Lotes Separados',
      statusKey: 'separado',
      cantidad: separadosLeads.length,
      porcentaje: totalLeadsCount > 0 ? Math.round((separadosLeads.length / totalLeadsCount) * 100) : 0,
      montoTotal: separadosLeads.reduce((s, l) => s + (Number(l.estimatedAmount) || 0), 0),
      señas: totalSeparadoAmount,
      color: '#7e22ce',
      badgeBg: '#faf5ff',
      accion: 'Redactar minuta y programar notaría',
      icon: Bookmark
    },
    {
      etapa: 'Ventas Cerradas',
      statusKey: 'cerrado',
      cantidad: cerradosLeads.length,
      porcentaje: totalLeadsCount > 0 ? Math.round((cerradosLeads.length / totalLeadsCount) * 100) : 0,
      montoTotal: totalCerradoAmount,
      señas: cerradosLeads.reduce((s, l) => s + (Number(l.depositAmount) || 0), 0),
      color: '#0f766e',
      badgeBg: '#f0fdfa',
      accion: 'Contrato firmado, liquidar comisiones',
      icon: CheckCircle2
    },
    {
      etapa: 'Descartados',
      statusKey: 'descartado',
      cantidad: descartadosLeads.length,
      porcentaje: totalLeadsCount > 0 ? Math.round((descartadosLeads.length / totalLeadsCount) * 100) : 0,
      montoTotal: descartadosLeads.reduce((s, l) => s + (Number(l.estimatedAmount) || 0), 0),
      señas: 0,
      color: '#64748b',
      badgeBg: '#f8fafc',
      accion: 'Archivado en cartera inactiva',
      icon: CheckCircle
    }
  ];

  // Bar chart format for advisor stages
  const advisorStatusData = advisorStagesBreakdown.map(s => ({
    etapa: s.etapa,
    cantidad: s.cantidad,
    monto: s.montoTotal,
    color: s.color
  }));

  // Chart 3: Distribution by Acquisition Channel (Pie / Donut) - 5 Official Channels
  const channelColors = {
    'WhatsApp Inmobiliaria': '#0f766e',
    'Facebook Ads Lotes': '#0284c7',
    'Google / Web Lotes': '#f59e0b',
    'TikTok Inmobiliario': '#8b5cf6',
    'Referidos / Directo': '#10b981'
  };

  const channelCounts = OFFICIAL_CHANNELS.map(chName => {
    const count = relevantLeads.filter(l => normalizeOriginChannel(l.origin) === chName).length;
    return {
      name: chName,
      value: count,
      color: channelColors[chName] || '#64748b'
    };
  });

  const activeChannels = channelCounts.filter(c => c.value > 0);
  const channelData = activeChannels.length > 0
    ? activeChannels
    : [{ name: 'Sin prospectos asignados', value: 1, color: '#e2e8f0' }];

  // Custom Minimalist Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: '#ffffff',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '10px 14px',
          boxShadow: 'var(--shadow-md)',
          fontSize: '0.8rem'
        }}>
          <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
            {label}
          </div>
          {payload.map((entry, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: entry.color }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: entry.color }}></span>
              <span style={{ color: 'var(--slate-600)' }}>{entry.name}:</span>
              <strong style={{ color: 'var(--text-main)' }}>
                {entry.name.includes('Monto') || entry.name.includes('Facturado') || entry.name.includes('Ventas') || entry.name.includes('S/.')
                  ? `S/ ${entry.value.toLocaleString('es-PE')}`
                  : entry.value}
              </strong>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header & Period Filters */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-asesor'}`}>
              <span className="badge-dot"></span>
              {isAdmin ? 'Panel Gerencial Inmobiliario' : `Panel Comercial • ${currentUser.name}`}
            </span>
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
            {isAdmin ? 'Dashboard General de Ventas de Lotes' : 'Mi Dashboard de Ventas de Lotes'}
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500, margin: '2px 0 0 0' }}>
            {isAdmin 
              ? 'Control gerencial de facturación, lotes separados, rendimiento de asesores y canales'
              : 'Mi evolución comercial, estado de mis clientes en cartera y avance de cierres'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Period Selector (Soft Elevated Pill Container) */}
          <div style={{ 
            display: 'flex', 
            background: '#ffffff', 
            border: '1px solid var(--border-color)', 
            borderRadius: '16px', 
            padding: '4px',
            boxShadow: 'var(--shadow-xs)' 
          }}>
            <button
              onClick={() => setPeriod('semana')}
              className="btn btn-sm"
              style={{
                borderRadius: '12px',
                background: period === 'semana' ? '#f1f5f9' : 'transparent',
                boxShadow: period === 'semana' ? '0 1px 3px rgba(15, 23, 42, 0.06)' : 'none',
                color: period === 'semana' ? 'var(--text-main)' : 'var(--slate-500)',
                fontWeight: 700,
                fontSize: '0.78rem',
                padding: '6px 14px'
              }}
            >
              Semana
            </button>
            <button
              onClick={() => setPeriod('mes')}
              className="btn btn-sm"
              style={{
                borderRadius: '12px',
                background: period === 'mes' ? '#f1f5f9' : 'transparent',
                boxShadow: period === 'mes' ? '0 1px 3px rgba(15, 23, 42, 0.06)' : 'none',
                color: period === 'mes' ? 'var(--text-main)' : 'var(--slate-500)',
                fontWeight: 700,
                fontSize: '0.78rem',
                padding: '6px 14px'
              }}
            >
              Este Mes
            </button>
            <button
              onClick={() => setPeriod('año')}
              className="btn btn-sm"
              style={{
                borderRadius: '12px',
                background: period === 'año' ? '#f1f5f9' : 'transparent',
                boxShadow: period === 'año' ? '0 1px 3px rgba(15, 23, 42, 0.06)' : 'none',
                color: period === 'año' ? 'var(--text-main)' : 'var(--slate-500)',
                fontWeight: 700,
                fontSize: '0.78rem',
                padding: '6px 14px'
              }}
            >
              Histórico
            </button>
          </div>
        </div>
      </div>

      {/* Top Metric Cards (Using the relevant role dataset) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
        gap: '18px'
      }}>
        {/* Card 1: Ventas */}
        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div className="squircle squircle-md squircle-emerald">
              <Award size={22} strokeWidth={2.4} />
            </div>
            <span className="badge badge-cerrado">
              <span className="badge-dot"></span>
              Minutas Firmadas
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isAdmin ? 'Ventas Cerradas (Lotes)' : 'Mis Ventas Cerradas'}
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#047857', marginTop: '4px', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
            S/ {totalCerradoAmount.toLocaleString('es-PE')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '6px' }}>
            {cerradosLeads.length} venta(s) cerrada(s)
          </div>
        </div>

        {/* Card 2: Separaciones */}
        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div className="squircle squircle-md squircle-purple">
              <Bookmark size={22} strokeWidth={2.4} />
            </div>
            <span className="badge badge-separado">
              <span className="badge-dot"></span>
              {separadosLeads.length} lote(s)
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isAdmin ? 'Lotes Separados' : 'Mis Lotes Separados'}
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#7c3aed', marginTop: '4px', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
            S/ {totalSeparadoAmount.toLocaleString('es-PE')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '6px' }}>
            Lotes con separación confirmada
          </div>
        </div>

        {/* Card 3: Leads */}
        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div className="squircle squircle-md squircle-blue">
              <Users size={22} strokeWidth={2.4} />
            </div>
            <span className="badge badge-nuevo">
              <span className="badge-dot"></span>
              {nuevosLeads.length} nuevos
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isAdmin ? 'Prospectos Totales' : 'Mis Prospectos Asignados'}
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
            {totalLeadsCount} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>prospectos</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '6px' }}>
            {enGestionLeads.length} en seguimiento • {nuevosLeads.length} por contactar
          </div>
        </div>

        {/* Card 4: Tasa de Conversión */}
        <div className="clean-card clean-card-kpi">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div className="squircle squircle-md squircle-amber">
              <TrendingUp size={22} strokeWidth={2.4} />
            </div>
            <span className="badge badge-en-gestion">
              <span className="badge-dot"></span>
              Meta: 20%
            </span>
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isAdmin ? 'Tasa de Cierre General' : 'Mi Tasa de Cierre'}
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
            {conversionRate}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '6px' }}>
            Efectividad de ventas cerradas
          </div>
        </div>
      </div>

      {/* Primary Section: 2 Main Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))', gap: '20px' }}>
        
        {/* CARD 1: Evolución de Leads & Lotes Vendidos (Con datos del Asesor para Asesor, o Admin para Admin) */}
        <div className="clean-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  {isAdmin 
                    ? 'Evolución de Leads y Lotes Vendidos' 
                    : 'Evolución de Leads y Lotes Vendidos'}
                </h3>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--primary)', background: 'var(--primary-light)', padding: '1px 6px', borderRadius: '4px' }}>
                  {isAdmin ? 'Datos Globales' : `Mis Datos • ${currentUser.name}`}
                </span>
              </div>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
                {isAdmin
                  ? 'Comportamiento semanal de la inmobiliaria (prospectos entrantes y lotes cerrados)'
                  : 'Mis prospectos asignados y lotes vendidos a lo largo del período'}
              </p>
            </div>

            {/* Toggle Gráfico / Tabla */}
            <div style={{ display: 'flex', background: 'var(--slate-100)', borderRadius: '6px', padding: '2px' }}>
              <button
                onClick={() => setEvolutionView('chart')}
                className="btn btn-sm"
                style={{
                  padding: '3px 8px',
                  borderRadius: '5px',
                  background: evolutionView === 'chart' ? '#ffffff' : 'transparent',
                  boxShadow: evolutionView === 'chart' ? 'var(--shadow-xs)' : 'none',
                  color: evolutionView === 'chart' ? 'var(--primary)' : 'var(--slate-500)',
                  fontWeight: 600,
                  fontSize: '0.72rem'
                }}
              >
                Gráfico
              </button>
              <button
                onClick={() => setEvolutionView('table')}
                className="btn btn-sm"
                style={{
                  padding: '3px 8px',
                  borderRadius: '5px',
                  background: evolutionView === 'table' ? '#ffffff' : 'transparent',
                  boxShadow: evolutionView === 'table' ? 'var(--shadow-xs)' : 'none',
                  color: evolutionView === 'table' ? 'var(--primary)' : 'var(--slate-500)',
                  fontWeight: 600,
                  fontSize: '0.72rem'
                }}
              >
                Tabla
              </button>
            </div>
          </div>

          {evolutionView === 'chart' ? (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%" debounce={100} minWidth={0}>
                <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorLeadsRole" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorVentasRole" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="fecha" tickLine={false} axisLine={{ stroke: '#e2e8f0' }} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '0.78rem', paddingTop: '10px' }} />
                  <Area type="monotone" dataKey="leads" name="Leads Asignados" stroke="#0f766e" strokeWidth={2.2} fillOpacity={1} fill="url(#colorLeadsRole)" />
                  <Area type="monotone" dataKey="ventas" name="Lotes Vendidos" stroke="#10b981" strokeWidth={2.2} fillOpacity={1} fill="url(#colorVentasRole)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', maxHeight: '260px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                    <th style={{ padding: '8px 10px' }}>Período</th>
                    <th style={{ padding: '8px 10px' }}>Leads Asignados</th>
                    <th style={{ padding: '8px 10px' }}>Lotes Vendidos</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Monto Facturado (S/.)</th>
                  </tr>
                </thead>
                <tbody>
                  {timelineData.map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--text-main)' }}>{row.fecha}</td>
                      <td style={{ padding: '8px 10px', color: 'var(--primary)', fontWeight: 600 }}>{row.leads}</td>
                      <td style={{ padding: '8px 10px', color: '#16a34a', fontWeight: 700 }}>{row.ventas}</td>
                      <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                        {row.monto > 0 ? `S/ ${row.monto.toLocaleString('es-PE')}` : 'S/ 0'}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ background: 'var(--slate-50)', fontWeight: 800, borderTop: '2px solid var(--border-color)' }}>
                    <td style={{ padding: '9px 10px', color: 'var(--text-main)' }}>Total Período</td>
                    <td style={{ padding: '9px 10px', color: 'var(--primary)' }}>
                      {timelineData.reduce((acc, r) => acc + r.leads, 0)}
                    </td>
                    <td style={{ padding: '9px 10px', color: '#16a34a' }}>
                      {timelineData.reduce((acc, r) => acc + r.ventas, 0)}
                    </td>
                    <td style={{ padding: '9px 10px', textAlign: 'right', color: 'var(--text-main)' }}>
                      S/ {timelineData.reduce((acc, r) => acc + r.monto, 0).toLocaleString('es-PE')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* CARD 2:
            - ADMIN: "Facturación por Asesor en Lotes (S/.)"
            - ASESOR: "Estado de Mis Clientes de Lotes" (Reemplaza la facturación por asesor)
        */}
        <div className="clean-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  {isAdmin 
                    ? 'Facturación por Asesor en Lotes (S/.)' 
                    : 'Estado de Mis Clientes de Lotes'}
                </h3>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: isAdmin ? '#0284c7' : '#7e22ce',
                  background: isAdmin ? '#f0f9ff' : '#faf5ff',
                  padding: '1px 6px',
                  borderRadius: '4px'
                }}>
                  {isAdmin ? 'Comparativa Equipo' : 'Mi Cartera de Lotes'}
                </span>
              </div>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
                {isAdmin
                  ? 'Monto recaudado por ventas cerradas de cada asesor comercial'
                  : 'Desglose y avance de mis clientes en cada etapa comercial'}
              </p>
            </div>

            {/* Toggle Gráfico / Tabla */}
            <div style={{ display: 'flex', background: 'var(--slate-100)', borderRadius: '6px', padding: '2px' }}>
              <button
                onClick={() => isAdmin ? setAdminCompView('chart') : setStatusView('table')}
                className="btn btn-sm"
                style={{
                  padding: '3px 8px',
                  borderRadius: '5px',
                  background: (isAdmin ? adminCompView === 'chart' : statusView === 'table') ? '#ffffff' : 'transparent',
                  boxShadow: (isAdmin ? adminCompView === 'chart' : statusView === 'table') ? 'var(--shadow-xs)' : 'none',
                  color: (isAdmin ? adminCompView === 'chart' : statusView === 'table') ? 'var(--primary)' : 'var(--slate-500)',
                  fontWeight: 600,
                  fontSize: '0.72rem'
                }}
              >
                {isAdmin ? 'Gráfico' : 'Tabla Resumen'}
              </button>
              <button
                onClick={() => isAdmin ? setAdminCompView('table') : setStatusView('chart')}
                className="btn btn-sm"
                style={{
                  padding: '3px 8px',
                  borderRadius: '5px',
                  background: (isAdmin ? adminCompView === 'table' : statusView === 'chart') ? '#ffffff' : 'transparent',
                  boxShadow: (isAdmin ? adminCompView === 'table' : statusView === 'chart') ? 'var(--shadow-xs)' : 'none',
                  color: (isAdmin ? adminCompView === 'table' : statusView === 'chart') ? 'var(--primary)' : 'var(--slate-500)',
                  fontWeight: 600,
                  fontSize: '0.72rem'
                }}
              >
                {isAdmin ? 'Tabla' : 'Gráfico'}
              </button>
            </div>
          </div>

          {/* Render content depending on Role */}
          {isAdmin ? (
            /* ADMIN: Facturación por Asesor en Lotes */
            adminCompView === 'chart' ? (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%" debounce={100} minWidth={0}>
                  <BarChart data={adminAdvisorComparisonData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#e2e8f0' }} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `S/${val / 1000}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '0.78rem', paddingTop: '10px' }} />
                    <Bar dataKey="monto" name="Ventas Lotes (S/.)" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ overflowX: 'auto', maxHeight: '260px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                      <th style={{ padding: '8px 10px' }}>Asesor</th>
                      <th style={{ padding: '8px 10px' }}>Leads</th>
                      <th style={{ padding: '8px 10px' }}>Lotes Vendidos</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right' }}>Facturación (S/.)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminAdvisorComparisonData.map(adv => (
                      <tr key={adv.name} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--text-main)' }}>{adv.fullName}</td>
                        <td style={{ padding: '8px 10px', fontWeight: 600 }}>{adv.leads}</td>
                        <td style={{ padding: '8px 10px', color: 'var(--primary)', fontWeight: 700 }}>{adv.cerrados}</td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                          S/ {adv.monto.toLocaleString('es-PE')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            /* ASESOR: Estado de Mis Clientes de Lotes */
            statusView === 'table' ? (
              <div style={{ overflowX: 'auto', maxHeight: '260px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                      <th style={{ padding: '8px 10px' }}>Fase Comercial</th>
                      <th style={{ padding: '8px 10px' }}>Clientes</th>
                      <th style={{ padding: '8px 10px' }}>% Cartera</th>
                      <th style={{ padding: '8px 10px' }}>Valor Lotes (S/.)</th>
                      <th style={{ padding: '8px 10px' }}>Separaciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {advisorStagesBreakdown.map((stage) => {
                      const IconComponent = stage.icon;
                      return (
                        <tr key={stage.statusKey} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '9px 10px', fontWeight: 700, color: 'var(--text-main)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '6px',
                                background: stage.badgeBg,
                                color: stage.color,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}>
                                <IconComponent size={13} />
                              </span>
                              <span>{stage.etapa}</span>
                            </div>
                          </td>
                          <td style={{ padding: '9px 10px', fontWeight: 700, color: stage.color }}>
                            {stage.cantidad}
                          </td>
                          <td style={{ padding: '9px 10px', color: 'var(--slate-600)', fontWeight: 600 }}>
                            {stage.porcentaje}%
                          </td>
                          <td style={{ padding: '9px 10px', fontWeight: 700, color: 'var(--text-main)' }}>
                            {stage.montoTotal > 0 ? `S/ ${stage.montoTotal.toLocaleString('es-PE')}` : 'S/ 0'}
                          </td>
                          <td style={{ padding: '9px 10px', color: '#7e22ce', fontWeight: 700 }}>
                            {stage.señas > 0 ? `S/ ${stage.señas.toLocaleString('es-PE')}` : '-'}
                          </td>
                        </tr>
                      );
                    })}
                    <tr style={{ background: 'var(--slate-50)', fontWeight: 800, borderTop: '2px solid var(--border-color)' }}>
                      <td style={{ padding: '9px 10px', color: 'var(--text-main)' }}>Total Mi Cartera</td>
                      <td style={{ padding: '9px 10px', color: 'var(--primary)' }}>{totalLeadsCount}</td>
                      <td style={{ padding: '9px 10px', color: 'var(--slate-600)' }}>100%</td>
                      <td style={{ padding: '9px 10px', color: 'var(--text-main)' }}>
                        S/ {relevantLeads.reduce((s, l) => s + (Number(l.estimatedAmount) || 0), 0).toLocaleString('es-PE')}
                      </td>
                      <td style={{ padding: '9px 10px', color: '#7e22ce' }}>
                        {totalSeparadoAmount > 0 ? `S/ ${totalSeparadoAmount.toLocaleString('es-PE')}` : '-'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%" debounce={100} minWidth={0}>
                  <BarChart data={advisorStatusData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="etapa" tickLine={false} axisLine={{ stroke: '#e2e8f0' }} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '0.78rem', paddingTop: '10px' }} />
                    <Bar dataKey="cantidad" name="Cantidad de Clientes" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {advisorStatusData.map((entry, index) => (
                        <Cell key={`cell-status-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          )}
        </div>
      </div>

      {/* Secondary Charts Section: Canales & Embudo Inmobiliario */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* CHART 3: Canales de Captación */}
        <div className="clean-card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div>
              <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                {isAdmin ? 'Canales de Captación de Interesados' : 'Canales de Mis Prospectos Asignados'}
              </h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
                {isAdmin
                  ? 'Porcentaje de consultas según medio de contacto inmobiliario'
                  : 'Origen de los contactos asignados a mi bandeja'}
              </p>
            </div>
            <PieChartIcon size={18} color="var(--primary)" />
          </div>

          <div style={{ width: '100%', height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%" debounce={100} minWidth={0}>
              <PieChart>
                <Pie
                  data={channelData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={channelData.length > 1 ? 4 : 0}
                  dataKey="value"
                >
                  {channelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name) => [`${val} prospecto(s)`, name]}
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    fontSize: '0.8rem'
                  }}
                />
                <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: '0.75rem', paddingTop: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Embudo de Ventas Inmobiliario */}
        <div className="clean-card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                {isAdmin ? 'Embudo Inmobiliario de Conversión' : 'Mi Embudo Inmobiliario de Conversión'}
              </h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
                De consulta inicial a visita al proyecto y firma de minuta
              </p>
            </div>
            <Layers size={18} color="var(--primary)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--slate-700)' }}>1. Consultas Recibidas (WhatsApp / Web)</span>
                <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{totalLeadsCount} (100%)</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'var(--slate-100)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '100%', background: 'var(--slate-400)', borderRadius: '999px' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--slate-700)' }}>2. En Negociación / Visitas al Terreno</span>
                <span style={{ fontWeight: 700, color: '#b45309' }}>
                  {enGestionLeads.length + separadosLeads.length + cerradosLeads.length} ({totalLeadsCount > 0 ? Math.round(((enGestionLeads.length + separadosLeads.length + cerradosLeads.length) / totalLeadsCount) * 100) : 0}%)
                </span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'var(--slate-100)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${totalLeadsCount > 0 ? ((enGestionLeads.length + separadosLeads.length + cerradosLeads.length) / totalLeadsCount) * 100 : 0}%`, height: '100%', background: '#f59e0b', borderRadius: '999px' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--slate-700)' }}>3. Lotes con Separación</span>
                <span style={{ fontWeight: 700, color: '#7e22ce' }}>
                  {separadosLeads.length + cerradosLeads.length} ({totalLeadsCount > 0 ? Math.round(((separadosLeads.length + cerradosLeads.length) / totalLeadsCount) * 100) : 0}%)
                </span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'var(--slate-100)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${totalLeadsCount > 0 ? ((separadosLeads.length + cerradosLeads.length) / totalLeadsCount) * 100 : 0}%`, height: '100%', background: '#a855f7', borderRadius: '999px' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--slate-700)' }}>4. Lotes Vendidos (Minuta y Pago)</span>
                <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                  {cerradosLeads.length} ({conversionRate}%)
                </span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'var(--slate-100)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${conversionRate}%`, height: '100%', background: 'var(--primary)', borderRadius: '999px' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Table:
          - ADMIN: "Tabla Comparativa de Rendimiento de Asesores"
          - ASESOR: "Estado de Mis Clientes de Lotes (Detalle de Cartera)"
      */}
      <div className="clean-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              {isAdmin 
                ? 'Tabla Comparativa de Rendimiento de Asesores' 
                : 'Estado de Mis Clientes de Lotes (Detalle de Cartera)'}
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
              {isAdmin
                ? 'Desglose gerencial de prospectos asignados, separaciones y facturación total por asesor'
                : 'Listado completo de mis clientes asignados con estado del lote, importes y acceso directo a WhatsApp'}
            </p>
          </div>
          <span className="badge badge-primary">
            {isAdmin ? `${activeAdvisors.length} asesores activos` : `${relevantLeads.length} clientes en cartera`}
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          {isAdmin ? (
            /* ADMIN: Tabla Comparativa de Asesores */
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Asesor Comercial</th>
                  <th style={{ padding: '10px 14px' }}>Prospectos Asignados</th>
                  <th style={{ padding: '10px 14px' }}>En Seguimiento</th>
                  <th style={{ padding: '10px 14px' }}>Lotes Separados</th>
                  <th style={{ padding: '10px 14px' }}>Ventas Cerradas</th>
                  <th style={{ padding: '10px 14px' }}>Tasa de Cierre</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>Total Facturado</th>
                </tr>
              </thead>
              <tbody>
                {adminAdvisorComparisonData
                  .sort((a, b) => b.monto - a.monto)
                  .map((adv) => (
                    <tr key={adv.id || adv.name} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '6px',
                            background: 'var(--primary-light)',
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.72rem',
                            fontWeight: 700
                          }}>
                            {adv.name.charAt(0)}
                          </span>
                          <span>{adv.fullName}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{adv.leads}</td>
                      <td style={{ padding: '12px 14px', color: '#b45309', fontWeight: 600 }}>{adv.enGestion}</td>
                      <td style={{ padding: '12px 14px', color: '#7e22ce', fontWeight: 600 }}>{adv.separados}</td>
                      <td style={{ padding: '12px 14px', color: 'var(--primary)', fontWeight: 700 }}>{adv.cerrados}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ fontWeight: 700, color: adv.rate >= 20 ? 'var(--primary)' : 'var(--slate-600)' }}>
                          {adv.rate}%
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 800, textAlign: 'right', color: 'var(--text-main)' }}>
                        S/ {adv.monto.toLocaleString('es-PE')}
                      </td>
                    </tr>
                  ))}
                <tr style={{ background: 'var(--slate-50)', fontWeight: 800, borderTop: '2px solid var(--border-color)' }}>
                  <td style={{ padding: '11px 14px', color: 'var(--text-main)' }}>Total Empresa</td>
                  <td style={{ padding: '11px 14px' }}>{totalLeadsCount}</td>
                  <td style={{ padding: '11px 14px', color: '#b45309' }}>{enGestionLeads.length}</td>
                  <td style={{ padding: '11px 14px', color: '#7e22ce' }}>{separadosLeads.length}</td>
                  <td style={{ padding: '11px 14px', color: 'var(--primary)' }}>{cerradosLeads.length}</td>
                  <td style={{ padding: '11px 14px' }}>{conversionRate}%</td>
                  <td style={{ padding: '11px 14px', textAlign: 'right', color: 'var(--text-main)' }}>
                    S/ {totalCerradoAmount.toLocaleString('es-PE')}
                  </td>
                </tr>
              </tbody>
            </table>
          ) : (
            /* ASESOR: Tabla Estado de Mis Clientes de Lotes */
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Cliente</th>
                  <th style={{ padding: '10px 14px' }}>WhatsApp Directo</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center' }}>Proyecto</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center' }}>Campaña</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center' }}>Estado Comercial</th>
                  <th style={{ padding: '10px 14px' }}>Precio Lote (S/.)</th>
                  <th style={{ padding: '10px 14px' }}>Separación (S/.)</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {relevantLeads.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No tienes prospectos asignados en este momento.
                    </td>
                  </tr>
                ) : (
                  relevantLeads.map(lead => (
                    <tr key={lead.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)' }}>
                        {lead.clientName}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <a
                          href={getWhatsAppUrl(lead.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: '#16a34a',
                            fontWeight: 600,
                            fontFamily: 'monospace',
                            fontSize: '0.8rem',
                            textDecoration: 'none'
                          }}
                        >
                          <MessageCircle size={13} />
                          {formatWhatsAppDisplay(lead.phone)}
                        </a>
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--slate-700)', maxWidth: '240px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'center' }}>
                          {renderProjectBadge(lead) || (
                            <span style={{ fontSize: '0.8rem', color: 'var(--slate-700)', fontWeight: 600 }}>
                              {lead.interest || 'Ecosol'}
                            </span>
                          )}
                          {(() => {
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
                          })()}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        {renderCampaignBadge(lead) || (
                          <span style={{ fontSize: '0.74rem', color: 'var(--slate-400)', fontStyle: 'italic' }}>
                            Directo / Orgánico
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <span className={`badge badge-${lead.status}`}>
                          {lead.status === 'nuevo' ? 'Nuevos por Contactar' : lead.status === 'en_gestion' ? 'En Seguimiento' : lead.status === 'separado' ? 'Lotes Separados' : lead.status === 'cerrado' ? 'Ventas Cerradas' : 'Descartados'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)' }}>
                        S/ {(lead.estimatedAmount || 0).toLocaleString('es-PE')}
                      </td>
                      <td style={{ padding: '12px 14px', color: '#7e22ce', fontWeight: 700 }}>
                        {lead.depositAmount > 0 ? `S/ ${lead.depositAmount.toLocaleString('es-PE')}` : '-'}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            onClick={() => onSelectLead(lead)}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 8px' }}
                          >
                            <Eye size={13} />
                            <span>Ver Ficha</span>
                          </button>
                          {(lead.isSelfGenerated || currentUser?.role === 'admin') && (
                            <button
                              onClick={() => onRequestDelete(lead)}
                              className="btn btn-secondary btn-sm"
                              title="Eliminar prospecto propio"
                              style={{ padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default React.memo(ExecutiveDashboard);
