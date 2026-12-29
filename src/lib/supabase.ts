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

export interface SupabaseConfigStatus {
  configured: boolean;
  urlPresent: boolean;
  keyPresent: boolean;
  error?: string;
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const urlValid =
    Boolean(SUPABASE_URL) &&
    !SUPABASE_URL.includes('your-project-id') &&
    /^https?:\/\//i.test(SUPABASE_URL);
  const keyValid =
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_ANON_KEY.includes('your-supabase-anon-key');

  if (!urlValid && !keyValid) {
    return {
      configured: false,
      urlPresent: false,
      keyPresent: false,
      error:
        'Missing VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in environment configuration.',
    };
  }
  if (!urlValid) {
    return {
      configured: false,
      urlPresent: false,
      keyPresent: true,
      error:
        'Missing or invalid VITE_SUPABASE_URL (expected https://<project-ref>.supabase.co).',
    };
  }
  if (!keyValid) {
    return {
      configured: false,
      urlPresent: true,
      keyPresent: false,
      error: 'Missing VITE_SUPABASE_ANON_KEY in environment configuration.',
    };
  }

  return {
    configured: true,
    urlPresent: true,
    keyPresent: true,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigStatus().configured;
}

let cachedClient: SupabaseClient | null = null;
let loggedMissingConfig = false;

export function getSupabaseClient(): SupabaseClient | null {
  const status = getSupabaseConfigStatus();
  if (!status.configured) {
    if (!loggedMissingConfig) {
      loggedMissingConfig = true;
      console.error(`[GuzoGo Supabase] ${status.error}`);
    }
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
      },
    });
  }
  return cachedClient;
}
