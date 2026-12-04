import { createClient } from '@supabase/supabase-js';
import { env, isConfigured } from './env';

// When env vars are missing the app renders a setup screen instead of making
// requests, so a placeholder URL here is never actually contacted.
export const supabase = createClient(
  isConfigured ? env.supabaseUrl : 'http://localhost:54321',
  isConfigured ? env.supabaseAnonKey : 'missing-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
