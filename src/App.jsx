import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import LoginView from './components/LoginView';
import ExecutiveDashboard from './components/ExecutiveDashboard';
import MessagesInbox from './components/MessagesInbox';
import AdminDashboard from './components/AdminDashboard';
import AdvisorDashboard from './components/AdvisorDashboard';
import UsersManagement from './components/UsersManagement';
import CompanySettings from './components/CompanySettings';
import RegisterLeadModal from './components/RegisterLeadModal';
import LeadActivityModal from './components/LeadActivityModal';
import LeadDetailsDrawer from './components/LeadDetailsDrawer';
import ConfirmDeleteModal from './components/ConfirmDeleteModal';
import { storage } from './services/storage';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => storage.getCurrentUser());
  const [currentTab, setCurrentTab] = useState('dashboard'); // 'dashboard' | 'messages' | 'leads' | 'kanban' | 'users' | 'settings'
  const [users, setUsers] = useState(() => storage.getUsers());
  const [leads, setLeads] = useState(() => storage.getLeads());
  const [messages, setMessages] = useState(() => storage.getMessages());
  const [companyInfo, setCompanyInfo] = useState(() => storage.getCompanySettings());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('ecosol_sidebar_collapsed') === 'true';
  });

  // Modals & Drawers state
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [activityLead, setActivityLead] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [deleteTargetLead, setDeleteTargetLead] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('ecosol_sidebar_collapsed', String(next));
      return next;
    });
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 3000);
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
    if (user.role === 'asesor' && (currentTab === 'users' || currentTab === 'settings')) {
      setCurrentTab('leads');
    }
    showToast(`Sesión: ${user.name} (${user.role === 'admin' ? 'Admin' : 'Asesor'})`);
  };

  const handleResetData = () => {
    if (confirm('¿Restablecer datos demo del CRM?')) {
      storage.resetAllData();
      setUsers(storage.getUsers());
      setLeads(storage.getLeads());
      setMessages(storage.getMessages());
      setCurrentUser(storage.getCurrentUser());
      setCompanyInfo(storage.getCompanySettings());
      setSelectedLead(null);
      setActivityLead(null);
      setCurrentTab('dashboard');
      showToast('Datos demo restablecidos');
    }
  };

  const handleSaveCompanyInfo = (newInfo) => {
    const updated = storage.saveCompanySettings(newInfo);
    setCompanyInfo(updated);
    showToast('Configuración de la empresa guardada');
  };

  const handleResetCompanyInfo = () => {
    const defaults = storage.resetCompanySettings();
    setCompanyInfo(defaults);
    showToast('Configuración restablecida a valores por defecto');
  };

  // Lead Handlers
  const handleSaveLead = (leadData, initialNote) => {
    const authorName = currentUser?.name || 'Administrador';
    const newLead = storage.saveLead({ ...leadData, initialNote }, authorName);
    setLeads(storage.getLeads());
    setMessages(storage.getMessages());
    const isOwnLead = currentUser?.role === 'asesor' && newLead.advisorId === currentUser.id;
    showToast(isOwnLead 
      ? `Lead propio "${newLead.clientName}" añadido a tu cartera`
      : `Lead "${newLead.clientName}" asignado a ${newLead.advisorName}`
    );
  };

  const handleSaveActivity = (leadId, activityData) => {
    const updatedLead = storage.addLeadActivity(leadId, activityData);
    setLeads(storage.getLeads());
    
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(updatedLead);
    }

    if (activityData.newStatus === 'cerrado') {
      showToast(`Venta cerrada guardada`);
    } else if (activityData.newStatus === 'separado') {
      showToast(`Separación guardada`);
    } else {
      showToast(`Gestión registrada`);
    }
  };

  const handleReassignLead = (leadId, newAdvisorId) => {
    const updatedLead = storage.updateLead(leadId, { advisorId: newAdvisorId }, currentUser?.name);
    setLeads(storage.getLeads());
    setMessages(storage.getMessages());
    
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(updatedLead);
    }
    showToast(`Reasignado a ${updatedLead.advisorName}`);
  };

  const handleRequestDelete = (lead) => {
    setDeleteTargetLead(lead);
  };

  const handleConfirmDeleteLead = (leadId) => {
    const targetLead = leads.find(l => l.id === leadId);
    storage.deleteLead(leadId);
    setLeads(storage.getLeads());
    setMessages(storage.getMessages());
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(null);
    }
    showToast(`Prospecto "${targetLead?.clientName || 'Lead'}" eliminado del sistema`);
  };

  // Messages Handlers
  const handleMarkMessageAsRead = (messageId) => {
    const updated = storage.markMessageAsRead(messageId);
    setMessages(updated);
  };

  const handleMarkAllMessagesAsRead = (advisorId = null) => {
    const updated = storage.markAllMessagesAsRead(advisorId);
    setMessages(updated);
    showToast('Todos los mensajes marcados como leídos');
  };

  const handleDeleteMessage = (messageId) => {
    const updated = storage.deleteMessage(messageId);
    setMessages(updated);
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
    setUsers(storage.getUsers());
    showToast(`Usuario "${newUser.name}" creado`);
  };

  const handleUpdateUser = (userId, updates) => {
    const updated = storage.updateUser(userId, updates);
    setUsers(storage.getUsers());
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
  };

  const handleDeleteUser = (userId) => {
    storage.deleteUser(userId);
    setUsers(storage.getUsers());
    showToast(`Usuario eliminado`);
  };

  // If not logged in, render Login View
  if (!currentUser) {
    return (
      <LoginView
        users={users}
        onLoginSuccess={handleLogin}
        companyInfo={companyInfo}
      />
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const activeAdvisors = users.filter(u => u.role === 'asesor' && u.active);
  const relevantLeadsCount = isAdmin
    ? leads.length
    : leads.filter(l => l.advisorId === currentUser.id).length;

  const userMessages = isAdmin ? messages : messages.filter(m => m.advisorId === currentUser.id);
  const unreadMessagesCount = userMessages.filter(m => !m.read).length;

  return (
    <div className="crm-layout">
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '24px',
          zIndex: 9999,
          background: 'var(--slate-900)',
          color: '#ffffff',
          padding: '10px 18px',
          borderRadius: '8px',
          boxShadow: 'var(--shadow-modal)',
          fontSize: '0.84rem',
          fontWeight: 600,
          animation: 'fadeIn 0.15s ease-out'
        }}>
          {toastMessage}
        </div>
      )}

      {/* Left CRM Sidebar (Collapsible to icon-only) */}
      <Sidebar
        currentUser={currentUser}
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        leads={leads}
        users={users}
        messages={messages}
        companyInfo={companyInfo}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        onLogout={handleLogout}
        onSwitchUser={handleSwitchUser}
        onResetData={handleResetData}
      />

      {/* Main CRM Area */}
      <div className={`crm-main ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Top Header */}
        <TopHeader
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          currentUser={currentUser}
          onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
          leadsCount={relevantLeadsCount}
          unreadMessagesCount={unreadMessagesCount}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
        />

        {/* Content View */}
        <main className="crm-content">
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
                onOpenActivityModal={(lead) => setActivityLead(lead)}
                onReassignLead={handleReassignLead}
                onRequestDelete={handleRequestDelete}
              />
            ) : (
              <AdvisorDashboard
                currentTab={currentTab}
                currentUser={currentUser}
                leads={leads}
                onSelectLead={(lead) => setSelectedLead(lead)}
                onOpenActivityModal={(lead) => setActivityLead(lead)}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
                onRequestDelete={handleRequestDelete}
              />
            )
          )}

          {/* 4. Gestión de Usuarios */}
          {currentTab === 'users' && isAdmin && (
            <UsersManagement
              users={users}
              leads={leads}
              onSaveUser={handleSaveUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {/* 5. Configuración de la Empresa */}
          {currentTab === 'settings' && isAdmin && (
            <CompanySettings
              companyInfo={companyInfo}
              onSaveCompanyInfo={handleSaveCompanyInfo}
              onResetCompanyInfo={handleResetCompanyInfo}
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
      />

      <LeadActivityModal
        isOpen={!!activityLead}
        lead={activityLead}
        onClose={() => setActivityLead(null)}
        onSaveActivity={handleSaveActivity}
        currentUser={currentUser}
      />

      <LeadDetailsDrawer
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onOpenActivityModal={(lead) => {
          setSelectedLead(null);
          setActivityLead(lead);
        }}
        advisors={activeAdvisors}
        onReassign={handleReassignLead}
        onRequestDelete={handleRequestDelete}
        currentUser={currentUser}
      />

      {/* Confirmation Modal to Delete Lead */}
      <ConfirmDeleteModal
        isOpen={!!deleteTargetLead}
        lead={deleteTargetLead}
        onClose={() => setDeleteTargetLead(null)}
        onConfirm={handleConfirmDeleteLead}
      />
    </div>
  );
}
