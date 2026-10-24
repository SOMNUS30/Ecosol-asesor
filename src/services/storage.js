const USERS_KEY = 'ecosol_users';
const LEADS_KEY = 'ecosol_leads';
const CURRENT_USER_KEY = 'ecosol_current_user';
const MESSAGES_KEY = 'ecosol_messages';
const COMPANY_SETTINGS_KEY = 'ecosol_company_settings';

export const DEFAULT_COMPANY_SETTINGS = {
  commercialName: 'ECOSOL Inmobiliaria',
  businessName: 'ECOSOL DESARROLLOS INMOBILIARIOS S.A.C.',
  ruc: '20608945123',
  slogan: 'Inmobiliaria • Venta de Lotes',
  logo: '',
  address: 'Av. Las Palmeras 1040, San Isidro',
  city: 'Lima, Perú',
  phone: '+51 987 654 321',
  email: 'informes@ecosol.pe',
  website: 'https://www.ecosol.pe',
  currency: 'PEN',
  defaultLotSize: '120 m²',
  reservationDays: 7,
  welcomeWhatsAppMessage: '¡Hola! Gracias por contactar a Ecosol Inmobiliaria. En breve un asesor te compartirá el plano matriz de lotes y las facilidades de financiamiento.',
  updatedAt: new Date().toISOString()
};

export const OFFICIAL_CHANNELS = [
  'WhatsApp Inmobiliaria',
  'Facebook Ads Lotes',
  'Google / Web Lotes',
  'TikTok Inmobiliario',
  'Referidos / Directo'
];

export const normalizeOriginChannel = (origin) => {
  if (!origin) return 'WhatsApp Inmobiliaria';
  if (origin === 'WhatsApp Inmobiliaria' || origin.includes('WhatsApp')) return 'WhatsApp Inmobiliaria';
  if (origin === 'Facebook Ads Lotes' || origin.includes('Facebook')) return 'Facebook Ads Lotes';
  if (origin === 'Google / Web Lotes' || origin.includes('Google') || origin.includes('Web')) return 'Google / Web Lotes';
  if (origin === 'TikTok Inmobiliario' || origin.includes('TikTok')) return 'TikTok Inmobiliario';
  if (origin === 'Referidos / Directo' || origin.includes('Referid') || origin.includes('Recomend') || origin.includes('Prospección') || origin.includes('Directo') || origin.includes('Caseta') || origin.includes('Redes')) return 'Referidos / Directo';
  return origin;
};

export const INITIAL_MESSAGES = [
  {
    id: 'msg-1',
    advisorId: 'usr-4', // Diego Torres
    leadId: 'lead-104',
    leadName: 'Andrea Paz',
    phone: '51941777888',
    interest: 'Lote Campestre 300m² - Proyecto Valle Verde (Mz. C Lote 12)',
    origin: 'Referidos / Directo',
    text: '¡Nuevo número asignado! Andrea Paz (+51 941777888) consultó por financiamiento directo para Lote de 300m².',
    date: '2026-10-21T13:45:00Z',
    read: false
  },
  {
    id: 'msg-2',
    advisorId: 'usr-2', // Carlos Mendoza
    leadId: 'lead-103',
    leadName: 'Ing. Jorge Benavides',
    phone: '51955444333',
    interest: 'Lote Ecológico 500m² con vista panorámica - Cieneguilla',
    origin: 'Google / Web Lotes',
    text: '¡Nuevo número asignado! Se te asignó el contacto Ing. Jorge Benavides (+51 955444333) para agendar visita a campo este sábado.',
    date: '2026-10-19T11:00:00Z',
    read: true
  },
  {
    id: 'msg-3',
    advisorId: 'usr-3', // Lucía Vargas
    leadId: 'lead-105',
    leadName: 'Carlos Salazar',
    phone: '51963222111',
    interest: 'Lote Comercial 250m² en esquina - Boulevard Principal',
    origin: 'Facebook Ads Lotes',
    text: '¡Nuevo número asignado! Carlos Salazar (+51 963222111) solicita plano matriz y tabla de cuotas.',
    date: '2026-10-17T14:15:00Z',
    read: true
  },
  {
    id: 'msg-4',
    advisorId: 'usr-2', // Carlos Mendoza
    leadId: 'lead-101',
    leadName: 'Roberto Gómez',
    phone: '51981123456',
    interest: 'Lote Campestre 200m² - Condominio Las Palmeras (Lote B-08)',
    origin: 'WhatsApp Inmobiliaria',
    text: '¡Nuevo número asignado! Roberto Gómez (+51 981123456) se contactó por lote en promoción con S/ 2,000 de inicial.',
    date: '2026-10-18T10:30:00Z',
    read: false
  }
];

export const INITIAL_USERS = [
  {
    id: 'usr-1',
    name: 'Valentin Admin',
    email: 'admin@ecosol.pe',
    phone: '+51 987 654 321',
    role: 'admin',
    active: true,
    avatarColor: '#059669',
    photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
    createdAt: '2026-01-10'
  },
  {
    id: 'usr-2',
    name: 'Carlos Mendoza',
    email: 'carlos@ecosol.pe',
    phone: '+51 912 345 678',
    role: 'asesor',
    active: true,
    avatarColor: '#0284c7',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    createdAt: '2026-01-15'
  },
  {
    id: 'usr-3',
    name: 'Lucía Vargas',
    email: 'lucia@ecosol.pe',
    phone: '+51 923 456 789',
    role: 'asesor',
    active: true,
    avatarColor: '#8b5cf6',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    createdAt: '2026-01-20'
  },
  {
    id: 'usr-4',
    name: 'Diego Torres',
    email: 'diego@ecosol.pe',
    phone: '+51 934 567 890',
    role: 'asesor',
    active: true,
    avatarColor: '#d97706',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    createdAt: '2026-02-01'
  }
];

export const INITIAL_LEADS = [
  {
    id: 'lead-101',
    clientName: 'Roberto Gómez',
    phone: '51981123456',
    origin: 'WhatsApp Inmobiliaria',
    interest: 'Lote Campestre 200m² - Condominio Las Palmeras (Lote B-08)',
    advisorId: 'usr-2',
    advisorName: 'Carlos Mendoza',
    status: 'separado', // 'nuevo' | 'en_gestion' | 'separado' | 'cerrado' | 'descartado'
    estimatedAmount: 65000,
    depositAmount: 2000,
    createdAt: '2026-10-18T10:30:00Z',
    updatedAt: '2026-10-20T16:15:00Z',
    activities: [
      {
        id: 'act-1',
        type: 'creacion',
        author: 'Valentin Admin',
        text: 'Lead recibido en WhatsApp de la inmobiliaria y asignado a Carlos Mendoza.',
        date: '2026-10-18T10:30:00Z'
      },
      {
        id: 'act-2',
        type: 'visita',
        author: 'Carlos Mendoza',
        text: 'Visita guiada al terreno realizada el domingo. Al cliente le encantó la ubicación del lote B-08 cerca al club house.',
        date: '2026-10-19T11:20:00Z'
      },
      {
        id: 'act-3',
        type: 'separacion',
        author: 'Carlos Mendoza',
        text: 'Cliente transfirió S/ 2,000 de seña para separar el lote B-08 y bloquearlo del inventario. Firma de minuta el próximo martes.',
        date: '2026-10-20T16:15:00Z'
      }
    ]
  },
  {
    id: 'lead-102',
    clientName: 'Mariana Flores',
    phone: '51972987654',
    origin: 'Facebook Ads Lotes',
    interest: 'Lote de Playa 160m² - Eco-Resort Paracas (Mz. D Lote 04)',
    advisorId: 'usr-3',
    advisorName: 'Lucía Vargas',
    status: 'cerrado',
    estimatedAmount: 85000,
    depositAmount: 85000,
    createdAt: '2026-10-12T09:10:00Z',
    updatedAt: '2026-10-19T14:40:00Z',
    activities: [
      {
        id: 'act-4',
        type: 'creacion',
        author: 'Valentin Admin',
        text: 'Lead asignado a Lucía desde campaña de Facebook Ads.',
        date: '2026-10-12T09:10:00Z'
      },
      {
        id: 'act-5',
        type: 'visita',
        author: 'Lucía Vargas',
        text: 'Visita presencial al proyecto con la familia. Revisión de planos catastrales y título en Sunarp.',
        date: '2026-10-15T15:00:00Z'
      },
      {
        id: 'act-6',
        type: 'cierre',
        author: 'Lucía Vargas',
        text: '¡Venta Cerrada! Minuta firmada en notaría por S/ 85,000 al contado. Lote D-04 vendido.',
        date: '2026-10-19T14:40:00Z'
      }
    ]
  },
  {
    id: 'lead-103',
    clientName: 'Ing. Jorge Benavides',
    phone: '51955444333',
    origin: 'Google / Web Lotes',
    interest: 'Lote Ecológico 500m² con vista panorámica - Cieneguilla',
    advisorId: 'usr-2',
    advisorName: 'Carlos Mendoza',
    status: 'en_gestion',
    estimatedAmount: 110000,
    depositAmount: 0,
    createdAt: '2026-10-19T11:00:00Z',
    updatedAt: '2026-10-21T09:30:00Z',
    activities: [
      {
        id: 'act-7',
        type: 'creacion',
        author: 'Valentin Admin',
        text: 'Lead asignado a Carlos.',
        date: '2026-10-19T11:00:00Z'
      },
      {
        id: 'act-8',
        type: 'whatsapp',
        author: 'Carlos Mendoza',
        text: 'Envié brochure del proyecto, plano matriz y ubicación satelital del lote de 500m². Agendando visita para este sábado.',
        date: '2026-10-21T09:30:00Z'
      }
    ]
  },
  {
    id: 'lead-104',
    clientName: 'Andrea Paz',
    phone: '51941777888',
    origin: 'Referidos / Directo',
    interest: 'Lote Campestre 300m² - Proyecto Valle Verde (Mz. C Lote 12)',
    advisorId: 'usr-4',
    advisorName: 'Diego Torres',
    status: 'nuevo',
    estimatedAmount: 75000,
    depositAmount: 0,
    createdAt: '2026-10-21T13:45:00Z',
    updatedAt: '2026-10-21T13:45:00Z',
    activities: [
      {
        id: 'act-9',
        type: 'creacion',
        author: 'Valentin Admin',
        text: 'Lead recién ingresado al WhatsApp de Ecosol Inmobiliaria. Asignado a Diego para contacto prioritario.',
        date: '2026-10-21T13:45:00Z'
      }
    ]
  },
  {
    id: 'lead-105',
    clientName: 'Carlos Salazar',
    phone: '51963222111',
    origin: 'Facebook Ads Lotes',
    interest: 'Lote Comercial 250m² en esquina - Boulevard Principal',
    advisorId: 'usr-3',
    advisorName: 'Lucía Vargas',
    status: 'en_gestion',
    estimatedAmount: 140000,
    depositAmount: 0,
    createdAt: '2026-10-17T14:15:00Z',
    updatedAt: '2026-10-20T17:00:00Z',
    activities: [
      {
        id: 'act-10',
        type: 'creacion',
        author: 'Valentin Admin',
        text: 'Asignado a Lucía.',
        date: '2026-10-17T14:15:00Z'
      },
      {
        id: 'act-11',
        type: 'llamada',
        author: 'Lucía Vargas',
        text: 'Conversación de 20 minutos con el inversionista. Interesado en compra de 2 lotes juntos. Visita programada para el viernes.',
        date: '2026-10-20T17:00:00Z'
      }
    ]
  },
  {
    id: 'lead-106',
    clientName: 'Patricia Huamán',
    phone: '51911888999',
    origin: 'TikTok Inmobiliario',
    interest: 'Lote 180m² - Condominio Las Palmas (Mz. A Lote 09)',
    advisorId: 'usr-4',
    advisorName: 'Diego Torres',
    status: 'cerrado',
    estimatedAmount: 58000,
    depositAmount: 58000,
    createdAt: '2026-10-14T08:30:00Z',
    updatedAt: '2026-10-18T12:00:00Z',
    activities: [
      {
        id: 'act-12',
        type: 'cierre',
        author: 'Diego Torres',
        text: '¡Lote Vendido! Cuota inicial del 30% cancelada y contrato de compraventa con reserva de dominio firmado.',
        date: '2026-10-18T12:00:00Z'
      }
    ]
  },
  {
    id: 'lead-107',
    clientName: 'Fernando Rivas',
    phone: '51922333444',
    origin: 'WhatsApp Inmobiliaria',
    interest: 'Lote 120m² económico',
    advisorId: 'usr-2',
    advisorName: 'Carlos Mendoza',
    status: 'descartado',
    estimatedAmount: 42000,
    depositAmount: 0,
    createdAt: '2026-10-16T16:00:00Z',
    updatedAt: '2026-10-18T10:00:00Z',
    activities: [
      {
        id: 'act-13',
        type: 'nota',
        author: 'Carlos Mendoza',
        text: 'Descartado: El cliente no cuenta con inicial mínima de S/ 5,000 requerida para la compra a cuotas.',
        date: '2026-10-18T10:00:00Z'
      }
    ]
  }
];

// LocalStorage helpers
export const storage = {
  getUsers: () => {
    try {
      const data = localStorage.getItem(USERS_KEY);
      if (!data) {
        localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_USERS));
        return INITIAL_USERS;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_USERS;
    }
  },

  saveUser: (user) => {
    const users = storage.getUsers();
    const newUser = {
      ...user,
      id: user.id || `usr-${Date.now()}`,
      createdAt: user.createdAt || new Date().toISOString().split('T')[0],
      active: user.active !== undefined ? user.active : true,
      avatarColor: user.avatarColor || ['#059669', '#0284c7', '#8b5cf6', '#d97706', '#ec4899'][Math.floor(Math.random() * 5)]
    };
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return newUser;
  },

  updateUser: (id, updates) => {
    const users = storage.getUsers().map(u => (u.id === id ? { ...u, ...updates } : u));
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    const currentUser = storage.getCurrentUser();
    if (currentUser && currentUser.id === id) {
      storage.setCurrentUser({ ...currentUser, ...updates });
    }
    return users.find(u => u.id === id);
  },

  deleteUser: (id) => {
    const users = storage.getUsers().filter(u => u.id !== id);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  getLeads: () => {
    try {
      const data = localStorage.getItem(LEADS_KEY);
      if (!data) {
        localStorage.setItem(LEADS_KEY, JSON.stringify(INITIAL_LEADS));
        return INITIAL_LEADS;
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) 
        ? parsed.map(l => ({ ...l, origin: normalizeOriginChannel(l.origin) }))
        : INITIAL_LEADS;
    } catch {
      return INITIAL_LEADS;
    }
  },

  saveLead: (lead, authorName = 'Administrador') => {
    const leads = storage.getLeads();
    const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
    
    // Find advisor name if not provided
    const users = storage.getUsers();
    const advisor = users.find(u => u.id === lead.advisorId);
    const advisorName = advisor ? advisor.name : 'Sin Asignar';

    const now = new Date().toISOString();
    const isSelfGenerated = authorName === advisorName || lead.isSelfGenerated;

    const newLead = {
      ...lead,
      origin: normalizeOriginChannel(lead.origin),
      id: `lead-${Date.now()}`,
      phone: cleanPhone,
      advisorName,
      status: lead.status || 'nuevo',
      estimatedAmount: Number(lead.estimatedAmount) || 0,
      depositAmount: Number(lead.depositAmount) || 0,
      createdAt: now,
      updatedAt: now,
      activities: [
        {
          id: `act-${Date.now()}`,
          type: 'creacion',
          author: authorName,
          text: isSelfGenerated
            ? `Lead registrado directamente por el asesor ${advisorName} (Prospección propia).`
            : `Lead registrado en el sistema y asignado a ${advisorName}.`,
          date: now
        },
        ...(lead.initialNote ? [{
          id: `act-${Date.now() + 1}`,
          type: 'nota',
          author: authorName,
          text: lead.initialNote,
          date: now
        }] : [])
      ]
    };

    leads.unshift(newLead);
    localStorage.setItem(LEADS_KEY, JSON.stringify(leads));

    // Automatically create a notification message for the assigned advisor
    if (newLead.advisorId) {
      storage.addMessage({
        advisorId: newLead.advisorId,
        leadId: newLead.id,
        leadName: newLead.clientName,
        phone: cleanPhone,
        interest: newLead.interest,
        origin: newLead.origin,
        text: isSelfGenerated
          ? `¡Has registrado un nuevo prospecto propio! ${newLead.clientName} (+${cleanPhone}) para "${newLead.interest}".`
          : `¡Nuevo número para gestionar! Se te asignó a ${newLead.clientName} (+${cleanPhone}) para el proyecto "${newLead.interest}".`,
        date: now,
        read: false
      });
    }

    return newLead;
  },

  updateLead: (id, updates, authorName = 'Sistema') => {
    const leads = storage.getLeads();
    const now = new Date().toISOString();
    let updatedLead = null;

    const newLeads = leads.map(l => {
      if (l.id === id) {
        // If advisor changed, update advisorName and notify new advisor
        let advisorName = l.advisorName;
        const advisorChanged = updates.advisorId && updates.advisorId !== l.advisorId;

        if (advisorChanged) {
          const advisor = storage.getUsers().find(u => u.id === updates.advisorId);
          advisorName = advisor ? advisor.name : 'Sin Asignar';

          storage.addMessage({
            advisorId: updates.advisorId,
            leadId: l.id,
            leadName: l.clientName,
            phone: l.phone,
            interest: l.interest,
            origin: l.origin,
            text: `¡Reasignación de lead! Se te ha reasignado a ${l.clientName} (+${l.phone}) para su seguimiento.`,
            date: now,
            read: false
          });
        }

        updatedLead = {
          ...l,
          ...updates,
          advisorName,
          updatedAt: now
        };
        return updatedLead;
      }
      return l;
    });

    localStorage.setItem(LEADS_KEY, JSON.stringify(newLeads));
    return updatedLead;
  },

  deleteLead: (id) => {
    const leads = storage.getLeads().filter(l => l.id !== id);
    localStorage.setItem(LEADS_KEY, JSON.stringify(leads));

    // Also remove notifications related to this lead
    const messages = storage.getMessages().filter(m => m.leadId !== id);
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    return true;
  },

  addLeadActivity: (leadId, activity) => {
    const leads = storage.getLeads();
    const now = new Date().toISOString();
    let targetLead = null;

    const newLeads = leads.map(l => {
      if (l.id === leadId) {
        const newActivity = {
          id: `act-${Date.now()}`,
          date: now,
          ...activity
        };
        const updatedActivities = [newActivity, ...(l.activities || [])];
        
        targetLead = {
          ...l,
          activities: updatedActivities,
          updatedAt: now,
          ...(activity.newStatus ? { status: activity.newStatus } : {}),
          ...(activity.depositAmount !== undefined ? { depositAmount: Number(activity.depositAmount) } : {}),
          ...(activity.finalAmount !== undefined ? { estimatedAmount: Number(activity.finalAmount) } : {})
        };
        return targetLead;
      }
      return l;
    });

    localStorage.setItem(LEADS_KEY, JSON.stringify(newLeads));
    return targetLead;
  },

  // Messages / Inbox System
  getMessages: (advisorId = null) => {
    try {
      const data = localStorage.getItem(MESSAGES_KEY);
      let msgs = data ? JSON.parse(data) : INITIAL_MESSAGES;
      if (!data) {
        localStorage.setItem(MESSAGES_KEY, JSON.stringify(INITIAL_MESSAGES));
      }
      if (advisorId) {
        return msgs.filter(m => m.advisorId === advisorId);
      }
      return msgs;
    } catch {
      return INITIAL_MESSAGES;
    }
  },

  addMessage: (msg) => {
    const msgs = storage.getMessages();
    const newMsg = {
      id: msg.id || `msg-${Date.now()}`,
      date: msg.date || new Date().toISOString(),
      read: false,
      ...msg
    };
    msgs.unshift(newMsg);
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(msgs));
    return newMsg;
  },

  markMessageAsRead: (messageId) => {
    const msgs = storage.getMessages().map(m => (m.id === messageId ? { ...m, read: true } : m));
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(msgs));
    return msgs;
  },

  markAllMessagesAsRead: (advisorId = null) => {
    const msgs = storage.getMessages().map(m => {
      if (!advisorId || m.advisorId === advisorId) {
        return { ...m, read: true };
      }
      return m;
    });
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(msgs));
    return msgs;
  },

  deleteMessage: (messageId) => {
    const msgs = storage.getMessages().filter(m => m.id !== messageId);
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(msgs));
    return msgs;
  },

  getCurrentUser: () => {
    try {
      const data = localStorage.getItem(CURRENT_USER_KEY);
      if (!data) {
        // Default to Admin Valentin for quick preview
        const users = storage.getUsers();
        const defaultAdmin = users.find(u => u.role === 'admin') || users[0];
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(defaultAdmin));
        return defaultAdmin;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_USERS[0];
    }
  },

  setCurrentUser: (user) => {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  },

  logout: () => {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  getCompanySettings: () => {
    try {
      const data = localStorage.getItem(COMPANY_SETTINGS_KEY);
      if (!data) {
        localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(DEFAULT_COMPANY_SETTINGS));
        return DEFAULT_COMPANY_SETTINGS;
      }
      return { ...DEFAULT_COMPANY_SETTINGS, ...JSON.parse(data) };
    } catch {
      return DEFAULT_COMPANY_SETTINGS;
    }
  },

  saveCompanySettings: (settings) => {
    const current = storage.getCompanySettings();
    const updated = {
      ...current,
      ...settings,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(updated));
    return updated;
  },

  resetCompanySettings: () => {
    localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(DEFAULT_COMPANY_SETTINGS));
    return DEFAULT_COMPANY_SETTINGS;
  },

  resetAllData: () => {
    localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_USERS));
    localStorage.setItem(LEADS_KEY, JSON.stringify(INITIAL_LEADS));
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(INITIAL_MESSAGES));
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(INITIAL_USERS[0]));
    localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(DEFAULT_COMPANY_SETTINGS));
  }
};
