import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const SUPABASE_ANON_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();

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
        'Missing Supabase URL (VITE_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL) and anon key (VITE_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY) in environment configuration.',
    };
  }
  if (!urlValid) {
    return {
      configured: false,
      urlPresent: false,
      keyPresent: true,
      error:
        'Missing or invalid VITE_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL (expected https://<project-ref>.supabase.co).',
    };
  }
  if (!keyValid) {
    return {
      configured: false,
      urlPresent: true,
      keyPresent: false,
      error:
        'Missing VITE_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment configuration.',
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

export function getSupabaseCredentials(): { url: string; anonKey: string } | null {
  if (!isSupabaseConfigured()) return null;
  return {
    url: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
  };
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
