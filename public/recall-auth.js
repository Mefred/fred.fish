import { getSupabase } from "/recall-supabase.js";

const state = { status: "loading", user: null, profile: null };
const listeners = new Set();
let started = false;

function emit() {
  for (const fn of listeners) fn({ ...state });
}

export function subscribe(fn) {
  listeners.add(fn);
  fn({ ...state });
  return () => listeners.delete(fn);
}

export function getState() { return { ...state }; }

function avatarFallback(profile) {
  return ({ fish: "🐟", star: "⭐", bolt: "⚡", moon: "🌙", anchor: "⚓", wave: "🌊" })[profile?.avatar] || "🐟";
}

const imageVersion = { v: Date.now() };
export function bumpImageVersion() { imageVersion.v = Date.now(); }
export function profileImageUrl(profile, kind) {
  if (!profile?.id || !profile?.[kind + "_image"]) return "";
  return `https://ftlrwltlfwvabpiijknj.supabase.co/storage/v1/object/public/profile-images/${profile.id}/${kind}.webp?v=${imageVersion.v}`;
}

export function displayName(profile, user) {
  return profile?.display_name || profile?.username || user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Account";
}

export { avatarFallback };

async function loadProfile(user) {
  if (!user) { state.profile = null; return; }
  const sb = getSupabase();
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  // Ignore stale result
  if (state.user?.id !== user.id) return;
  state.profile = data || null;
}

export async function refreshProfile() {
  const user = state.user;
  if (!user) return null;
  await loadProfile(user);
  emit();
  return state.profile;
}

export async function initAuth() {
  if (started) return;
  started = true;
  const sb = getSupabase();
  try {
    const { data: { session } } = await sb.auth.getSession();
    state.user = session?.user ?? null;
    state.status = state.user ? "authed" : "anon";
    await loadProfile(state.user);
    emit();
  } catch {
    state.status = "anon"; state.user = null; state.profile = null; emit();
  }
  sb.auth.onAuthStateChange(async (_event, session) => {
    const nextId = session?.user?.id || null;
    const prevId = state.user?.id || null;
    state.user = session?.user ?? null;
    state.status = state.user ? "authed" : "anon";
    if (nextId !== prevId) state.profile = null;
    emit();
    if (state.user) {
      await loadProfile(state.user);
      emit();
    }
  });
}

export async function signOut() {
  const sb = getSupabase();
  await sb.auth.signOut();
}

export function requireAuthUrl(destination = location.pathname + location.search) {
  return "/account/?next=" + encodeURIComponent(destination);
}

export function ownProfileUrl(profile) {
  if (!profile?.username) return "/account/?next=" + encodeURIComponent("/profile/");
  return "/profile/?user=" + encodeURIComponent(profile.username);
}
