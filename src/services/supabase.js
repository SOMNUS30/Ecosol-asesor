import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = () => {
  return Boolean(
    supabaseUrl && 
    supabaseAnonKey && 
    supabaseUrl !== 'https://tu-proyecto.supabase.co' &&
    supabaseAnonKey !== 'tu-anon-key'
  );
};

export const supabase = isSupabaseConfigured() 
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

// ============================================================
// SUPABASE API SERVICE FOR ECOSOL INMOBILIARIA
// ============================================================

export const supabaseService = {
  // --- 1. USUARIOS Y ASESORES ---
  async getUsers() {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: true });
    
    if (error) {
      console.error('Error al obtener usuarios de Supabase:', error);
      return null;
    }
    return data.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      active: u.active,
      avatarColor: u.avatar_color,
      photo: u.photo,
      createdAt: u.created_at
    }));
  },

  async saveUser(user) {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('users')
      .upsert({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        active: user.active ?? true,
        avatar_color: user.avatarColor || '#059669',
        photo: user.photo,
        created_at: user.createdAt || new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error al guardar usuario en Supabase:', error);
      throw error;
    }
    return data;
  },

  async updateUser(id, updates) {
    if (!supabase) return null;
    const payload = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.email !== undefined) payload.email = updates.email;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.active !== undefined) payload.active = updates.active;
    if (updates.avatarColor !== undefined) payload.avatar_color = updates.avatarColor;
    if (updates.photo !== undefined) payload.photo = updates.photo;

    const { data, error } = await supabase
      .from('users')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error al actualizar usuario en Supabase:', error);
      throw error;
    }
    return data;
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

  // --- 2. LEADS Y ACTIVIDADES ---
  async getLeads() {
    if (!supabase) return null;
    
    // Obtener leads y sus actividades ordenadas
    const { data: leadsData, error: leadsError } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });

    if (leadsError) {
      console.error('Error al obtener leads de Supabase:', leadsError);
      return null;
    }

    const { data: activitiesData, error: actsError } = await supabase
      .from('lead_activities')
      .select('*')
      .order('created_at', { ascending: false });

    if (actsError) {
      console.error('Error al obtener actividades de Supabase:', actsError);
    }

    const activitiesByLead = {};
    (activitiesData || []).forEach(act => {
      if (!activitiesByLead[act.lead_id]) activitiesByLead[act.lead_id] = [];
      activitiesByLead[act.lead_id].push({
        id: act.id,
        type: act.type,
        author: act.author,
        text: act.text,
        previousStatus: act.previous_status,
        newStatus: act.new_status,
        depositAmount: act.deposit_amount,
        finalAmount: act.final_amount,
        date: act.created_at
      });
    });

    return leadsData.map(l => ({
      id: l.id,
      clientName: l.client_name,
      phone: l.phone,
      origin: l.origin,
      interest: l.interest,
      advisorId: l.advisor_id,
      advisorName: l.advisor_name,
      status: l.status,
      estimatedAmount: Number(l.estimated_amount) || 0,
      depositAmount: Number(l.deposit_amount) || 0,
      createdAt: l.created_at,
      updatedAt: l.updated_at,
      activities: activitiesByLead[l.id] || []
    }));
  },

  async saveLead(lead, initialNote = '', authorName = 'Administrador') {
    if (!supabase) return null;
    const now = new Date().toISOString();
    const leadId = lead.id || `lead-${Date.now()}`;

    const leadPayload = {
      id: leadId,
      client_name: lead.clientName,
      phone: lead.phone.replace(/[^0-9]/g, ''),
      origin: lead.origin || 'WhatsApp Inmobiliaria',
      interest: lead.interest || '',
      advisor_id: lead.advisorId || null,
      advisor_name: lead.advisorName || 'Sin Asignar',
      status: lead.status || 'nuevo',
      estimated_amount: Number(lead.estimatedAmount) || 0,
      deposit_amount: Number(lead.depositAmount) || 0,
      created_at: lead.createdAt || now,
      updated_at: now
    };

    const { data: savedLead, error: leadError } = await supabase
      .from('leads')
      .insert(leadPayload)
      .select()
      .single();

    if (leadError) {
      console.error('Error al guardar lead en Supabase:', leadError);
      throw leadError;
    }

    // Guardar actividades iniciales
    const isSelfGenerated = authorName === lead.advisorName || lead.isSelfGenerated;
    const activitiesToInsert = [
      {
        id: `act-${Date.now()}`,
        lead_id: leadId,
        type: 'creacion',
        author: authorName,
        text: isSelfGenerated
          ? `Lead registrado directamente por el asesor ${lead.advisorName} (Prospección propia).`
          : `Lead registrado en el sistema y asignado a ${lead.advisorName}.`,
        created_at: now
      }
    ];

    if (initialNote) {
      activitiesToInsert.push({
        id: `act-${Date.now() + 1}`,
        lead_id: leadId,
        type: 'nota',
        author: authorName,
        text: initialNote,
        created_at: now
      });
    }

    await supabase.from('lead_activities').insert(activitiesToInsert);

    // Si tiene asesor, generar notificación en la tabla messages
    if (lead.advisorId) {
      await supabase.from('messages').insert({
        id: `msg-${Date.now()}`,
        advisor_id: lead.advisorId,
        lead_id: leadId,
        lead_name: lead.clientName,
        phone: leadPayload.phone,
        interest: lead.interest,
        origin: lead.origin,
        text: isSelfGenerated
          ? `¡Has registrado un nuevo prospecto propio! ${lead.clientName} (+${leadPayload.phone}) para "${lead.interest}".`
          : `¡Nuevo número para gestionar! Se te asignó a ${lead.clientName} (+${leadPayload.phone}) para el proyecto "${lead.interest}".`,
        read: false,
        created_at: now
      });
    }

    return {
      ...savedLead,
      clientName: savedLead.client_name,
      advisorId: savedLead.advisor_id,
      advisorName: savedLead.advisor_name,
      estimatedAmount: Number(savedLead.estimated_amount),
      depositAmount: Number(savedLead.deposit_amount),
      createdAt: savedLead.created_at,
      updatedAt: savedLead.updated_at,
      activities: activitiesToInsert.map(a => ({ ...a, date: a.created_at }))
    };
  },

  async updateLead(id, updates, authorName = 'Sistema') {
    if (!supabase) return null;
    const now = new Date().toISOString();
    const payload = { updated_at: now };

    if (updates.clientName !== undefined) payload.client_name = updates.clientName;
    if (updates.phone !== undefined) payload.phone = updates.phone.replace(/[^0-9]/g, '');
    if (updates.origin !== undefined) payload.origin = updates.origin;
    if (updates.interest !== undefined) payload.interest = updates.interest;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.estimatedAmount !== undefined) payload.estimated_amount = Number(updates.estimatedAmount);
    if (updates.depositAmount !== undefined) payload.deposit_amount = Number(updates.depositAmount);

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

    // Notificación en caso de reasignación
    if (updates.advisorId) {
      await supabase.from('messages').insert({
        id: `msg-${Date.now()}`,
        advisor_id: updates.advisorId,
        lead_id: id,
        lead_name: updates.clientName || data.client_name,
        phone: data.phone,
        interest: data.interest,
        origin: data.origin,
        text: `¡Reasignación de lead! Se te ha reasignado a ${data.client_name} (+${data.phone}) para su seguimiento.`,
        read: false,
        created_at: now
      });
    }

    return data;
  },

  async addLeadActivity(leadId, activity) {
    if (!supabase) return null;
    const now = new Date().toISOString();
    const actId = `act-${Date.now()}`;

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
      created_at: now
    };

    const { error: actError } = await supabase
      .from('lead_activities')
      .insert(actPayload);

    if (actError) {
      console.error('Error al agregar actividad en Supabase:', actError);
      throw actError;
    }

    // Si la actividad cambia estado o montos del lead, actualizar la tabla leads
    const leadUpdates = { updated_at: now };
    if (activity.newStatus) leadUpdates.status = activity.newStatus;
    if (activity.depositAmount !== undefined) leadUpdates.deposit_amount = Number(activity.depositAmount);
    if (activity.finalAmount !== undefined) leadUpdates.estimated_amount = Number(activity.finalAmount);

    const { data: updatedLead, error: leadUpdateError } = await supabase
      .from('leads')
      .update(leadUpdates)
      .eq('id', leadId)
      .select()
      .single();

    if (leadUpdateError) {
      console.error('Error al actualizar estado del lead en Supabase:', leadUpdateError);
    }

    return updatedLead;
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

  // --- 3. MENSAJES DE BANDEJA ---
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

    return data.map(m => ({
      id: m.id,
      advisorId: m.advisor_id,
      leadId: m.lead_id,
      leadName: m.lead_name,
      phone: m.phone,
      interest: m.interest,
      origin: m.origin,
      text: m.text,
      read: m.read,
      date: m.created_at
    }));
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
    let query = supabase.from('messages').update({ read: true });
    if (advisorId) {
      query = query.eq('advisor_id', advisorId);
    } else {
      query = query.neq('id', 'dummy');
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

  // --- 4. CONFIGURACIÓN DE EMPRESA Y STORAGE ---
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

    return {
      commercialName: data.commercial_name,
      businessName: data.business_name,
      ruc: data.ruc,
      slogan: data.slogan,
      logo: data.logo_url,
      address: data.address,
      city: data.city,
      phone: data.phone,
      email: data.email,
      website: data.website,
      currency: data.currency,
      defaultLotSize: data.default_lot_size,
      reservationDays: data.reservation_days,
      welcomeWhatsAppMessage: data.welcome_whatsapp_message,
      updatedAt: data.updated_at
    };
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
      logo_url: settings.logo,
      address: settings.address,
      city: settings.city,
      phone: settings.phone,
      email: settings.email,
      website: settings.website,
      currency: settings.currency,
      default_lot_size: settings.defaultLotSize,
      reservation_days: settings.reservationDays,
      welcome_whatsapp_message: settings.welcomeWhatsAppMessage,
      updated_at: now
    };

    const { data, error } = await supabase
      .from('company_settings')
      .upsert(payload)
      .select()
      .single();

    if (error) {
      console.error('Error al guardar configuración de empresa en Supabase:', error);
      throw error;
    }
    return data;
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
  }
};
