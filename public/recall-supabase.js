if (typeof globalThis.supabase?.createClient !== "function") {
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/vendor/supabase-2.89.0.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Failed to load local Supabase SDK"));
    document.head.appendChild(script);
  });
}
if (typeof globalThis.supabase?.createClient !== "function") {
  throw new Error("Local Supabase SDK did not initialize");
}
const { createClient } = globalThis.supabase;

export const SUPABASE_URL = `${location.origin}/api/supabase`;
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
