import { createClient } from '@supabase/supabase-js';

export const SUPABASE_PROJECT_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
export const SUPABASE_PUBLISHABLE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
export const VIDA_APP_URL = (import.meta.env.VITE_VIDA_APP_URL || '').trim();

export const SUPABASE_CONFIGURADO = Boolean(SUPABASE_PROJECT_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase = SUPABASE_CONFIGURADO
  ? createClient(SUPABASE_PROJECT_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
