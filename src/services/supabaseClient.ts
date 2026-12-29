import { createClient, SupabaseClient } from '@supabase/supabase-js';

function readEnv(key: string): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> })
      .env;
    return (env?.[key] || '').trim();
  } catch {
    return '';
  }
}

const SUPABASE_URL = readEnv('VITE_SUPABASE_URL');
const SUPABASE_ANON_KEY = readEnv('VITE_SUPABASE_ANON_KEY');

export function isSupabaseConfigured(): boolean {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
  if (
    SUPABASE_URL.includes('your-project-id') ||
    SUPABASE_ANON_KEY.includes('your-supabase-anon-key')
  ) {
    return false;
  }
  return /^https?:\/\//i.test(SUPABASE_URL);
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
      },
    });
  }
  return cachedClient;
}
