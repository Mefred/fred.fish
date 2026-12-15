import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

export const SUPABASE_URL = "https://ftlrwltlfwvabpiijknj.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_vwrl8iQSjW-3ynx-uTVf5Q_3KsYjyBO";

export function getSupabase() {
  const g = globalThis;
  if (!g.__recallSupabase) {
    g.__recallSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { storageKey: "sb-ftlrwltlfwvabpiijknj-auth-token" },
    });
  }
  return g.__recallSupabase;
}

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}
