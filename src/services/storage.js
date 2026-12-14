import { DEFAULT_INITIAL_PASSWORD_HASH } from './auth';

const USERS_KEY = 'ecosol_users';
const LEADS_KEY = 'ecosol_leads';
const CURRENT_USER_KEY = 'ecosol_current_user';
const MESSAGES_KEY = 'ecosol_messages';
const COMPANY_SETTINGS_KEY = 'ecosol_company_settings';
const CAMPAIGNS_KEY = 'ecosol_campaigns';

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
  'Instagram Ads Lotes',
  'TikTok Inmobiliario',
  'Google / Web Lotes',
  'Referidos / Directo'
];

export const CAMPAIGN_COLORS = [
  { id: 'purple', label: 'Morado / Violeta', bg: '#7e22ce', text: '#ffffff', border: '#7e22ce', previewHex: '#7e22ce' },
  { id: 'red', label: 'Rojo / Navideño', bg: '#dc2626', text: '#ffffff', border: '#dc2626', previewHex: '#dc2626' },
  { id: 'blue', label: 'Azul Real', bg: '#1d4ed8', text: '#ffffff', border: '#1d4ed8', previewHex: '#1d4ed8' },
  { id: 'sky', label: 'Celeste / Verano', bg: '#0284c7', text: '#ffffff', border: '#0284c7', previewHex: '#0284c7' },
  { id: 'emerald', label: 'Verde Esmeralda', bg: '#047857', text: '#ffffff', border: '#047857', previewHex: '#047857' },
  { id: 'amber', label: 'Dorado / Ámbar', bg: '#b45309', text: '#ffffff', border: '#b45309', previewHex: '#b45309' },
  { id: 'orange', label: 'Naranja Fuego', bg: '#c2410c', text: '#ffffff', border: '#c2410c', previewHex: '#c2410c' },
  { id: 'pink', label: 'Rosa / Fucsia', bg: '#be185d', text: '#ffffff', border: '#be185d', previewHex: '#be185d' },
  { id: 'indigo', label: 'Índigo Profundo', bg: '#4338ca', text: '#ffffff', border: '#4338ca', previewHex: '#4338ca' },
  { id: 'slate', label: 'Gris Pizarra', bg: '#334155', text: '#ffffff', border: '#334155', previewHex: '#334155' }
];

export const getCampaignColorDef = (colorId) => {
  if (!colorId) return CAMPAIGN_COLORS[0];
  const found = CAMPAIGN_COLORS.find(c => c.id === colorId);
  return found || CAMPAIGN_COLORS[0];
};

export const getCampaignBadgeStyle = (campaignName, customCampaigns = null) => {
  if (!campaignName) return CAMPAIGN_COLORS[0];
  const camps = customCampaigns || storage.getCampaigns();
  const clean = campaignName.trim().toUpperCase();
  const found = camps.find(c => c.name?.trim().toUpperCase() === clean || c.id === campaignName);
  const colorId = found?.color || (clean.includes('NAVID') ? 'red' : (clean.includes('VERANO') ? 'sky' : (clean.includes('EXCLUSIV') ? 'emerald' : 'purple')));
  return getCampaignColorDef(colorId);
};

/**
 * Normalizes phone or WhatsApp username
 * If it contains letters or starts with @, treats as username: e.g. "@usuario"
 * If it's a numeric phone, cleans it to digits only: e.g. "51987654321"
 */
export const normalizeWhatsAppContact = (input) => {
  if (!input) return '';
  const trimmed = String(input).trim();
  const isUsername = trimmed.startsWith('@') || /[a-zA-Z]/.test(trimmed);
  if (isUsername) {
    const cleanUser = trimmed.replace(/^@+/, '').trim();
    return cleanUser ? `@${cleanUser}` : '';
  }
  return trimmed.replace(/[^0-9]/g, '');
};

/**
 * Returns user-facing formatted WhatsApp contact
 * e.g. "@usuario" or "+51987654321"
 */
export const formatWhatsAppDisplay = (contact) => {
  if (!contact) return '';
  const str = String(contact).trim();
  if (str.startsWith('@') || /[a-zA-Z]/.test(str)) {
    return str.startsWith('@') ? str : `@${str}`;
  }
  const digits = str.replace(/[^0-9]/g, '');
  return digits ? `+${digits}` : '';
};

/**
 * Smart search matcher for phone numbers and WhatsApp usernames.
 * Ignores spaces, hyphens, parentheses, and '+' signs (e.g. "+51 946 646 487" matches "+51946646487" or "946646487").
 */
export const matchesContactSearch = (contact, query) => {
  const rawQuery = String(query || '').trim();
  if (!rawQuery) return true;
  const rawContact = String(contact || '');
  if (!rawContact) return false;

  if (rawContact.toLowerCase().includes(rawQuery.toLowerCase())) {
    return true;
  }

  const hasLetters = /[a-zA-ZñÑáéíóúÁÉÍÓÚ]/.test(rawQuery);
  if (!hasLetters) {
    const queryDigits = rawQuery.replace(/\D/g, '');
    const contactDigits = rawContact.replace(/\D/g, '');
    if (queryDigits.length > 0 && contactDigits.length > 0) {
      if (contactDigits.includes(queryDigits)) return true;
      if (queryDigits.startsWith('51') && queryDigits.length >= 11) {
        if (contactDigits.includes(queryDigits.slice(2))) return true;
      }
      if (contactDigits.startsWith('51') && contactDigits.length >= 11 && !queryDigits.startsWith('51')) {
        if (contactDigits.slice(2).includes(queryDigits)) return true;
      }
    }
  }

  return false;
};

/**
 * Generates direct wa.me link for phone number or username
 */
export const getWhatsAppUrl = (contact, message = '') => {
  if (!contact) return '#';
  const str = String(contact).trim();
  const isUsername = str.startsWith('@') || /[a-zA-Z]/.test(str);
  const target = isUsername 
    ? str.replace(/^@+/, '').trim()
    : str.replace(/[^0-9]/g, '');
  if (!target) return '#';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${target}${query}`;
};

export const INITIAL_CAMPAIGNS = [
  {
    id: 'camp-1',
    name: 'MES MORADO',
    color: 'purple',
    channels: ['Facebook Ads Lotes', 'Instagram Ads Lotes', 'WhatsApp Inmobiliaria'],
    active: true,
    createdAt: '2026-10-01'
  },
  {
    id: 'camp-2',
    name: 'LANZAMIENTO VERANO 2026',
    color: 'sky',
    channels: ['TikTok Inmobiliario', 'Facebook Ads Lotes', 'WhatsApp Inmobiliaria'],
    active: true,
    createdAt: '2026-10-10'
  },
  {
    id: 'camp-3',
    name: 'PRE-VENTA EXCLUSIVA CIENEGUILLA',
    color: 'emerald',
    channels: ['Google / Web Lotes', 'Facebook Ads Lotes', 'Instagram Ads Lotes'],
    active: true,
    createdAt: '2026-09-15'
  }
];

export const OFFICIAL_PROJECTS = [
  'JARDINES DEL SOL',
  'LOTEZASO'
];

export const getLeadProject = (lead) => {
  if (lead?.project) return lead.project;
  const interest = (lead?.interest || '').toUpperCase();
  if (interest.includes('JARDINES DEL SOL')) return 'JARDINES DEL SOL';
  if (interest.includes('LOTEZASO')) return 'LOTEZASO';
  return '';
};

export const normalizeOriginChannel = (origin) => {
  if (!origin) return 'WhatsApp Inmobiliaria';
  if (origin === 'WhatsApp Inmobiliaria' || origin.includes('WhatsApp')) return 'WhatsApp Inmobiliaria';
  if (origin === 'Instagram Ads Lotes' || origin.includes('Instagram') || origin.includes('IG')) return 'Instagram Ads Lotes';
  if (origin === 'Facebook Ads Lotes' || origin.includes('Facebook') || origin.includes('FB')) return 'Facebook Ads Lotes';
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
    passwordHash: DEFAULT_INITIAL_PASSWORD_HASH,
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
    passwordHash: DEFAULT_INITIAL_PASSWORD_HASH,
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
    passwordHash: DEFAULT_INITIAL_PASSWORD_HASH,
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
    passwordHash: DEFAULT_INITIAL_PASSWORD_HASH,
    createdAt: '2026-02-01'
  }
];

export const INITIAL_LEADS = [
  {
    id: 'lead-101',
    clientName: 'Roberto Gómez',
    phone: '51981123456',
    origin: 'WhatsApp Inmobiliaria',
    project: 'JARDINES DEL SOL',
    interest: 'JARDINES DEL SOL • Mz. B Lote 08 (200m²)',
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
        text: 'Lead recibido en WhatsApp de la inmobiliaria y asignado a Carlos Mendoza para proyecto JARDINES DEL SOL.',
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
    project: 'LOTEZASO',
    interest: 'LOTEZASO • Mz. D Lote 04 (160m²)',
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
        text: 'Lead asignado a Lucía desde campaña de Facebook Ads para proyecto LOTEZASO.',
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
    project: 'JARDINES DEL SOL',
    interest: 'JARDINES DEL SOL • Lote 500m² con vista panorámica',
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
        text: 'Lead asignado a Carlos para proyecto JARDINES DEL SOL.',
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
    project: 'LOTEZASO',
    interest: 'LOTEZASO • Mz. C Lote 12 (300m²)',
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
        text: 'Lead recién ingresado al WhatsApp de Ecosol Inmobiliaria. Asignado a Diego para contacto prioritario por LOTEZASO.',
        date: '2026-10-21T13:45:00Z'
      }
    ]
  },
  {
    id: 'lead-105',
    clientName: 'Carlos Salazar',
    phone: '51963222111',
    origin: 'Facebook Ads Lotes',
    project: 'JARDINES DEL SOL',
    interest: 'JARDINES DEL SOL • Lote Comercial 250m² en esquina',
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
        text: 'Asignado a Lucía para proyecto JARDINES DEL SOL.',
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
    project: 'LOTEZASO',
    interest: 'LOTEZASO • Mz. A Lote 09 (180m²)',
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
        text: '¡Lote Vendido en LOTEZASO! Cuota inicial del 30% cancelada y contrato de compraventa con reserva de dominio firmado.',
        date: '2026-10-18T12:00:00Z'
      }
    ]
  },
  {
    id: 'lead-107',
    clientName: 'Fernando Rivas',
    phone: '51922333444',
    origin: 'WhatsApp Inmobiliaria',
    project: 'JARDINES DEL SOL',
    interest: 'JARDINES DEL SOL • Lote 120m² económico',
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
      const parsed = JSON.parse(data);
      return Array.isArray(parsed)
        ? parsed.map(u => ({
            ...u,
            passwordHash: u.passwordHash || DEFAULT_INITIAL_PASSWORD_HASH
          }))
        : INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  },

  saveUser: (user) => {
    const users = storage.getUsers();
    const { password: _unusedPassword, ...safeUser } = user;
    const newUser = {
      ...safeUser,
      id: user.id || `usr-${Date.now()}`,
      passwordHash: user.passwordHash || DEFAULT_INITIAL_PASSWORD_HASH,
      createdAt: user.createdAt || new Date().toISOString().split('T')[0],
      active: user.active !== undefined ? user.active : true,
      avatarColor: user.avatarColor || ['#059669', '#0284c7', '#8b5cf6', '#d97706', '#ec4899'][Math.floor(Math.random() * 5)]
    };
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return newUser;
  },

  updateUser: (id, updates) => {
    const { password: _unusedPassword, ...safeUpdates } = updates;
    const users = storage.getUsers().map(u => (u.id === id ? { ...u, ...safeUpdates } : u));
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    const currentUser = storage.getCurrentUser(false);
    if (currentUser && currentUser.id === id) {
      storage.setCurrentUser({ ...currentUser, ...safeUpdates });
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
        ? parsed.map(l => ({ 
            ...l, 
            isSelfGenerated: Boolean(l.isSelfGenerated),
            origin: normalizeOriginChannel(l.origin),
            project: l.project || getLeadProject(l),
            campaign: l.campaign || (l.interest?.includes('MES MORADO') ? 'MES MORADO' : '')
          }))
        : INITIAL_LEADS;
    } catch {
      return INITIAL_LEADS;
    }
  },

  saveLead: (lead, authorName = 'Administrador') => {
    const leads = storage.getLeads();
    const cleanPhone = normalizeWhatsAppContact(lead.phone);
    
    // Find advisor name if not provided
    const users = storage.getUsers();
    const advisor = users.find(u => u.id === lead.advisorId);
    const advisorName = advisor ? advisor.name : 'Sin Asignar';

    const now = new Date().toISOString();
    const isSelfGenerated = lead.isSelfGenerated !== undefined 
      ? Boolean(lead.isSelfGenerated) 
      : (authorName === advisorName);

    const newLead = {
      ...lead,
      isSelfGenerated,
      project: lead.project || getLeadProject(lead),
      campaign: lead.campaign || '',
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
            : `Lead registrado en el sistema y asignado a ${advisorName}${lead.campaign ? ` (Campaña: "${lead.campaign}" • Canal: ${lead.origin})` : ` (Canal: ${lead.origin})`}.`,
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

    // Automatically create notification: if advisor created lead -> notify active admins; if admin assigned -> notify advisor
    const campaignInfo = newLead.campaign 
      ? ` a través de la campaña "${newLead.campaign}" (Canal: ${newLead.origin})`
      : ` (Canal: ${newLead.origin})`;
    const projInfo = newLead.project ? ` para el proyecto "${newLead.project}"` : (newLead.interest ? ` para "${newLead.interest}"` : '');

    if (isSelfGenerated) {
      const admins = users.filter(u => u.role === 'admin' && u.active !== false);
      const targetAdmins = admins.length > 0 ? admins : [{ id: 'usr-1' }];
      targetAdmins.forEach(admin => {
        storage.addMessage({
          advisorId: admin.id,
          leadId: newLead.id,
          leadName: newLead.clientName,
          phone: cleanPhone,
          project: newLead.project,
          campaign: newLead.campaign,
          interest: newLead.interest,
          origin: newLead.origin,
          text: `El asesor ${newLead.advisorName} agregó un nuevo lead: ${newLead.clientName} (${formatWhatsAppDisplay(cleanPhone)})${projInfo}${campaignInfo}.`,
          date: now,
          read: false
        });
      });
    } else if (newLead.advisorId) {
      storage.addMessage({
        advisorId: newLead.advisorId,
        leadId: newLead.id,
        leadName: newLead.clientName,
        phone: cleanPhone,
        project: newLead.project,
        campaign: newLead.campaign,
        interest: newLead.interest,
        origin: newLead.origin,
        text: `Se asignó a ${newLead.advisorName} el prospecto ${newLead.clientName} (${formatWhatsAppDisplay(cleanPhone)})${projInfo}${campaignInfo}.`,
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
            text: `Reasignación: se asignó a ${advisorName} el prospecto ${l.clientName} (${formatWhatsAppDisplay(l.phone)}) para su seguimiento.`,
            date: now,
            read: false
          });
        }

        const normalizedPhone = updates.phone !== undefined ? normalizeWhatsAppContact(updates.phone) : l.phone;
        const normalizedOrigin = updates.origin !== undefined ? normalizeOriginChannel(updates.origin) : l.origin;

        updatedLead = {
          ...l,
          ...updates,
          phone: normalizedPhone,
          origin: normalizedOrigin,
          ...(updates.project !== undefined ? { project: updates.project } : {}),
          ...(updates.campaign !== undefined ? { campaign: updates.campaign } : {}),
          advisorName,
          updatedAt: now
        };
        return updatedLead;
      }
      return l;
    });

    localStorage.setItem(LEADS_KEY, JSON.stringify(newLeads));

    // Sincronizar nombre o teléfono en los mensajes locales asociados al lead
    if (updatedLead && (updates.clientName !== undefined || updates.phone !== undefined)) {
      const existingMessages = storage.getMessages();
      const updatedMessages = existingMessages.map(m => (
        m.leadId === id
          ? {
              ...m,
              ...(updates.clientName !== undefined ? { leadName: updatedLead.clientName } : {}),
              ...(updates.phone !== undefined ? { phone: updatedLead.phone } : {})
            }
          : m
      ));
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(updatedMessages));
    }

    return updatedLead;
  },

  updateLeadCommission: (id, commissionData) => {
    const leads = storage.getLeads();
    const now = new Date().toISOString();
    let updatedLead = null;
    const newLeads = leads.map(l => {
      if (l.id === id) {
        updatedLead = {
          ...l,
          commissionData,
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
          id: activity.id || `act-${Date.now()}`,
          date: activity.date || now,
          ...activity
        };
        const updatedActivities = [newActivity, ...(l.activities || [])];
        
        targetLead = {
          ...l,
          activities: updatedActivities,
          updatedAt: now,
          ...(activity.newStatus ? { status: activity.newStatus } : {}),
          ...(activity.depositAmount !== undefined ? { depositAmount: Number(activity.depositAmount) } : {}),
          ...(activity.finalAmount !== undefined ? { estimatedAmount: Number(activity.finalAmount) } : {}),
          ...(activity.project ? { project: activity.project } : {}),
          ...(activity.mz !== undefined ? { mz: activity.mz } : {}),
          ...(activity.lote !== undefined ? { lote: activity.lote } : {}),
          ...(activity.lotDetails !== undefined ? { lotDetails: activity.lotDetails } : {}),
          ...(activity.lotId !== undefined ? { lotId: activity.lotId } : {}),
          ...(activity.lotMetraje !== undefined ? { lotMetraje: activity.lotMetraje } : {}),
          ...(activity.lotPrice !== undefined ? { lotPrice: activity.lotPrice } : {}),
          ...(activity.interest !== undefined ? { interest: activity.interest } : {}),
          ...(activity.saleType !== undefined ? { saleType: activity.saleType } : {}),
          ...(activity.initialPayment !== undefined ? { initialPayment: Number(activity.initialPayment) } : {})
        };
        return targetLead;
      }
      return l;
    });

    localStorage.setItem(LEADS_KEY, JSON.stringify(newLeads));
    return targetLead;
  },

  saveLeadChecklist: (leadId, checklistData) => {
    const leads = storage.getLeads();
    const now = new Date().toISOString();
    let updatedLead = null;
    const newLeads = leads.map(l => {
      if (l.id === leadId) {
        updatedLead = { ...l, checklistData, updatedAt: now };
        return updatedLead;
      }
      return l;
    });
    localStorage.setItem(LEADS_KEY, JSON.stringify(newLeads));
    return updatedLead;
  },

  saveLeadConvenio: (leadId, convenioData) => {
    const leads = storage.getLeads();
    const now = new Date().toISOString();
    let updatedLead = null;
    const newLeads = leads.map(l => {
      if (l.id === leadId) {
        updatedLead = { ...l, convenioData, updatedAt: now };
        return updatedLead;
      }
      return l;
    });
    localStorage.setItem(LEADS_KEY, JSON.stringify(newLeads));
    return updatedLead;
  },

  saveLeadExpediente: (leadId, expedienteData) => {
    const leads = storage.getLeads();
    const now = new Date().toISOString();
    let updatedLead = null;
    const newLeads = leads.map(l => {
      if (l.id === leadId) {
        updatedLead = { ...l, expedienteData, updatedAt: now };
        return updatedLead;
      }
      return l;
    });
    try {
      localStorage.setItem(LEADS_KEY, JSON.stringify(newLeads));
    } catch (err) {
      console.warn('No se pudo almacenar expediente completo en localStorage (cuota):', err);
    }
    return updatedLead;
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

  getCurrentUser: (allowAutoDemoLogin = true) => {
    try {
      const data = localStorage.getItem(CURRENT_USER_KEY);
      if (!data) {
        if (!allowAutoDemoLogin) return null;
        // Default to Admin Valentin for quick local demo preview
        const users = storage.getUsers();
        const defaultAdmin = users.find(u => u.role === 'admin') || users[0];
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(defaultAdmin));
        return defaultAdmin;
      }
      return JSON.parse(data);
    } catch {
      return allowAutoDemoLogin ? INITIAL_USERS[0] : null;
    }
  },

  setCurrentUser: (user) => {
    if (!user) return;
    const { password: _p, passwordHash: _ph, ...safeSessionUser } = user;
    // Evitar desbordar la cuota de localStorage (5MB) si la foto está guardada en base64 grande
    const sessionForStorage =
      typeof safeSessionUser.photo === 'string' &&
      safeSessionUser.photo.startsWith('data:') &&
      safeSessionUser.photo.length > 60000
        ? { ...safeSessionUser, photo: '' }
        : safeSessionUser;

    try {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionForStorage));
    } catch (err) {
      // Si localStorage estaba lleno por cachés grandes, liberar cachés regenerables y reintentar
      try {
        localStorage.removeItem('ecosol_leads');
        localStorage.removeItem('ecosol_users');
        localStorage.removeItem('ecosol_messages');
        localStorage.removeItem('ecosol_inventory_jardines_v3');
        localStorage.removeItem('ecosol_inventory_lotezaso_v2');
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify({ ...sessionForStorage, photo: '' }));
      } catch {
        console.warn('No se pudo persistir la sesión en localStorage (se mantendrá en memoria):', err);
      }
    }
  },

  logout: () => {
    try {
      localStorage.removeItem(CURRENT_USER_KEY);
    } catch {
      // ignore storage restrictions
    }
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

  // Campaigns System
  getCampaigns: () => {
    try {
      const data = localStorage.getItem(CAMPAIGNS_KEY);
      if (!data) {
        localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(INITIAL_CAMPAIGNS));
        return INITIAL_CAMPAIGNS;
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) 
        ? parsed.map(c => {
            let defaultColor = 'purple';
            const nameUpper = (c.name || '').toUpperCase();
            if (nameUpper.includes('NAVID') || nameUpper.includes('ROJO')) defaultColor = 'red';
            else if (nameUpper.includes('VERANO') || nameUpper.includes('SOL')) defaultColor = 'sky';
            else if (nameUpper.includes('EXCLUSIV') || nameUpper.includes('VERDE')) defaultColor = 'emerald';
            else if (nameUpper.includes('BLACK') || nameUpper.includes('GOLD')) defaultColor = 'amber';
            return {
              ...c,
              color: c.color || defaultColor
            };
          })
        : INITIAL_CAMPAIGNS;
    } catch {
      return INITIAL_CAMPAIGNS;
    }
  },

  saveCampaign: (campaign) => {
    const campaigns = storage.getCampaigns();
    const cleanName = (campaign.name || '').trim().toUpperCase();
    const id = campaign.id || `camp-${Date.now()}`;
    const newCamp = {
      id,
      name: cleanName,
      color: campaign.color || (cleanName.includes('NAVID') ? 'red' : 'purple'),
      channels: campaign.channels && campaign.channels.length > 0 ? campaign.channels : ['WhatsApp Inmobiliaria', 'Facebook Ads Lotes'],
      active: campaign.active !== undefined ? campaign.active : true,
      createdAt: campaign.createdAt || new Date().toISOString()
    };
    const existingIndex = campaigns.findIndex(c => (campaign.id && c.id === campaign.id) || c.name === cleanName);
    if (existingIndex >= 0) {
      campaigns[existingIndex] = { ...campaigns[existingIndex], ...newCamp };
    } else {
      campaigns.unshift(newCamp);
    }
    localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(campaigns));
    return newCamp;
  },

  deleteCampaign: (id) => {
    const campaigns = storage.getCampaigns().filter(c => c.id !== id && c.name !== id);
    localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(campaigns));
    return true;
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
    localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(INITIAL_CAMPAIGNS));
  }
};
