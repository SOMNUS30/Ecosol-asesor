-- ============================================================================
-- ECOSOL INMOBILIARIA CRM - ESQUEMA COMPLETO SUPABASE POSTGRESQL (PRODUCCIÓN)
-- ============================================================================
-- Arquitectura:
--   * Interfaz estática (Frontend): Render Static Site (sin almacenamiento en disco)
--   * Base de Datos + Realtime + Storage: Supabase (PostgreSQL + Storage Bucket)
--
-- Script 100% IDEMPOTENTE: seguro para ejecutar tanto en un proyecto nuevo
-- como para actualizar/migrar un proyecto existente en Supabase SQL Editor.
-- ============================================================================

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 2. TABLA: CONFIGURACIÓN DE LA EMPRESA
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.company_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    commercial_name TEXT NOT NULL DEFAULT 'ECOSOL Inmobiliaria',
    business_name TEXT NOT NULL DEFAULT 'ECOSOL DESARROLLOS INMOBILIARIOS S.A.C.',
    ruc TEXT NOT NULL DEFAULT '20608945123',
    slogan TEXT DEFAULT 'Inmobiliaria • Venta de Lotes',
    logo_url TEXT DEFAULT '',
    address TEXT DEFAULT 'Av. Las Palmeras 1040, San Isidro',
    city TEXT DEFAULT 'Lima, Perú',
    phone TEXT DEFAULT '+51 987 654 321',
    email TEXT DEFAULT 'informes@ecosol.pe',
    website TEXT DEFAULT 'https://www.ecosol.pe',
    currency TEXT DEFAULT 'PEN',
    default_lot_size TEXT DEFAULT '120 m²',
    reservation_days INTEGER DEFAULT 7,
    welcome_whatsapp_message TEXT DEFAULT '¡Hola! Gracias por contactar a Ecosol Inmobiliaria. En breve un asesor te compartirá el plano matriz de lotes y las facilidades de financiamiento.',
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- ============================================================================
-- 3. TABLA: USUARIOS Y ASESORES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    role TEXT NOT NULL CHECK (role IN ('admin', 'asesor')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    avatar_color TEXT DEFAULT '#059669',
    photo TEXT DEFAULT '',
    password_hash TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- Migración segura para bases de datos ya desplegadas
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Asigna contraseña inicial por defecto ('ecosol2026') solo a usuarios antiguos que no tenían hash
UPDATE public.users
SET password_hash = '364a3703321d6d79dc9246225aacf5e680cf111ccedb6541a592cb33b2168bcc'
WHERE password_hash IS NULL OR TRIM(password_hash) = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
    ON public.users (LOWER(email))
    WHERE email IS NOT NULL AND TRIM(email) <> '';

-- Función RPC de autenticación segura (verifica correo + hash de contraseña en servidor)
CREATE OR REPLACE FUNCTION public.authenticate_user(p_email TEXT, p_password_hash TEXT)
RETURNS TABLE (
    id TEXT,
    name TEXT,
    email TEXT,
    phone TEXT,
    role TEXT,
    active BOOLEAN,
    avatar_color TEXT,
    photo TEXT,
    created_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT u.id, u.name, u.email, u.phone, u.role, u.active, u.avatar_color, u.photo, u.created_at
    FROM public.users u
    WHERE LOWER(TRIM(u.email)) = LOWER(TRIM(p_email))
      AND u.password_hash = p_password_hash
    LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.authenticate_user(TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 4. TABLA: CAMPAÑAS PUBLICITARIAS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT 'purple',
    channels JSONB NOT NULL DEFAULT '["WhatsApp Inmobiliaria", "Facebook Ads Lotes"]'::jsonb,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaigns_name_unique
    ON public.campaigns (UPPER(TRIM(name)));

-- ============================================================================
-- 5. TABLA: LEADS / PROSPECTOS INMOBILIARIOS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.leads (
    id TEXT PRIMARY KEY,
    client_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    origin TEXT NOT NULL DEFAULT 'WhatsApp Inmobiliaria',
    project TEXT DEFAULT '',
    campaign TEXT DEFAULT '',
    interest TEXT DEFAULT '',
    advisor_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
    advisor_name TEXT DEFAULT 'Sin Asignar',
    status TEXT NOT NULL DEFAULT 'nuevo' CHECK (status IN ('nuevo', 'en_gestion', 'separado', 'cerrado', 'descartado')),
    is_self_generated BOOLEAN NOT NULL DEFAULT FALSE,
    -- Datos del lote seleccionado (Separación / Venta)
    mz TEXT,
    lote TEXT,
    lot_id TEXT,
    lot_details TEXT,
    lot_metraje NUMERIC(12,2),
    lot_price NUMERIC(14,2),
    -- Condiciones económicas (en Soles PEN)
    sale_type TEXT CHECK (sale_type IS NULL OR sale_type IN ('financiado', 'contado')),
    estimated_amount NUMERIC(14,2) DEFAULT 0,
    deposit_amount NUMERIC(14,2) DEFAULT 0,
    initial_payment NUMERIC(14,2) DEFAULT 0,
    -- Datos persistentes del Check List oficial (PDF)
    checklist_data JSONB,
    -- Datos persistentes del Convenio Privado de Reservación (PDF)
    convenio_data JSONB,
    -- Datos persistentes del Expediente PDF (Páginas A4 con imágenes editadas)
    expediente_data JSONB,
    -- Seguimiento de Contratos y Comisiones (Bartolomeo 1/2 + Comisión Asesor)
    commission_data JSONB,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- Migración segura si la tabla public.leads ya existía con esquema anterior
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS project TEXT DEFAULT '';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS campaign TEXT DEFAULT '';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS is_self_generated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS mz TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lote TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lot_id TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lot_details TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lot_metraje NUMERIC(12,2);
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lot_price NUMERIC(14,2);
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS sale_type TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS initial_payment NUMERIC(14,2) DEFAULT 0;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS checklist_data JSONB;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS convenio_data JSONB;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS expediente_data JSONB;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS commission_data JSONB;

-- ============================================================================
-- 6. TABLA: BITÁCORA Y ACTIVIDADES DE LEADS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.lead_activities (
    id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'creacion' | 'visita' | 'llamada' | 'whatsapp' | 'separacion' | 'cierre' | 'descartar' | 'nota'
    author TEXT NOT NULL,
    text TEXT NOT NULL,
    previous_status TEXT,
    new_status TEXT,
    deposit_amount NUMERIC(14,2),
    final_amount NUMERIC(14,2),
    sale_type TEXT,
    initial_payment NUMERIC(14,2),
    project TEXT,
    mz TEXT,
    lote TEXT,
    lot_id TEXT,
    lot_details TEXT,
    lot_metraje NUMERIC(12,2),
    lot_price NUMERIC(14,2),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- Migración segura si public.lead_activities ya existía
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS sale_type TEXT;
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS initial_payment NUMERIC(14,2);
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS project TEXT;
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS mz TEXT;
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS lote TEXT;
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS lot_id TEXT;
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS lot_details TEXT;
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS lot_metraje NUMERIC(12,2);
ALTER TABLE public.lead_activities ADD COLUMN IF NOT EXISTS lot_price NUMERIC(14,2);

-- ============================================================================
-- 7. TABLA: MENSAJES Y NOTIFICACIONES DE ASIGNACIÓN
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.messages (
    id TEXT PRIMARY KEY,
    advisor_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    lead_id TEXT REFERENCES public.leads(id) ON DELETE CASCADE,
    lead_name TEXT,
    phone TEXT,
    project TEXT DEFAULT '',
    campaign TEXT DEFAULT '',
    interest TEXT,
    origin TEXT,
    text TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS project TEXT DEFAULT '';
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS campaign TEXT DEFAULT '';

-- ============================================================================
-- 7B. TABLA: INVENTARIO OFICIAL DE LOTES POR PROYECTO (ACTUALIZABLE POR EXCEL)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.lot_inventories (
    project TEXT PRIMARY KEY, -- 'JARDINES DEL SOL' | 'LOTEZASO'
    lots JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_count INTEGER NOT NULL DEFAULT 0,
    updated_by TEXT DEFAULT 'Administrador',
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- ============================================================================
-- 8. ÍNDICES DE RENDIMIENTO Y DISTRIBUCIÓN
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_advisor_id ON public.leads(advisor_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_project ON public.leads(project);
CREATE INDEX IF NOT EXISTS idx_leads_lot_lookup ON public.leads(project, mz, lote) WHERE mz IS NOT NULL AND lote IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_lead_activities_lead_id ON public.lead_activities(lead_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_advisor_id ON public.messages(advisor_id, read);
CREATE INDEX IF NOT EXISTS idx_messages_lead_id ON public.messages(lead_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at DESC);

-- ============================================================================
-- 9. VISTA AUXILIAR: OCUPACIÓN DE LOTES (SEPARADOS Y VENDIDOS)
-- ============================================================================
CREATE OR REPLACE VIEW public.lot_occupancy AS
SELECT
    id AS lead_id,
    project,
    mz,
    lote,
    lot_id,
    lot_metraje,
    lot_price,
    status,
    sale_type,
    deposit_amount,
    initial_payment,
    estimated_amount,
    client_name,
    advisor_id,
    advisor_name,
    updated_at
FROM public.leads
WHERE status IN ('separado', 'cerrado')
  AND mz IS NOT NULL
  AND lote IS NOT NULL;

-- ============================================================================
-- 10. SUPABASE STORAGE BUCKET (LOGOS Y FOTOS DE PERFIL)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('ecosol-assets', 'ecosol-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Public Access Ecosol Assets" ON storage.objects;
    CREATE POLICY "Public Access Ecosol Assets" ON storage.objects
    FOR ALL USING (bucket_id = 'ecosol-assets')
    WITH CHECK (bucket_id = 'ecosol-assets');
END $$;

-- ============================================================================
-- 11. ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_inventories ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Permissive company_settings" ON public.company_settings;
    CREATE POLICY "Permissive company_settings" ON public.company_settings FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive users" ON public.users;
    CREATE POLICY "Permissive users" ON public.users FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive campaigns" ON public.campaigns;
    CREATE POLICY "Permissive campaigns" ON public.campaigns FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive leads" ON public.leads;
    CREATE POLICY "Permissive leads" ON public.leads FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive lead_activities" ON public.lead_activities;
    CREATE POLICY "Permissive lead_activities" ON public.lead_activities FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive messages" ON public.messages;
    CREATE POLICY "Permissive messages" ON public.messages FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive lot_inventories" ON public.lot_inventories;
    CREATE POLICY "Permissive lot_inventories" ON public.lot_inventories FOR ALL USING (true) WITH CHECK (true);
END $$;

-- ============================================================================
-- 12. REALTIME EN SUPABASE (SINCRONIZACIÓN EN VIVO ENTRE ADMIN Y ASESORES)
-- ============================================================================
ALTER TABLE public.leads REPLICA IDENTITY FULL;
ALTER TABLE public.lead_activities REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.lot_inventories REPLICA IDENTITY FULL;

DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['leads', 'lead_activities', 'messages', 'users', 'campaigns', 'company_settings', 'lot_inventories']
    LOOP
        BEGIN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
        EXCEPTION
            WHEN duplicate_object THEN
                NULL;
        END;
    END LOOP;
END $$;

-- ============================================================================
-- 13. DATOS SEMILLA INICIALES (SIN LEADS FALSOS DE DEMO)
-- ============================================================================
INSERT INTO public.company_settings (id, commercial_name, business_name, ruc, slogan, address, city, phone, email, website)
VALUES (
    'default',
    'ECOSOL Inmobiliaria',
    'ECOSOL DESARROLLOS INMOBILIARIOS S.A.C.',
    '20608945123',
    'Inmobiliaria • Venta de Lotes',
    'Av. Las Palmeras 1040, San Isidro',
    'Lima, Perú',
    '+51 987 654 321',
    'informes@ecosol.pe',
    'https://www.ecosol.pe'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.users (id, name, email, phone, role, active, avatar_color, photo, password_hash)
VALUES
  ('usr-1', 'Valentin Admin', 'admin@ecosol.pe', '+51 987 654 321', 'admin', true, '#059669', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80', '364a3703321d6d79dc9246225aacf5e680cf111ccedb6541a592cb33b2168bcc'),
  ('usr-2', 'Carlos Mendoza', 'carlos@ecosol.pe', '+51 912 345 678', 'asesor', true, '#0284c7', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80', '364a3703321d6d79dc9246225aacf5e680cf111ccedb6541a592cb33b2168bcc'),
  ('usr-3', 'Lucía Vargas', 'lucia@ecosol.pe', '+51 923 456 789', 'asesor', true, '#8b5cf6', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80', '364a3703321d6d79dc9246225aacf5e680cf111ccedb6541a592cb33b2168bcc'),
  ('usr-4', 'Diego Torres', 'diego@ecosol.pe', '+51 934 567 890', 'asesor', true, '#d97706', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', '364a3703321d6d79dc9246225aacf5e680cf111ccedb6541a592cb33b2168bcc')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.campaigns (id, name, color, channels, active)
VALUES
  ('camp-1', 'MES MORADO', 'purple', '["Facebook Ads Lotes", "Instagram Ads Lotes", "WhatsApp Inmobiliaria"]'::jsonb, true),
  ('camp-2', 'LANZAMIENTO VERANO 2026', 'sky', '["TikTok Inmobiliario", "Facebook Ads Lotes", "WhatsApp Inmobiliaria"]'::jsonb, true),
  ('camp-3', 'PRE-VENTA EXCLUSIVA CIENEGUILLA', 'emerald', '["Google / Web Lotes", "Facebook Ads Lotes", "Instagram Ads Lotes"]'::jsonb, true)
ON CONFLICT (id) DO NOTHING;

-- Recargar caché de esquema de PostgREST inmediatamente
NOTIFY pgrst, 'reload schema';
