import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Map as MapIcon,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Palette,
  X,
  Ruler,
  Square,
  Tag,
  Calculator,
  Download,
  Eye,
  EyeOff,
  Compass,
  CheckCircle2,
  Bookmark,
  Lock,
  Unlock,
  Ban,
  User,
  Crosshair,
  FileText,
  ChevronDown,
  Loader2
} from 'lucide-react';
import { JARDINES_PLAN_LOTS, PLAN_VIEWBOX } from '../data/jardinesDelSolPlanData';
import { LOTEZASO_PLAN_LOTS, LOTEZASO_VIEWBOX } from '../data/lotezasoPlanData';
import { exportPlanToPdf } from '../services/planPdfService';

const COLORS_STORAGE_KEY = 'ecosol_plan_status_colors_v1';

const DEFAULT_STATUS_COLORS = {
  DISPONIBLE: '#10b981',
  RESERVADO: '#eab308',
  BLOQUEADO: '#7e22ce',
  VENDIDO: '#ef4444'
};

const STATUS_META = {
  DISPONIBLE: { label: 'Disponible', icon: CheckCircle2 },
  RESERVADO: { label: 'Reservado', icon: Bookmark },
  BLOQUEADO: { label: 'Bloqueado', icon: Ban },
  VENDIDO: { label: 'Vendido', icon: Lock }
};

const COLOR_PRESETS = [
  '#10b981', '#047857', '#22c55e', '#0ea5e9', '#2563eb',
  '#eab308', '#f59e0b', '#d97706', '#7e22ce',
  '#ef4444', '#dc2626', '#64748b', '#0f172a'
];

const normMz = (val) =>
  String(val || '')
    .trim()
    .toUpperCase()
    .replace(/[´’`]/g, "'")
    .replace(/\s+/g, '');

// Memoized precision vector overlay: NEVER re-renders during drag, zoom, or mouse hover!
const LotPolygonsOverlay = React.memo(function LotPolygonsOverlay({
  viewBox = PLAN_VIEWBOX,
  lots,
  etapaFilter,
  statusFilter,
  activeMzFilter,
  selectedLotId,
  selectedLot,
  statusColors,
  fillOpacity,
  showOverlayColors,
  onLotClick,
  onLotHover
}) {
  return (
    <svg
      viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
      width={viewBox.width}
      height={viewBox.height}
      shapeRendering="optimizeSpeed"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block'
      }}
      onMouseMove={(e) => {
        const id = e.target?.getAttribute?.('data-lot-id');
        onLotHover(id || null);
      }}
      onMouseLeave={() => onLotHover(null)}
      onClick={(e) => {
        const id = e.target?.getAttribute?.('data-lot-id');
        if (id) {
          e.stopPropagation();
          onLotClick(id);
        }
      }}
    >
      {lots.map((lot) => {
        const matchesEtapa = etapaFilter === 'TODAS' || String(lot.etapa) === etapaFilter;
        const matchesStatus = statusFilter === 'TODOS' || lot.estado === statusFilter;
        const matchesMz = !activeMzFilter || lot.mz === activeMzFilter;
        const isHighlightedFilter = matchesEtapa && matchesStatus && matchesMz;
        const isSelected = lot.id === selectedLotId;
        const baseColor = statusColors[lot.estado] || '#10b981';

        let fill = 'transparent';
        let opacity = 0;
        if (isSelected) {
          fill = baseColor;
          opacity = Math.min(0.78, fillOpacity + 0.25);
        } else if (showOverlayColors && isHighlightedFilter) {
          fill = baseColor;
          opacity = fillOpacity;
        } else if (showOverlayColors && !isHighlightedFilter) {
          fill = '#94a3b8';
          opacity = 0.08;
        } else {
          // Keep invisible hit-target fill so clicking works even in "Ver limpio" mode
          fill = '#000000';
          opacity = 0.001;
        }

        const strokeColor = isSelected
          ? '#0f172a'
          : showOverlayColors && isHighlightedFilter
            ? baseColor
            : 'transparent';
        const strokeWidth = isSelected ? 1.8 : 0.45;

        return (
          <polygon
            key={lot.id}
            data-lot-id={lot.id}
            className="plan-lot-poly"
            points={lot.points}
            fill={fill}
            fillOpacity={opacity}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      })}

      {/* Selection Beacon Ring on active lot */}
      {selectedLot && (
        <polygon
          points={selectedLot.points}
          fill="none"
          stroke="#ffffff"
          strokeWidth={2.4}
          strokeDasharray="3 2"
          style={{ pointerEvents: 'none' }}
        />
      )}
    </svg>
  );
});

export default function PlansView({
  initialPlan = 'ecosol',
  jardinesLots = [],
  lotezasoLots = [],
  leads = [],
  currentUser,
  onQuoteLot,
  onSelectLead,
  onToggleLotBlocked
}) {
  const isAdmin = currentUser?.role === 'admin';
  const [activePlan, setActivePlan] = useState(initialPlan);
  const isLotezasoPlan = activePlan === 'lotezaso';

  const planConfig = useMemo(() => {
    if (isLotezasoPlan) {
      return {
        key: 'lotezaso',
        projectKey: 'LOTEZASO',
        displayName: 'Lotezaso',
        brandColor: '#c2410c',
        svgUrl: '/planos/lotezaso.svg?v=1',
        pdfUrl: '/planos/Lotezaso_Limpio.pdf?v=1',
        svgDownloadName: 'Plano_Lotezaso_ECOSOL.svg',
        pdfPrefix: 'Plano_Lotezaso',
        planLots: LOTEZASO_PLAN_LOTS,
        viewBox: LOTEZASO_VIEWBOX,
        mzPlaceholder: 'Mz. (ej: A, K1, Ñ)'
      };
    }
    return {
      key: 'ecosol',
      projectKey: 'JARDINES DEL SOL',
      displayName: 'Jardines del Sol',
      brandColor: '#047857',
      svgUrl: '/planos/jardines-del-sol.svg?v=2',
      pdfUrl: '/planos/Jardines_del_Sol_Limpio.pdf?v=1',
      svgDownloadName: 'Plano_Jardines_del_Sol_ECOSOL.svg',
      pdfPrefix: 'Plano_Jardines_del_Sol',
      planLots: JARDINES_PLAN_LOTS,
      viewBox: PLAN_VIEWBOX,
      mzPlaceholder: "Mz. (ej: A, K')"
    };
  }, [isLotezasoPlan]);
  // Custom status colors persisted in localStorage
  const [statusColors, setStatusColors] = useState(() => {
    try {
      const saved = localStorage.getItem(COLORS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_STATUS_COLORS, ...JSON.parse(saved) };
    } catch { /* ignore */ }
    return DEFAULT_STATUS_COLORS;
  });

  const [fillOpacity, setFillOpacity] = useState(0.45);
  const [showOverlayColors, setShowOverlayColors] = useState(true);
  const [showColorPanel, setShowColorPanel] = useState(false);

  // Filters & Search (search-only, no full list dropdowns)
  const [etapaFilter, setEtapaFilter] = useState('TODAS');
  const [mzInput, setMzInput] = useState('');
  const [loteInput, setLoteInput] = useState('');
  const [activeMzFilter, setActiveMzFilter] = useState('');
  const [searchError, setSearchError] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');

  // Selection & Fullscreen
  const [selectedLotId, setSelectedLotId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // PDF Export menu & loading state (rendered via Portal so it never clips or flickers behind the map canvas)
  const [showPdfMenu, setShowPdfMenu] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfMenuPos, setPdfMenuPos] = useState({ top: 0, left: 0 });
  const pdfMenuRef = useRef(null);
  const pdfPopoverRef = useRef(null);

  // Base plan HiDPI GPU canvas rasterization state
  const [planReady, setPlanReady] = useState(false);
  const [planError, setPlanError] = useState(false);
  const [useFallbackImg, setUseFallbackImg] = useState(false);

  // Refs for zero-rerender 60 FPS pan/zoom/tooltip + adaptive HiDPI vector sharpness
  const viewportRef = useRef(null);
  const stageRef = useRef(null);
  const overlayStageRef = useRef(null);
  const canvasRef = useRef(null);
  const hdCanvasRef = useRef(null);
  const svgBodyRef = useRef(null);
  const hdTimerRef = useRef(null);
  const hdRenderIdRef = useRef(0);
  const planViewBoxRef = useRef(planConfig.viewBox);
  planViewBoxRef.current = planConfig.viewBox;
  const isLotezasoRef = useRef(isLotezasoPlan);
  isLotezasoRef.current = isLotezasoPlan;

  const zoomLabelRef = useRef(null);
  const tooltipRef = useRef(null);
  const tooltipTitleRef = useRef(null);
  const tooltipBadgeRef = useRef(null);
  const tooltipDimsRef = useRef(null);
  const tooltipPriceRef = useRef(null);

  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const rafRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
  const pinchRef = useRef({ active: false, dist: 0, origScale: 1, origX: 0, origY: 0, midX: 0, midY: 0 });
  const hoveredIdRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(COLORS_STORAGE_KEY, JSON.stringify(statusColors));
    } catch { /* ignore */ }
  }, [statusColors]);

  const updatePdfMenuPosition = useCallback(() => {
    const btnWrap = pdfMenuRef.current;
    if (!btnWrap) return;
    const rect = btnWrap.getBoundingClientRect();
    const menuWidth = 248;
    const menuHeight = 250;
    let left = rect.right - menuWidth;
    if (left < 8) left = 8;
    if (left + menuWidth > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - menuWidth - 8);
    }
    let top = rect.bottom + 6;
    if (top + menuHeight > window.innerHeight - 8 && rect.top - menuHeight - 6 > 8) {
      top = rect.top - menuHeight - 6;
    }
    setPdfMenuPos({ top, left });
  }, []);

  useEffect(() => {
    if (!showPdfMenu) return;
    updatePdfMenuPosition();
    const handleClickOutside = (e) => {
      const inTrigger = pdfMenuRef.current && pdfMenuRef.current.contains(e.target);
      const inPopover = pdfPopoverRef.current && pdfPopoverRef.current.contains(e.target);
      if (!inTrigger && !inPopover) {
        setShowPdfMenu(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowPdfMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePdfMenuPosition);
    window.addEventListener('scroll', updatePdfMenuPosition, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePdfMenuPosition);
      window.removeEventListener('scroll', updatePdfMenuPosition, true);
    };
  }, [showPdfMenu, updatePdfMenuPosition]);

  // Reset filters, selection & HD sharpness cache whenever user switches between ECOSOL and Lotezaso plans
  useEffect(() => {
    setSelectedLotId(null);
    setMzInput('');
    setLoteInput('');
    setActiveMzFilter('');
    setEtapaFilter('TODAS');
    setStatusFilter('TODOS');
    setSearchError('');
    setShowPdfMenu(false);
    setPlanReady(false);
    setPlanError(false);
    setUseFallbackImg(false);
    svgBodyRef.current = null;
    hdRenderIdRef.current += 1;
    if (hdTimerRef.current) clearTimeout(hdTimerRef.current);
    if (hdCanvasRef.current) {
      hdCanvasRef.current.style.opacity = '0';
      const hCtx = hdCanvasRef.current.getContext('2d');
      if (hCtx) hCtx.clearRect(0, 0, hdCanvasRef.current.width, hdCanvasRef.current.height);
    }
  }, [planConfig.key]);

  // Adaptive Viewport-Cropped Vector Sharpness Engine:
  // Renders ONLY the visible SVG viewBox slice onto a lightweight viewport-sized canvas
  // after pan/zoom stops -> crystal-clear vector text even at 2400% zoom with ~3-5 MB RAM!
  const scheduleHdRender = useCallback((x, y, scale, delayMs = 150) => {
    hdRenderIdRef.current += 1;
    const renderId = hdRenderIdRef.current;
    if (hdTimerRef.current) clearTimeout(hdTimerRef.current);

    const hdCanvas = hdCanvasRef.current;
    if (hdCanvas) {
      hdCanvas.style.opacity = '0';
    }

    const minScaleForHd = isLotezasoRef.current ? 0.5 : 1.35;
    if (scale < minScaleForHd) return;

    hdTimerRef.current = setTimeout(() => {
      if (renderId !== hdRenderIdRef.current) return;
      if (dragRef.current.active || pinchRef.current.active) return;

      const svgBody = svgBodyRef.current;
      const el = viewportRef.current;
      const targetCanvas = hdCanvasRef.current;
      if (!svgBody || !el || !targetCanvas) return;

      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (!vw || !vh) return;

      const lowRam = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4;
      const dpr = Math.min(window.devicePixelRatio || 1, lowRam ? 1.5 : 2);
      const cw = Math.max(1, Math.round(vw * dpr));
      const ch = Math.max(1, Math.round(vh * dpr));

      const vx = -x / scale;
      const vy = -y / scale;
      const vWidth = vw / scale;
      const vHeight = vh / scale;

      const croppedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx.toFixed(3)} ${vy.toFixed(3)} ${vWidth.toFixed(3)} ${vHeight.toFixed(3)}" width="${cw}" height="${ch}" preserveAspectRatio="none">${svgBody}`;
      const blob = new Blob([croppedSvg], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);

      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        URL.revokeObjectURL(blobUrl);
        if (renderId !== hdRenderIdRef.current) return;
        const c = hdCanvasRef.current;
        if (!c) return;
        if (c.width !== cw || c.height !== ch) {
          c.width = cw;
          c.height = ch;
        }
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, cw, ch);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, cw, ch);
        c.style.opacity = '1';
      };
      img.onerror = () => {
        URL.revokeObjectURL(blobUrl);
      };
      img.src = blobUrl;
    }, delayMs);
  }, []);

  // Fetch SVG once -> cache inner vector body for infinite zoom sharpness + rasterize base 60 FPS canvas
  useEffect(() => {
    let cancelled = false;
    let baseBlobUrl = null;

    const rasterizeBaseImage = (srcUrl) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (baseBlobUrl) {
          URL.revokeObjectURL(baseBlobUrl);
          baseBlobUrl = null;
        }
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) {
          setUseFallbackImg(true);
          setPlanReady(true);
          return;
        }
        try {
          // Base full-plan GPU texture: fast 60 FPS during drag/zoom even on low-end PCs
          const isSmallScreen = window.innerWidth <= 768;
          const lowRam = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4;
          const renderScale = isSmallScreen ? 2.0 : lowRam ? 2.4 : 3.0;
          const cw = Math.round(planConfig.viewBox.width * renderScale);
          const ch = Math.round(planConfig.viewBox.height * renderScale);
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d', { alpha: false });
          if (!ctx) {
            setUseFallbackImg(true);
            setPlanReady(true);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, cw, ch);
          setPlanReady(true);
          // Immediately sharpen current viewport once base texture is ready
          const { x, y, scale } = transformRef.current;
          scheduleHdRender(x, y, scale, 80);
        } catch {
          setUseFallbackImg(true);
          setPlanReady(true);
        }
      };
      img.onerror = () => {
        if (baseBlobUrl) {
          URL.revokeObjectURL(baseBlobUrl);
          baseBlobUrl = null;
        }
        if (!cancelled) setPlanError(true);
      };
      img.src = srcUrl;
    };

    fetch(planConfig.svgUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((svgText) => {
        if (cancelled) return;
        const bodyMatchIdx = svgText.search(/<svg[^>]*>/i);
        if (bodyMatchIdx !== -1) {
          const openTagEnd = svgText.indexOf('>', bodyMatchIdx);
          if (openTagEnd !== -1) {
            svgBodyRef.current = svgText.slice(openTagEnd + 1);
          }
        }
        const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
        baseBlobUrl = URL.createObjectURL(blob);
        rasterizeBaseImage(baseBlobUrl);
      })
      .catch(() => {
        if (!cancelled) {
          // Fallback to direct image load if fetch fails
          rasterizeBaseImage(planConfig.svgUrl);
        }
      });

    return () => {
      cancelled = true;
      if (baseBlobUrl) URL.revokeObjectURL(baseBlobUrl);
    };
  }, [planConfig.svgUrl, planConfig.viewBox.width, planConfig.viewBox.height, scheduleHdRender]);

  // Index live Cotizador inventory + live CRM leads (separado / cerrado) for the active plan
  const activeInventory = isLotezasoPlan ? lotezasoLots : jardinesLots;

  const mergedLots = useMemo(() => {
    const invById = new globalThis.Map();
    const invByKey = new globalThis.Map();

    (activeInventory || []).forEach((item) => {
      if (!item) return;
      invById.set(item.id, item);
      const mz = normMz(item.mz);
      const lote = Number(item.lote);
      invByKey.set(`${mz}|${lote}`, item);
      if (mz.endsWith('1') && mz.length === 2) {
        invByKey.set(`${mz[0]}'|${lote}`, item);
      }
      if (mz.endsWith("'") && mz.length === 2) {
        invByKey.set(`${mz[0]}1|${lote}`, item);
      }
    });

    const crmByKey = new globalThis.Map();
    (leads || []).forEach((lead) => {
      const proj = (lead.project || lead.interest || '').toUpperCase();
      if (isLotezasoPlan) {
        if (!proj.includes('LOTEZASO')) return;
      } else {
        if (!proj.includes('JARDINES') && lead.project) return;
      }
      if (!lead.mz || !lead.lote) return;
      if (lead.status !== 'separado' && lead.status !== 'cerrado') return;
      const key = `${normMz(lead.mz)}|${Number(lead.lote)}`;
      const existing = crmByKey.get(key);
      if (!existing || (existing.status !== 'cerrado' && lead.status === 'cerrado')) {
        crmByKey.set(key, lead);
      }
    });

    return planConfig.planLots.map((planLot) => {
      const planMzNorm = normMz(planLot.planMz || planLot.mz);
      const invMzNorm = normMz(planLot.mz);
      const loteNum = Number(planLot.lote);

      const inv =
        invById.get(planLot.id) ||
        invByKey.get(`${invMzNorm}|${loteNum}`) ||
        invByKey.get(`${planMzNorm}|${loteNum}`) ||
        null;

      if (!inv && !isLotezasoPlan) return null;

      const crmLead =
        crmByKey.get(`${invMzNorm}|${loteNum}`) ||
        crmByKey.get(`${planMzNorm}|${loteNum}`) ||
        null;

      const rawInvEstado = String(inv?.estado || 'DISPONIBLE').trim().toUpperCase();

      let estado = 'DISPONIBLE';
      if (rawInvEstado === 'VENDIDO' || crmLead?.status === 'cerrado') {
        estado = 'VENDIDO';
      } else if (rawInvEstado === 'BLOQUEADO') {
        estado = 'BLOQUEADO';
      } else if (
        rawInvEstado === 'RESERVADO' ||
        rawInvEstado === 'SEPARADO' ||
        crmLead?.status === 'separado'
      ) {
        estado = 'RESERVADO';
      }

      const metraje = Number(inv?.metraje) || planLot.planArea;
      const precio = Number(inv?.precio) || (isLotezasoPlan ? 14490 : 0);
      const precioM2 = inv?.precioM2 || (precio > 0 && metraje > 0 ? +(precio / metraje).toFixed(2) : 0);
      const defaultRef = isLotezasoPlan
        ? (metraje <= 3000 ? 'LOTE CAMPESTRE (~2,000 m²)' : 'MACROLOTE (~10,000 m²)')
        : 'ESTÁNDAR';

      return {
        ...planLot,
        id: inv?.id || planLot.id,
        project: planConfig.projectKey,
        etapa: inv?.etapa || planLot.etapa || 1,
        mz: inv?.mz || planLot.mz,
        lote: inv?.lote ?? planLot.lote,
        metraje,
        precio,
        precioM2,
        referencia: inv?.referencia || defaultRef,
        estado,
        crmLead,
        invLot: inv || {
          id: planLot.id,
          project: planConfig.projectKey,
          etapa: 1,
          mz: planLot.mz,
          lote: planLot.lote,
          metraje,
          precio,
          precioM2,
          referencia: defaultRef,
          estado
        }
      };
    }).filter(Boolean);
  }, [activeInventory, leads, isLotezasoPlan, planConfig.planLots, planConfig.projectKey]);

  const lotById = useMemo(() => {
    const m = new globalThis.Map();
    mergedLots.forEach((l) => m.set(l.id, l));
    return m;
  }, [mergedLots]);

  const lotByIdRef = useRef(lotById);
  lotByIdRef.current = lotById;

  const statusColorsRef = useRef(statusColors);
  statusColorsRef.current = statusColors;

  const selectedLot = selectedLotId ? lotById.get(selectedLotId) : null;

  // Dynamic Etapas strictly from live Cotizador inventory
  const etapas = useMemo(() => {
    const set = new Set(mergedLots.map((l) => String(l.etapa)).filter(Boolean));
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [mergedLots]);

  useEffect(() => {
    if (etapaFilter !== 'TODAS' && !etapas.includes(etapaFilter)) {
      setEtapaFilter('TODAS');
    }
  }, [etapas, etapaFilter]);

  // Status counters
  const stats = useMemo(() => {
    let disponible = 0;
    let reservado = 0;
    let bloqueado = 0;
    let vendido = 0;
    mergedLots.forEach((l) => {
      if (etapaFilter !== 'TODAS' && String(l.etapa) !== etapaFilter) return;
      if (l.estado === 'DISPONIBLE') disponible += 1;
      else if (l.estado === 'RESERVADO') reservado += 1;
      else if (l.estado === 'BLOQUEADO') bloqueado += 1;
      else vendido += 1;
    });
    return {
      total: disponible + reservado + bloqueado + vendido,
      disponible,
      reservado,
      bloqueado,
      vendido
    };
  }, [mergedLots, etapaFilter]);

  // Direct GPU DOM transform helper (ZERO React re-renders!)
  const applyTransform = useCallback((x, y, scale, animate = false) => {
    transformRef.current = { x, y, scale };
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const transition = animate ? 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      const transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      const stage = stageRef.current;
      if (stage) {
        stage.style.transition = transition;
        stage.style.transform = transform;
      }
      const overlayStage = overlayStageRef.current;
      if (overlayStage) {
        overlayStage.style.transition = transition;
        overlayStage.style.transform = transform;
      }
      if (zoomLabelRef.current) {
        zoomLabelRef.current.textContent = `Zoom: ${Math.round(scale * 100)}%`;
      }
    });
    scheduleHdRender(x, y, scale, animate ? 380 : 150);
  }, [scheduleHdRender]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (hdTimerRef.current) clearTimeout(hdTimerRef.current);
    };
  }, []);

  // Re-sharpen HD viewport canvas if viewport resizes (e.g. opening/closing lot detail panel)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const { x, y, scale } = transformRef.current;
      scheduleHdRender(x, y, scale, 120);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [scheduleHdRender]);

  // Fit entire plan centered in viewport
  const fitToViewport = useCallback((animate = false) => {
    const el = viewportRef.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    if (!vw || !vh) return;
    const vb = planViewBoxRef.current;
    const pad = 18;
    const scale = Math.min((vw - pad * 2) / vb.width, (vh - pad * 2) / vb.height);
    const clampedScale = Math.max(0.25, Math.min(2.5, scale));
    const x = (vw - vb.width * clampedScale) / 2;
    const y = (vh - vb.height * clampedScale) / 2;
    applyTransform(x, y, clampedScale, animate);
  }, [applyTransform]);

  // Smooth fly-to a specific lot
  const flyToLot = useCallback((lot) => {
    const el = viewportRef.current;
    if (!el || !lot) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    if (!vw || !vh) return;
    const [x1, y1, x2, y2] = lot.bbox;
    const bw = Math.max(8, x2 - x1);
    const bh = Math.max(8, y2 - y1);
    const maxFly = isLotezasoRef.current ? 16 : 10;
    const minFly = isLotezasoRef.current ? 4.2 : 3.4;
    const targetScale = Math.min(maxFly, Math.max(minFly, Math.min((vw * 0.28) / bw, (vh * 0.30) / bh)));
    const x = vw / 2 - lot.cx * targetScale;
    const y = vh / 2 - lot.cy * targetScale;
    applyTransform(x, y, targetScale, true);
  }, [applyTransform]);

  useEffect(() => {
    const t = setTimeout(() => fitToViewport(false), 50);
    return () => clearTimeout(t);
  }, [fitToViewport, isFullscreen, planConfig.key]);

  // Smooth mouse-wheel zoom centered on cursor (direct GPU RAF, zero re-renders)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const { x, y, scale } = transformRef.current;
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      const maxZoom = isLotezasoRef.current ? 24 : 18;
      const nextScale = Math.min(maxZoom, Math.max(0.25, scale * factor));
      const ratio = nextScale / scale;
      const nextX = mouseX - (mouseX - x) * ratio;
      const nextY = mouseY - (mouseY - y) * ratio;
      applyTransform(nextX, nextY, nextScale, false);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [applyTransform]);

  const zoomBy = (factor) => {
    const el = viewportRef.current;
    if (!el) return;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    const { x, y, scale } = transformRef.current;
    const maxZoom = isLotezasoRef.current ? 24 : 18;
    const nextScale = Math.min(maxZoom, Math.max(0.25, scale * factor));
    const ratio = nextScale / scale;
    applyTransform(
      cx - (cx - x) * ratio,
      cy - (cy - y) * ratio,
      nextScale,
      true
    );
  };

  // Direct DOM tooltip updater (zero React re-renders!)
  const handleLotHover = useCallback((lotId) => {
    hoveredIdRef.current = lotId;
    const tip = tooltipRef.current;
    if (!tip) return;
    if (!lotId || dragRef.current.active) {
      tip.style.display = 'none';
      return;
    }
    const lot = lotByIdRef.current.get(lotId);
    if (!lot) {
      tip.style.display = 'none';
      return;
    }
    const col = statusColorsRef.current[lot.estado] || '#10b981';
    if (tooltipTitleRef.current) tooltipTitleRef.current.textContent = `Mz. ${lot.mz} — Lote ${lot.lote}`;
    if (tooltipBadgeRef.current) {
      tooltipBadgeRef.current.textContent = STATUS_META[lot.estado].label;
      tooltipBadgeRef.current.style.background = col;
    }
    if (tooltipDimsRef.current) tooltipDimsRef.current.textContent = `${lot.medidas} • ${lot.metraje} m²`;
    if (tooltipPriceRef.current) {
      tooltipPriceRef.current.textContent = lot.precio > 0 ? `S/. ${lot.precio.toLocaleString('es-PE')}` : '';
      tooltipPriceRef.current.style.display = lot.precio > 0 ? 'block' : 'none';
    }
    tip.style.display = 'block';
  }, []);

  // Mouse pan handlers (zero React re-renders!)
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (viewportRef.current) viewportRef.current.style.cursor = 'grabbing';
    if (tooltipRef.current) tooltipRef.current.style.display = 'none';
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: transformRef.current.x,
      origY: transformRef.current.y,
      moved: false
    };
  };

  const handleMouseMove = (e) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
      applyTransform(
        dragRef.current.origX + dx,
        dragRef.current.origY + dy,
        transformRef.current.scale,
        false
      );
      return;
    }
    if (hoveredIdRef.current && tooltipRef.current && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      const tx = Math.min(rect.width - 210, Math.max(8, e.clientX - rect.left + 14));
      const ty = Math.max(12, e.clientY - rect.top - 72);
      tooltipRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }
  };

  const handleMouseUp = () => {
    const wasMoved = dragRef.current.active && dragRef.current.moved;
    dragRef.current.active = false;
    if (viewportRef.current) viewportRef.current.style.cursor = 'grab';
    if (wasMoved) {
      const { x, y, scale } = transformRef.current;
      scheduleHdRender(x, y, scale, 80);
    }
  };

  // Touch pan & pinch-to-zoom handlers (zero React re-renders!)
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      dragRef.current = {
        active: true,
        startX: t.clientX,
        startY: t.clientY,
        origX: transformRef.current.x,
        origY: transformRef.current.y,
        moved: false
      };
      pinchRef.current.active = false;
    } else if (e.touches.length === 2 && viewportRef.current) {
      dragRef.current.active = false;
      const [t1, t2] = e.touches;
      const rect = viewportRef.current.getBoundingClientRect();
      pinchRef.current = {
        active: true,
        dist: Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY),
        origScale: transformRef.current.scale,
        origX: transformRef.current.x,
        origY: transformRef.current.y,
        midX: (t1.clientX + t2.clientX) / 2 - rect.left,
        midY: (t1.clientY + t2.clientY) / 2 - rect.top
      };
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 1 && dragRef.current.active) {
      const t = e.touches[0];
      const dx = t.clientX - dragRef.current.startX;
      const dy = t.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
      applyTransform(
        dragRef.current.origX + dx,
        dragRef.current.origY + dy,
        transformRef.current.scale,
        false
      );
    } else if (e.touches.length === 2 && pinchRef.current.active) {
      const [t1, t2] = e.touches;
      const newDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      if (pinchRef.current.dist < 10) return;
      const ratio = newDist / pinchRef.current.dist;
      const maxZoom = isLotezasoRef.current ? 24 : 18;
      const nextScale = Math.min(maxZoom, Math.max(0.25, pinchRef.current.origScale * ratio));
      const actualRatio = nextScale / pinchRef.current.origScale;
      applyTransform(
        pinchRef.current.midX - (pinchRef.current.midX - pinchRef.current.origX) * actualRatio,
        pinchRef.current.midY - (pinchRef.current.midY - pinchRef.current.origY) * actualRatio,
        nextScale,
        false
      );
    }
  };

  const handleTouchEnd = () => {
    const wasActive = dragRef.current.active || pinchRef.current.active;
    dragRef.current.active = false;
    pinchRef.current.active = false;
    if (wasActive) {
      const { x, y, scale } = transformRef.current;
      scheduleHdRender(x, y, scale, 90);
    }
  };

  const handleLotClick = useCallback((lotId) => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    const lot = lotByIdRef.current.get(lotId);
    if (!lot) return;
    setSearchError('');
    setSelectedLotId(lot.id);
    setMzInput(lot.mz);
    setLoteInput(String(lot.lote));
    setActiveMzFilter('');
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchError('');
    const qMz = normMz(mzInput);
    const qLote = loteInput.trim().replace(/\D/g, '');

    if (!qMz && !qLote) {
      setActiveMzFilter('');
      setSelectedLotId(null);
      fitToViewport(true);
      return;
    }

    const basePool = mergedLots.filter(
      (l) => etapaFilter === 'TODAS' || String(l.etapa) === etapaFilter
    );

    if (qMz && qLote) {
      const exact = basePool.find(
        (l) => (normMz(l.mz) === qMz || normMz(l.planMz) === qMz) && String(l.lote) === qLote
      );
      if (exact) {
        setActiveMzFilter('');
        setSelectedLotId(exact.id);
        flyToLot(exact);
      } else {
        setSearchError(`No se encontró Mz. ${qMz} Lote ${qLote}`);
      }
      return;
    }

    if (qMz) {
      const blockLots = basePool.filter(
        (l) => normMz(l.mz) === qMz || normMz(l.planMz) === qMz
      );
      if (blockLots.length > 0 && viewportRef.current) {
        setActiveMzFilter(blockLots[0].mz);
        setSelectedLotId(null);
        const minX = Math.min(...blockLots.map((l) => l.bbox[0]));
        const minY = Math.min(...blockLots.map((l) => l.bbox[1]));
        const maxX = Math.max(...blockLots.map((l) => l.bbox[2]));
        const maxY = Math.max(...blockLots.map((l) => l.bbox[3]));
        const vw = viewportRef.current.clientWidth;
        const vh = viewportRef.current.clientHeight;
        const bw = Math.max(30, maxX - minX);
        const bh = Math.max(30, maxY - minY);
        const targetScale = Math.min(7, Math.max(1.8, Math.min((vw * 0.55) / bw, (vh * 0.55) / bh)));
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        applyTransform(vw / 2 - cx * targetScale, vh / 2 - cy * targetScale, targetScale, true);
      } else {
        setSearchError(`No se encontró la Manzana ${qMz}`);
      }
      return;
    }

    setSearchError('Ingresa la Manzana para ubicar el lote exacto');
  };

  const handleResetFilters = () => {
    setEtapaFilter('TODAS');
    setMzInput('');
    setLoteInput('');
    setActiveMzFilter('');
    setSearchError('');
    setStatusFilter('TODOS');
    setSelectedLotId(null);
    fitToViewport(true);
  };

  const handleExportPdf = async (modeOverride = null) => {
    if (isExportingPdf) return;
    const mode = modeOverride || statusFilter || 'TODOS';
    setShowPdfMenu(false);
    setIsExportingPdf(true);
    try {
      await exportPlanToPdf({
        baseCanvas: canvasRef.current,
        pdfUrl: planConfig.pdfUrl,
        svgUrl: planConfig.svgUrl,
        planFilePrefix: planConfig.pdfPrefix,
        viewBox: planConfig.viewBox,
        lots: mergedLots,
        filterMode: mode,
        etapaFilter,
        activeMzFilter,
        statusColors,
        fillOpacity,
        stats
      });
    } catch (err) {
      console.error('Error exportando plano a PDF:', err);
      alert('No se pudo generar el PDF del plano. Intenta nuevamente.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        ...(isFullscreen
          ? {
              position: 'fixed',
              inset: 0,
              zIndex: 9000,
              background: '#f1f5f9',
              padding: '12px'
            }
          : {})
      }}
    >
      {/* Top Toolbar: Organized 2-Row Layout (never breaks with sidebar open or across plans) */}
      <div
        className="clean-card"
        style={{
          padding: '10px 14px',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        {/* Row 1: Plan Selector (Left) + Action Tools (Right) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap'
          }}
        >
          {/* Selector de Plano en la interfaz: ECOSOL (Jardines del Sol) / Lotezaso */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              background: '#f1f5f9',
              padding: '3px',
              borderRadius: '11px',
              border: '1px solid var(--border-color)',
              flexShrink: 0
            }}
          >
            <button
              type="button"
              onClick={() => setActivePlan('ecosol')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '28px',
                background: !isLotezasoPlan ? '#047857' : 'transparent',
                color: !isLotezasoPlan ? '#ffffff' : '#475569',
                border: 'none',
                padding: '0 11px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
              title="Ver plano Jardines del Sol"
            >
              <MapIcon size={13} strokeWidth={2.4} />
              <span>Jardines del Sol</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePlan('lotezaso')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '28px',
                background: isLotezasoPlan ? '#c2410c' : 'transparent',
                color: isLotezasoPlan ? '#ffffff' : '#475569',
                border: 'none',
                padding: '0 11px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
              title="Ver plano Lotezaso"
            >
              <MapIcon size={13} strokeWidth={2.4} />
              <span>Lotezaso</span>
            </button>
          </div>

          {/* Right tools: Colors, Toggle overlay, Export PDF, Download SVG */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowColorPanel((v) => !v)}
              className="btn btn-secondary btn-sm"
              style={{
                height: '33px',
                borderRadius: '9px',
                padding: '0 10px',
                fontSize: '0.76rem',
                background: showColorPanel ? '#0f172a' : '#ffffff',
                color: showColorPanel ? '#ffffff' : '#0f172a',
                borderColor: showColorPanel ? '#0f172a' : 'var(--border-color)',
                whiteSpace: 'nowrap'
              }}
              title="Personalizar colores de disponibilidad"
            >
              <Palette size={13} />
              <span>Colores</span>
            </button>

            <button
              type="button"
              onClick={() => setShowOverlayColors((v) => !v)}
              className="btn btn-secondary btn-sm"
              style={{
                height: '33px',
                borderRadius: '9px',
                padding: '0 10px',
                fontSize: '0.76rem',
                whiteSpace: 'nowrap'
              }}
              title={showOverlayColors ? 'Ocultar relleno de color para ver el plano limpio' : 'Mostrar colores de estado'}
            >
              {showOverlayColors ? <Eye size={13} /> : <EyeOff size={13} />}
              <span>{showOverlayColors ? 'Ver limpio' : 'Ver estados'}</span>
            </button>

            {/* Exportar PDF respetando colores y filtro */}
            <div ref={pdfMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                disabled={isExportingPdf}
                onClick={() => setShowPdfMenu((v) => !v)}
                className="btn btn-sm"
                style={{
                  height: '33px',
                  borderRadius: '9px',
                  padding: '0 11px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  background: '#0f172a',
                  color: '#ffffff',
                  border: '1px solid #0f172a',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: isExportingPdf ? 'wait' : 'pointer',
                  opacity: isExportingPdf ? 0.75 : 1,
                  whiteSpace: 'nowrap'
                }}
                title="Exportar plano en PDF respetando colores del filtro"
              >
                {isExportingPdf ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <FileText size={13} />
                )}
                <span>{isExportingPdf ? 'Generando PDF...' : 'Exportar PDF'}</span>
                {!isExportingPdf && <ChevronDown size={13} />}
              </button>

              {showPdfMenu && !isExportingPdf && typeof document !== 'undefined' && createPortal(
                <div
                  ref={pdfPopoverRef}
                  style={{
                    position: 'fixed',
                    top: `${pdfMenuPos.top}px`,
                    left: `${pdfMenuPos.left}px`,
                    width: '248px',
                    background: '#ffffff',
                    border: '1px solid var(--border-color)',
                    borderRadius: '14px',
                    boxShadow: '0 16px 40px rgba(15, 23, 42, 0.22)',
                    padding: '6px',
                    zIndex: 99999,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleExportPdf(statusFilter)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#ecfdf5',
                      color: '#065f46',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Download size={13} />
                      <span>
                        Filtro actual ({
                          statusFilter === 'TODOS'
                            ? 'Todo el plano'
                            : statusFilter === 'DISPONIBLE'
                              ? 'Disponibles'
                              : statusFilter === 'RESERVADO'
                                ? 'Reservados'
                                : statusFilter === 'BLOQUEADO'
                                  ? 'Bloqueados'
                                  : 'Vendidos'
                        })
                      </span>
                    </span>
                  </button>

                  <div
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      padding: '6px 10px 2px'
                    }}
                  >
                    Exportar por estado
                  </div>

                  {[
                    { id: 'TODOS', label: 'Todo el plano', count: stats.total, color: '#0f172a' },
                    { id: 'DISPONIBLE', label: 'Solo Disponibles', count: stats.disponible, color: statusColors.DISPONIBLE },
                    { id: 'RESERVADO', label: 'Solo Reservados', count: stats.reservado, color: statusColors.RESERVADO },
                    { id: 'BLOQUEADO', label: 'Solo Bloqueados', count: stats.bloqueado, color: statusColors.BLOQUEADO },
                    { id: 'VENDIDO', label: 'Solo Vendidos', count: stats.vendido, color: statusColors.VENDIDO }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleExportPdf(opt.id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '7px 10px',
                        borderRadius: '9px',
                        border: 'none',
                        background: statusFilter === opt.id ? '#f1f5f9' : 'transparent',
                        color: '#0f172a',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = statusFilter === opt.id ? '#f1f5f9' : 'transparent';
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                        <span
                          style={{
                            width: '9px',
                            height: '9px',
                            borderRadius: '50%',
                            background: opt.color,
                            flexShrink: 0
                          }}
                        />
                        <span>{opt.label}</span>
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>
                        {opt.count}
                      </span>
                    </button>
                  ))}
                </div>,
                document.body
              )}
            </div>

            <a
              href={planConfig.svgUrl}
              download={planConfig.svgDownloadName}
              className="btn btn-secondary btn-sm"
              style={{
                height: '33px',
                borderRadius: '9px',
                padding: '0 10px',
                fontSize: '0.76rem',
                textDecoration: 'none',
                whiteSpace: 'nowrap'
              }}
              title="Descargar archivo vectorial SVG original sin modificaciones"
            >
              <Download size={13} />
              <span>SVG</span>
            </a>
          </div>
        </div>

        {/* Row 2: Compact Indivisible Search Bar (Left) + Status Filter Pills (Right) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
            borderTop: '1px solid var(--border-light)',
            paddingTop: '9px'
          }}
        >
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              flexWrap: 'nowrap',
              maxWidth: '100%',
              overflowX: 'auto'
            }}
          >
            {/* Etapa Selector (strictly from live inventory, only for projects with Etapas) */}
            {!isLotezasoPlan && etapas.length > 1 ? (
              <select
                value={etapaFilter}
                onChange={(e) => {
                  setEtapaFilter(e.target.value);
                  setSearchError('');
                }}
                className="form-select"
                style={{
                  width: 'auto',
                  height: '32px',
                  padding: '0 10px',
                  borderRadius: '9px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  flexShrink: 0
                }}
              >
                <option value="TODAS">Etapas</option>
                {etapas.map((et) => (
                  <option key={et} value={et}>
                    Etapa {et}
                  </option>
                ))}
              </select>
            ) : (
              !isLotezasoPlan && etapas.length === 1 && (
                <div
                  style={{
                    height: '32px',
                    padding: '0 10px',
                    borderRadius: '9px',
                    background: '#f8fafc',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#334155',
                    display: 'inline-flex',
                    alignItems: 'center',
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}
                >
                  Etapa {etapas[0]}
                </div>
              )
            )}

            {/* Manzana Search Input */}
            <input
              type="text"
              placeholder={planConfig.mzPlaceholder}
              value={mzInput}
              onChange={(e) => {
                setMzInput(e.target.value.toUpperCase());
                setSearchError('');
              }}
              className="form-input"
              style={{
                width: '124px',
                height: '32px',
                padding: '0 10px',
                borderRadius: '9px',
                fontSize: '0.76rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                flexShrink: 0
              }}
            />

            {/* Lote Search Input */}
            <input
              type="text"
              inputMode="numeric"
              placeholder="Lote (ej: 12)"
              value={loteInput}
              onChange={(e) => {
                setLoteInput(e.target.value.replace(/\D/g, ''));
                setSearchError('');
              }}
              className="form-input"
              style={{
                width: '96px',
                height: '32px',
                padding: '0 10px',
                borderRadius: '9px',
                fontSize: '0.76rem',
                fontWeight: 700,
                flexShrink: 0
              }}
            />

            <button
              type="submit"
              style={{
                height: '32px',
                padding: '0 12px',
                borderRadius: '9px',
                background: planConfig.brandColor,
                color: '#ffffff',
                border: 'none',
                fontSize: '0.76rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              <Search size={13} />
              <span>Buscar</span>
            </button>

            {(etapaFilter !== 'TODAS' || mzInput || loteInput || activeMzFilter || statusFilter !== 'TODOS' || selectedLotId) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="btn btn-secondary btn-sm"
                style={{
                  height: '32px',
                  width: '32px',
                  padding: 0,
                  borderRadius: '9px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
                title="Limpiar filtros y centrar plano"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </form>

          {/* Status Filter Pills (grouped cleanly on the right) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexWrap: 'wrap'
            }}
          >
            {[
              { id: 'TODOS', label: 'Todos', count: stats.total, color: '#0f172a' },
              { id: 'DISPONIBLE', label: 'Disponibles', count: stats.disponible, color: statusColors.DISPONIBLE },
              { id: 'RESERVADO', label: 'Reservados', count: stats.reservado, color: statusColors.RESERVADO },
              { id: 'BLOQUEADO', label: 'Bloqueados', count: stats.bloqueado, color: statusColors.BLOQUEADO },
              { id: 'VENDIDO', label: 'Vendidos', count: stats.vendido, color: statusColors.VENDIDO }
            ].map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    height: '30px',
                    padding: '0 10px',
                    borderRadius: '9999px',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    background: active ? pill.color : '#f8fafc',
                    color: active ? '#ffffff' : '#334155',
                    border: active ? `1px solid ${pill.color}` : '1px solid #e2e8f0',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: active ? '#ffffff' : pill.color,
                      flexShrink: 0
                    }}
                  />
                  <span>{pill.label}:</span>
                  <strong>{pill.count}</strong>
                </button>
              );
            })}
          </div>
        </div>

        {searchError && (
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#dc2626', paddingLeft: '2px' }}>
            {searchError}
          </div>
        )}

        {/* Collapsible Color Customizer Panel */}
        {showColorPanel && (
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid var(--border-color)',
              borderRadius: '14px',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>
                Personalizar Colores de Disponibilidad en el Plano
              </span>
              <button
                type="button"
                onClick={() => {
                  setStatusColors(DEFAULT_STATUS_COLORS);
                  setFillOpacity(0.45);
                }}
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: '#475569',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  padding: '4px 10px',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                Restablecer colores
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
                gap: '12px'
              }}
            >
              {(['DISPONIBLE', 'RESERVADO', 'BLOQUEADO', 'VENDIDO']).map((st) => (
                <div
                  key={st}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>
                      {STATUS_META[st].label}
                    </span>
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        fontSize: '0.72rem',
                        fontFamily: 'monospace',
                        color: '#475569'
                      }}
                    >
                      <span>{statusColors[st]}</span>
                      <input
                        type="color"
                        value={statusColors[st]}
                        onChange={(e) =>
                          setStatusColors((prev) => ({ ...prev, [st]: e.target.value }))
                        }
                        style={{
                          width: '26px',
                          height: '22px',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      />
                    </label>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {COLOR_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setStatusColors((prev) => ({ ...prev, [st]: hex }))}
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '5px',
                          background: hex,
                          border: statusColors[st] === hex ? '2px solid #0f172a' : '1px solid rgba(0,0,0,0.12)',
                          cursor: 'pointer'
                        }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155', minWidth: '160px' }}>
                Intensidad del color: <strong>{Math.round(fillOpacity * 100)}%</strong>
              </label>
              <input
                type="range"
                min="0.15"
                max="0.80"
                step="0.05"
                value={fillOpacity}
                onChange={(e) => setFillOpacity(parseFloat(e.target.value))}
                style={{ flex: 1, maxWidth: '260px', accentColor: '#047857', cursor: 'pointer' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Interactive Map Container + Side Detail Panel */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          gap: '14px',
          height: isFullscreen ? 'calc(100dvh - 150px)' : 'clamp(460px, 72dvh, 780px)',
          minHeight: '420px',
          flex: isFullscreen ? 1 : undefined
        }}
      >
        {/* Interactive Google-Maps-style Canvas (GPU 60 FPS) */}
        <div
          ref={viewportRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            handleMouseUp();
            handleLotHover(null);
          }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            position: 'relative',
            flex: 1,
            background: '#e2e8f0',
            borderRadius: '18px',
            border: '1px solid var(--border-color)',
            overflow: 'hidden',
            cursor: 'grab',
            userSelect: 'none',
            touchAction: 'none',
            boxShadow: 'inset 0 2px 10px rgba(15, 23, 42, 0.06)'
          }}
        >
          {/* Layer 1: GPU-Accelerated Base Texture Stage (Locked 60 FPS during drag & zoom) */}
          <div
            ref={stageRef}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: `${planConfig.viewBox.width}px`,
              height: `${planConfig.viewBox.height}px`,
              transformOrigin: '0 0',
              willChange: 'transform',
              background: '#ffffff',
              boxShadow: '0 10px 40px rgba(15, 23, 42, 0.18)',
              contain: 'layout style',
              zIndex: 1
            }}
          >
            {/* Pre-rasterized HiDPI Canvas (Single GPU texture -> 60 FPS even on low-end PCs!) */}
            {!useFallbackImg ? (
              <canvas
                ref={canvasRef}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  display: 'block',
                  pointerEvents: 'none'
                }}
              />
            ) : (
              <img
                src={planConfig.svgUrl}
                alt={`Plano Oficial ${planConfig.displayName} - ECOSOL Inmobiliaria`}
                draggable={false}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  display: 'block',
                  pointerEvents: 'none'
                }}
              />
            )}
          </div>

          {/* Layer 2: Adaptive Viewport-Cropped Vector Sharpness Canvas (Infinite crisp detail on stop, ~3-5 MB RAM) */}
          <canvas
            ref={hdCanvasRef}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              display: 'block',
              pointerEvents: 'none',
              opacity: 0,
              transition: 'opacity 0.08s ease-out',
              zIndex: 2
            }}
          />

          {/* Layer 3: GPU-Synced Clickable Vector Lot Polygons Overlay (Always sharp & interactive on top) */}
          <div
            ref={overlayStageRef}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: `${planConfig.viewBox.width}px`,
              height: `${planConfig.viewBox.height}px`,
              transformOrigin: '0 0',
              willChange: 'transform',
              contain: 'layout style',
              zIndex: 3
            }}
          >
            <LotPolygonsOverlay
              viewBox={planConfig.viewBox}
              lots={mergedLots}
              etapaFilter={etapaFilter}
              statusFilter={statusFilter}
              activeMzFilter={activeMzFilter}
              selectedLotId={selectedLotId}
              selectedLot={selectedLot}
              statusColors={statusColors}
              fillOpacity={fillOpacity}
              showOverlayColors={showOverlayColors}
              onLotClick={handleLotClick}
              onLotHover={handleLotHover}
            />
          </div>

          {/* Direct-DOM Floating Hover Tooltip (Zero React re-renders) */}
          <div
            ref={tooltipRef}
            style={{
              display: 'none',
              position: 'absolute',
              left: 0,
              top: 0,
              background: 'rgba(15, 23, 42, 0.94)',
              color: '#ffffff',
              padding: '8px 12px',
              borderRadius: '10px',
              fontSize: '0.75rem',
              pointerEvents: 'none',
              zIndex: 30,
              boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
              minWidth: '175px',
              willChange: 'transform'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '2px' }}>
              <strong ref={tooltipTitleRef} style={{ fontSize: '0.8rem' }} />
              <span
                ref={tooltipBadgeRef}
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: '9999px',
                  color: '#ffffff'
                }}
              />
            </div>
            <div ref={tooltipDimsRef} style={{ color: '#cbd5e1', fontSize: '0.72rem' }} />
            <div ref={tooltipPriceRef} style={{ color: '#6ee7b7', fontWeight: 700, fontSize: '0.74rem', marginTop: '2px' }} />
          </div>

          {/* Loading / Error overlay */}
          {!planReady && !planError && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(241, 245, 249, 0.88)',
                zIndex: 28,
                pointerEvents: 'none'
              }}
            >
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '14px',
                  padding: '14px 20px',
                  boxShadow: '0 10px 30px rgba(15, 23, 42, 0.12)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  color: '#0f172a'
                }}
              >
                Optimizando plano de {planConfig.displayName}...
              </div>
            </div>
          )}

          {planError && (
            <div
              style={{
                position: 'absolute',
                top: '56px',
                left: '12px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '10px',
                padding: '8px 12px',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: '#991b1b',
                zIndex: 28
              }}
            >
              No se pudo cargar {planConfig.svgUrl}. Recarga la página.
            </div>
          )}

          {/* Top-Left Zoom Indicator */}
          <div
            style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              background: 'rgba(255, 255, 255, 0.94)',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '6px 10px',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#334155',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              zIndex: 20,
              boxShadow: '0 2px 8px rgba(15,23,42,0.08)'
            }}
          >
            <Compass size={14} color="#047857" />
            <span ref={zoomLabelRef}>Zoom: 100%</span>
          </div>

          {/* Floating Google Maps Zoom & Fullscreen Controls */}
          <div
            style={{
              position: 'absolute',
              right: '14px',
              bottom: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              zIndex: 25
            }}
          >
            <button type="button" onClick={() => zoomBy(1.35)} title="Acercar" style={mapControlBtnStyle}>
              <ZoomIn size={18} />
            </button>
            <button type="button" onClick={() => zoomBy(1 / 1.35)} title="Alejar" style={mapControlBtnStyle}>
              <ZoomOut size={18} />
            </button>
            <button type="button" onClick={() => fitToViewport(true)} title="Ajustar plano completo" style={mapControlBtnStyle}>
              <RotateCcw size={16} />
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              style={mapControlBtnStyle}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>
        </div>

        {/* Interactive Lot Side Detail Panel */}
        {selectedLot && (
          <div
            className="clean-card plans-detail-panel"
            style={{
              width: '340px',
              maxWidth: '100%',
              flexShrink: 0,
              borderRadius: '18px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              background: '#ffffff',
              border: '1px solid var(--border-color)'
            }}
          >
            {/* Panel Header */}
            <div
              style={{
                padding: '16px 18px',
                borderBottom: '1px solid var(--border-light)',
                background: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '9999px',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    background: statusColors[selectedLot.estado],
                    color: '#ffffff'
                  }}
                >
                  {React.createElement(STATUS_META[selectedLot.estado].icon, { size: 13 })}
                  <span>{STATUS_META[selectedLot.estado].label.toUpperCase()}</span>
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => flyToLot(selectedLot)}
                    title="Centrar y hacer zoom en este lote"
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      color: '#334155',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Crosshair size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLotId(null)}
                    title="Cerrar panel"
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      color: '#475569',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Manzana {selectedLot.mz} — Lote {selectedLot.lote}
                </h3>
                <p style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600, margin: '2px 0 0 0' }}>
                  {planConfig.displayName}{!isLotezasoPlan ? ` • Etapa ${selectedLot.etapa}` : ''}
                </p>
              </div>
            </div>

            {/* Panel Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    <Square size={12} />
                    <span>Área Total</span>
                  </div>
                  <div style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                    {selectedLot.metraje} m²
                  </div>
                </div>

                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    <Tag size={12} />
                    <span>Precio Lista</span>
                  </div>
                  <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#047857', marginTop: '4px' }}>
                    {selectedLot.precio > 0 ? `S/. ${selectedLot.precio.toLocaleString('es-PE')}` : 'Consultar'}
                  </div>
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px', textTransform: 'uppercase' }}>
                  <Ruler size={14} color="#047857" />
                  <span>Medidas del Lote (Plano)</span>
                </div>
                <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
                  {selectedLot.medidas}
                </div>
                {Array.isArray(selectedLot.lados) && selectedLot.lados.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    {selectedLot.lados.map((side, idx) => (
                      <div
                        key={idx}
                        style={{
                          background: '#f8fafc',
                          borderRadius: '8px',
                          padding: '5px 8px',
                          fontSize: '0.74rem',
                          color: '#475569',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontWeight: 600
                        }}
                      >
                        <span>Lado {idx + 1}:</span>
                        <strong style={{ color: '#0f172a' }}>{Number(side).toFixed(2)} m</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.79rem' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Ubicación / Referencia</span>
                  <strong style={{ color: '#0f172a', textAlign: 'right' }}>{selectedLot.referencia}</strong>
                </div>
                {selectedLot.precioM2 > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.79rem' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>Precio por m²</span>
                    <strong style={{ color: '#0f172a' }}>S/. {Number(selectedLot.precioM2).toLocaleString('es-PE')} / m²</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.79rem' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Área en Plano</span>
                  <strong style={{ color: '#0f172a' }}>{selectedLot.planArea} m²</strong>
                </div>
              </div>

              {selectedLot.crmLead && (
                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase' }}>
                    <User size={13} />
                    <span>Operación Registrada en CRM</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                    {selectedLot.crmLead.clientName}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                    Asesor: <strong style={{ color: '#334155' }}>{selectedLot.crmLead.advisorName || 'Sin asignar'}</strong>
                  </div>
                  {onSelectLead && (currentUser?.role === 'admin' || selectedLot.crmLead.advisorId === currentUser?.id) && (
                    <button
                      type="button"
                      onClick={() => onSelectLead(selectedLot.crmLead)}
                      style={{
                        marginTop: '4px',
                        height: '34px',
                        borderRadius: '8px',
                        background: '#0f172a',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Ver Ficha del Cliente
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Panel Footer Actions */}
            <div
              style={{
                padding: '14px 18px',
                borderTop: '1px solid var(--border-light)',
                background: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              {selectedLot.estado === 'BLOQUEADO' && (
                <div
                  style={{
                    background: '#7e22ce',
                    color: '#ffffff',
                    borderRadius: '10px',
                    padding: '9px 12px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Ban size={15} />
                  <span>Lote bloqueado por Administración</span>
                </div>
              )}

              {isAdmin && onToggleLotBlocked && selectedLot.estado !== 'VENDIDO' && (
                <button
                  type="button"
                  onClick={() =>
                    onToggleLotBlocked(
                      planConfig.projectKey,
                      selectedLot,
                      selectedLot.estado !== 'BLOQUEADO'
                    )
                  }
                  style={{
                    width: '100%',
                    height: '40px',
                    borderRadius: '10px',
                    background: selectedLot.estado === 'BLOQUEADO' ? '#0f172a' : '#7e22ce',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: 'pointer'
                  }}
                >
                  {selectedLot.estado === 'BLOQUEADO' ? (
                    <>
                      <Unlock size={15} />
                      <span>Desbloquear Lote</span>
                    </>
                  ) : (
                    <>
                      <Ban size={15} />
                      <span>Bloquear Lote</span>
                    </>
                  )}
                </button>
              )}

              {onQuoteLot && selectedLot.estado !== 'BLOQUEADO' && (
                <button
                  type="button"
                  onClick={() => onQuoteLot(selectedLot)}
                  style={{
                    width: '100%',
                    height: '42px',
                    borderRadius: '10px',
                    background: '#047857',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: 'pointer'
                  }}
                >
                  <Calculator size={17} />
                  <span>Cotizar este Lote</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const mapControlBtnStyle = {
  width: '38px',
  height: '38px',
  borderRadius: '11px',
  background: '#ffffff',
  border: '1px solid #cbd5e1',
  color: '#0f172a',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)'
};
