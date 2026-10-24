import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy,
  where
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { 
  INITIAL_USERS, 
  INITIAL_LEADS, 
  INITIAL_MESSAGES, 
  DEFAULT_COMPANY_SETTINGS, 
  normalizeOriginChannel 
} from './storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const isFirebaseConfigured = () => {
  return Boolean(
    firebaseConfig.apiKey && 
    firebaseConfig.projectId && 
    firebaseConfig.apiKey !== 'tu-api-key' &&
    firebaseConfig.projectId !== 'tu-project-id'
  );
};

// Initialize Firebase App
export const app = isFirebaseConfigured() 
  ? (!getApps().length ? initializeApp(firebaseConfig) : getApp())
  : null;

export const db = app ? getFirestore(app) : null;
export const storageRef = app ? getStorage(app) : null;

// ============================================================
// FIREBASE FIRESTORE & STORAGE API SERVICE FOR ECOSOL CRM
// ============================================================

export const firebaseService = {
  // --- 1. USUARIOS Y ASESORES ---
  async getUsers() {
    if (!db) return null;
    try {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'asc'));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return [];
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      console.error('Error al obtener usuarios de Firebase:', err);
      return null;
    }
  },

  async saveUser(user) {
    if (!db) return null;
    try {
      const userDocRef = doc(db, 'users', user.id);
      const payload = {
        id: user.id,
        name: user.name,
        email: user.email || '',
        phone: user.phone || '',
        role: user.role || 'asesor',
        active: user.active ?? true,
        avatarColor: user.avatarColor || '#059669',
        photo: user.photo || '',
        createdAt: user.createdAt || new Date().toISOString()
      };
      await setDoc(userDocRef, payload, { merge: true });
      return payload;
    } catch (err) {
      console.error('Error al guardar usuario en Firebase:', err);
      throw err;
    }
  },

  async updateUser(id, updates) {
    if (!db) return null;
    try {
      const userDocRef = doc(db, 'users', id);
      await updateDoc(userDocRef, updates);
      const updatedSnap = await getDoc(userDocRef);
      return { id, ...updatedSnap.data() };
    } catch (err) {
      console.error('Error al actualizar usuario en Firebase:', err);
      throw err;
    }
  },

  async deleteUser(id) {
    if (!db) return null;
    try {
      await deleteDoc(doc(db, 'users', id));
      return true;
    } catch (err) {
      console.error('Error al eliminar usuario en Firebase:', err);
      throw err;
    }
  },

  // --- 2. LEADS Y BITÁCORA ---
  async getLeads() {
    if (!db) return null;
    try {
      const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return [];
      return snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          origin: normalizeOriginChannel(data.origin),
          estimatedAmount: Number(data.estimatedAmount) || 0,
          depositAmount: Number(data.depositAmount) || 0,
          activities: Array.isArray(data.activities) ? data.activities : []
        };
      });
    } catch (err) {
      console.error('Error al obtener leads de Firebase:', err);
      return null;
    }
  },

  async saveLead(lead, initialNote = '', authorName = 'Administrador') {
    if (!db) return null;
    try {
      const leadId = lead.id || `lead-${Date.now()}`;
      const cleanPhone = (lead.phone || '').replace(/[^0-9]/g, '');
      const now = new Date().toISOString();
      const isSelfGenerated = authorName === lead.advisorName || lead.isSelfGenerated;

      const activities = [
        {
          id: `act-${Date.now()}`,
          type: 'creacion',
          author: authorName,
          text: isSelfGenerated
            ? `Lead registrado directamente por el asesor ${lead.advisorName} (Prospección propia).`
            : `Lead registrado en el sistema y asignado a ${lead.advisorName || 'Asesor'}.`,
          date: now
        },
        ...(initialNote ? [{
          id: `act-${Date.now() + 1}`,
          type: 'nota',
          author: authorName,
          text: initialNote,
          date: now
        }] : [])
      ];

      const leadPayload = {
        id: leadId,
        clientName: lead.clientName || 'Sin Nombre',
        phone: cleanPhone,
        origin: normalizeOriginChannel(lead.origin),
        interest: lead.interest || '',
        advisorId: lead.advisorId || null,
        advisorName: lead.advisorName || 'Sin Asignar',
        status: lead.status || 'nuevo',
        estimatedAmount: Number(lead.estimatedAmount) || 0,
        depositAmount: Number(lead.depositAmount) || 0,
        createdAt: lead.createdAt || now,
        updatedAt: now,
        activities
      };

      await setDoc(doc(db, 'leads', leadId), leadPayload);

      // Si tiene asesor asignado, crear la notificación en 'messages'
      if (leadPayload.advisorId) {
        const msgId = `msg-${Date.now()}`;
        await setDoc(doc(db, 'messages', msgId), {
          id: msgId,
          advisorId: leadPayload.advisorId,
          leadId,
          leadName: leadPayload.clientName,
          phone: cleanPhone,
          interest: leadPayload.interest,
          origin: leadPayload.origin,
          text: isSelfGenerated
            ? `¡Has registrado un nuevo prospecto propio! ${leadPayload.clientName} (+${cleanPhone}) para "${leadPayload.interest}".`
            : `¡Nuevo número para gestionar! Se te asignó a ${leadPayload.clientName} (+${cleanPhone}) para el proyecto "${leadPayload.interest}".`,
          read: false,
          date: now
        });
      }

      return leadPayload;
    } catch (err) {
      console.error('Error al guardar lead en Firebase:', err);
      throw err;
    }
  },

  async updateLead(id, updates, authorName = 'Sistema') {
    if (!db) return null;
    try {
      const now = new Date().toISOString();
      const leadDocRef = doc(db, 'leads', id);
      const currentSnap = await getDoc(leadDocRef);
      const currentData = currentSnap.exists() ? currentSnap.data() : {};

      const payload = {
        ...updates,
        updatedAt: now
      };
      if (updates.phone) {
        payload.phone = updates.phone.replace(/[^0-9]/g, '');
      }
      if (updates.origin) {
        payload.origin = normalizeOriginChannel(updates.origin);
      }
      if (updates.estimatedAmount !== undefined) {
        payload.estimatedAmount = Number(updates.estimatedAmount);
      }
      if (updates.depositAmount !== undefined) {
        payload.depositAmount = Number(updates.depositAmount);
      }

      await updateDoc(leadDocRef, payload);

      // Si cambió de asesor, registrar notificación
      if (updates.advisorId && updates.advisorId !== currentData.advisorId) {
        const msgId = `msg-${Date.now()}`;
        await setDoc(doc(db, 'messages', msgId), {
          id: msgId,
          advisorId: updates.advisorId,
          leadId: id,
          leadName: updates.clientName || currentData.clientName,
          phone: updates.phone || currentData.phone,
          interest: updates.interest || currentData.interest,
          origin: updates.origin || currentData.origin,
          text: `¡Reasignación de lead! Se te ha reasignado a ${currentData.clientName} (+${currentData.phone}) para su seguimiento.`,
          read: false,
          date: now
        });
      }

      const updatedSnap = await getDoc(leadDocRef);
      return { id, ...updatedSnap.data() };
    } catch (err) {
      console.error('Error al actualizar lead en Firebase:', err);
      throw err;
    }
  },

  async addLeadActivity(leadId, activity) {
    if (!db) return null;
    try {
      const now = new Date().toISOString();
      const leadDocRef = doc(db, 'leads', leadId);
      const currentSnap = await getDoc(leadDocRef);
      if (!currentSnap.exists()) return null;

      const currentData = currentSnap.data();
      const newActivity = {
        id: `act-${Date.now()}`,
        date: now,
        ...activity
      };

      const updatedActivities = [newActivity, ...(currentData.activities || [])];
      const updates = {
        activities: updatedActivities,
        updatedAt: now,
        ...(activity.newStatus ? { status: activity.newStatus } : {}),
        ...(activity.depositAmount !== undefined ? { depositAmount: Number(activity.depositAmount) } : {}),
        ...(activity.finalAmount !== undefined ? { estimatedAmount: Number(activity.finalAmount) } : {})
      };

      await updateDoc(leadDocRef, updates);
      return { id: leadId, ...currentData, ...updates };
    } catch (err) {
      console.error('Error al agregar actividad en Firebase:', err);
      throw err;
    }
  },

  async deleteLead(id) {
    if (!db) return null;
    try {
      await deleteDoc(doc(db, 'leads', id));
      return true;
    } catch (err) {
      console.error('Error al eliminar lead en Firebase:', err);
      throw err;
    }
  },

  // --- 3. MENSAJES Y NOTIFICACIONES ---
  async getMessages() {
    if (!db) return null;
    try {
      const q = query(collection(db, 'messages'), orderBy('date', 'desc'));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return [];
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      console.error('Error al obtener mensajes en Firebase:', err);
      return null;
    }
  },

  async markMessageAsRead(messageId) {
    if (!db) return null;
    try {
      await updateDoc(doc(db, 'messages', messageId), { read: true });
      return true;
    } catch (err) {
      console.error('Error al marcar mensaje como leído en Firebase:', err);
      throw err;
    }
  },

  async markAllMessagesAsRead(advisorId = null) {
    if (!db) return null;
    try {
      let q = collection(db, 'messages');
      if (advisorId) {
        q = query(q, where('advisorId', '==', advisorId));
      }
      const snapshot = await getDocs(q);
      const updates = snapshot.docs.map(d => updateDoc(d.ref, { read: true }));
      await Promise.all(updates);
      return true;
    } catch (err) {
      console.error('Error al marcar todos los mensajes como leídos en Firebase:', err);
      throw err;
    }
  },

  async deleteMessage(messageId) {
    if (!db) return null;
    try {
      await deleteDoc(doc(db, 'messages', messageId));
      return true;
    } catch (err) {
      console.error('Error al eliminar mensaje en Firebase:', err);
      throw err;
    }
  },

  // --- 4. CONFIGURACIÓN DE EMPRESA Y STORAGE ---
  async getCompanySettings() {
    if (!db) return null;
    try {
      const snap = await getDoc(doc(db, 'company_settings', 'default'));
      if (!snap.exists()) return null;
      return snap.data();
    } catch (err) {
      console.error('Error al obtener configuración de empresa en Firebase:', err);
      return null;
    }
  },

  async saveCompanySettings(settings) {
    if (!db) return null;
    try {
      const now = new Date().toISOString();
      const payload = {
        ...DEFAULT_COMPANY_SETTINGS,
        ...settings,
        updatedAt: now
      };
      await setDoc(doc(db, 'company_settings', 'default'), payload, { merge: true });
      return payload;
    } catch (err) {
      console.error('Error al guardar configuración de empresa en Firebase:', err);
      throw err;
    }
  },

  // Subir archivo a Firebase Storage (Bucket público en Firebase)
  async uploadFile(file, folder = 'logos') {
    if (!storageRef) return null;
    try {
      const fileExt = file.name ? file.name.split('.').pop() : 'png';
      const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const fileRef = ref(storageRef, fileName);

      await uploadBytes(fileRef, file);
      const downloadURL = await getDownloadURL(fileRef);
      return downloadURL;
    } catch (err) {
      console.error('Error al subir archivo a Firebase Storage:', err);
      throw err;
    }
  },

  // --- 5. SUSCRIPCIÓN EN TIEMPO REAL (Nativo en Firebase con onSnapshot) ---
  subscribeToLeads(onData) {
    if (!db) return () => {};
    try {
      const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
      return onSnapshot(q, (snapshot) => {
        const leads = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data(),
          origin: normalizeOriginChannel(d.data().origin)
        }));
        onData(leads);
      }, (err) => {
        console.warn('Realtime snapshot error en leads:', err);
      });
    } catch (err) {
      console.warn('Error iniciando suscripción realtime en leads:', err);
      return () => {};
    }
  },

  subscribeToMessages(onData) {
    if (!db) return () => {};
    try {
      const q = query(collection(db, 'messages'), orderBy('date', 'desc'));
      return onSnapshot(q, (snapshot) => {
        const msgs = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));
        onData(msgs);
      }, (err) => {
        console.warn('Realtime snapshot error en messages:', err);
      });
    } catch (err) {
      console.warn('Error iniciando suscripción realtime en messages:', err);
      return () => {};
    }
  },

  // Semilla inicial si la base de datos está vacía
  async seedInitialDataIfEmpty() {
    if (!db) return;
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      if (usersSnap.empty) {
        console.log('Inicializando datos demo en Firebase Firestore...');
        await Promise.all([
          ...INITIAL_USERS.map(u => setDoc(doc(db, 'users', u.id), u)),
          ...INITIAL_LEADS.map(l => setDoc(doc(db, 'leads', l.id), l)),
          ...INITIAL_MESSAGES.map(m => setDoc(doc(db, 'messages', m.id), m)),
          setDoc(doc(db, 'company_settings', 'default'), DEFAULT_COMPANY_SETTINGS)
        ]);
        console.log('¡Datos iniciales de Ecosol creados con éxito en Firebase!');
      }
    } catch (err) {
      console.warn('Verificación de inicialización de datos en Firebase:', err);
    }
  }
};
