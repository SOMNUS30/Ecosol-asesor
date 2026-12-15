import { createClient } from '@supabase/supabase-js';
import { DEFAULT_INITIAL_PASSWORD_HASH, hashPassword } from './auth';
import {
  INITIAL_USERS,
  INITIAL_CAMPAIGNS,
  DEFAULT_COMPANY_SETTINGS,
  normalizeOriginChannel,
  normalizeWhatsAppContact,
  formatWhatsAppDisplay,
  getLeadProject
} from './storage';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = () => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('tu-proyecto') &&
    !supabaseAnonKey.includes('tu-anon-key')
  );
};

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      },
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    })
  : null;

// ============================================================
// MAPPERS (PostgreSQL snake_case <-> App camelCase)
// ============================================================

const mapUserRow = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email || '',
  phone: u.phone || '',
  role: u.role,
  active: u.active !== false,
  avatarColor: u.avatar_color || '#059669',
  photo: u.photo || '',
  createdAt: u.created_at
});

const mapCampaignRow = (c) => ({
  id: c.id,
  name: (c.name || '').trim().toUpperCase(),
  color: c.color || 'purple',
  channels: Array.isArray(c.channels) ? c.channels : ['WhatsApp Inmobiliaria', 'Facebook Ads Lotes'],
  active: c.active !== false,
  createdAt: c.created_at
});

const mapActivityRow = (act) => ({
  id: act.id,
  type: act.type,
  author: act.author,
  text: act.text,
  previousStatus: act.previous_status || undefined,
  newStatus: act.new_status || undefined,
  depositAmount: act.deposit_amount !== null && act.deposit_amount !== undefined ? Number(act.deposit_amount) : undefined,
  finalAmount: act.final_amount !== null && act.final_amount !== undefined ? Number(act.final_amount) : undefined,
  saleType: act.sale_type || undefined,
  initialPayment: act.initial_payment !== null && act.initial_payment !== undefined ? Number(act.initial_payment) : undefined,
  project: act.project || undefined,
  mz: act.mz || undefined,
  lote: act.lote || undefined,
  lotId: act.lot_id || undefined,
  lotDetails: act.lot_details || undefined,
  lotMetraje: act.lot_metraje !== null && act.lot_metraje !== undefined ? Number(act.lot_metraje) : undefined,
  lotPrice: act.lot_price !== null && act.lot_price !== undefined ? Number(act.lot_price) : undefined,
  date: act.created_at
});

const mapLeadRow = (l, activities = []) => {
  const mapped = {
    id: l.id,
    clientName: l.client_name,
    phone: l.phone,
    origin: normalizeOriginChannel(l.origin),
    project: l.project || getLeadProject({ project: l.project, interest: l.interest }),
    campaign: l.campaign || '',
    interest: l.interest || '',
    advisorId: l.advisor_id || null,
    advisorName: l.advisor_name || 'Sin Asignar',
    status: l.status || 'nuevo',
    isSelfGenerated: Boolean(l.is_self_generated),
    estimatedAmount: Number(l.estimated_amount) || 0,
    depositAmount: Number(l.deposit_amount) || 0,
    initialPayment: l.initial_payment !== null && l.initial_payment !== undefined ? Number(l.initial_payment) : 0,
    saleType: l.sale_type || undefined,
    mz: l.mz || undefined,
    lote: l.lote || undefined,
    lotId: l.lot_id || undefined,
    lotDetails: l.lot_details || undefined,
    lotMetraje: l.lot_metraje !== null && l.lot_metraje !== undefined ? Number(l.lot_metraje) : undefined,
    lotPrice: l.lot_price !== null && l.lot_price !== undefined ? Number(l.lot_price) : undefined,
    checklistData: l.checklist_data || null,
    convenioData: l.convenio_data || (l.checklist_data && l.checklist_data.__convenioData) || null,
    expedienteData: l.expediente_data || (l.checklist_data && l.checklist_data.__expedienteData) || null,
    commissionData: l.commission_data || (l.checklist_data && l.checklist_data.__commissionData) || null,
    createdAt: l.created_at,
    updatedAt: l.updated_at,
    activities
  };
  return mapped;
};

const mapMessageRow = (m) => ({
  id: m.id,
  advisorId: m.advisor_id,
  leadId: m.lead_id,
  leadName: m.lead_name,
  phone: m.phone,
  project: m.project || '',
  campaign: m.campaign || '',
  interest: m.interest || '',
  origin: m.origin || '',
  text: m.text,
  read: Boolean(m.read),
  date: m.created_at
});

const mapCompanySettingsRow = (data) => ({
  commercialName: data.commercial_name,
  businessName: data.business_name,
  ruc: data.ruc,
  slogan: data.slogan,
  logo: data.logo_url || '',
  address: data.address,
  city: data.city,
  phone: data.phone,
  email: data.email,
  website: data.website,
  currency: data.currency || 'PEN',
  defaultLotSize: data.default_lot_size,
  reservationDays: data.reservation_days ?? 7,
  welcomeWhatsAppMessage: data.welcome_whatsapp_message,
  updatedAt: data.updated_at
});

// ============================================================
// SUPABASE API SERVICE FOR ECOSOL INMOBILIARIA
// ============================================================

export const supabaseService = {
  // --- 0. AUTENTICACIÓN SEGURA ---
  async authenticateUser(email, plainPassword) {
    if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !plainPassword) {
      return { ok: false, error: 'Por favor ingresa tu correo y contraseña.' };
    }

    const passwordHash = await hashPassword(plainPassword);

    // 1. Intentar validación vía función RPC en el servidor PostgreSQL
    let rpcData = null;
    let rpcError = null;
    try {
      const rpcRes = await supabase.rpc('authenticate_user', {
        p_email: cleanEmail,
        p_password_hash: passwordHash
      });
      rpcData = rpcRes.data;
      rpcError = rpcRes.error;
    } catch (netErr) {
      console.error('Error de red al validar usuario en Supabase (RPC):', netErr);
      return {
        ok: false,
        error: 'No se pudo conectar con el servidor de base de datos. Verifica tu conexión a internet e intenta nuevamente.'
      };
    }

    if (!rpcError) {
      const matched = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      if (!matched) {
        return { ok: false, error: 'Correo o contraseña incorrectos.' };
      }
      if (matched.active === false) {
        return { ok: false, error: 'Acceso denegado: tu cuenta ha sido revocada por la administración.' };
      }
      return { ok: true, user: mapUserRow(matched) };
    }

    // Detectar si el error fue de red/conexión (p. ej. Supabase pausado o sin internet)
    const rpcErrMsg = String(rpcError?.message || '').toLowerCase();
    if (rpcErrMsg.includes('failed to fetch') || rpcErrMsg.includes('network') || rpcErrMsg.includes('load failed')) {
      return {
        ok: false,
        error: 'No se pudo conectar con la base de datos. Verifica tu internet o el estado de Supabase.'
      };
    }

    // 2. Respaldo si aún no se ha ejecutado el SQL actualizado con el RPC
    let userRow = null;
    let queryError = null;
    try {
      const qRes = await supabase
        .from('users')
        .select('id, name, email, phone, role, active, avatar_color, photo, password_hash, created_at')
        .ilike('email', cleanEmail)
        .maybeSingle();
      userRow = qRes.data;
      queryError = qRes.error;
    } catch (netErr) {
      console.error('Error de red al consultar usuario en Supabase:', netErr);
      return {
        ok: false,
        error: 'No se pudo conectar con el servidor de base de datos. Verifica tu conexión a internet.'
      };
    }

    if (queryError) {
      console.error('Error autenticando usuario en Supabase:', queryError);
      const qErrMsg = String(queryError?.message || '').toLowerCase();
      if (qErrMsg.includes('failed to fetch') || qErrMsg.includes('network')) {
        return {
          ok: false,
          error: 'No se pudo conectar con la base de datos. Verifica tu conexión a internet.'
        };
      }
      return {
        ok: false,
        error: 'Falta actualizar la columna de contraseñas en Supabase. Ejecuta el archivo supabase_schema.sql en el SQL Editor.'
      };
    }

    if (!userRow || !userRow.password_hash || userRow.password_hash !== passwordHash) {
      return { ok: false, error: 'Correo o contraseña incorrectos.' };
    }
    if (userRow.active === false) {
      return { ok: false, error: 'Acceso denegado: tu cuenta ha sido revocada por la administración.' };
    }

    return { ok: true, user: mapUserRow(userRow) };
  },

  // --- 1. USUARIOS Y ASESORES ---
  async getUsers() {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, phone, role, active, avatar_color, photo, created_at')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error al obtener usuarios de Supabase:', error);
      return null;
    }
    return (data || []).map(mapUserRow);
  },

  async saveUser(user) {
    if (!supabase) return null;
    const payload = {
      id: user.id,
      name: user.name,
      email: (user.email || '').trim().toLowerCase(),
      phone: user.phone || '',
      role: user.role || 'asesor',
      active: user.active ?? true,
      avatar_color: user.avatarColor || '#059669',
      photo: user.photo || '',
      password_hash: user.passwordHash || DEFAULT_INITIAL_PASSWORD_HASH,
      created_at: user.createdAt || new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('users')
      .upsert(payload)
      .select('id, name, email, phone, role, active, avatar_color, photo, created_at')
      .single();

    if (error) {
      console.error('Error al guardar usuario en Supabase:', error);
      throw error;
    }
    return mapUserRow(data);
  },

  async updateUser(id, updates) {
    if (!supabase) return null;
    const payload = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.email !== undefined) payload.email = String(updates.email).trim().toLowerCase();
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.active !== undefined) payload.active = updates.active;
    if (updates.avatarColor !== undefined) payload.avatar_color = updates.avatarColor;
    if (updates.photo !== undefined) payload.photo = updates.photo;
    if (updates.passwordHash) payload.password_hash = updates.passwordHash;

    const { data, error } = await supabase
      .from('users')
      .update(payload)
      .eq('id', id)
      .select('id, name, email, phone, role, active, avatar_color, photo, created_at')
      .single();

    if (error) {
      console.error('Error al actualizar usuario en Supabase:', error);
      throw error;
    }
    return mapUserRow(data);
  },

  async deleteUser(id) {
    if (!supabase) return null;
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error al eliminar usuario en Supabase:', error);
      throw error;
    }
    return true;
  },

  // --- 2. CAMPAÑAS PUBLICITARIAS ---
  async getCampaigns() {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error al obtener campañas de Supabase:', error);
      return null;
    }
    return (data || []).map(mapCampaignRow);
  },

  async saveCampaign(campaign) {
    if (!supabase) return null;
    const cleanName = (campaign.name || '').trim().toUpperCase();
    const payload = {
      id: campaign.id || `camp-${Date.now()}`,
      name: cleanName,
      color: campaign.color || 'purple',
      channels: campaign.channels && campaign.channels.length > 0
        ? campaign.channels
        : ['WhatsApp Inmobiliaria', 'Facebook Ads Lotes'],
      active: campaign.active !== undefined ? campaign.active : true,
      created_at: campaign.createdAt || new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('campaigns')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      console.error('Error al guardar campaña en Supabase:', error);
      throw error;
    }
    return mapCampaignRow(data);
  },

  async deleteCampaign(id) {
    if (!supabase) return null;
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error al eliminar campaña en Supabase:', error);
      throw error;
    }
    return true;
  },

  // --- 3. LEADS Y ACTIVIDADES ---
  async getLeads() {
    if (!supabase) return null;

    const [leadsRes, actsRes] = await Promise.all([
      supabase.from('leads').select('*').order('created_at', { ascending: false }),
      supabase.from('lead_activities').select('*').order('created_at', { ascending: false })
    ]);

    if (leadsRes.error) {
      console.error('Error al obtener leads de Supabase:', leadsRes.error);
      return null;
    }
    if (actsRes.error) {
      console.error('Error al obtener actividades de Supabase:', actsRes.error);
    }

    const activitiesByLead = {};
    (actsRes.data || []).forEach(act => {
      if (!activitiesByLead[act.lead_id]) activitiesByLead[act.lead_id] = [];
      activitiesByLead[act.lead_id].push(mapActivityRow(act));
    });

    return (leadsRes.data || []).map(l => mapLeadRow(l, activitiesByLead[l.id] || []));
  },

  async saveLead(lead, initialNote = '', authorName = 'Administrador') {
    if (!supabase) return null;
    const now = lead.createdAt || new Date().toISOString();
    const leadId = lead.id || `lead-${Date.now()}`;
    const cleanPhone = normalizeWhatsAppContact(lead.phone);
    const isSelfGenerated = lead.isSelfGenerated !== undefined
      ? Boolean(lead.isSelfGenerated)
      : (authorName === lead.advisorName);

    const leadPayload = {
      id: leadId,
      client_name: lead.clientName,
      phone: cleanPhone,
      origin: normalizeOriginChannel(lead.origin),
      project: lead.project || getLeadProject(lead) || '',
      campaign: lead.campaign || '',
      interest: lead.interest || '',
      advisor_id: lead.advisorId || null,
      advisor_name: lead.advisorName || 'Sin Asignar',
      status: lead.status || 'nuevo',
      is_self_generated: isSelfGenerated,
      mz: lead.mz || null,
      lote: lead.lote !== undefined && lead.lote !== null ? String(lead.lote) : null,
      lot_id: lead.lotId || null,
      lot_details: lead.lotDetails || null,
      lot_metraje: lead.lotMetraje !== undefined ? Number(lead.lotMetraje) : null,
      lot_price: lead.lotPrice !== undefined ? Number(lead.lotPrice) : null,
      sale_type: lead.saleType || null,
      estimated_amount: Number(lead.estimatedAmount) || 0,
      deposit_amount: Number(lead.depositAmount) || 0,
      initial_payment: Number(lead.initialPayment) || 0,
      checklist_data: lead.checklistData || null,
      created_at: now,
      updated_at: lead.updatedAt || now
    };

    const { data: savedLead, error: leadError } = await supabase
      .from('leads')
      .upsert(leadPayload, { onConflict: 'id' })
      .select()
      .single();

    if (leadError) {
      console.error('Error al guardar lead en Supabase:', leadError);
      throw leadError;
    }

    // Guardar actividades iniciales (reutilizando IDs si vienen de local)
    const activitiesToInsert = Array.isArray(lead.activities) && lead.activities.length > 0
      ? lead.activities.map((a, idx) => ({
          id: a.id || `act-${Date.now()}-${idx}`,
          lead_id: leadId,
          type: a.type || 'creacion',
          author: a.author || authorName,
          text: a.text || '',
          created_at: a.date || now
        }))
      : [
          {
            id: `act-${Date.now()}`,
            lead_id: leadId,
            type: 'creacion',
            author: authorName,
            text: isSelfGenerated
              ? `Lead registrado directamente por el asesor ${leadPayload.advisor_name} (Prospección propia).`
              : `Lead registrado en el sistema y asignado a ${leadPayload.advisor_name}.`,
            created_at: now
          },
          ...(initialNote ? [{
            id: `act-${Date.now() + 1}`,
            lead_id: leadId,
            type: 'nota',
            author: authorName,
            text: initialNote,
            created_at: now
          }] : [])
        ];

    const { error: actError } = await supabase
      .from('lead_activities')
      .upsert(activitiesToInsert, { onConflict: 'id' });

    if (actError) {
      console.error('Error al guardar actividades iniciales en Supabase:', actError);
    }

    // Notificación: si el asesor agregó el lead -> notificar a los administradores; si lo asignó el admin -> notificar al asesor
    const campaignInfo = leadPayload.campaign
      ? ` a través de la campaña "${leadPayload.campaign}" (Canal: ${leadPayload.origin})`
      : ` (Canal: ${leadPayload.origin})`;
    const projInfo = leadPayload.project ? ` para el proyecto "${leadPayload.project}"` : (leadPayload.interest ? ` para "${leadPayload.interest}"` : '');

    if (isSelfGenerated) {
      const { data: adminRows } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'admin')
        .neq('active', false);

      const adminIds = Array.isArray(adminRows) && adminRows.length > 0
        ? adminRows.map(a => a.id)
        : ['usr-1'];

      const adminNotifications = adminIds.map((adminId, idx) => ({
        id: `msg-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        advisor_id: adminId,
        lead_id: leadId,
        lead_name: leadPayload.client_name,
        phone: cleanPhone,
        project: leadPayload.project,
        campaign: leadPayload.campaign,
        interest: leadPayload.interest,
        origin: leadPayload.origin,
        text: `El asesor ${leadPayload.advisor_name} agregó un nuevo lead: ${leadPayload.client_name} (${formatWhatsAppDisplay(cleanPhone)})${projInfo}${campaignInfo}.`,
        read: false,
        created_at: now
      }));

      const { error: msgError } = await supabase.from('messages').insert(adminNotifications);
      if (msgError) {
        console.error('Error al guardar notificación para admin en Supabase:', msgError);
      }
    } else if (leadPayload.advisor_id) {
      const { error: msgError } = await supabase.from('messages').insert({
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        advisor_id: leadPayload.advisor_id,
        lead_id: leadId,
        lead_name: leadPayload.client_name,
        phone: cleanPhone,
        project: leadPayload.project,
        campaign: leadPayload.campaign,
        interest: leadPayload.interest,
        origin: leadPayload.origin,
        text: `Se asignó a ${leadPayload.advisor_name} el prospecto ${leadPayload.client_name} (${formatWhatsAppDisplay(cleanPhone)})${projInfo}${campaignInfo}.`,
        read: false,
        created_at: now
      });

      if (msgError) {
        console.error('Error al guardar notificación de asignación en Supabase:', msgError);
      }
    }

    return mapLeadRow(savedLead, activitiesToInsert.map(mapActivityRow));
  },

  async updateLead(id, updates, authorName = 'Sistema') {
    if (!supabase) return null;
    const now = new Date().toISOString();

    // Leer estado actual para detectar cambio real de asesor
    const { data: currentLead } = await supabase
      .from('leads')
      .select('advisor_id, client_name, phone, project, campaign, interest, origin')
      .eq('id', id)
      .maybeSingle();

    const payload = { updated_at: now };

    if (updates.clientName !== undefined) payload.client_name = updates.clientName;
    if (updates.phone !== undefined) payload.phone = normalizeWhatsAppContact(updates.phone);
    if (updates.origin !== undefined) payload.origin = normalizeOriginChannel(updates.origin);
    if (updates.project !== undefined) payload.project = updates.project;
    if (updates.campaign !== undefined) payload.campaign = updates.campaign;
    if (updates.interest !== undefined) payload.interest = updates.interest;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.estimatedAmount !== undefined) payload.estimated_amount = Number(updates.estimatedAmount);
    if (updates.depositAmount !== undefined) payload.deposit_amount = Number(updates.depositAmount);
    if (updates.initialPayment !== undefined) payload.initial_payment = Number(updates.initialPayment);
    if (updates.saleType !== undefined) payload.sale_type = updates.saleType;
    if (updates.mz !== undefined) payload.mz = updates.mz;
    if (updates.lote !== undefined) payload.lote = updates.lote !== null ? String(updates.lote) : null;
    if (updates.lotId !== undefined) payload.lot_id = updates.lotId;
    if (updates.lotDetails !== undefined) payload.lot_details = updates.lotDetails;
    if (updates.lotMetraje !== undefined) payload.lot_metraje = Number(updates.lotMetraje);
    if (updates.lotPrice !== undefined) payload.lot_price = Number(updates.lotPrice);
    if (updates.checklistData !== undefined) payload.checklist_data = updates.checklistData;

    if (updates.advisorId !== undefined) {
      payload.advisor_id = updates.advisorId;
      payload.advisor_name = updates.advisorName || 'Sin Asignar';
    }

    const { data, error } = await supabase
      .from('leads')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error al actualizar lead en Supabase:', error);
      throw error;
    }

    // Sincronizar nombre/teléfono en notificaciones asociadas a este lead
    if (updates.clientName !== undefined || updates.phone !== undefined) {
      const msgPatch = {};
      if (updates.clientName !== undefined) msgPatch.lead_name = data.client_name;
      if (updates.phone !== undefined) msgPatch.phone = data.phone;
      await supabase.from('messages').update(msgPatch).eq('lead_id', id);
    }

    // Notificación solo si cambió de asesor
    if (updates.advisorId && updates.advisorId !== currentLead?.advisor_id) {
      await supabase.from('messages').insert({
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        advisor_id: updates.advisorId,
        lead_id: id,
        lead_name: updates.clientName || data.client_name,
        phone: data.phone,
        project: data.project || '',
        campaign: data.campaign || '',
        interest: data.interest || '',
        origin: data.origin || '',
        text: `Reasignación: se asignó a ${data.advisor_name || 'un asesor'} el prospecto ${data.client_name} (${formatWhatsAppDisplay(data.phone)}) para su seguimiento.`,
        read: false,
        created_at: now
      });
    }

    return mapLeadRow(data);
  },

  async saveLeadChecklist(leadId, checklistData) {
    if (!supabase) return null;
    const now = new Date().toISOString();
    // Preservar __commissionData y __convenioData si existieran en respaldo dentro de checklist_data
    const { data: existing } = await supabase
      .from('leads')
      .select('checklist_data')
      .eq('id', leadId)
      .maybeSingle();

    const mergedChecklist = {
      ...(checklistData || {}),
      ...(existing?.checklist_data?.__commissionData && !checklistData?.__commissionData
        ? { __commissionData: existing.checklist_data.__commissionData }
        : {}),
      ...(existing?.checklist_data?.__convenioData && !checklistData?.__convenioData
        ? { __convenioData: existing.checklist_data.__convenioData }
        : {}),
      ...(existing?.checklist_data?.__expedienteData && !checklistData?.__expedienteData
        ? { __expedienteData: existing.checklist_data.__expedienteData }
        : {})
    };

    const { data, error } = await supabase
      .from('leads')
      .update({
        checklist_data: mergedChecklist,
        updated_at: now
      })
      .eq('id', leadId)
      .select()
      .single();

    if (error) {
      console.error('Error al guardar Check List en Supabase:', error);
      throw error;
    }
    return data;
  },

  async saveLeadConvenio(leadId, convenioData, existingChecklistData = null) {
    if (!supabase) return null;
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('leads')
      .update({
        convenio_data: convenioData,
        updated_at: now
      })
      .eq('id', leadId)
      .select()
      .single();

    if (!error) {
      return mapLeadRow(data);
    }

    // Respaldo automático si la columna convenio_data aún no ha sido migrada en Supabase
    const errText = `${error.message || ''} ${error.details || ''}`.toLowerCase();
    if (errText.includes('convenio_data')) {
      const { data: existing } = await supabase
        .from('leads')
        .select('checklist_data')
        .eq('id', leadId)
        .maybeSingle();

      const baseChecklist =
        (existing?.checklist_data && typeof existing.checklist_data === 'object' ? existing.checklist_data : null) ||
        (existingChecklistData && typeof existingChecklistData === 'object' ? existingChecklistData : {});

      const { data: fbData, error: fbError } = await supabase
        .from('leads')
        .update({
          checklist_data: { ...baseChecklist, __convenioData: convenioData },
          updated_at: now
        })
        .eq('id', leadId)
        .select()
        .single();

      if (fbError) {
        console.error('Error al guardar Convenio (respaldo) en Supabase:', fbError);
        throw fbError;
      }
      return mapLeadRow(fbData);
    }

    console.error('Error al guardar Convenio en Supabase:', error);
    throw error;
  },

  async saveLeadExpediente(leadId, expedienteData, existingChecklistData = null) {
    if (!supabase) return null;
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('leads')
      .update({
        expediente_data: expedienteData,
        updated_at: now
      })
      .eq('id', leadId)
      .select()
      .single();

    if (!error) {
      return mapLeadRow(data);
    }

    // Respaldo automático si la columna expediente_data aún no ha sido migrada en Supabase
    const errText = `${error.message || ''} ${error.details || ''}`.toLowerCase();
    if (errText.includes('expediente_data')) {
      const { data: existing } = await supabase
        .from('leads')
        .select('checklist_data')
        .eq('id', leadId)
        .maybeSingle();

      const baseChecklist =
        (existing?.checklist_data && typeof existing.checklist_data === 'object' ? existing.checklist_data : null) ||
        (existingChecklistData && typeof existingChecklistData === 'object' ? existingChecklistData : {});

      const { data: fbData, error: fbError } = await supabase
        .from('leads')
        .update({
          checklist_data: { ...baseChecklist, __expedienteData: expedienteData },
          updated_at: now
        })
        .eq('id', leadId)
        .select()
        .single();

      if (fbError) {
        console.error('Error al guardar Expediente (respaldo) en Supabase:', fbError);
        throw fbError;
      }
      return mapLeadRow(fbData);
    }

    console.error('Error al guardar Expediente en Supabase:', error);
    throw error;
  },

  async saveLeadCommission(leadId, commissionData, existingChecklistData = null) {
    if (!supabase) return null;
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('leads')
      .update({
        commission_data: commissionData,
        updated_at: now
      })
      .eq('id', leadId)
      .select()
      .single();

    if (!error) {
      return mapLeadRow(data);
    }

    // Respaldo automático si la columna commission_data aún no ha sido migrada en Supabase
    const errText = `${error.message || ''} ${error.details || ''}`.toLowerCase();
    if (errText.includes('commission_data')) {
      const { data: existing } = await supabase
        .from('leads')
        .select('checklist_data')
        .eq('id', leadId)
        .maybeSingle();

      const baseChecklist =
        (existing?.checklist_data && typeof existing.checklist_data === 'object' ? existing.checklist_data : null) ||
        (existingChecklistData && typeof existingChecklistData === 'object' ? existingChecklistData : {});

      const { data: fbData, error: fbError } = await supabase
        .from('leads')
        .update({
          checklist_data: { ...baseChecklist, __commissionData: commissionData },
          updated_at: now
        })
        .eq('id', leadId)
        .select()
        .single();

      if (fbError) {
        console.error('Error al guardar comisión (respaldo) en Supabase:', fbError);
        throw fbError;
      }
      return mapLeadRow(fbData);
    }

    console.error('Error al guardar seguimiento de comisiones en Supabase:', error);
    throw error;
  },

  async addLeadActivity(leadId, activity) {
    if (!supabase) return null;
    const now = activity.date || new Date().toISOString();
    const actId = activity.id || `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const actPayload = {
      id: actId,
      lead_id: leadId,
      type: activity.type || 'gestion',
      author: activity.author || 'Asesor',
      text: activity.text || '',
      previous_status: activity.previousStatus || null,
      new_status: activity.newStatus || null,
      deposit_amount: activity.depositAmount !== undefined ? Number(activity.depositAmount) : null,
      final_amount: activity.finalAmount !== undefined ? Number(activity.finalAmount) : null,
      sale_type: activity.saleType || null,
      initial_payment: activity.initialPayment !== undefined ? Number(activity.initialPayment) : null,
      project: activity.project || null,
      mz: activity.mz !== undefined ? String(activity.mz) : null,
      lote: activity.lote !== undefined ? String(activity.lote) : null,
      lot_id: activity.lotId || null,
      lot_details: activity.lotDetails || null,
      lot_metraje: activity.lotMetraje !== undefined ? Number(activity.lotMetraje) : null,
      lot_price: activity.lotPrice !== undefined ? Number(activity.lotPrice) : null,
      created_at: now
    };

    const { error: actError } = await supabase
      .from('lead_activities')
      .upsert(actPayload, { onConflict: 'id' });

    if (actError) {
      console.error('Error al agregar actividad en Supabase:', actError);
      throw actError;
    }

    // Actualizar campos derivados del lead en public.leads
    const leadUpdates = { updated_at: now };
    if (activity.newStatus) leadUpdates.status = activity.newStatus;
    if (activity.depositAmount !== undefined) leadUpdates.deposit_amount = Number(activity.depositAmount);
    if (activity.finalAmount !== undefined) leadUpdates.estimated_amount = Number(activity.finalAmount);
    if (activity.saleType !== undefined) leadUpdates.sale_type = activity.saleType;
    if (activity.initialPayment !== undefined) leadUpdates.initial_payment = Number(activity.initialPayment);
    if (activity.project) leadUpdates.project = activity.project;
    if (activity.mz !== undefined) leadUpdates.mz = String(activity.mz);
    if (activity.lote !== undefined) leadUpdates.lote = String(activity.lote);
    if (activity.lotId !== undefined) leadUpdates.lot_id = activity.lotId;
    if (activity.lotDetails !== undefined) leadUpdates.lot_details = activity.lotDetails;
    if (activity.lotMetraje !== undefined) leadUpdates.lot_metraje = Number(activity.lotMetraje);
    if (activity.lotPrice !== undefined) leadUpdates.lot_price = Number(activity.lotPrice);
    if (activity.interest !== undefined) leadUpdates.interest = activity.interest;

    const { data: updatedLead, error: leadUpdateError } = await supabase
      .from('leads')
      .update(leadUpdates)
      .eq('id', leadId)
      .select()
      .single();

    if (leadUpdateError) {
      console.error('Error al actualizar estado del lead en Supabase:', leadUpdateError);
      throw leadUpdateError;
    }

    return mapLeadRow(updatedLead);
  },

  async deleteLead(id) {
    if (!supabase) return null;
    const { error } = await supabase
      .from('leads')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error al eliminar lead en Supabase:', error);
      throw error;
    }
    return true;
  },

  // --- 4. MENSAJES DE BANDEJA ---
  async getMessages() {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error al obtener mensajes en Supabase:', error);
      return null;
    }
    return (data || []).map(mapMessageRow);
  },

  async markMessageAsRead(messageId) {
    if (!supabase) return null;
    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('id', messageId);

    if (error) {
      console.error('Error al marcar mensaje como leído en Supabase:', error);
      throw error;
    }
    return true;
  },

  async markAllMessagesAsRead(advisorId = null) {
    if (!supabase) return null;
    let query = supabase.from('messages').update({ read: true }).eq('read', false);
    if (advisorId) {
      query = query.eq('advisor_id', advisorId);
    }
    const { error } = await query;
    if (error) {
      console.error('Error al marcar todos los mensajes como leídos en Supabase:', error);
      throw error;
    }
    return true;
  },

  async deleteMessage(messageId) {
    if (!supabase) return null;
    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('id', messageId);

    if (error) {
      console.error('Error al borrar mensaje en Supabase:', error);
      throw error;
    }
    return true;
  },

  // --- 5. CONFIGURACIÓN DE EMPRESA Y SUPABASE STORAGE ---
  async getCompanySettings() {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('company_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      console.error('Error al obtener configuración de empresa en Supabase:', error);
      return null;
    }
    if (!data) return null;
    return mapCompanySettingsRow(data);
  },

  async saveCompanySettings(settings) {
    if (!supabase) return null;
    const now = new Date().toISOString();
    const payload = {
      id: 'default',
      commercial_name: settings.commercialName,
      business_name: settings.businessName,
      ruc: settings.ruc,
      slogan: settings.slogan,
      logo_url: settings.logo || '',
      address: settings.address,
      city: settings.city,
      phone: settings.phone,
      email: settings.email,
      website: settings.website,
      currency: settings.currency || 'PEN',
      default_lot_size: settings.defaultLotSize,
      reservation_days: Number(settings.reservationDays) || 7,
      welcome_whatsapp_message: settings.welcomeWhatsAppMessage,
      updated_at: now
    };

    const { data, error } = await supabase
      .from('company_settings')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      console.error('Error al guardar configuración de empresa en Supabase:', error);
      throw error;
    }
    return mapCompanySettingsRow(data);
  },

  // Subir archivo a Supabase Storage (Bucket público 'ecosol-assets')
  async uploadFile(file, folder = 'logos') {
    if (!supabase) return null;
    const fileExt = file.name ? file.name.split('.').pop() : 'png';
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('ecosol-assets')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (uploadError) {
      console.error('Error al subir archivo a Supabase Storage:', uploadError);
      throw uploadError;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('ecosol-assets')
      .getPublicUrl(fileName);

    return publicUrl;
  },

  // --- 5B. INVENTARIO DE LOTES POR PROYECTO (EXCEL -> SUPABASE) ---
  async getLotInventories() {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('lot_inventories')
      .select('project, lots, total_count, updated_by, updated_at');

    if (error) {
      // Si la tabla todavía no existe en un despliegue anterior, no romper la app
      console.warn('No se pudo leer lot_inventories de Supabase (se usa catálogo local):', error.message);
      return null;
    }

    const result = {};
    (data || []).forEach(row => {
      if (row.project && Array.isArray(row.lots) && row.lots.length > 0) {
        result[row.project] = {
          lots: row.lots,
          totalCount: row.total_count || row.lots.length,
          updatedBy: row.updated_by || 'Administrador',
          updatedAt: row.updated_at
        };
      }
    });
    return result;
  },

  // Descarga solo los inventarios cuyo updated_at cambió (ahorro >90% de Egress en Supabase Free)
  async getLotInventoriesIfChanged(knownMeta = {}) {
    if (!supabase) return null;
    const { data: metaRows, error: metaError } = await supabase
      .from('lot_inventories')
      .select('project, updated_at');

    if (metaError) {
      console.warn('No se pudo leer lot_inventories de Supabase (se usa catálogo local):', metaError.message);
      return null;
    }

    const presentProjects = new Set((metaRows || []).map((r) => r.project).filter(Boolean));
    const projectsToFetch = (metaRows || [])
      .filter((r) => r.project && (!knownMeta[r.project]?.updatedAt || knownMeta[r.project].updatedAt !== r.updated_at))
      .map((r) => r.project);

    if (projectsToFetch.length === 0) {
      return { unchanged: true, presentProjects: Array.from(presentProjects) };
    }

    const { data, error } = await supabase
      .from('lot_inventories')
      .select('project, lots, total_count, updated_by, updated_at')
      .in('project', projectsToFetch);

    if (error) {
      console.warn('Error descargando inventarios actualizados de Supabase:', error.message);
      return null;
    }

    const result = { presentProjects: Array.from(presentProjects) };
    (data || []).forEach((row) => {
      if (row.project && Array.isArray(row.lots) && row.lots.length > 0) {
        result[row.project] = {
          lots: row.lots,
          totalCount: row.total_count || row.lots.length,
          updatedBy: row.updated_by || 'Administrador',
          updatedAt: row.updated_at
        };
      }
    });
    return result;
  },

  async saveLotInventory(project, lots, updatedBy = 'Administrador') {
    if (!supabase) return null;
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('lot_inventories')
      .upsert(
        {
          project,
          lots,
          total_count: Array.isArray(lots) ? lots.length : 0,
          updated_by: updatedBy,
          updated_at: now
        },
        { onConflict: 'project' }
      )
      .select('project, total_count, updated_by, updated_at')
      .single();

    if (error) {
      console.error('Error al guardar inventario de lotes en Supabase:', error);
      throw error;
    }
    return data;
  },

  // --- 6. SEMILLA INICIAL SEGURA (SIN DATOS DEMO DE LEADS) ---
  async seedInitialDataIfEmpty() {
    if (!supabase) return;
    try {
      const [{ count: usersCount }, { count: campsCount }, { data: settingsRow }] = await Promise.all([
        supabase.from('users').select('id', { count: 'exact', head: true }),
        supabase.from('campaigns').select('id', { count: 'exact', head: true }),
        supabase.from('company_settings').select('id').eq('id', 'default').maybeSingle()
      ]);

      const tasks = [];

      if (!settingsRow) {
        tasks.push(
          supabase.from('company_settings').upsert({
            id: 'default',
            commercial_name: DEFAULT_COMPANY_SETTINGS.commercialName,
            business_name: DEFAULT_COMPANY_SETTINGS.businessName,
            ruc: DEFAULT_COMPANY_SETTINGS.ruc,
            slogan: DEFAULT_COMPANY_SETTINGS.slogan,
            logo_url: DEFAULT_COMPANY_SETTINGS.logo || '',
            address: DEFAULT_COMPANY_SETTINGS.address,
            city: DEFAULT_COMPANY_SETTINGS.city,
            phone: DEFAULT_COMPANY_SETTINGS.phone,
            email: DEFAULT_COMPANY_SETTINGS.email,
            website: DEFAULT_COMPANY_SETTINGS.website,
            currency: DEFAULT_COMPANY_SETTINGS.currency,
            default_lot_size: DEFAULT_COMPANY_SETTINGS.defaultLotSize,
            reservation_days: DEFAULT_COMPANY_SETTINGS.reservationDays,
            welcome_whatsapp_message: DEFAULT_COMPANY_SETTINGS.welcomeWhatsAppMessage
          }, { onConflict: 'id', ignoreDuplicates: true })
        );
      }

      if (usersCount === 0) {
        tasks.push(
          supabase.from('users').upsert(
            INITIAL_USERS.map(u => ({
              id: u.id,
              name: u.name,
              email: u.email,
              phone: u.phone,
              role: u.role,
              active: u.active,
              avatar_color: u.avatarColor,
              photo: u.photo || '',
              password_hash: u.passwordHash || DEFAULT_INITIAL_PASSWORD_HASH
            })),
            { onConflict: 'id', ignoreDuplicates: true }
          )
        );
      }

      if (campsCount === 0) {
        tasks.push(
          supabase.from('campaigns').upsert(
            INITIAL_CAMPAIGNS.map(c => ({
              id: c.id,
              name: c.name,
              color: c.color,
              channels: c.channels,
              active: c.active
            })),
            { onConflict: 'id', ignoreDuplicates: true }
          )
        );
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }
    } catch (err) {
      console.warn('Verificación inicial de Supabase diferida:', err);
    }
  },

  async getLeadById(leadId) {
    if (!supabase || !leadId) return null;
    const [leadRes, actsRes] = await Promise.all([
      supabase.from('leads').select('*').eq('id', leadId).maybeSingle(),
      supabase.from('lead_activities').select('*').eq('lead_id', leadId).order('created_at', { ascending: false })
    ]);
    if (leadRes.error || !leadRes.data) return null;
    const acts = (actsRes.data || []).map(mapActivityRow);
    return mapLeadRow(leadRes.data, acts);
  },

  // --- 7. REALTIME SUBSCRIPTIONS (INCREMENTAL PARA MÍNIMO CONSUMO DE EGRESS) ---
  subscribeToRealtime({ onLeadDelta, onMessageDelta, onLeads, onMessages, onUsers, onCampaigns, onCompanySettings, onLotInventories, onReconnect } = {}) {
    if (!supabase) return () => {};

    const timers = {};
    let hadSubscribedOnce = false;
    const debounce = (key, fn, delay = 250) => {
      if (timers[key]) clearTimeout(timers[key]);
      timers[key] = setTimeout(fn, delay);
    };

    const channel = supabase
      .channel('ecosol-crm-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, (payload) => {
        if (onLeadDelta) {
          if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId) {
              onLeadDelta({ event: 'DELETE', id: deletedId });
            } else if (onLeads) {
              // Respaldo si Postgres no tenía REPLICA IDENTITY FULL en DELETE
              debounce('leads', async () => {
                const data = await supabaseService.getLeads();
                if (data !== null) onLeads(data);
              }, 150);
            }
            return;
          }
          const changedId = payload.new?.id;
          if (!changedId) return;
          debounce(`lead-${changedId}`, async () => {
            const single = await supabaseService.getLeadById(changedId);
            if (single) onLeadDelta({ event: payload.eventType, lead: single });
          }, 200);
        } else if (onLeads) {
          debounce('leads', async () => {
            const data = await supabaseService.getLeads();
            if (data !== null) onLeads(data);
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lead_activities' }, (payload) => {
        const affectedLeadId = payload.new?.lead_id || payload.old?.lead_id;
        if (onLeadDelta && affectedLeadId) {
          debounce(`lead-${affectedLeadId}`, async () => {
            const single = await supabaseService.getLeadById(affectedLeadId);
            if (single) onLeadDelta({ event: 'UPDATE', lead: single });
          }, 200);
        } else if (onLeads) {
          debounce('leads', async () => {
            const data = await supabaseService.getLeads();
            if (data !== null) onLeads(data);
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        if (onMessageDelta) {
          if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId) onMessageDelta({ event: 'DELETE', id: deletedId });
          } else if (payload.new?.id) {
            onMessageDelta({ event: payload.eventType, message: mapMessageRow(payload.new) });
          }
        } else if (onMessages) {
          debounce('messages', async () => {
            const data = await supabaseService.getMessages();
            if (data !== null) onMessages(data);
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        if (!onUsers) return;
        debounce('users', async () => {
          const data = await supabaseService.getUsers();
          if (data !== null) onUsers(data);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaigns' }, () => {
        if (!onCampaigns) return;
        debounce('campaigns', async () => {
          const data = await supabaseService.getCampaigns();
          if (data !== null) onCampaigns(data);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_settings' }, () => {
        if (!onCompanySettings) return;
        debounce('company_settings', async () => {
          const data = await supabaseService.getCompanySettings();
          if (data !== null) onCompanySettings(data);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lot_inventories' }, () => {
        if (!onLotInventories) return;
        debounce('lot_inventories', async () => {
          const data = await supabaseService.getLotInventories();
          if (data !== null) onLotInventories(data);
        });
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          if (hadSubscribedOnce && onReconnect) {
            onReconnect();
          }
          hadSubscribedOnce = true;
        }
      });

    return () => {
      Object.values(timers).forEach(clearTimeout);
      supabase.removeChannel(channel);
    };
  }
};
