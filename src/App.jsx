import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import LoginView from './components/LoginView';
import ExecutiveDashboard from './components/ExecutiveDashboard';
import MessagesInbox from './components/MessagesInbox';
import AdminDashboard from './components/AdminDashboard';
import AdvisorDashboard from './components/AdvisorDashboard';
import UsersManagement from './components/UsersManagement';
import CompanySettings from './components/CompanySettings';
import SalesView from './components/SalesView';
import QuoteView from './components/QuoteView';
import PlansView from './components/PlansView';
import CommissionsView from './components/CommissionsView';
import RegisterLeadModal from './components/RegisterLeadModal';
import LeadActivityModal from './components/LeadActivityModal';
import LeadDetailsDrawer from './components/LeadDetailsDrawer';
import ConfirmDeleteModal from './components/ConfirmDeleteModal';
import ExcelReportModal from './components/ExcelReportModal';
import ChecklistModal from './components/ChecklistModal';
import ConvenioModal from './components/ConvenioModal';
import ExpedientePdfModal from './components/ExpedientePdfModal';
import { storage } from './services/storage';
import { supabaseService, isSupabaseConfigured } from './services/supabase';
import { JARDINES_DEL_SOL_LOTS } from './data/jardinesDelSolLots';
import { LOTEZASO_LOTS } from './data/lotezasoLots';

const CLOUD_ENABLED = isSupabaseConfigured();
const INV_JARDINES_KEY = 'ecosol_inventory_jardines_v3';
const INV_LOTEZASO_KEY = 'ecosol_inventory_lotezaso_v2';

const readCachedLots = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export default function App() {
  // En producción (Supabase activo) no iniciamos sesión automática como Admin si no hay sesión guardada
  const [currentUser, setCurrentUser] = useState(() => storage.getCurrentUser(!CLOUD_ENABLED));
  const [currentTab, setCurrentTab] = useState(() => {
    const u = storage.getCurrentUser(!CLOUD_ENABLED);
    return u?.role === 'asesor' ? 'leads' : 'dashboard';
  });
  const [users, setUsers] = useState(() => storage.getUsers());
  const [leads, setLeads] = useState(() => (CLOUD_ENABLED ? [] : storage.getLeads()));
  const [messages, setMessages] = useState(() => (CLOUD_ENABLED ? [] : storage.getMessages()));
  const [campaigns, setCampaigns] = useState(() => storage.getCampaigns());
  const [companyInfo, setCompanyInfo] = useState(() => storage.getCompanySettings());
  const [jardinesLots, setJardinesLots] = useState(() => readCachedLots(INV_JARDINES_KEY, JARDINES_DEL_SOL_LOTS));
  const [lotezasoLots, setLotezasoLots] = useState(() => readCachedLots(INV_LOTEZASO_KEY, LOTEZASO_LOTS));
  const [inventoryMeta, setInventoryMeta] = useState({});
  const [isSyncingCloud, setIsSyncingCloud] = useState(CLOUD_ENABLED);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('ecosol_sidebar_collapsed') === 'true';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleSelectTab = useCallback((tab) => {
    setCurrentTab(tab);
    setIsMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024) {
        setIsMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Modals & Drawers state
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [activityLead, setActivityLead] = useState(null);
  const [activityInitialType, setActivityInitialType] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [deleteTargetLead, setDeleteTargetLead] = useState(null);
  const [checklistLead, setChecklistLead] = useState(null);
  const [convenioLead, setConvenioLead] = useState(null);
  const [expedienteLead, setExpedienteLead] = useState(null);
  const [preselectedQuoteLot, setPreselectedQuoteLot] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimeoutRef = useRef(null);
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const handleQuoteLotFromPlan = useCallback((lot) => {
    setPreselectedQuoteLot(lot);
    setCurrentTab('quote');
    setIsMobileMenuOpen(false);
  }, []);

  const showToast = useCallback((msg, durationMs = 3500) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage('');
    }, durationMs);
  }, []);

  // Sincroniza y valida la sesión activa cuando cambia la lista de usuarios en Supabase
  const syncSessionWithUsers = useCallback((freshUsers) => {
    if (!Array.isArray(freshUsers) || freshUsers.length === 0) return;
    setCurrentUser(prev => {
      if (!prev) return null;
      const latest = freshUsers.find(u => u.id === prev.id);
      if (!latest || !latest.active) {
        storage.logout();
        showToast('Tu acceso al CRM fue revocado por la administración.');
        return null;
      }
      storage.setCurrentUser(latest);
      return latest;
    });
  }, [showToast]);

  const applyLotInventories = useCallback((inventoriesMap) => {
    if (!inventoriesMap) return;
    const meta = {};
    if (inventoriesMap['JARDINES DEL SOL']?.lots?.length > 0) {
      setJardinesLots(inventoriesMap['JARDINES DEL SOL'].lots);
      localStorage.setItem(INV_JARDINES_KEY, JSON.stringify(inventoriesMap['JARDINES DEL SOL'].lots));
      meta['JARDINES DEL SOL'] = {
        updatedAt: inventoriesMap['JARDINES DEL SOL'].updatedAt,
        updatedBy: inventoriesMap['JARDINES DEL SOL'].updatedBy
      };
    }
    if (inventoriesMap['LOTEZASO']?.lots?.length > 0) {
      setLotezasoLots(inventoriesMap['LOTEZASO'].lots);
      localStorage.setItem(INV_LOTEZASO_KEY, JSON.stringify(inventoriesMap['LOTEZASO'].lots));
      meta['LOTEZASO'] = {
        updatedAt: inventoriesMap['LOTEZASO'].updatedAt,
        updatedBy: inventoriesMap['LOTEZASO'].updatedBy
      };
    }
    if (Object.keys(meta).length > 0) {
      setInventoryMeta(prev => ({ ...prev, ...meta }));
    }
  }, []);

  // Carga inicial completa desde Supabase
  const syncWithSupabase = useCallback(async (showFeedback = false) => {
    if (!CLOUD_ENABLED) return;
    setIsSyncingCloud(true);
    try {
      await supabaseService.seedInitialDataIfEmpty();
      const [sbUsers, sbLeads, sbMessages, sbSettings, sbCampaigns, sbInventories] = await Promise.all([
        supabaseService.getUsers(),
        supabaseService.getLeads(),
        supabaseService.getMessages(),
        supabaseService.getCompanySettings(),
        supabaseService.getCampaigns(),
        supabaseService.getLotInventories()
      ]);

      if (sbUsers !== null) {
        setUsers(sbUsers);
        localStorage.setItem('ecosol_users', JSON.stringify(sbUsers));
        syncSessionWithUsers(sbUsers);
      }
      if (sbLeads !== null) {
        setLeads(sbLeads);
        localStorage.setItem('ecosol_leads', JSON.stringify(sbLeads));
      }
      if (sbMessages !== null) {
        setMessages(sbMessages);
        localStorage.setItem('ecosol_messages', JSON.stringify(sbMessages));
      }
      if (sbSettings) {
        setCompanyInfo(sbSettings);
        localStorage.setItem('ecosol_company_settings', JSON.stringify(sbSettings));
      }
      if (sbCampaigns !== null) {
        setCampaigns(sbCampaigns);
        localStorage.setItem('ecosol_campaigns', JSON.stringify(sbCampaigns));
      }
      if (sbInventories) {
        applyLotInventories(sbInventories);
      }
      if (showFeedback) {
        showToast('Datos sincronizados con Supabase');
      }
    } catch (err) {
      console.error('Error sincronizando con Supabase:', err);
      if (showFeedback) {
        showToast('No se pudo conectar con Supabase. Verifica tus variables de entorno.');
      }
    } finally {
      setIsSyncingCloud(false);
    }
  }, [showToast, syncSessionWithUsers, applyLotInventories]);

  // Sincroniza dinámicamente el ícono de pestaña (favicon) y el título con la marca de la empresa
  useEffect(() => {
    const iconHref = companyInfo?.logo || '/favicon.png';
    const titleText = companyInfo?.commercialName
      ? `${companyInfo.commercialName} - CRM`
      : 'ECOSOL Inmobiliaria - CRM';
    document.title = titleText;

    let link = document.querySelector("link[rel='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = iconHref;
  }, [companyInfo?.logo, companyInfo?.commercialName]);

  // Supabase Initial Sync & Realtime Listeners (actualizaciones incrementales para ahorro de Egress)
  useEffect(() => {
    if (!CLOUD_ENABLED) return;

    let isMounted = true;
    syncWithSupabase(false);

    const unsubscribe = supabaseService.subscribeToRealtime({
      onLeadDelta: ({ event, id, lead }) => {
        if (!isMounted) return;
        setLeads(prev => {
          let next;
          if (event === 'DELETE') {
            next = prev.filter(l => l.id !== id);
          } else if (lead) {
            const exists = prev.some(l => l.id === lead.id);
            next = exists
              ? prev.map(l => (l.id === lead.id ? lead : l))
              : [lead, ...prev];
          } else {
            return prev;
          }
          localStorage.setItem('ecosol_leads', JSON.stringify(next));
          return next;
        });

        if (event === 'DELETE') {
          setSelectedLead(prev => (prev?.id === id ? null : prev));
          setChecklistLead(prev => (prev?.id === id ? null : prev));
          setConvenioLead(prev => (prev?.id === id ? null : prev));
          setExpedienteLead(prev => (prev?.id === id ? null : prev));
        } else if (lead) {
          setSelectedLead(prev => (prev?.id === lead.id ? lead : prev));
          setChecklistLead(prev => (prev?.id === lead.id ? lead : prev));
          setConvenioLead(prev => (prev?.id === lead.id ? lead : prev));
          setExpedienteLead(prev => (prev?.id === lead.id ? lead : prev));
        }
      },
      onMessageDelta: ({ event, id, message }) => {
        if (!isMounted) return;
        let isFreshIncomingForMe = false;
        setMessages(prev => {
          let next;
          if (event === 'DELETE') {
            next = prev.filter(m => m.id !== id);
          } else if (message) {
            const exists = prev.some(m => m.id === message.id);
            if (!exists && event === 'INSERT') {
              const activeUser = currentUserRef.current;
              if (activeUser && message.advisorId === activeUser.id && !message.read) {
                isFreshIncomingForMe = true;
              }
            }
            next = exists
              ? prev.map(m => (m.id === message.id ? message : m))
              : [message, ...prev];
          } else {
            return prev;
          }
          localStorage.setItem('ecosol_messages', JSON.stringify(next));
          return next;
        });

        if (isFreshIncomingForMe && message?.text) {
          showToast(message.text, 6500);
        }
      },
      onUsers: (updatedUsers) => {
        if (!isMounted) return;
        setUsers(updatedUsers);
        localStorage.setItem('ecosol_users', JSON.stringify(updatedUsers));
        syncSessionWithUsers(updatedUsers);
      },
      onCampaigns: (updatedCampaigns) => {
        if (!isMounted) return;
        setCampaigns(updatedCampaigns);
        localStorage.setItem('ecosol_campaigns', JSON.stringify(updatedCampaigns));
      },
      onCompanySettings: (updatedSettings) => {
        if (!isMounted || !updatedSettings) return;
        setCompanyInfo(updatedSettings);
        localStorage.setItem('ecosol_company_settings', JSON.stringify(updatedSettings));
      },
      onLotInventories: (updatedInventories) => {
        if (!isMounted) return;
        applyLotInventories(updatedInventories);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [syncWithSupabase, syncSessionWithUsers, applyLotInventories]);

  const handleOpenActivityModal = (lead, type = null) => {
    setActivityLead(lead);
    setActivityInitialType(type);
  };

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('ecosol_sidebar_collapsed', String(next));
      return next;
    });
  };

  // Auth Handlers
  const handleLogin = (user) => {
    storage.setCurrentUser(user);
    setCurrentUser(user);
    setCurrentTab(user.role === 'admin' ? 'dashboard' : 'leads');
    showToast(`Bienvenido, ${user.name}`);
  };

  const handleLogout = () => {
    storage.logout();
    setCurrentUser(null);
  };

  const handleSwitchUser = (user) => {
    storage.setCurrentUser(user);
    setCurrentUser(user);
    if (user.role === 'asesor' && (currentTab === 'users' || currentTab === 'settings' || currentTab === 'commissions')) {
      setCurrentTab('leads');
    }
    showToast(`Sesión: ${user.name} (${user.role === 'admin' ? 'Admin' : 'Asesor'})`);
  };

  const handleResetData = () => {
    if (CLOUD_ENABLED) {
      syncWithSupabase(true);
      return;
    }
    if (confirm('¿Restablecer datos demo del CRM?')) {
      storage.resetAllData();
      setUsers(storage.getUsers());
      setLeads(storage.getLeads());
      setMessages(storage.getMessages());
      setCampaigns(storage.getCampaigns());
      setCurrentUser(storage.getCurrentUser());
      setCompanyInfo(storage.getCompanySettings());
      setSelectedLead(null);
      setActivityLead(null);
      setCurrentTab('dashboard');
      showToast('Datos demo restablecidos');
    }
  };

  // Lot Inventory Handler (Admin sube Excel -> actualiza memoria + Supabase Realtime)
  const handleUpdateLotInventory = async (projectKey, newLots) => {
    const isLotezaso = projectKey === 'LOTEZASO';
    const now = new Date().toISOString();

    if (isLotezaso) {
      setLotezasoLots(newLots);
      localStorage.setItem(INV_LOTEZASO_KEY, JSON.stringify(newLots));
    } else {
      setJardinesLots(newLots);
      localStorage.setItem(INV_JARDINES_KEY, JSON.stringify(newLots));
    }

    setInventoryMeta(prev => ({
      ...prev,
      [projectKey]: { updatedAt: now, updatedBy: currentUser?.name || 'Administrador' }
    }));

    if (CLOUD_ENABLED) {
      await supabaseService.saveLotInventory(projectKey, newLots, currentUser?.name || 'Administrador');
    }

    showToast(`Inventario de ${isLotezaso ? 'Lotezaso' : 'Jardines del Sol'} actualizado (${newLots.length} lotes)`);
  };

  // Admin: Bloquear / Desbloquear un lote específico (estado 'BLOQUEADO' <-> 'DISPONIBLE')
  const handleToggleLotBlocked = async (projectKey, targetLot, shouldBlock) => {
    if (currentUser?.role !== 'admin' || !targetLot) return;
    const isLotezaso = projectKey === 'LOTEZASO';
    const currentList = isLotezaso ? lotezasoLots : jardinesLots;
    const normMz = (v) => String(v || '').trim().toUpperCase().replace(/[´’`]/g, "'");
    const targetMz = normMz(targetLot.mz);
    const targetLoteNum = String(targetLot.lote).trim();
    const nextEstado = shouldBlock ? 'BLOQUEADO' : 'DISPONIBLE';

    let changed = false;
    const updatedLots = currentList.map((lot) => {
      const matches =
        (targetLot.id && lot.id === targetLot.id) ||
        (normMz(lot.mz) === targetMz && String(lot.lote).trim() === targetLoteNum);
      if (matches) {
        changed = true;
        return { ...lot, estado: nextEstado };
      }
      return lot;
    });

    if (!changed) {
      updatedLots.push({
        id: targetLot.id || `${isLotezaso ? 'lotz' : 'jds'}-${targetLot.mz}-${targetLot.lote}`,
        project: projectKey,
        etapa: targetLot.etapa || 1,
        mz: targetLot.mz,
        lote: Number(targetLot.lote) || targetLot.lote,
        metraje: Number(targetLot.metraje || targetLot.planArea) || 0,
        precio: Number(targetLot.precio) || (isLotezaso ? 14490 : 0),
        precioM2: Number(targetLot.precioM2) || 0,
        referencia: targetLot.referencia || 'ESTÁNDAR',
        estado: nextEstado
      });
    }

    const now = new Date().toISOString();
    if (isLotezaso) {
      setLotezasoLots(updatedLots);
      localStorage.setItem(INV_LOTEZASO_KEY, JSON.stringify(updatedLots));
    } else {
      setJardinesLots(updatedLots);
      localStorage.setItem(INV_JARDINES_KEY, JSON.stringify(updatedLots));
    }

    setInventoryMeta(prev => ({
      ...prev,
      [projectKey]: { updatedAt: now, updatedBy: currentUser?.name || 'Administrador' }
    }));

    if (CLOUD_ENABLED) {
      await supabaseService.saveLotInventory(projectKey, updatedLots, currentUser?.name || 'Administrador');
    }

    showToast(
      shouldBlock
        ? `Lote Mz ${targetLot.mz} - Lote ${targetLot.lote} bloqueado`
        : `Lote Mz ${targetLot.mz} - Lote ${targetLot.lote} desbloqueado (Disponible)`
    );
  };

  // Company Settings Handlers
  const handleSaveCompanyInfo = (newInfo) => {
    const updated = storage.saveCompanySettings(newInfo);
    setCompanyInfo(updated);
    showToast('Configuración de la empresa guardada');
    if (CLOUD_ENABLED) {
      supabaseService.saveCompanySettings(updated).catch(err => {
        console.error('Error guardando configuración en Supabase:', err);
        showToast('Error al sincronizar configuración con Supabase');
      });
    }
  };

  const handleResetCompanyInfo = () => {
    const defaults = storage.resetCompanySettings();
    setCompanyInfo(defaults);
    showToast('Configuración restablecida a valores por defecto');
    if (CLOUD_ENABLED) {
      supabaseService.saveCompanySettings(defaults).catch(err => {
        console.error('Error restableciendo en Supabase:', err);
        showToast('Error al sincronizar con Supabase');
      });
    }
  };

  // Campaigns Handlers (Sincronizados con Supabase)
  const handleSaveCampaign = (campaignPayload) => {
    const saved = storage.saveCampaign(campaignPayload);
    setCampaigns(storage.getCampaigns());
    showToast(`Campaña "${saved.name}" guardada`);
    if (CLOUD_ENABLED) {
      supabaseService.saveCampaign(saved).catch(err => {
        console.error('Error guardando campaña en Supabase:', err);
        showToast('Error al guardar campaña en Supabase');
      });
    }
    return saved;
  };

  const handleDeleteCampaign = (campaignId) => {
    storage.deleteCampaign(campaignId);
    setCampaigns(storage.getCampaigns());
    showToast('Campaña eliminada');
    if (CLOUD_ENABLED) {
      supabaseService.deleteCampaign(campaignId).catch(err => {
        console.error('Error eliminando campaña en Supabase:', err);
        showToast('Error al eliminar campaña en Supabase');
      });
    }
  };

  // Lead Handlers
  const handleSaveLead = (leadData, initialNote) => {
    const authorName = currentUser?.name || 'Administrador';
    const newLead = storage.saveLead({ ...leadData, initialNote }, authorName);
    setLeads(prev => [newLead, ...prev.filter(l => l.id !== newLead.id)]);
    if (!CLOUD_ENABLED) {
      setMessages(storage.getMessages());
    }
    const isOwnLead = currentUser?.role === 'asesor' && newLead.advisorId === currentUser.id;
    showToast(isOwnLead
      ? `Lead propio "${newLead.clientName}" añadido a tu cartera`
      : `Lead "${newLead.clientName}" asignado a ${newLead.advisorName}`
    );

    if (CLOUD_ENABLED) {
      supabaseService.saveLead(newLead, initialNote, authorName)
        .then(() => supabaseService.getMessages().then(msgs => msgs && setMessages(msgs)))
        .catch(err => {
          console.error('Error guardando lead en Supabase:', err);
          showToast('Error al guardar lead en Supabase');
        });
    }
  };

  const handleSaveActivity = (leadId, activityData) => {
    const stampedActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      ...activityData
    };
    const updatedLead = storage.addLeadActivity(leadId, stampedActivity);
    setLeads(prev => prev.map(l => (l.id === leadId && updatedLead ? updatedLead : l)));

    if (selectedLead && selectedLead.id === leadId && updatedLead) {
      setSelectedLead(updatedLead);
    }

    // Si se cerró una venta, marcar automáticamente el lote como VENDIDO en el inventario del Cotizador y Supabase
    if (activityData.newStatus === 'cerrado') {
      const targetProj = String(activityData.project || updatedLead?.project || '').toUpperCase();
      const targetMz = activityData.mz ?? updatedLead?.mz;
      const targetLote = activityData.lote ?? updatedLead?.lote;
      const normMzKey = (v) => String(v || '').trim().toUpperCase().replace(/[´’`]/g, "'");

      if (targetMz && targetLote !== undefined && targetLote !== null && String(targetLote).trim() !== '') {
        const qMz = normMzKey(targetMz);
        const qLote = String(targetLote).trim();
        const isLotezaso = targetProj.includes('LOTEZASO');
        const projectKey = isLotezaso ? 'LOTEZASO' : 'JARDINES DEL SOL';
        const sourceList = isLotezaso ? lotezasoLots : jardinesLots;

        let lotMatched = false;
        const nextLots = sourceList.map((lot) => {
          const sameLot =
            (activityData.lotId && lot.id === activityData.lotId) ||
            (normMzKey(lot.mz) === qMz && String(lot.lote).trim() === qLote);
          if (sameLot) {
            lotMatched = true;
            return { ...lot, estado: 'VENDIDO' };
          }
          return lot;
        });

        if (lotMatched) {
          const nowIso = new Date().toISOString();
          if (isLotezaso) {
            setLotezasoLots(nextLots);
            localStorage.setItem(INV_LOTEZASO_KEY, JSON.stringify(nextLots));
          } else {
            setJardinesLots(nextLots);
            localStorage.setItem(INV_JARDINES_KEY, JSON.stringify(nextLots));
          }
          setInventoryMeta(prev => ({
            ...prev,
            [projectKey]: { updatedAt: nowIso, updatedBy: currentUser?.name || 'Asesor' }
          }));
          if (CLOUD_ENABLED) {
            supabaseService.saveLotInventory(projectKey, nextLots, currentUser?.name || 'Asesor').catch(err => {
              console.error('Error actualizando estado VENDIDO del lote en Supabase:', err);
            });
          }
        }
      }
      showToast('Venta cerrada guardada y lote marcado como VENDIDO en el inventario');
    } else if (activityData.newStatus === 'separado') {
      showToast('Separación guardada');
    } else {
      showToast('Gestión registrada');
    }

    if (CLOUD_ENABLED) {
      supabaseService.addLeadActivity(leadId, stampedActivity).catch(err => {
        console.error('Error guardando actividad en Supabase:', err);
        showToast('Error al guardar actividad en Supabase');
      });
    }
  };

  const handleSaveChecklist = (leadId, checklistData) => {
    const updatedLead = storage.saveLeadChecklist(leadId, checklistData);
    if (updatedLead) {
      setLeads(prev => prev.map(l => (l.id === leadId ? updatedLead : l)));
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead(updatedLead);
      }
      if (checklistLead && checklistLead.id === leadId) {
        setChecklistLead(updatedLead);
      }
      if (expedienteLead && expedienteLead.id === leadId) {
        setExpedienteLead(updatedLead);
      }
    }
    showToast('Checklist guardado correctamente');
    if (CLOUD_ENABLED) {
      supabaseService.saveLeadChecklist(leadId, checklistData).catch(err => {
        console.error('Error guardando Check List en Supabase:', err);
        showToast('Error al guardar Checklist en Supabase');
      });
    }
  };

  const handleSaveConvenio = (leadId, convenioData) => {
    const existingLead = leads.find(l => l.id === leadId);
    const updatedLead = storage.saveLeadConvenio(leadId, convenioData);
    if (updatedLead) {
      setLeads(prev => prev.map(l => (l.id === leadId ? updatedLead : l)));
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead(updatedLead);
      }
      if (convenioLead && convenioLead.id === leadId) {
        setConvenioLead(updatedLead);
      }
      if (expedienteLead && expedienteLead.id === leadId) {
        setExpedienteLead(updatedLead);
      }
    }
    showToast('Convenio guardado correctamente');
    if (CLOUD_ENABLED) {
      supabaseService.saveLeadConvenio(leadId, convenioData, existingLead?.checklistData).catch(err => {
        console.error('Error guardando Convenio en Supabase:', err);
        showToast('Error al guardar Convenio en Supabase');
      });
    }
  };

  const handleSaveExpediente = async (leadId, expedienteData) => {
    const existingLead = leads.find(l => l.id === leadId);
    const updatedLead = storage.saveLeadExpediente(leadId, expedienteData);
    if (updatedLead) {
      setLeads(prev => prev.map(l => (l.id === leadId ? updatedLead : l)));
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead(updatedLead);
      }
      if (expedienteLead && expedienteLead.id === leadId) {
        setExpedienteLead(updatedLead);
      }
    }
    showToast('Expediente PDF guardado correctamente');
    if (CLOUD_ENABLED) {
      try {
        await supabaseService.saveLeadExpediente(leadId, expedienteData, existingLead?.checklistData);
      } catch (err) {
        console.error('Error guardando Expediente en Supabase:', err);
        showToast('Error al guardar Expediente en Supabase');
      }
    }
  };

  const handleUpdateLead = (leadId, updates) => {
    const updatedLead = storage.updateLead(leadId, updates, currentUser?.name);
    if (!updatedLead) return;

    setLeads(prev => prev.map(l => (l.id === leadId ? updatedLead : l)));
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(updatedLead);
    }
    if (checklistLead && checklistLead.id === leadId) {
      setChecklistLead(updatedLead);
    }
    if (convenioLead && convenioLead.id === leadId) {
      setConvenioLead(updatedLead);
    }
    if (expedienteLead && expedienteLead.id === leadId) {
      setExpedienteLead(updatedLead);
    }
    if (updates.clientName !== undefined || updates.phone !== undefined) {
      setMessages(prev => prev.map(m => (
        m.leadId === leadId
          ? {
              ...m,
              ...(updates.clientName !== undefined ? { leadName: updatedLead.clientName } : {}),
              ...(updates.phone !== undefined ? { phone: updatedLead.phone } : {})
            }
          : m
      )));
    }
    showToast('Datos del prospecto actualizados');

    if (CLOUD_ENABLED) {
      supabaseService.updateLead(leadId, updates, currentUser?.name).catch(err => {
        console.error('Error actualizando lead en Supabase:', err);
        showToast('Error al guardar cambios en Supabase');
      });
    }
  };

  const handleReassignLead = (leadId, newAdvisorId) => {
    const updatedLead = storage.updateLead(leadId, { advisorId: newAdvisorId }, currentUser?.name);
    if (!updatedLead) return;
    setLeads(prev => prev.map(l => (l.id === leadId ? updatedLead : l)));
    if (!CLOUD_ENABLED) {
      setMessages(storage.getMessages());
    }

    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(updatedLead);
    }
    showToast(`Reasignado a ${updatedLead.advisorName}`);

    if (CLOUD_ENABLED) {
      supabaseService.updateLead(leadId, { advisorId: newAdvisorId, advisorName: updatedLead.advisorName }, currentUser?.name)
        .then(() => supabaseService.getMessages().then(msgs => msgs && setMessages(msgs)))
        .catch(err => {
          console.error('Error reasignando en Supabase:', err);
          showToast('Error al reasignar lead en Supabase');
        });
    }
  };

  const handleRequestDelete = (lead) => {
    if (currentUser?.role !== 'admin' && !lead.isSelfGenerated) {
      showToast('Solo puedes eliminar prospectos de prospección propia. Los asignados por administración no se pueden borrar.');
      return;
    }
    setDeleteTargetLead(lead);
  };

  const handleConfirmDeleteLead = (leadId) => {
    const targetLead = leads.find(l => l.id === leadId);
    if (!targetLead) return;

    if (currentUser?.role !== 'admin' && !targetLead.isSelfGenerated) {
      showToast('Acción no permitida: este lead fue asignado por administración.');
      return;
    }

    storage.deleteLead(leadId);
    setLeads(prev => prev.filter(l => l.id !== leadId));
    setMessages(prev => prev.filter(m => m.leadId !== leadId));
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(null);
    }
    showToast(`Prospecto "${targetLead?.clientName || 'Lead'}" eliminado del sistema`);

    if (CLOUD_ENABLED) {
      supabaseService.deleteLead(leadId).catch(err => {
        console.error('Error eliminando lead en Supabase:', err);
        showToast('Error al eliminar lead en Supabase');
      });
    }
  };

  // Messages Handlers
  const handleMarkMessageAsRead = (messageId) => {
    storage.markMessageAsRead(messageId);
    setMessages(prev => prev.map(m => (m.id === messageId ? { ...m, read: true } : m)));

    if (CLOUD_ENABLED) {
      supabaseService.markMessageAsRead(messageId).catch(err => console.error('Error actualizando mensaje en Supabase:', err));
    }
  };

  const handleMarkAllMessagesAsRead = (advisorId = null) => {
    storage.markAllMessagesAsRead(advisorId);
    setMessages(prev => prev.map(m => (!advisorId || m.advisorId === advisorId ? { ...m, read: true } : m)));
    showToast('Todos los mensajes marcados como leídos');

    if (CLOUD_ENABLED) {
      supabaseService.markAllMessagesAsRead(advisorId).catch(err => console.error('Error actualizando mensajes en Supabase:', err));
    }
  };

  const handleDeleteMessage = (messageId) => {
    storage.deleteMessage(messageId);
    setMessages(prev => prev.filter(m => m.id !== messageId));

    if (CLOUD_ENABLED) {
      supabaseService.deleteMessage(messageId).catch(err => console.error('Error eliminando mensaje en Supabase:', err));
    }
  };

  const handleSelectLeadById = (leadId) => {
    const target = leads.find(l => l.id === leadId);
    if (target) {
      setSelectedLead(target);
    } else {
      showToast('El prospecto no fue encontrado.');
    }
  };

  // Users Handlers
  const handleSaveUser = (userData) => {
    const newUser = storage.saveUser(userData);
    setUsers(prev => [...prev, newUser]);
    showToast(`Usuario "${newUser.name}" creado`);

    if (CLOUD_ENABLED) {
      supabaseService.saveUser(newUser).catch(err => {
        console.error('Error guardando usuario en Supabase:', err);
        showToast('Error al guardar usuario en Supabase');
      });
    }
  };

  const handleUpdateUser = (userId, updates) => {
    const updated = storage.updateUser(userId, updates);
    if (!updated) return;
    setUsers(prev => prev.map(u => (u.id === userId ? updated : u)));
    if (currentUser?.id === userId) {
      setCurrentUser(updated);
    }
    if (updates.active === false) {
      showToast(`Acceso revocado para ${updated.name}`);
    } else if (updates.active === true) {
      showToast(`Acceso habilitado para ${updated.name}`);
    } else {
      showToast(`Usuario "${updated.name}" actualizado`);
    }

    if (CLOUD_ENABLED) {
      supabaseService.updateUser(userId, updates).catch(err => {
        console.error('Error actualizando usuario en Supabase:', err);
        showToast('Error al actualizar usuario en Supabase');
      });
    }
  };

  const handleDeleteUser = (userId) => {
    storage.deleteUser(userId);
    setUsers(prev => prev.filter(u => u.id !== userId));
    showToast('Usuario eliminado');

    if (CLOUD_ENABLED) {
      supabaseService.deleteUser(userId).catch(err => {
        console.error('Error eliminando usuario en Supabase:', err);
        showToast('Error al eliminar usuario en Supabase');
      });
    }
  };

  // Seguimiento de Comisiones y Contratos (Solo Administrador)
  const handleUpdateLeadCommission = useCallback((leadId, commissionData, toastText = 'Seguimiento de comisión actualizado') => {
    if (currentUserRef.current?.role !== 'admin') return;

    const targetLead = leads.find(l => l.id === leadId);
    storage.updateLeadCommission(leadId, commissionData);
    setLeads(prev => prev.map(l => (
      l.id === leadId
        ? { ...l, commissionData, updatedAt: new Date().toISOString() }
        : l
    )));
    setSelectedLead(prev => (
      prev?.id === leadId
        ? { ...prev, commissionData, updatedAt: new Date().toISOString() }
        : prev
    ));
    showToast(toastText);

    if (CLOUD_ENABLED) {
      supabaseService.saveLeadCommission(leadId, commissionData, targetLead?.checklistData).catch(err => {
        console.error('Error guardando comisión en Supabase:', err);
        showToast('Error al sincronizar comisión en Supabase');
      });
    }
  }, [leads, showToast]);

  // Sincronizar en vivo cualquier venta cerrada en el CRM como VENDIDO en los catálogos del Cotizador y Planos
  const { effectiveJardinesLots, effectiveLotezasoLots } = useMemo(() => {
    const normMzKey = (v) => String(v || '').trim().toUpperCase().replace(/[´’`]/g, "'");
    const soldJardines = new Set();
    const soldLotezaso = new Set();

    leads.forEach((l) => {
      if (l.status !== 'cerrado' || !l.mz || l.lote === undefined || l.lote === null || l.lote === '') return;
      const key = `${normMzKey(l.mz)}|${String(l.lote).trim()}`;
      const proj = String(l.project || l.interest || '').toUpperCase();
      if (proj.includes('LOTEZASO')) soldLotezaso.add(key);
      else soldJardines.add(key);
    });

    const applySold = (list, soldSet) => {
      if (soldSet.size === 0) return list;
      let changed = false;
      const mapped = list.map((lot) => {
        const key = `${normMzKey(lot.mz)}|${String(lot.lote).trim()}`;
        if (soldSet.has(key) && String(lot.estado).toUpperCase() !== 'VENDIDO') {
          changed = true;
          return { ...lot, estado: 'VENDIDO' };
        }
        return lot;
      });
      return changed ? mapped : list;
    };

    return {
      effectiveJardinesLots: applySold(jardinesLots, soldJardines),
      effectiveLotezasoLots: applySold(lotezasoLots, soldLotezaso)
    };
  }, [jardinesLots, lotezasoLots, leads]);

  // If not logged in, render Login View
  if (!currentUser) {
    return (
      <LoginView
        users={users}
        onLoginSuccess={handleLogin}
        companyInfo={companyInfo}
        isCloudConnected={CLOUD_ENABLED}
      />
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const activeAdvisors = users.filter(u => u.role === 'asesor' && u.active);
  const relevantLeadsCount = isAdmin
    ? leads.length
    : leads.filter(l => l.advisorId === currentUser.id).length;

  const userMessages = isAdmin
    ? messages.filter(m => m.advisorId === currentUser.id || /El asesor .+ (agregó|registró)/i.test(m.text || ''))
    : messages.filter(m => m.advisorId === currentUser.id);
  const unreadMessagesCount = userMessages.filter(m => !m.read).length;

  return (
    <div className="crm-layout">
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '28px',
          zIndex: 99999,
          background: 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(8px)',
          color: '#ffffff',
          padding: '12px 22px',
          borderRadius: '18px',
          boxShadow: 'var(--shadow-modal)',
          fontSize: '0.86rem',
          fontWeight: 700,
          animation: 'fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Left CRM Sidebar (Collapsible to icon-only on desktop, slide-over drawer on mobile/tablet) */}
      <Sidebar
        currentUser={currentUser}
        currentTab={currentTab}
        setCurrentTab={handleSelectTab}
        leads={leads}
        users={users}
        messages={messages}
        companyInfo={companyInfo}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onLogout={handleLogout}
        onSwitchUser={handleSwitchUser}
        onResetData={handleResetData}
        isCloudConnected={CLOUD_ENABLED}
      />

      {/* Main CRM Area */}
      <div className={`crm-main ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Top Header */}
        <TopHeader
          currentTab={currentTab}
          setCurrentTab={handleSelectTab}
          currentUser={currentUser}
          onToggleMobileMenu={() => setIsMobileMenuOpen(prev => !prev)}
          onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
          onOpenExportModal={() => setIsExportModalOpen(true)}
          leadsCount={relevantLeadsCount}
          unreadMessagesCount={unreadMessagesCount}
        />

        {/* Content View */}
        <main className="crm-content">
          {isSyncingCloud && leads.length === 0 && (
            <div style={{
              marginBottom: '16px',
              padding: '10px 16px',
              borderRadius: '12px',
              background: '#f8fafc',
              border: '1px solid var(--border-color)',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--slate-600)'
            }}>
              Sincronizando datos en tiempo real con Supabase...
            </div>
          )}

          {/* 1. Dashboard en Resumen General */}
          {currentTab === 'dashboard' && (
            <ExecutiveDashboard
              leads={leads}
              users={users}
              onSelectLead={(lead) => setSelectedLead(lead)}
              onRequestDelete={handleRequestDelete}
              currentUser={currentUser}
            />
          )}

          {/* 2. Bandeja de Mensajes de Asignación */}
          {currentTab === 'messages' && (
            <MessagesInbox
              messages={messages}
              users={users}
              leads={leads}
              onMarkAsRead={handleMarkMessageAsRead}
              onMarkAllAsRead={handleMarkAllMessagesAsRead}
              onDeleteMessage={handleDeleteMessage}
              onSelectLeadById={handleSelectLeadById}
              currentUser={currentUser}
            />
          )}

          {/* 3. Bandeja de Leads o Pipeline Kanban (Admin vs Asesor) */}
          {(currentTab === 'leads' || currentTab === 'kanban') && (
            isAdmin ? (
              <AdminDashboard
                currentTab={currentTab}
                leads={leads}
                users={users}
                currentUser={currentUser}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
                onSelectLead={(lead) => setSelectedLead(lead)}
                onOpenActivityModal={(lead, type) => handleOpenActivityModal(lead, type)}
                onReassignLead={handleReassignLead}
                onRequestDelete={handleRequestDelete}
              />
            ) : (
              <AdvisorDashboard
                currentTab={currentTab}
                currentUser={currentUser}
                leads={leads}
                onSelectLead={(lead) => setSelectedLead(lead)}
                onOpenActivityModal={(lead, type) => handleOpenActivityModal(lead, type)}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
                onRequestDelete={handleRequestDelete}
              />
            )
          )}

          {/* 4. Módulo de Ventas y Separaciones (Mis Ventas) */}
          {currentTab === 'sales' && (
            <SalesView
              leads={leads}
              users={users}
              currentUser={currentUser}
              onSelectLead={(lead) => setSelectedLead(lead)}
              onOpenActivityModal={(lead, type) => handleOpenActivityModal(lead, type)}
              onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
              onOpenChecklistModal={(lead) => setChecklistLead(lead)}
              onOpenConvenioModal={(lead) => setConvenioLead(lead)}
              onOpenExpedienteModal={(lead) => setExpedienteLead(lead)}
            />
          )}

          {/* 5. Cotizador de Lotes Inmobiliarios */}
          {currentTab === 'quote' && (
            <QuoteView
              currentUser={currentUser}
              jardinesLots={effectiveJardinesLots}
              lotezasoLots={effectiveLotezasoLots}
              inventoryMeta={inventoryMeta}
              onUpdateLotInventory={handleUpdateLotInventory}
              onToggleLotBlocked={isAdmin ? handleToggleLotBlocked : undefined}
              preselectedLot={preselectedQuoteLot}
              onClearPreselectedLot={() => setPreselectedQuoteLot(null)}
            />
          )}

          {/* 5b. Planos Interactivos (ECOSOL / Lotezaso) */}
          {currentTab === 'plans' && (
            <PlansView
              jardinesLots={effectiveJardinesLots}
              lotezasoLots={effectiveLotezasoLots}
              leads={leads}
              currentUser={currentUser}
              onQuoteLot={handleQuoteLotFromPlan}
              onSelectLead={(lead) => setSelectedLead(lead)}
              onToggleLotBlocked={isAdmin ? handleToggleLotBlocked : undefined}
            />
          )}

          {/* 5c. Comisiones (Solo Administrador) */}
          {currentTab === 'commissions' && isAdmin && (
            <CommissionsView
              leads={leads}
              users={users}
              currentUser={currentUser}
              onUpdateLeadCommission={handleUpdateLeadCommission}
            />
          )}

          {/* 6. Gestión de Usuarios */}
          {currentTab === 'users' && isAdmin && (
            <UsersManagement
              users={users}
              leads={leads}
              onSaveUser={handleSaveUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {/* 7. Configuración de la Empresa */}
          {currentTab === 'settings' && isAdmin && (
            <CompanySettings
              companyInfo={companyInfo}
              onSaveCompanyInfo={handleSaveCompanyInfo}
              onResetCompanyInfo={handleResetCompanyInfo}
              campaigns={campaigns}
              onSaveCampaign={handleSaveCampaign}
              onDeleteCampaign={handleDeleteCampaign}
            />
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <RegisterLeadModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSave={handleSaveLead}
        advisors={activeAdvisors}
        leads={leads}
        currentUser={currentUser}
        campaigns={campaigns}
        onSaveCampaign={handleSaveCampaign}
        onDeleteCampaign={handleDeleteCampaign}
      />

      <LeadActivityModal
        isOpen={!!activityLead}
        lead={activityLead}
        initialType={activityInitialType}
        onClose={() => {
          setActivityLead(null);
          setActivityInitialType(null);
        }}
        onSaveActivity={handleSaveActivity}
        currentUser={currentUser}
        jardinesLots={effectiveJardinesLots}
        lotezasoLots={effectiveLotezasoLots}
      />

      <LeadDetailsDrawer
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onOpenActivityModal={(lead, type) => {
          setSelectedLead(null);
          handleOpenActivityModal(lead, type);
        }}
        advisors={activeAdvisors}
        campaigns={campaigns}
        onReassign={handleReassignLead}
        onUpdateLead={handleUpdateLead}
        onRequestDelete={handleRequestDelete}
        currentUser={currentUser}
        onOpenChecklistModal={(lead) => setChecklistLead(lead)}
        onOpenConvenioModal={(lead) => setConvenioLead(lead)}
        onOpenExpedienteModal={(lead) => setExpedienteLead(lead)}
      />

      {/* Official Checklist Modal (PDF Generation - solo proyecto único) */}
      {checklistLead && (
        <ChecklistModal
          isOpen={true}
          lead={checklistLead}
          onClose={() => setChecklistLead(null)}
          currentUser={currentUser}
          onSaveChecklist={handleSaveChecklist}
          jardinesLots={effectiveJardinesLots}
          lotezasoLots={effectiveLotezasoLots}
        />
      )}

      {/* Convenio Privado de Reservación Modal (PDF Generation - solo proyecto único) */}
      {convenioLead && (
        <ConvenioModal
          isOpen={true}
          lead={convenioLead}
          onClose={() => setConvenioLead(null)}
          onSaveConvenio={handleSaveConvenio}
          jardinesLots={effectiveJardinesLots}
          lotezasoLots={effectiveLotezasoLots}
        />
      )}

      {/* Editor PDF Completo (Hoja 1 Convenio + Hoja 2 Check List + Páginas A4 editables) */}
      {expedienteLead && (
        <ExpedientePdfModal
          isOpen={true}
          lead={expedienteLead}
          onClose={() => setExpedienteLead(null)}
          onSaveExpediente={handleSaveExpediente}
          currentUser={currentUser}
          jardinesLots={effectiveJardinesLots}
          lotezasoLots={effectiveLotezasoLots}
        />
      )}

      {/* Confirmation Modal to Delete Lead */}
      <ConfirmDeleteModal
        isOpen={!!deleteTargetLead}
        lead={deleteTargetLead}
        onClose={() => setDeleteTargetLead(null)}
        onConfirm={handleConfirmDeleteLead}
      />

      {/* Excel Report Generator Modal */}
      <ExcelReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        leads={leads}
        users={users}
        currentUser={currentUser}
      />
    </div>
  );
}
