import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

export const SUPABASE_URL = "https://ftlrwltlfwvabpiijknj.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_vwrl8iQSjW-3ynx-uTVf5Q_3KsYjyBO";

let client;
export function getSupabase() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return client;
}

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}
