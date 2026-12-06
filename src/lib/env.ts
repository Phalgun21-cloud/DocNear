const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const env = {
  supabaseUrl: url,
  supabaseAnonKey: anonKey,
  currency: (import.meta.env.VITE_CURRENCY ?? 'USD').trim() || 'USD',
  appName: 'DocNear',
  supportEmail: (import.meta.env.VITE_SUPPORT_EMAIL ?? '').trim(),
  /** Show the seeded demo accounts on the sign-in page (always on in dev). */
  showDemoAccounts: import.meta.env.DEV || (import.meta.env.VITE_SHOW_DEMO_ACCOUNTS ?? '').trim() === 'true',
} as const;

export const isConfigured = /^https?:\/\//.test(url) && anonKey.length > 20;
