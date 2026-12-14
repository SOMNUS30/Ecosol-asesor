import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  FileText,
  FileSignature,
  FileSpreadsheet,
  Plus,
  ImagePlus,
  Crop,
  RotateCw,
  Trash2,
  Save,
  Download,
  Eye,
  Layers,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  Maximize2,
  AlignCenterHorizontal,
  RefreshCw,
  Loader2,
  ZoomIn,
  ZoomOut,
  Move
} from 'lucide-react';
import { resolveSingleLeadProject } from '../services/convenioPdfService';
import {
  A4_ASPECT_RATIO,
  compressImageFileForA4,
  renderItemPreviewDataUrl,
  generateFixedDocumentBlobs,
  generateExpedientePdfBytes,
  downloadExpedientePdf,
  dataUrlToFile
} from '../services/expedientePdfService';
import { supabaseService, isSupabaseConfigured } from '../services/supabase';
import UnsavedChangesDialog from './UnsavedChangesDialog';

const CLOUD_ENABLED = isSupabaseConfigured();

/**
 * Mini-componente que renderiza la imagen ya recortada y rotada exactamente igual que en el PDF,
 * cacheando su dataUrl mientras solo se mueve o redimensiona para lograr 60 FPS fluidos.
 */
function CroppedItemImage({ item }) {
  const [renderedSrc, setRenderedSrc] = useState(item.src);
  const hasTransform =
    (Number(item.cropLeft) || 0) > 0.001 ||
    (Number(item.cropRight) || 0) > 0.001 ||
    (Number(item.cropTop) || 0) > 0.001 ||
    (Number(item.cropBottom) || 0) > 0.001 ||
    ((Number(item.rotation) || 0) % 360) !== 0;

  useEffect(() => {
    if (!hasTransform) {
      setRenderedSrc(item.src);
      return;
    }
    let cancelled = false;
    renderItemPreviewDataUrl(item, 1000, 0.86)
      .then(({ dataUrl }) => {
        if (!cancelled) setRenderedSrc(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setRenderedSrc(item.src);
      });
    return () => {
      cancelled = true;
    };
  }, [item.src, item.cropLeft, item.cropRight, item.cropTop, item.cropBottom, item.rotation, hasTransform]);

  return (
    <img
      src={renderedSrc}
      alt="Anexo"
      draggable={false}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        objectFit: 'fill',
        pointerEvents: 'none',
        userSelect: 'none'
      }}
    />
  );
}

/**
 * Sub-modal interactivo de Recorte Visual (Crop) sobre la imagen completa (con su rotación actual).
 * Permite arrastrar cualquiera de las 4 esquinas o 4 bordes con máscara oscura externa.
 */
function ImageCropOverlay({ item, onApply, onCancel }) {
  const [rotatedPreview, setRotatedPreview] = useState(null);
  const [crop, setCrop] = useState({
    left: Number(item.cropLeft) || 0,
    right: Number(item.cropRight) || 0,
    top: Number(item.cropTop) || 0,
    bottom: Number(item.cropBottom) || 0
  });
  const containerRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    renderItemPreviewDataUrl(
      { ...item, cropLeft: 0, cropRight: 0, cropTop: 0, cropBottom: 0 },
      1100,
      0.9
    )
      .then((res) => {
        if (!cancelled) setRotatedPreview(res);
      })
      .catch(() => {
        if (!cancelled) {
          setRotatedPreview({
            dataUrl: item.src,
            width: item.naturalWidth || 800,
            height: item.naturalHeight || 600
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [item]);

  const startDrag = (mode, e) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      rect,
      init: { ...crop }
    };

    const onMove = (ev) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = (ev.clientX - d.startX) / d.rect.width;
      const dy = (ev.clientY - d.startY) / d.rect.height;
      const MIN_SIZE = 0.08;

      setCrop(() => {
        let { left, right, top, bottom } = d.init;

        if (d.mode === 'move') {
          const boxW = 1 - left - right;
          const boxH = 1 - top - bottom;
          let nl = Math.max(0, Math.min(1 - boxW, left + dx));
          let nt = Math.max(0, Math.min(1 - boxH, top + dy));
          return {
            left: nl,
            right: Math.max(0, 1 - nl - boxW),
            top: nt,
            bottom: Math.max(0, 1 - nt - boxH)
          };
        }

        if (d.mode.includes('w')) {
          left = Math.max(0, Math.min(1 - right - MIN_SIZE, left + dx));
        }
        if (d.mode.includes('e')) {
          right = Math.max(0, Math.min(1 - left - MIN_SIZE, right - dx));
        }
        if (d.mode.includes('n')) {
          top = Math.max(0, Math.min(1 - bottom - MIN_SIZE, top + dy));
        }
        if (d.mode.includes('s')) {
          bottom = Math.max(0, Math.min(1 - top - MIN_SIZE, bottom - dy));
        }
        return { left, right, top, bottom };
      });
    };

    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const cropBoxW = Math.max(0.08, 1 - crop.left - crop.right);
  const cropBoxH = Math.max(0.08, 1 - crop.top - crop.bottom);

  const handleApplyClick = () => {
    const rotW = rotatedPreview?.width || item.naturalWidth || 800;
    const rotH = rotatedPreview?.height || item.naturalHeight || 600;
    const newAspect = (cropBoxW * rotW) / Math.max(1, cropBoxH * rotH);
    onApply(crop, newAspect);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100020,
        background: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        style={{
          background: '#0f172a',
          borderRadius: '18px',
          border: '1px solid #334155',
          width: '100%',
          maxWidth: '760px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)'
        }}
      >
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: '#ffffff'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Crop size={17} color="#38bdf8" />
            <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>Recortar Imagen</span>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
              Arrastra las esquinas o bordes azules para ajustar el recorte
            </span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            style={{
              background: '#1e293b',
              border: 'none',
              color: '#cbd5e1',
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            flex: 1,
            padding: '22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            background: '#020617',
            minHeight: '340px'
          }}
        >
          {!rotatedPreview ? (
            <div style={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem' }}>
              <Loader2 size={18} className="animate-spin" />
              <span>Preparando imagen...</span>
            </div>
          ) : (
            <div
              ref={containerRef}
              style={{
                position: 'relative',
                display: 'inline-block',
                maxWidth: '100%',
                maxHeight: '58vh',
                userSelect: 'none',
                touchAction: 'none'
              }}
            >
              <img
                src={rotatedPreview.dataUrl}
                alt="Recorte"
                draggable={false}
                style={{
                  display: 'block',
                  maxWidth: '100%',
                  maxHeight: '58vh',
                  width: 'auto',
                  height: 'auto',
                  pointerEvents: 'none'
                }}
              />

              {/* 4 máscaras oscuras alrededor del área de recorte */}
              <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: `${crop.top * 100}%`, background: 'rgba(2, 6, 23, 0.65)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${crop.bottom * 100}%`, background: 'rgba(2, 6, 23, 0.65)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', left: 0, top: `${crop.top * 100}%`, bottom: `${crop.bottom * 100}%`, width: `${crop.left * 100}%`, background: 'rgba(2, 6, 23, 0.65)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', right: 0, top: `${crop.top * 100}%`, bottom: `${crop.bottom * 100}%`, width: `${crop.right * 100}%`, background: 'rgba(2, 6, 23, 0.65)', pointerEvents: 'none' }} />

              {/* Marco interactivo de recorte */}
              <div
                onPointerDown={(e) => startDrag('move', e)}
                style={{
                  position: 'absolute',
                  left: `${crop.left * 100}%`,
                  top: `${crop.top * 100}%`,
                  width: `${cropBoxW * 100}%`,
                  height: `${cropBoxH * 100}%`,
                  border: '2px solid #38bdf8',
                  boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.6)',
                  cursor: 'move',
                  boxSizing: 'border-box'
                }}
              >
                {/* Guías de tercios */}
                <div style={{ position: 'absolute', left: '33.33%', top: 0, bottom: 0, width: '1px', background: 'rgba(255,255,255,0.28)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', left: '66.66%', top: 0, bottom: 0, width: '1px', background: 'rgba(255,255,255,0.28)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', top: '33.33%', left: 0, right: 0, height: '1px', background: 'rgba(255,255,255,0.28)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', top: '66.66%', left: 0, right: 0, height: '1px', background: 'rgba(255,255,255,0.28)', pointerEvents: 'none' }} />

                {/* 4 esquinas */}
                {[
                  { id: 'nw', left: -6, top: -6, cursor: 'nwse-resize' },
                  { id: 'ne', right: -6, top: -6, cursor: 'nesw-resize' },
                  { id: 'sw', left: -6, bottom: -6, cursor: 'nesw-resize' },
                  { id: 'se', right: -6, bottom: -6, cursor: 'nwse-resize' }
                ].map((h) => (
                  <div
                    key={h.id}
                    onPointerDown={(e) => startDrag(h.id, e)}
                    style={{
                      position: 'absolute',
                      width: '13px',
                      height: '13px',
                      background: '#38bdf8',
                      border: '2px solid #ffffff',
                      borderRadius: '3px',
                      cursor: h.cursor,
                      ...(h.left !== undefined ? { left: h.left } : {}),
                      ...(h.right !== undefined ? { right: h.right } : {}),
                      ...(h.top !== undefined ? { top: h.top } : {}),
                      ...(h.bottom !== undefined ? { bottom: h.bottom } : {})
                    }}
                  />
                ))}

                {/* 4 bordes */}
                <div onPointerDown={(e) => startDrag('n', e)} style={{ position: 'absolute', top: -5, left: '25%', right: '25%', height: '10px', cursor: 'ns-resize' }} />
                <div onPointerDown={(e) => startDrag('s', e)} style={{ position: 'absolute', bottom: -5, left: '25%', right: '25%', height: '10px', cursor: 'ns-resize' }} />
                <div onPointerDown={(e) => startDrag('w', e)} style={{ position: 'absolute', left: -5, top: '25%', bottom: '25%', width: '10px', cursor: 'ew-resize' }} />
                <div onPointerDown={(e) => startDrag('e', e)} style={{ position: 'absolute', right: -5, top: '25%', bottom: '25%', width: '10px', cursor: 'ew-resize' }} />
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            padding: '12px 18px',
            borderTop: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            background: '#0f172a'
          }}
        >
          <button
            type="button"
            onClick={() => setCrop({ left: 0, right: 0, top: 0, bottom: 0 })}
            style={{
              padding: '8px 13px',
              borderRadius: '9px',
              border: '1px solid #334155',
              background: '#1e293b',
              color: '#e2e8f0',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Restablecer sin recorte
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={onCancel}
              style={{
                padding: '8px 14px',
                borderRadius: '9px',
                border: '1px solid #334155',
                background: 'transparent',
                color: '#cbd5e1',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApplyClick}
              style={{
                padding: '8px 16px',
                borderRadius: '9px',
                border: 'none',
                background: '#047857',
                color: '#ffffff',
                fontSize: '0.8rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
            >
              <Check size={15} />
              <span>Aplicar Recorte</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ExpedientePdfModal({
  isOpen,
  lead,
  onClose,
  onSaveExpediente,
  currentUser,
  jardinesLots = [],
  lotezasoLots = []
}) {
  const projectType = resolveSingleLeadProject(lead);
  const isLotezaso = projectType === 'lotezaso';

  // Páginas A4 adicionales guardadas (Hojas 3, 4, 5...)
  const buildInitialPages = (targetLead) => {
    const savedPages = targetLead?.expedienteData?.pages;
    if (Array.isArray(savedPages)) {
      return savedPages.map((pg, idx) => ({
        id: pg.id || `a4-${Date.now()}-${idx}`,
        title: pg.title || `Anexo A4`,
        items: Array.isArray(pg.items) ? pg.items.map((it) => ({ ...it })) : []
      }));
    }
    return [];
  };

  const [extraPages, setExtraPages] = useState(() => buildInitialPages(lead));
  const initialSnapshotRef = useRef(JSON.stringify(extraPages));
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  // 'convenio' | 'checklist' | 'final-pdf' | <page.id>
  const [activeView, setActiveView] = useState('convenio');
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [croppingItemId, setCroppingItemId] = useState(null);
  const [canvasZoom, setCanvasZoom] = useState(1);

  const [fixedBlobs, setFixedBlobs] = useState({
    convenioUrl: '',
    checklistUrl: '',
    convenioBytes: null,
    checklistBytes: null,
    loading: true
  });
  const [finalPdfUrl, setFinalPdfUrl] = useState('');
  const [isBuildingFinal, setIsBuildingFinal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isInsertingImages, setIsInsertingImages] = useState(false);

  const a4SheetRef = useRef(null);
  const fileInputRef = useRef(null);
  const fixedUrlsRef = useRef({ convenioUrl: '', checklistUrl: '' });
  const finalUrlRef = useRef('');

  // Sincronizar cuando cambia el lead abierto
  useEffect(() => {
    if (!isOpen || !lead) return;
    const initPages = buildInitialPages(lead);
    setExtraPages(initPages);
    initialSnapshotRef.current = JSON.stringify(initPages);
    setShowDiscardConfirm(false);
    setActiveView('convenio');
    setSelectedItemId(null);
    setCroppingItemId(null);
  }, [lead?.id, isOpen]);

  // Generar blobs de las 2 hojas fijas (Hoja 1: Convenio, Hoja 2: Check List)
  useEffect(() => {
    if (!isOpen || !lead || !projectType) return;
    let cancelled = false;
    setFixedBlobs((prev) => ({ ...prev, loading: true }));

    generateFixedDocumentBlobs(lead, projectType, jardinesLots, lotezasoLots, currentUser)
      .then((res) => {
        if (cancelled) {
          URL.revokeObjectURL(res.convenioUrl);
          URL.revokeObjectURL(res.checklistUrl);
          return;
        }
        if (fixedUrlsRef.current.convenioUrl) URL.revokeObjectURL(fixedUrlsRef.current.convenioUrl);
        if (fixedUrlsRef.current.checklistUrl) URL.revokeObjectURL(fixedUrlsRef.current.checklistUrl);
        fixedUrlsRef.current = { convenioUrl: res.convenioUrl, checklistUrl: res.checklistUrl };
        setFixedBlobs({ ...res, loading: false });
      })
      .catch((err) => {
        console.error('Error cargando hojas fijas del expediente:', err);
        if (!cancelled) setFixedBlobs((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, lead?.id, lead?.convenioData, lead?.checklistData, projectType]);

  // Limpiar URLs al desmontar
  useEffect(() => {
    return () => {
      if (fixedUrlsRef.current.convenioUrl) URL.revokeObjectURL(fixedUrlsRef.current.convenioUrl);
      if (fixedUrlsRef.current.checklistUrl) URL.revokeObjectURL(fixedUrlsRef.current.checklistUrl);
      if (finalUrlRef.current) URL.revokeObjectURL(finalUrlRef.current);
    };
  }, []);

  // Construir vista previa del PDF final unificado cuando se entra a 'final-pdf'
  const refreshFinalPdfPreview = useCallback(async () => {
    if (!lead || !projectType) return;
    setIsBuildingFinal(true);
    try {
      const bytes = await generateExpedientePdfBytes({
        lead,
        projectType,
        extraPages,
        jardinesLots,
        lotezasoLots,
        currentUser,
        cachedConvenioBytes: fixedBlobs.convenioBytes,
        cachedChecklistBytes: fixedBlobs.checklistBytes
      });
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      if (finalUrlRef.current) URL.revokeObjectURL(finalUrlRef.current);
      finalUrlRef.current = url;
      setFinalPdfUrl(url);
    } catch (err) {
      console.error('Error generando PDF final unificado:', err);
    } finally {
      setIsBuildingFinal(false);
    }
  }, [lead, projectType, extraPages, jardinesLots, lotezasoLots, currentUser, fixedBlobs.convenioBytes, fixedBlobs.checklistBytes]);

  useEffect(() => {
    if (activeView === 'final-pdf' && isOpen && lead && projectType) {
      refreshFinalPdfPreview();
    }
  }, [activeView, isOpen, refreshFinalPdfPreview]);

  const activeExtraPage = useMemo(
    () => extraPages.find((p) => p.id === activeView) || null,
    [extraPages, activeView]
  );

  const selectedItem = useMemo(
    () => activeExtraPage?.items?.find((it) => it.id === selectedItemId) || null,
    [activeExtraPage, selectedItemId]
  );

  const croppingItem = useMemo(
    () => activeExtraPage?.items?.find((it) => it.id === croppingItemId) || null,
    [activeExtraPage, croppingItemId]
  );

  // Atajo Delete/Backspace para eliminar imagen seleccionada en la página A4
  useEffect(() => {
    if (!isOpen || !activeExtraPage || !selectedItemId || croppingItemId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        e.preventDefault();
        setExtraPages((prev) =>
          prev.map((pg) =>
            pg.id === activeExtraPage.id
              ? { ...pg, items: pg.items.filter((it) => it.id !== selectedItemId) }
              : pg
          )
        );
        setSelectedItemId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activeExtraPage, selectedItemId, croppingItemId]);

  // Permitir pegar imágenes (Ctrl+V) directamente en una página A4 activa
  const insertImageFilesIntoActivePage = useCallback(async (files, targetPageId) => {
    const imageFiles = Array.from(files || []).filter((f) => f && f.type && f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    setIsInsertingImages(true);
    try {
      const prepared = [];
      for (let i = 0; i < imageFiles.length; i++) {
        const { dataUrl, naturalWidth, naturalHeight } = await compressImageFileForA4(imageFiles[i]);
        const aspect = naturalWidth / Math.max(1, naturalHeight);
        // Tamaño inicial cómodo dentro del A4 (~62% de ancho, limitado a 44% de alto)
        let w = 0.62;
        let h = w * (A4_ASPECT_RATIO / aspect);
        if (h > 0.44) {
          h = 0.44;
          w = h * (aspect / A4_ASPECT_RATIO);
        }
        if (w > 0.88) {
          w = 0.88;
          h = w * (A4_ASPECT_RATIO / aspect);
        }
        const offset = (i % 4) * 0.04;
        const x = Math.max(0.04, Math.min(0.96 - w, (1 - w) / 2 + offset));
        const y = Math.max(0.04, Math.min(0.96 - h, 0.07 + i * 0.45));
        prepared.push({
          id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          src: dataUrl,
          naturalWidth,
          naturalHeight,
          x,
          y: y + h > 0.96 ? Math.max(0.05, 0.95 - h) : y,
          w,
          h,
          cropLeft: 0,
          cropRight: 0,
          cropTop: 0,
          cropBottom: 0,
          rotation: 0
        });
      }

      setExtraPages((prev) =>
        prev.map((pg) => (pg.id === targetPageId ? { ...pg, items: [...pg.items, ...prepared] } : pg))
      );
      if (prepared.length > 0) {
        setSelectedItemId(prepared[prepared.length - 1].id);
      }
    } catch (err) {
      console.error('Error procesando imagen para página A4:', err);
      alert('No se pudo cargar una de las imágenes seleccionadas.');
    } finally {
      setIsInsertingImages(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !activeExtraPage || croppingItemId) return;
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files = [];
      for (const it of items) {
        if (it.type && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        insertImageFilesIntoActivePage(files, activeExtraPage.id);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isOpen, activeExtraPage, croppingItemId, insertImageFilesIntoActivePage]);

  if (!isOpen || !lead || !projectType) return null;

  const handleAddA4Page = () => {
    const newPage = {
      id: `a4-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `Página A4`,
      items: []
    };
    setExtraPages((prev) => [...prev, newPage]);
    setActiveView(newPage.id);
    setSelectedItemId(null);
  };

  const handleDeleteA4Page = (pageId) => {
    setExtraPages((prev) => {
      const idx = prev.findIndex((p) => p.id === pageId);
      const next = prev.filter((p) => p.id !== pageId);
      if (activeView === pageId) {
        const fallback = next[Math.max(0, idx - 1)]?.id || 'checklist';
        setActiveView(fallback);
        setSelectedItemId(null);
      }
      return next;
    });
  };

  const handleMoveA4Page = (pageId, dir) => {
    setExtraPages((prev) => {
      const idx = prev.findIndex((p) => p.id === pageId);
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const updateActiveItem = (itemId, updater) => {
    if (!activeExtraPage) return;
    setExtraPages((prev) =>
      prev.map((pg) => {
        if (pg.id !== activeExtraPage.id) return pg;
        return {
          ...pg,
          items: pg.items.map((it) => (it.id === itemId ? (typeof updater === 'function' ? updater(it) : { ...it, ...updater }) : it))
        };
      })
    );
  };

  const handleDeleteItem = (itemId) => {
    if (!activeExtraPage) return;
    setExtraPages((prev) =>
      prev.map((pg) =>
        pg.id === activeExtraPage.id ? { ...pg, items: pg.items.filter((it) => it.id !== itemId) } : pg
      )
    );
    if (selectedItemId === itemId) setSelectedItemId(null);
  };

  const handleRotateSelected = () => {
    if (!selectedItem) return;
    updateActiveItem(selectedItem.id, (it) => {
      const nextRot = ((Number(it.rotation) || 0) + 90) % 360;
      // Girar recorte visual 90° horario junto con la imagen: (top, right, bottom, left) -> (left, top, right, bottom)
      const nextCropTop = Number(it.cropLeft) || 0;
      const nextCropRight = Number(it.cropTop) || 0;
      const nextCropBottom = Number(it.cropRight) || 0;
      const nextCropLeft = Number(it.cropBottom) || 0;

      // Intercambiar dimensiones en puntos PDF para conservar escala sin distorsión
      const curWpt = it.w;
      const curHpt = it.h / A4_ASPECT_RATIO;
      let newW = curHpt;
      let newH = curWpt * A4_ASPECT_RATIO;
      if (newW > 0.92) {
        const s = 0.92 / newW;
        newW *= s;
        newH *= s;
      }
      if (newH > 0.92) {
        const s = 0.92 / newH;
        newW *= s;
        newH *= s;
      }
      const cx = it.x + it.w / 2;
      const cy = it.y + it.h / 2;
      const nx = Math.max(0.01, Math.min(0.99 - newW, cx - newW / 2));
      const ny = Math.max(0.01, Math.min(0.99 - newH, cy - newH / 2));

      return {
        ...it,
        rotation: nextRot,
        cropTop: nextCropTop,
        cropRight: nextCropRight,
        cropBottom: nextCropBottom,
        cropLeft: nextCropLeft,
        x: nx,
        y: ny,
        w: newW,
        h: newH
      };
    });
  };

  const handleBringLayer = (direction) => {
    if (!activeExtraPage || !selectedItemId) return;
    setExtraPages((prev) =>
      prev.map((pg) => {
        if (pg.id !== activeExtraPage.id) return pg;
        const idx = pg.items.findIndex((it) => it.id === selectedItemId);
        if (idx < 0) return pg;
        const copy = [...pg.items];
        const [item] = copy.splice(idx, 1);
        if (direction === 'front') copy.push(item);
        else copy.unshift(item);
        return { ...pg, items: copy };
      })
    );
  };

  const handleCenterItem = () => {
    if (!selectedItem) return;
    updateActiveItem(selectedItem.id, (it) => ({
      ...it,
      x: Math.max(0, (1 - it.w) / 2)
    }));
  };

  const handleFitWidthItem = () => {
    if (!selectedItem) return;
    updateActiveItem(selectedItem.id, (it) => {
      const targetW = 0.88;
      const ratio = targetW / Math.max(0.05, it.w);
      let newH = it.h * ratio;
      let newW = targetW;
      if (newH > 0.9) {
        const s = 0.9 / newH;
        newH *= s;
        newW *= s;
      }
      return {
        ...it,
        x: (1 - newW) / 2,
        y: Math.min(it.y, Math.max(0.03, 0.97 - newH)),
        w: newW,
        h: newH
      };
    });
  };

  // Arrastrar para MOVER o REDIMENSIONAR una imagen en la hoja A4
  const startItemPointerAction = (item, mode, e) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedItemId(item.id);
    const sheetRect = a4SheetRef.current?.getBoundingClientRect();
    if (!sheetRect || sheetRect.width <= 0 || sheetRect.height <= 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const init = { x: item.x, y: item.y, w: item.w, h: item.h };
    const ratioWH = init.w / Math.max(0.01, init.h); // relación normalizada actual
    const MIN_W = 0.08;
    const MIN_H = 0.06;

    const onMove = (ev) => {
      const dx = (ev.clientX - startX) / sheetRect.width;
      const dy = (ev.clientY - startY) / sheetRect.height;

      updateActiveItem(item.id, (cur) => {
        if (mode === 'move') {
          const nx = Math.max(0, Math.min(1 - init.w, init.x + dx));
          const ny = Math.max(0, Math.min(1 - init.h, init.y + dy));
          return { ...cur, x: nx, y: ny };
        }

        let { x, y, w, h } = init;
        const isCorner = mode.length === 2;
        const keepAspect = isCorner && !ev.shiftKey;

        if (keepAspect) {
          // Redimensionamiento proporcional desde cualquier esquina
          let nextW = w;
          if (mode.includes('e')) nextW = w + dx;
          if (mode.includes('w')) nextW = w - dx;
          nextW = Math.max(MIN_W, nextW);
          let nextH = nextW / ratioWH;
          if (nextH < MIN_H) {
            nextH = MIN_H;
            nextW = nextH * ratioWH;
          }

          let nextX = mode.includes('w') ? x + (w - nextW) : x;
          let nextY = mode.includes('n') ? y + (h - nextH) : y;

          // Limitar dentro de los bordes de la hoja A4
          if (nextX < 0) {
            nextW += nextX;
            nextH = nextW / ratioWH;
            nextX = 0;
            if (mode.includes('n')) nextY = y + (h - nextH);
          }
          if (nextY < 0) {
            nextH += nextY;
            nextW = nextH * ratioWH;
            nextY = 0;
            if (mode.includes('w')) nextX = x + (w - nextW);
          }
          if (nextX + nextW > 1) {
            nextW = 1 - nextX;
            nextH = nextW / ratioWH;
            if (mode.includes('n')) nextY = y + (h - nextH);
          }
          if (nextY + nextH > 1) {
            nextH = 1 - nextY;
            nextW = nextH * ratioWH;
            if (mode.includes('w')) nextX = x + (w - nextW);
          }

          return {
            ...cur,
            x: Math.max(0, nextX),
            y: Math.max(0, nextY),
            w: Math.max(MIN_W, nextW),
            h: Math.max(MIN_H, nextH)
          };
        }

        // Redimensionamiento libre desde lados (N/S/E/W) o esquina con Shift
        if (mode.includes('e')) {
          w = Math.max(MIN_W, Math.min(1 - x, init.w + dx));
        }
        if (mode.includes('w')) {
          const maxLeft = init.x + init.w - MIN_W;
          x = Math.max(0, Math.min(maxLeft, init.x + dx));
          w = init.x + init.w - x;
        }
        if (mode.includes('s')) {
          h = Math.max(MIN_H, Math.min(1 - y, init.h + dy));
        }
        if (mode.includes('n')) {
          const maxTop = init.y + init.h - MIN_H;
          y = Math.max(0, Math.min(maxTop, init.y + dy));
          h = init.y + init.h - y;
        }
        return { ...cur, x, y, w, h };
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Subir imágenes locales a Supabase Storage (si está activo) y persistir expedienteData
  const persistExpedientePages = async () => {
    const processedPages = [];
    for (const pg of extraPages) {
      const nextItems = [];
      for (const it of pg.items || []) {
        let finalSrc = it.src;
        if (CLOUD_ENABLED && typeof finalSrc === 'string' && finalSrc.startsWith('data:image/')) {
          try {
            const file = dataUrlToFile(finalSrc, `${it.id}.jpg`);
            const uploadedUrl = await supabaseService.uploadFile(file, `expedientes/${lead.id}`);
            if (uploadedUrl) {
              finalSrc = uploadedUrl;
            }
          } catch (uploadErr) {
            console.warn('No se pudo subir imagen de anexo a Storage, se conservará comprimida:', uploadErr);
          }
        }
        nextItems.push({ ...it, src: finalSrc });
      }
      processedPages.push({
        id: pg.id,
        title: pg.title || 'Página A4',
        items: nextItems
      });
    }

    const payload = {
      projectType,
      pages: processedPages,
      updatedAt: new Date().toISOString()
    };

    setExtraPages(processedPages);
    if (onSaveExpediente && lead?.id) {
      await onSaveExpediente(lead.id, payload);
    }
    return processedPages;
  };

  const handleSaveAndClose = async () => {
    try {
      setIsSaving(true);
      setShowDiscardConfirm(false);
      await persistExpedientePages();
      onClose();
    } catch (err) {
      console.error('Error guardando expediente:', err);
      alert('No se pudo guardar el expediente. Intenta nuevamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestClose = () => {
    const hasUnsaved = JSON.stringify(extraPages) !== initialSnapshotRef.current;
    if (hasUnsaved) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  const handleDownloadFullPdf = async () => {
    try {
      setIsDownloading(true);
      const savedPages = await persistExpedientePages();
      const cleanName = (lead.clientName || 'Cliente').replace(/[^a-zA-Z0-9]/g, '_');
      const prefix = isLotezaso ? 'EXPEDIENTE_LOTEZASO' : 'EXPEDIENTE_JARDINES';
      const filename = `${prefix}_${cleanName}_MZ_${lead.mz || 'X'}_LT_${lead.lote || '0'}.pdf`;

      await downloadExpedientePdf(
        {
          lead,
          projectType,
          extraPages: savedPages,
          jardinesLots,
          lotezasoLots,
          currentUser,
          cachedConvenioBytes: fixedBlobs.convenioBytes,
          cachedChecklistBytes: fixedBlobs.checklistBytes
        },
        filename
      );
    } catch (err) {
      console.error('Error descargando expediente PDF:', err);
      alert('No se pudo generar el PDF completo. Intenta nuevamente.');
    } finally {
      setIsDownloading(false);
    }
  };

  const totalPagesCount = 2 + extraPages.length;
  const sheetBaseWidth = Math.round(540 * canvasZoom);
  const sheetBaseHeight = Math.round(sheetBaseWidth / A4_ASPECT_RATIO);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.84)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '14px'
      }}
    >
      {/* Hidden input para insertar imágenes desde el dispositivo */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          if (activeExtraPage && e.target.files?.length) {
            insertImageFilesIntoActivePage(e.target.files, activeExtraPage.id);
          }
          e.target.value = '';
        }}
      />

      <div
        style={{
          background: '#f8fafc',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '1440px',
          height: '95vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)',
          overflow: 'hidden'
        }}
      >
        {/* TOP HEADER BAR */}
        <div
          style={{
            padding: '12px 20px',
            background: 'linear-gradient(to right, #0f172a, #1e293b)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            borderBottom: '1px solid #334155'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                background: '#1d4ed8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}
            >
              <Layers size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 800, margin: 0 }}>
                  Editor de Expediente PDF
                </h2>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    background: isLotezaso ? '#c2410c' : '#047857',
                    color: '#ffffff',
                    padding: '2px 9px',
                    borderRadius: '9999px'
                  }}
                >
                  {isLotezaso ? 'LOTEZASO' : 'JARDINES DEL SOL'}
                </span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    background: 'rgba(255,255,255,0.12)',
                    color: '#e2e8f0',
                    padding: '2px 9px',
                    borderRadius: '9999px'
                  }}
                >
                  {totalPagesCount} {totalPagesCount === 1 ? 'hoja' : 'hojas'} A4
                </span>
              </div>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
                Cliente: <strong style={{ color: '#ffffff' }}>{lead.clientName}</strong> • Mz {lead.mz || '-'} Lote {lead.lote || '-'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setActiveView('final-pdf')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                border: activeView === 'final-pdf' ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.18)',
                background: activeView === 'final-pdf' ? '#0284c7' : 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              <Eye size={15} />
              <span>Vista Previa Completa</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFullPdf}
              disabled={isDownloading || isSaving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                border: 'none',
                background: '#1d4ed8',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: isDownloading ? 'wait' : 'pointer'
              }}
            >
              {isDownloading ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              <span>{isDownloading ? 'Exportando...' : 'Descargar PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndClose}
              disabled={isSaving || isDownloading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 18px',
                borderRadius: '10px',
                border: 'none',
                background: '#047857',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: isSaving ? 'wait' : 'pointer',
                boxShadow: '0 4px 12px rgba(4, 120, 87, 0.35)'
              }}
            >
              {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              <span>{isSaving ? 'Guardando...' : 'Guardar'}</span>
            </button>

            <button
              type="button"
              onClick={handleRequestClose}
              disabled={isSaving || isDownloading}
              title="Cerrar sin guardar"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                border: 'none',
                background: 'rgba(255, 255, 255, 0.12)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* MAIN BODY: LEFT PAGES SIDEBAR + CENTER EDITOR WORKSPACE */}
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '250px 1fr', overflow: 'hidden' }}>
          {/* LEFT SIDEBAR: Hojas del PDF */}
          <div
            style={{
              background: '#ffffff',
              borderRight: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            <div style={{ padding: '12px 14px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Hojas del PDF ({totalPagesCount})
              </span>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {/* Hoja 1 Fija: Convenio */}
              <button
                type="button"
                onClick={() => {
                  setActiveView('convenio');
                  setSelectedItemId(null);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '10px 11px',
                  borderRadius: '12px',
                  border: activeView === 'convenio' ? '2px solid #7e22ce' : '1px solid #e2e8f0',
                  background: activeView === 'convenio' ? '#faf5ff' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '9px',
                    background: '#7e22ce',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <FileSignature size={16} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.79rem', fontWeight: 800, color: '#0f172a' }}>
                    Hoja 1 • Convenio
                  </div>
                  <div style={{ fontSize: '0.67rem', color: '#64748b' }}>
                    Documento oficial (Fijo)
                  </div>
                </div>
              </button>

              {/* Hoja 2 Fija: Check List */}
              <button
                type="button"
                onClick={() => {
                  setActiveView('checklist');
                  setSelectedItemId(null);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '10px 11px',
                  borderRadius: '12px',
                  border: activeView === 'checklist' ? '2px solid #c2410c' : '1px solid #e2e8f0',
                  background: activeView === 'checklist' ? '#fff7ed' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '9px',
                    background: '#c2410c',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <FileSpreadsheet size={16} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.79rem', fontWeight: 800, color: '#0f172a' }}>
                    Hoja 2 • Check List
                  </div>
                  <div style={{ fontSize: '0.67rem', color: '#64748b' }}>
                    Documento oficial (Fijo)
                  </div>
                </div>
              </button>

              {/* Separador Hojas A4 Editables */}
              <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '6px 4px 2px' }}>
                Páginas A4 Adicionales (Imágenes)
              </div>

              {extraPages.length === 0 ? (
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '11px',
                    border: '1px dashed #cbd5e1',
                    background: '#f8fafc',
                    fontSize: '0.72rem',
                    color: '#64748b',
                    textAlign: 'center',
                    lineHeight: 1.4
                  }}
                >
                  Agrega una página A4 para insertar fotos de DNI, vouchers o recibos.
                </div>
              ) : (
                extraPages.map((pg, idx) => {
                  const isActive = activeView === pg.id;
                  const pageNumber = idx + 3;
                  const count = pg.items?.length || 0;
                  return (
                    <div
                      key={pg.id}
                      onClick={() => {
                        setActiveView(pg.id);
                        setSelectedItemId(null);
                      }}
                      style={{
                        padding: '9px 10px',
                        borderRadius: '12px',
                        border: isActive ? '2px solid #1d4ed8' : '1px solid #e2e8f0',
                        background: isActive ? '#eff6ff' : '#ffffff',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            background: isActive ? '#1d4ed8' : '#e2e8f0',
                            color: isActive ? '#ffffff' : '#334155',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            flexShrink: 0
                          }}
                        >
                          {pageNumber}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Hoja {pageNumber} • A4
                          </div>
                          <div style={{ fontSize: '0.67rem', color: '#64748b' }}>
                            {count === 0 ? 'Vacía' : `${count} ${count === 1 ? 'imagen' : 'imágenes'}`}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMoveA4Page(pg.id, -1)}
                            title="Subir página"
                            style={{ width: '22px', height: '22px', borderRadius: '6px', border: 'none', background: 'transparent', color: '#475569', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <ArrowUp size={12} />
                          </button>
                        )}
                        {idx < extraPages.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMoveA4Page(pg.id, 1)}
                            title="Bajar página"
                            style={{ width: '22px', height: '22px', borderRadius: '6px', border: 'none', background: 'transparent', color: '#475569', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <ArrowDown size={12} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteA4Page(pg.id)}
                          title="Eliminar página A4"
                          style={{ width: '22px', height: '22px', borderRadius: '6px', border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Botón Agregar Página A4 */}
            <div style={{ padding: '12px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <button
                type="button"
                onClick={handleAddA4Page}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '11px',
                  border: 'none',
                  background: '#0f172a',
                  color: '#ffffff',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  cursor: 'pointer'
                }}
              >
                <Plus size={16} />
                <span>Agregar Página A4</span>
              </button>
            </div>
          </div>

          {/* RIGHT WORKSPACE */}
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#334155' }}>
            {/* CASE A: Hoja 1 (Convenio) o Hoja 2 (Check List) */}
            {(activeView === 'convenio' || activeView === 'checklist') && (
              <>
                <div
                  style={{
                    padding: '9px 16px',
                    background: '#1e293b',
                    color: '#e2e8f0',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid #334155'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FileText size={14} color="#38bdf8" />
                    <span>
                      {activeView === 'convenio'
                        ? `Hoja 1 • Convenio Oficial (${isLotezaso ? 'Lotezaso' : 'Jardines del Sol'})`
                        : `Hoja 2 • Check List Oficial (${isLotezaso ? 'Lotezaso' : 'Jardines del Sol'})`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddA4Page}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 11px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#1d4ed8',
                      color: '#ffffff',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={13} />
                    <span>Agregar Página A4 con Imágenes</span>
                  </button>
                </div>

                <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                  {fixedBlobs.loading ? (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#e2e8f0', fontSize: '0.86rem', fontWeight: 600 }}>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Cargando hoja oficial...</span>
                    </div>
                  ) : (
                    <iframe
                      src={`${activeView === 'convenio' ? fixedBlobs.convenioUrl : fixedBlobs.checklistUrl}#toolbar=1&navpanes=0&view=FitH`}
                      title={activeView === 'convenio' ? 'Hoja 1 Convenio' : 'Hoja 2 Check List'}
                      style={{ width: '100%', height: '100%', border: 'none', background: '#475569' }}
                    />
                  )}
                </div>
              </>
            )}

            {/* CASE B: Vista Previa del PDF Final Multipágina */}
            {activeView === 'final-pdf' && (
              <>
                <div
                  style={{
                    padding: '9px 16px',
                    background: '#1e293b',
                    color: '#e2e8f0',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid #334155'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Layers size={14} color="#38bdf8" />
                    <span>PDF Unificado ({totalPagesCount} hojas: Convenio + Check List + Anexos A4)</span>
                  </div>
                  <button
                    type="button"
                    onClick={refreshFinalPdfPreview}
                    disabled={isBuildingFinal}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 10px',
                      borderRadius: '8px',
                      border: '1px solid #475569',
                      background: '#0f172a',
                      color: '#e2e8f0',
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <RefreshCw size={12} className={isBuildingFinal ? 'animate-spin' : ''} />
                    <span>Actualizar vista previa</span>
                  </button>
                </div>

                <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                  {isBuildingFinal || !finalPdfUrl ? (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#e2e8f0', fontSize: '0.88rem', fontWeight: 600 }}>
                      <Loader2 size={20} className="animate-spin" />
                      <span>Ensamblando PDF multipágina ({totalPagesCount} hojas)...</span>
                    </div>
                  ) : (
                    <iframe
                      src={`${finalPdfUrl}#toolbar=1&navpanes=0&view=FitH`}
                      title="Vista previa PDF Unificado"
                      style={{ width: '100%', height: '100%', border: 'none', background: '#475569' }}
                    />
                  )}
                </div>
              </>
            )}

            {/* CASE C: Editor Interactivo de Página A4 */}
            {activeExtraPage && (
              <>
                {/* Toolbar de Edición de la Hoja A4 */}
                <div
                  style={{
                    padding: '9px 16px',
                    background: '#ffffff',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isInsertingImages}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 13px',
                        borderRadius: '9px',
                        border: 'none',
                        background: '#1d4ed8',
                        color: '#ffffff',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: isInsertingImages ? 'wait' : 'pointer'
                      }}
                    >
                      {isInsertingImages ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={15} />}
                      <span>{isInsertingImages ? 'Cargando...' : 'Insertar Imagen'}</span>
                    </button>

                    {selectedItem ? (
                      <>
                        <div style={{ width: '1px', height: '22px', background: '#e2e8f0', margin: '0 2px' }} />

                        <button
                          type="button"
                          onClick={() => setCroppingItemId(selectedItem.id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 11px',
                            borderRadius: '8px',
                            border: '1px solid #0284c7',
                            background: '#e0f2fe',
                            color: '#0369a1',
                            fontSize: '0.76rem',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                          title="Recortar imagen seleccionada"
                        >
                          <Crop size={14} />
                          <span>Recortar</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleRotateSelected}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#0f172a',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title="Rotar 90 grados"
                        >
                          <RotateCw size={13} />
                          <span>Rotar</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCenterItem}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 9px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#334155',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title="Centrar horizontalmente en la hoja"
                        >
                          <AlignCenterHorizontal size={13} />
                          <span>Centrar</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleFitWidthItem}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 9px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#334155',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title="Ajustar al ancho de la hoja A4"
                        >
                          <Maximize2 size={13} />
                          <span>Ajustar A4</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleBringLayer('front')}
                          style={{
                            padding: '6px 8px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#334155',
                            fontSize: '0.73rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title="Traer imagen al frente"
                        >
                          Al frente
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteItem(selectedItem.id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title="Eliminar imagen (Supr)"
                        >
                          <Trash2 size={13} />
                          <span>Quitar</span>
                        </button>
                      </>
                    ) : (
                      <span style={{ fontSize: '0.74rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '5px', marginLeft: '4px' }}>
                        <Move size={13} />
                        <span>Haz clic en una imagen para moverla, cambiar tamaño o recortarla (también puedes pegar Ctrl+V o soltar archivos).</span>
                      </span>
                    )}
                  </div>

                  {/* Controles de Zoom de la hoja A4 */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#f1f5f9', padding: '3px', borderRadius: '9px' }}>
                    <button
                      type="button"
                      onClick={() => setCanvasZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                      style={{ width: '26px', height: '26px', borderRadius: '6px', border: 'none', background: '#ffffff', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Alejar hoja"
                    >
                      <ZoomOut size={13} />
                    </button>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#334155', minWidth: '40px', textAlign: 'center' }}>
                      {Math.round(canvasZoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setCanvasZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
                      style={{ width: '26px', height: '26px', borderRadius: '6px', border: 'none', background: '#ffffff', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Acercar hoja"
                    >
                      <ZoomIn size={13} />
                    </button>
                  </div>
                </div>

                {/* Área con scroll que contiene la Hoja A4 Blanca */}
                <div
                  onClick={() => setSelectedItemId(null)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.length) {
                      insertImageFilesIntoActivePage(e.dataTransfer.files, activeExtraPage.id);
                    }
                  }}
                  style={{
                    flex: 1,
                    overflow: 'auto',
                    background: '#475569',
                    padding: '24px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-start'
                  }}
                >
                  {/* HOJA A4 EXACTA (Proporción 595.28 x 841.89) */}
                  <div
                    ref={a4SheetRef}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItemId(null);
                    }}
                    style={{
                      position: 'relative',
                      width: `${sheetBaseWidth}px`,
                      height: `${sheetBaseHeight}px`,
                      minWidth: `${sheetBaseWidth}px`,
                      minHeight: `${sheetBaseHeight}px`,
                      background: '#ffffff',
                      boxShadow: '0 14px 40px rgba(0, 0, 0, 0.4)',
                      borderRadius: '3px',
                      overflow: 'hidden',
                      userSelect: 'none',
                      touchAction: 'none'
                    }}
                  >
                    {/* Guía sutil de margen de impresión */}
                    <div
                      style={{
                        position: 'absolute',
                        inset: '2.5%',
                        border: '1px dashed rgba(148, 163, 184, 0.25)',
                        pointerEvents: 'none'
                      }}
                    />

                    {/* Estado vacío dentro de la hoja A4 */}
                    {activeExtraPage.items.length === 0 && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '12px',
                          color: '#64748b',
                          padding: '32px',
                          textAlign: 'center',
                          pointerEvents: 'none'
                        }}
                      >
                        <div
                          style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '16px',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <ImagePlus size={26} />
                        </div>
                        <div style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0f172a' }}>
                          Página A4 lista para tus imágenes
                        </div>
                        <div style={{ fontSize: '0.78rem', maxWidth: '300px', lineHeight: 1.45 }}>
                          Usa <strong>Insertar Imagen</strong> arriba, arrastra fotos desde tu equipo o pega una captura con <strong>Ctrl + V</strong>.
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                          style={{
                            pointerEvents: 'auto',
                            marginTop: '4px',
                            padding: '9px 16px',
                            borderRadius: '10px',
                            border: 'none',
                            background: '#1d4ed8',
                            color: '#ffffff',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer'
                          }}
                        >
                          <ImagePlus size={15} />
                          <span>Seleccionar imágenes del dispositivo</span>
                        </button>
                      </div>
                    )}

                    {/* Elementos imagen interactivos dentro de la Hoja A4 */}
                    {activeExtraPage.items.map((item) => {
                      const isSel = item.id === selectedItemId;
                      return (
                        <div
                          key={item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItemId(item.id);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setSelectedItemId(item.id);
                            setCroppingItemId(item.id);
                          }}
                          onPointerDown={(e) => startItemPointerAction(item, 'move', e)}
                          style={{
                            position: 'absolute',
                            left: `${item.x * 100}%`,
                            top: `${item.y * 100}%`,
                            width: `${item.w * 100}%`,
                            height: `${item.h * 100}%`,
                            cursor: 'move',
                            outline: isSel ? '2px solid #2563eb' : '1px solid transparent',
                            boxShadow: isSel ? '0 6px 20px rgba(37, 99, 235, 0.22)' : 'none',
                            boxSizing: 'border-box'
                          }}
                        >
                          <CroppedItemImage item={item} />

                          {/* 8 manijas de redimensionamiento cuando está seleccionado */}
                          {isSel && (
                            <>
                              {[
                                { id: 'nw', left: -6, top: -6, cursor: 'nwse-resize' },
                                { id: 'ne', right: -6, top: -6, cursor: 'nesw-resize' },
                                { id: 'sw', left: -6, bottom: -6, cursor: 'nesw-resize' },
                                { id: 'se', right: -6, bottom: -6, cursor: 'nwse-resize' }
                              ].map((h) => (
                                <div
                                  key={h.id}
                                  onPointerDown={(e) => startItemPointerAction(item, h.id, e)}
                                  title="Arrastra para cambiar tamaño (mantén Shift para escala libre)"
                                  style={{
                                    position: 'absolute',
                                    width: '12px',
                                    height: '12px',
                                    borderRadius: '3px',
                                    background: '#2563eb',
                                    border: '2px solid #ffffff',
                                    boxShadow: '0 1px 4px rgba(0,0,0,0.35)',
                                    cursor: h.cursor,
                                    zIndex: 5,
                                    ...(h.left !== undefined ? { left: h.left } : {}),
                                    ...(h.right !== undefined ? { right: h.right } : {}),
                                    ...(h.top !== undefined ? { top: h.top } : {}),
                                    ...(h.bottom !== undefined ? { bottom: h.bottom } : {})
                                  }}
                                />
                              ))}

                              {/* Manijas laterales (ajuste libre ancho / alto) */}
                              <div
                                onPointerDown={(e) => startItemPointerAction(item, 'n', e)}
                                style={{ position: 'absolute', top: -5, left: '50%', transform: 'translateX(-50%)', width: '24px', height: '8px', borderRadius: '4px', background: '#ffffff', border: '1.5px solid #2563eb', cursor: 'ns-resize', zIndex: 5 }}
                              />
                              <div
                                onPointerDown={(e) => startItemPointerAction(item, 's', e)}
                                style={{ position: 'absolute', bottom: -5, left: '50%', transform: 'translateX(-50%)', width: '24px', height: '8px', borderRadius: '4px', background: '#ffffff', border: '1.5px solid #2563eb', cursor: 'ns-resize', zIndex: 5 }}
                              />
                              <div
                                onPointerDown={(e) => startItemPointerAction(item, 'w', e)}
                                style={{ position: 'absolute', left: -5, top: '50%', transform: 'translateY(-50%)', width: '8px', height: '24px', borderRadius: '4px', background: '#ffffff', border: '1.5px solid #2563eb', cursor: 'ew-resize', zIndex: 5 }}
                              />
                              <div
                                onPointerDown={(e) => startItemPointerAction(item, 'e', e)}
                                style={{ position: 'absolute', right: -5, top: '50%', transform: 'translateY(-50%)', width: '8px', height: '24px', borderRadius: '4px', background: '#ffffff', border: '1.5px solid #2563eb', cursor: 'ew-resize', zIndex: 5 }}
                              />
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sub-modal de Recorte Visual cuando el usuario hace clic en "Recortar" o doble clic en una imagen */}
      {croppingItem && (
        <ImageCropOverlay
          item={croppingItem}
          onCancel={() => setCroppingItemId(null)}
          onApply={(nextCrop, newAspect) => {
            updateActiveItem(croppingItem.id, (it) => {
              let nextW = it.w;
              let nextH = nextW * (A4_ASPECT_RATIO / Math.max(0.05, newAspect));
              if (nextH > 0.9) {
                const s = 0.9 / nextH;
                nextH *= s;
                nextW *= s;
              }
              return {
                ...it,
                cropLeft: nextCrop.left,
                cropRight: nextCrop.right,
                cropTop: nextCrop.top,
                cropBottom: nextCrop.bottom,
                w: nextW,
                h: nextH,
                x: Math.max(0, Math.min(1 - nextW, it.x)),
                y: Math.max(0, Math.min(1 - nextH, it.y))
              };
            });
            setCroppingItemId(null);
          }}
        />
      )}
      <UnsavedChangesDialog
        isOpen={showDiscardConfirm}
        documentLabel="expediente PDF"
        onContinueEditing={() => setShowDiscardConfirm(false)}
        onDiscardAndClose={() => {
          setShowDiscardConfirm(false);
          onClose();
        }}
        onSaveAndClose={handleSaveAndClose}
      />
    </div>
  );
}
