import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Users,
  UserPlus,
  Phone,
  Mail,
  Edit2,
  Trash2,
  Search,
  Check,
  X,
  Camera,
  Upload,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  UserX,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  KeyRound
} from 'lucide-react';
import { supabaseService, isSupabaseConfigured } from '../services/supabase';
import { hashPassword } from '../services/auth';
import { matchesContactSearch } from '../services/storage';

export default function UsersManagement({
  users,
  leads,
  onSaveUser,
  onUpdateUser,
  onDeleteUser
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [accessConfirmUser, setAccessConfirmUser] = useState(null);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'asesor',
    active: true,
    photo: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const presetPhotos = [
    { label: 'Hombre 1', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80' },
    { label: 'Mujer 1', url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80' },
    { label: 'Hombre 2', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80' },
    { label: 'Mujer 2', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80' }
  ];

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (accessConfirmUser) setAccessConfirmUser(null);
        else if (isModalOpen) setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, accessConfirmUser]);

  const openNewModal = () => {
    setEditingUser(null);
    setShowPassword(false);
    setFormError('');
    setFormData({
      name: '',
      email: '',
      phone: '+51 ',
      role: 'asesor',
      active: true,
      photo: '',
      password: '',
      confirmPassword: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setShowPassword(false);
    setFormError('');
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || '+51 ',
      role: user.role,
      active: user.active,
      photo: user.photo || '',
      password: '',
      confirmPassword: ''
    });
    setIsModalOpen(true);
  };

  const compressAvatarFile = (file, maxSize = 256) =>
    new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || maxSize) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || maxSize) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objUrl);
              const compressedFile = blob
                ? new File([blob], 'avatar.jpg', { type: 'image/jpeg' })
                : file;
              resolve({ dataUrl, compressedFile });
            },
            'image/jpeg',
            0.82
          );
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          reject(err);
        }
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(objUrl);
        reject(err);
      };
      img.src = objUrl;
    });

  const handlePhotoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('La foto seleccionada supera los 5MB. Por favor selecciona una imagen más ligera.');
      return;
    }

    try {
      const { dataUrl, compressedFile } = await compressAvatarFile(file, 256);
      setFormData(prev => ({
        ...prev,
        photo: dataUrl
      }));

      if (isSupabaseConfigured()) {
        try {
          const publicUrl = await supabaseService.uploadFile(compressedFile, 'avatars');
          if (publicUrl) {
            setFormData(prev => ({ ...prev, photo: publicUrl }));
          }
        } catch (err) {
          console.warn('Subida de foto a Supabase Storage diferida, usando avatar comprimido:', err);
        }
      }
    } catch (err) {
      console.error('Error procesando foto de perfil:', err);
    }
  };

  const handleRemovePhoto = () => {
    setFormData(prev => ({ ...prev, photo: '' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const cleanName = formData.name.trim();
    const cleanEmail = formData.email.trim().toLowerCase();

    if (!cleanName || !cleanEmail) {
      setFormError('Por favor completa el nombre y correo electrónico.');
      return;
    }

    // Validar correo duplicado
    const duplicate = users.find(
      u => u.email?.trim().toLowerCase() === cleanEmail && (!editingUser || u.id !== editingUser.id)
    );
    if (duplicate) {
      setFormError('Ya existe un usuario registrado con ese correo electrónico.');
      return;
    }

    const rawPassword = formData.password || '';
    const rawConfirm = formData.confirmPassword || '';

    // Al crear usuario, la contraseña es obligatoria (sin mínimo, máximo 10 caracteres)
    if (!editingUser) {
      if (rawPassword.length === 0) {
        setFormError('Por favor ingresa una contraseña.');
        return;
      }
      if (rawPassword.length > 10) {
        setFormError('La contraseña puede tener como máximo 10 caracteres.');
        return;
      }
      if (rawPassword !== rawConfirm) {
        setFormError('Las contraseñas no coinciden.');
        return;
      }
    } else if (rawPassword.length > 0 || rawConfirm.length > 0) {
      // Al editar, solo validar si escribió una nueva contraseña
      if (rawPassword.length === 0) {
        setFormError('Por favor ingresa la nueva contraseña.');
        return;
      }
      if (rawPassword.length > 10) {
        setFormError('La nueva contraseña puede tener como máximo 10 caracteres.');
        return;
      }
      if (rawPassword !== rawConfirm) {
        setFormError('Las contraseñas no coinciden.');
        return;
      }
    }

    const payload = {
      name: cleanName,
      email: cleanEmail,
      phone: formData.phone.trim(),
      role: formData.role,
      active: formData.active,
      photo: formData.photo
    };

    if (rawPassword.length > 0) {
      payload.passwordHash = await hashPassword(rawPassword);
    }

    if (editingUser) {
      onUpdateUser(editingUser.id, payload);
    } else {
      onSaveUser(payload);
    }
    setIsModalOpen(false);
  };

  const handleToggleAccess = (user) => {
    if (user.id === 'usr-1' && user.active) {
      alert('No se puede revocar el acceso a la cuenta principal de Administrador.');
      return;
    }

    if (user.active) {
      setAccessConfirmUser(user);
    } else {
      onUpdateUser(user.id, { active: true });
    }
  };

  const confirmRevokeAccess = () => {
    if (accessConfirmUser) {
      onUpdateUser(accessConfirmUser.id, { active: false });
      setAccessConfirmUser(null);
    }
  };

  const getUserStats = (userId) => {
    const userLeads = leads.filter(l => l.advisorId === userId);
    const total = userLeads.length;
    const cerrados = userLeads.filter(l => l.status === 'cerrado').length;
    const separados = userLeads.filter(l => l.status === 'separado').length;
    const enGestion = userLeads.filter(l => l.status === 'en_gestion').length;
    const totalFacturado = userLeads
      .filter(l => l.status === 'cerrado')
      .reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);
    const conversionRate = total > 0 ? Math.round((cerrados / total) * 100) : 0;

    return { total, cerrados, separados, enGestion, totalFacturado, conversionRate };
  };

  // Global metrics for header cards
  const totalUsersCount = users.length;
  const activeAdvisorsCount = users.filter(u => u.role === 'asesor' && u.active).length;
  const revokedAccessCount = users.filter(u => !u.active).length;
  const totalClosedLots = leads.filter(l => l.status === 'cerrado').length;
  const totalBilled = leads
    .filter(l => l.status === 'cerrado')
    .reduce((sum, l) => sum + (Number(l.estimatedAmount) || 0), 0);

  const filteredUsers = users.filter(u => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      matchesContactSearch(u.phone, searchTerm);
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* 1. Header KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
        gap: '18px'
      }}>
        {/* Card 1: Total Equipo */}
        <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="squircle squircle-md squircle-teal">
            <Users size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Equipo
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
              {totalUsersCount}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '2px' }}>
              Admin y Asesores de Ventas
            </div>
          </div>
        </div>

        {/* Card 2: Asesores Activos */}
        <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="squircle squircle-md squircle-emerald">
            <UserCheck size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Asesores Activos
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#047857', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
              {activeAdvisorsCount}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '2px' }}>
              Habilitados para recibir prospectos
            </div>
          </div>
        </div>

        {/* Card 3: Accesos Revocados */}
        <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className={`squircle squircle-md ${revokedAccessCount > 0 ? 'squircle-rose' : 'squircle-slate'}`}>
            <ShieldOff size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Accesos Revocados
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: revokedAccessCount > 0 ? '#e11d48' : 'var(--text-main)', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
              {revokedAccessCount}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '2px' }}>
              {revokedAccessCount > 0 ? 'Sin ingreso al sistema' : 'Todos con acceso activo'}
            </div>
          </div>
        </div>

        {/* Card 4: Total Lotes Cerrados */}
        <div className="clean-card clean-card-kpi" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="squircle squircle-md squircle-amber">
            <TrendingUp size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ventas Totales
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
              {totalClosedLots} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>lotes</span>
            </div>
            <div style={{ fontSize: '0.74rem', color: '#047857', fontWeight: 700, marginTop: '2px' }}>
              S/. {totalBilled.toLocaleString()} facturados
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Content Card with Table and Toolbar */}
      <div className="clean-card" style={{ overflow: 'hidden' }}>

        {/* Card Header & Controls Toolbar */}
        <div style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          background: '#ffffff'
        }}>
          <div>
            <h3 style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Directorio de Usuarios y Asesores
            </h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: '1px 0 0 0' }}>
              Administra fotos de perfil, credenciales, roles y permisos de acceso al CRM
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Search */}
            <div style={{ position: 'relative', width: '230px' }}>
              <input
                type="text"
                placeholder="Buscar por nombre, correo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '30px', fontSize: '0.78rem', height: '33px' }}
              />
              <Search size={13} color="var(--slate-400)" style={{ position: 'absolute', left: '10px', top: '10px' }} />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '8px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--slate-400)'
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="form-select"
              style={{ width: 'auto', fontSize: '0.78rem', height: '33px', padding: '0 10px' }}
            >
              <option value="all">Todos los Roles</option>
              <option value="asesor">Solo Asesores</option>
              <option value="admin">Solo Administradores</option>
            </select>

            {/* New User Button */}
            <button
              onClick={openNewModal}
              className="btn btn-primary"
              style={{ height: '33px', padding: '0 12px', fontSize: '0.78rem', gap: '6px', background: '#047857', borderColor: '#047857' }}
            >
              <UserPlus size={14} />
              <span>Nuevo Usuario</span>
            </button>
          </div>
        </div>

        {/* Table View */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border-color)', color: 'var(--slate-500)', fontSize: '0.67rem', textTransform: 'uppercase', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                <th style={{ padding: '8px 12px' }}>Foto y Asesor</th>
                <th style={{ padding: '8px 10px', textAlign: 'center' }}>Rol</th>
                <th style={{ padding: '8px 10px' }}>WhatsApp</th>
                <th style={{ padding: '8px 10px', textAlign: 'center' }}>Acceso al CRM</th>
                <th style={{ padding: '8px 10px' }}>Cartera</th>
                <th style={{ padding: '8px 10px' }}>Ventas</th>
                <th style={{ padding: '8px 10px' }}>Facturación</th>
                <th style={{ padding: '8px 12px', textAlign: 'right' }}>Gestión de Acceso y Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '32px 20px', textAlign: 'center', color: 'var(--slate-400)', fontSize: '0.8rem' }}>
                    No se encontraron usuarios que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const stats = getUserStats(user.id);
                  const isAdvisor = user.role === 'asesor';

                  return (
                    <tr
                      key={user.id}
                      style={{
                        borderBottom: '1px solid var(--border-light)',
                        transition: 'background 0.1s ease',
                        background: user.active ? '#ffffff' : '#f8fafc'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--slate-50)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = user.active ? '#ffffff' : '#f8fafc'}
                    >
                      {/* User Name & Avatar Photo */}
                      <td style={{ padding: '6px 12px', maxWidth: '220px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                          <div style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            background: user.avatarColor || '#0f766e',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.76rem',
                            overflow: 'hidden',
                            flexShrink: 0,
                            border: '1px solid var(--border-color)'
                          }}>
                            {user.photo ? (
                              <img
                                src={user.photo}
                                alt={user.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              user.name.charAt(0)
                            )}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.78rem', lineHeight: 1.2, display: 'flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={user.name}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</span>
                              {!user.active && (
                                <span style={{ fontSize: '0.64rem', color: '#b91c1c', fontWeight: 700, flexShrink: 0 }}>
                                  (Sin acceso)
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.66rem', color: 'var(--slate-400)', lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '1px' }}>
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            background: user.role === 'admin' ? '#0f172a' : '#0f766e',
                            color: '#ffffff',
                            padding: '2px 9px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            whiteSpace: 'nowrap',
                            lineHeight: 1.25
                          }}
                        >
                          {user.role === 'admin' ? 'Administrador' : 'Asesor de Ventas'}
                        </span>
                      </td>

                      {/* Contact */}
                      <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--slate-700)', fontFamily: 'monospace' }}>
                          {user.phone || 'Sin teléfono'}
                        </div>
                      </td>

                      {/* Access Status Indicator (Solid Corporate Colors) */}
                      <td style={{ padding: '6px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {user.active ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.67rem',
                            color: '#ffffff',
                            fontWeight: 800,
                            background: '#047857',
                            padding: '2px 9px',
                            borderRadius: '9999px',
                            whiteSpace: 'nowrap',
                            lineHeight: 1.25
                          }}>
                            <CheckCircle2 size={11} strokeWidth={2.5} />
                            <span>Habilitado</span>
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.67rem',
                            color: '#ffffff',
                            fontWeight: 800,
                            background: '#b91c1c',
                            padding: '2px 9px',
                            borderRadius: '9999px',
                            whiteSpace: 'nowrap',
                            lineHeight: 1.25
                          }}>
                            <ShieldOff size={11} strokeWidth={2.5} />
                            <span>Acceso Revocado</span>
                          </span>
                        )}
                      </td>

                      {/* Leads Count */}
                      <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                        {isAdvisor ? (
                          <div>
                            <span style={{ fontWeight: 700, color: 'var(--slate-800)', fontSize: '0.76rem' }}>{stats.total}</span>
                            <span style={{ fontSize: '0.67rem', color: 'var(--slate-400)', marginLeft: '4px' }}>
                              ({stats.enGestion} activos)
                            </span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--slate-400)' }}>Gestor general</span>
                        )}
                      </td>

                      {/* Closed Sales */}
                      <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                        {isAdvisor ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.76rem', color: stats.cerrados > 0 ? '#047857' : 'var(--slate-600)' }}>
                              {stats.cerrados} lotes
                            </span>
                            {stats.separados > 0 && (
                              <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#ffffff', background: '#7e22ce', padding: '1px 6px', borderRadius: '9999px' }}>
                                +{stats.separados} sep.
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--slate-400)' }}>-</span>
                        )}
                      </td>

                      {/* Total Billed */}
                      <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                        {isAdvisor ? (
                          <span style={{ fontWeight: 700, fontSize: '0.76rem', color: stats.totalFacturado > 0 ? '#047857' : 'var(--slate-400)' }}>
                            S/. {stats.totalFacturado.toLocaleString()}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--slate-400)' }}>-</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '6px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>

                          {/* Toggle Access Button (Advisors only - Solid Colors) */}
                          {user.id !== 'usr-1' && (
                            <button
                              onClick={() => handleToggleAccess(user)}
                              className="btn btn-sm"
                              title={user.active ? 'Suspender credenciales de ingreso' : 'Restaurar acceso al CRM'}
                              style={{
                                height: '27px',
                                padding: '0 9px',
                                borderRadius: '8px',
                                fontSize: '0.71rem',
                                fontWeight: 700,
                                color: '#ffffff',
                                border: 'none',
                                background: user.active ? '#b91c1c' : '#047857',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer'
                              }}
                            >
                              {user.active ? (
                                <>
                                  <Lock size={11} />
                                  <span>Quitar Acceso</span>
                                </>
                              ) : (
                                <>
                                  <Unlock size={11} />
                                  <span>Restaurar Acceso</span>
                                </>
                              )}
                            </button>
                          )}

                          {/* Edit Button */}
                          <button
                            onClick={() => openEditModal(user)}
                            className="btn btn-secondary btn-sm"
                            title="Editar datos y foto de usuario"
                            style={{
                              width: '27px',
                              height: '27px',
                              padding: 0,
                              borderRadius: '8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Edit2 size={13} />
                          </button>

                          {/* Delete Button (Only for other users) */}
                          {user.id !== 'usr-1' && (
                            <button
                              onClick={() => {
                                if (confirm(`¿Eliminar definitivamente el usuario ${user.name}?`)) onDeleteUser(user.id);
                              }}
                              className="btn btn-secondary btn-sm"
                              title="Eliminar usuario definitivamente"
                              style={{
                                width: '27px',
                                height: '27px',
                                padding: 0,
                                borderRadius: '8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#b91c1c',
                                borderColor: '#fca5a5'
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. MODAL DE CREACIÓN / EDICIÓN DE USUARIO (PORTAL A DOCUMENT.BODY) */}
      {isModalOpen && createPortal(
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div
            className="modal-card"
            style={{ maxWidth: '500px', width: '100%', margin: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  {editingUser ? 'Editar Perfil y Acceso de Usuario' : 'Crear Nuevo Usuario / Asesor'}
                </h2>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                  {editingUser ? 'Actualiza la foto de perfil, credenciales y permisos' : 'Registra un asesor inmobiliario con su foto y acceso al sistema'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn btn-secondary btn-sm"
                style={{ borderRadius: '50%', width: '30px', height: '30px', padding: 0 }}
                title="Cerrar modal"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: 'calc(80vh - 120px)', overflowY: 'auto' }}>

                {/* 1. SECCIÓN DE SUBIDA DE FOTO */}
                <div style={{
                  background: 'var(--slate-50)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px'
                }}>
                  {/* Photo Preview */}
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '12px',
                    background: 'var(--slate-200)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid #ffffff',
                    boxShadow: 'var(--shadow-sm)',
                    flexShrink: 0,
                    position: 'relative'
                  }}>
                    {formData.photo ? (
                      <img
                        src={formData.photo}
                        alt="Foto de perfil"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <Camera size={24} color="var(--slate-400)" />
                    )}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '3px' }}>
                      Foto de Perfil
                    </div>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: '0 0 8px 0' }}>
                      JPG o PNG (máximo 2.5MB). Aparecerá en el CRM y WhatsApp.
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handlePhotoFileChange}
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.75rem', padding: '5px 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Upload size={13} />
                        <span>Subir Foto</span>
                      </button>

                      {formData.photo && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.75rem', padding: '5px 8px', color: '#dc2626' }}
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Preset Avatars for quick pick */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 4px' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                    O elige un avatar sugerido:
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {presetPhotos.map((preset, idx) => (
                      <img
                        key={idx}
                        src={preset.url}
                        alt={preset.label}
                        title={preset.label}
                        onClick={() => setFormData({ ...formData, photo: preset.url })}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          objectFit: 'cover',
                          cursor: 'pointer',
                          border: formData.photo === preset.url ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                          transform: formData.photo === preset.url ? 'scale(1.1)' : 'scale(1)',
                          transition: 'transform 0.1s ease'
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Datos del Usuario */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="ej: Rodrigo Salazar"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Correo Electrónico (Login) *</label>
                    <input
                      type="email"
                      required
                      placeholder="ej: rodrigo@ecosol.pe"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Teléfono WhatsApp *</label>
                    <input
                      type="text"
                      required
                      placeholder="+51 987 654 321"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Rol del Usuario *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="form-select"
                  >
                    <option value="asesor">Asesor Comercial (Gestión de sus prospectos)</option>
                    <option value="admin">Administrador General (Acceso completo)</option>
                  </select>
                </div>

                {/* Contraseña de acceso */}
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <KeyRound size={14} color="var(--primary)" />
                      {editingUser ? 'Cambiar Contraseña (Opcional)' : 'Contraseña de Acceso *'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPassword(prev => !prev)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--slate-500)',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{showPassword ? 'Ocultar' : 'Mostrar'}</span>
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.72rem' }}>
                        {editingUser ? 'Nueva Contraseña' : 'Contraseña *'}
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required={!editingUser}
                        maxLength={10}
                        autoComplete="new-password"
                        placeholder={editingUser ? 'Dejar vacío para mantener' : 'Máximo 10 caracteres'}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value.slice(0, 10) })}
                        className="form-input"
                      />
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.72rem' }}>
                        Confirmar Contraseña {!editingUser ? '*' : ''}
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required={!editingUser || formData.password.length > 0}
                        maxLength={10}
                        autoComplete="new-password"
                        placeholder="Repite la contraseña"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value.slice(0, 10) })}
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>

                {formError && (
                  <div style={{
                    background: '#fff1f2',
                    color: '#be123c',
                    border: '1px solid #fecdd3',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 600
                  }}>
                    {formError}
                  </div>
                )}

                {/* 2. CONTROL DE ACCESO AL SISTEMA */}
                <div style={{
                  background: formData.active ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${formData.active ? '#bbf7d0' : '#fca5a5'}`,
                  borderRadius: '8px',
                  padding: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px'
                }}>
                  <div>
                    <div style={{
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: formData.active ? '#166534' : '#991b1b',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}>
                      {formData.active ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}
                      <span>{formData.active ? 'Acceso al CRM: HABILITADO' : 'Acceso al CRM: REVOCADO'}</span>
                    </div>
                    <p style={{ fontSize: '0.74rem', color: formData.active ? '#15803d' : '#b91c1c', margin: '2px 0 0 0' }}>
                      {formData.active
                        ? 'El asesor puede iniciar sesión y recibir nuevos prospectos asignados.'
                        : 'El asesor no podrá ingresar al CRM ni se le asignarán prospectos.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, active: !formData.active })}
                    className="btn btn-sm"
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: formData.active ? '#dc2626' : '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    {formData.active ? 'Quitar Acceso' : 'Habilitar Acceso'}
                  </button>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  <Check size={15} />
                  <span>{editingUser ? 'Guardar Cambios' : 'Crear Usuario'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* 4. MODAL DE CONFIRMACIÓN PARA QUITAR ACCESO (PORTAL A DOCUMENT.BODY) */}
      {accessConfirmUser && createPortal(
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAccessConfirmUser(null);
          }}
        >
          <div
            className="modal-card"
            style={{ maxWidth: '440px', width: '100%', margin: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: '#fef2f2',
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <ShieldOff size={18} strokeWidth={2.4} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                    ¿Quitar acceso a este asesor?
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                    Suspenderá sus credenciales de entrada
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccessConfirmUser(null)}
                className="btn btn-secondary btn-sm"
                style={{ borderRadius: '50%', width: '28px', height: '28px', padding: 0 }}
              >
                <X size={14} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{
                background: 'var(--slate-50)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '8px',
                  background: accessConfirmUser.avatarColor || 'var(--primary)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  overflow: 'hidden'
                }}>
                  {accessConfirmUser.photo ? (
                    <img src={accessConfirmUser.photo} alt={accessConfirmUser.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    accessConfirmUser.name.charAt(0)
                  )}
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{accessConfirmUser.name}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--slate-500)' }}>{accessConfirmUser.email}</div>
                </div>
              </div>

              <p style={{ fontSize: '0.82rem', color: 'var(--slate-600)', margin: 0, lineHeight: 1.45 }}>
                Al quitar el acceso, <strong>{accessConfirmUser.name}</strong> no podrá ingresar al CRM y quedará excluido del reparto de nuevos prospectos. Sus clientes y ventas existentes se mantendrán intactos.
              </p>
            </div>

            <div className="modal-footer" style={{ justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setAccessConfirmUser(null)}
                className="btn btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmRevokeAccess}
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <UserX size={15} />
                <span>Confirmar y Quitar Acceso</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
