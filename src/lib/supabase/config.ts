// NEXT_PUBLIC_* variables must be referenced literally to be inlined in the client bundle.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Without Supabase credentials the app runs in local mode (no account, data stays on the device). */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
