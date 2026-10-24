-- ==========================================================
-- ECOSOL INMOBILIARIA - ESQUEMA SUPABASE POSTGRESQL
-- Compatible con versión FREE de Supabase y despliegue en RENDER
-- ==========================================================

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLA: CONFIGURACIÓN DE LA EMPRESA
CREATE TABLE IF NOT EXISTS public.company_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    commercial_name TEXT NOT NULL DEFAULT 'ECOSOL Inmobiliaria',
    business_name TEXT NOT NULL DEFAULT 'ECOSOL DESARROLLOS INMOBILIARIOS S.A.C.',
    ruc TEXT NOT NULL DEFAULT '20608945123',
    slogan TEXT DEFAULT 'Inmobiliaria • Venta de Lotes',
    logo_url TEXT,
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

-- 3. TABLA: USUARIOS Y ASESORES
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    role TEXT NOT NULL CHECK (role IN ('admin', 'asesor')),
    active BOOLEAN DEFAULT TRUE,
    avatar_color TEXT DEFAULT '#059669',
    photo TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- 4. TABLA: LEADS / PROSPECTOS INMOBILIARIOS
CREATE TABLE IF NOT EXISTS public.leads (
    id TEXT PRIMARY KEY,
    client_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    origin TEXT NOT NULL DEFAULT 'WhatsApp Inmobiliaria',
    interest TEXT,
    advisor_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
    advisor_name TEXT,
    status TEXT NOT NULL DEFAULT 'nuevo' CHECK (status IN ('nuevo', 'en_gestion', 'separado', 'cerrado', 'descartado')),
    estimated_amount NUMERIC(14,2) DEFAULT 0,
    deposit_amount NUMERIC(14,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- 5. TABLA: BITÁCORA Y ACTIVIDADES DE LEADS
CREATE TABLE IF NOT EXISTS public.lead_activities (
    id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'creacion' | 'visita' | 'llamada' | 'whatsapp' | 'separacion' | 'cierre' | 'descarte' | 'nota'
    author TEXT NOT NULL,
    text TEXT NOT NULL,
    previous_status TEXT,
    new_status TEXT,
    deposit_amount NUMERIC(14,2),
    final_amount NUMERIC(14,2),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- 6. TABLA: MENSAJES Y NOTIFICACIONES DE ASIGNACIÓN
CREATE TABLE IF NOT EXISTS public.messages (
    id TEXT PRIMARY KEY,
    advisor_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    lead_id TEXT REFERENCES public.leads(id) ON DELETE CASCADE,
    lead_name TEXT,
    phone TEXT,
    interest TEXT,
    origin TEXT,
    text TEXT NOT NULL,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- ÍNDICES PARA ALTO RENDIMIENTO TEMPORAL Y CONSULTAS
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at);
CREATE INDEX IF NOT EXISTS idx_leads_advisor_id ON public.leads(advisor_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_lead_activities_lead_id ON public.lead_activities(lead_id);
CREATE INDEX IF NOT EXISTS idx_messages_advisor_id ON public.messages(advisor_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);

-- 7. BUCKET DE ALMACENAMIENTO PARA LOGOS Y DOCUMENTOS (SUPABASE STORAGE)
INSERT INTO storage.buckets (id, name, public)
VALUES ('ecosol-assets', 'ecosol-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 8. POLÍTICAS DE ACCESO PÚBLICO / ANON PARA STORAGE
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Access Ecosol Assets'
    ) THEN
        CREATE POLICY "Public Access Ecosol Assets" ON storage.objects
        FOR ALL USING (bucket_id = 'ecosol-assets')
        WITH CHECK (bucket_id = 'ecosol-assets');
    END IF;
END $$;

-- 9. HABILITAR ROW LEVEL SECURITY (RLS) CON ACCESO PERMISIVO PARA API CLIENTE
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Políticas para cada tabla (lectura, inserción, actualización y eliminación vía anon key)
DO $$
BEGIN
    DROP POLICY IF EXISTS "Permissive company_settings" ON public.company_settings;
    CREATE POLICY "Permissive company_settings" ON public.company_settings FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive users" ON public.users;
    CREATE POLICY "Permissive users" ON public.users FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive leads" ON public.leads;
    CREATE POLICY "Permissive leads" ON public.leads FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive lead_activities" ON public.lead_activities;
    CREATE POLICY "Permissive lead_activities" ON public.lead_activities FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permissive messages" ON public.messages;
    CREATE POLICY "Permissive messages" ON public.messages FOR ALL USING (true) WITH CHECK (true);
END $$;

-- 10. REALTIME EN SUPABASE (Notificaciones en vivo de nuevos prospectos)
ALTER PUBLICATION supabase_realtime ADD TABLE public.leads;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lead_activities;

-- 11. DATOS INICIALES DEMO (Semilla inicial lista para usar)
INSERT INTO public.company_settings (id, commercial_name, business_name, ruc, slogan, address, city, phone, email, website)
VALUES ('default', 'ECOSOL Inmobiliaria', 'ECOSOL DESARROLLOS INMOBILIARIOS S.A.C.', '20608945123', 'Inmobiliaria • Venta de Lotes', 'Av. Las Palmeras 1040, San Isidro', 'Lima, Perú', '+51 987 654 321', 'informes@ecosol.pe', 'https://www.ecosol.pe')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.users (id, name, email, phone, role, active, avatar_color, photo)
VALUES 
  ('usr-1', 'Valentin Admin', 'admin@ecosol.pe', '+51 987 654 321', 'admin', true, '#059669', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80'),
  ('usr-2', 'Carlos Mendoza', 'carlos@ecosol.pe', '+51 912 345 678', 'asesor', true, '#0284c7', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80'),
  ('usr-3', 'Lucía Vargas', 'lucia@ecosol.pe', '+51 923 456 789', 'asesor', true, '#8b5cf6', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80'),
  ('usr-4', 'Diego Torres', 'diego@ecosol.pe', '+51 934 567 890', 'asesor', true, '#d97706', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80')
ON CONFLICT (id) DO NOTHING;
