import { getSupabase } from "/recall-supabase.js";
import { initAuth, subscribe, refreshProfile, profileImageUrl, avatarFallback, ownProfileUrl, requireAuthUrl, bumpImageVersion } from "/recall-auth.js";

const sb = getSupabase();
const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const authCard = $("auth-card");
const shell = $("account-shell");
const form = $("auth-form");
const recovery = $("recovery");
const editor = $("profile-editor");
const profileLink = $("public-profile");
const copyProfileLink = $("copy-profile-link");
const saveState = $("save-state");
const syncStatus = $("sync-status");
const snapshots = $("snapshots");
const deleteDialog = $("delete-dialog");
const deleteForm = $("delete-form");
const cropDialog = $("crop-dialog");

let currentUser = null;
let profile = null;
let profileExists = false;
let recovering = false;
let saving = false;
let dirty = false;
let snapshot = null; // last loaded/saved profile values
let objectUrls = [];
const imageState = {
  avatar: { src: "", loaded: false, img: null, scale: 1, minScale: 1, x: 0, y: 0, sourceName: "", dirty: false },
  banner: { src: "", loaded: false, img: null, scale: 1, minScale: 1, x: 0, y: 0, sourceName: "", dirty: false },
};
let activeCrop = null;

const nextParam = new URLSearchParams(location.search).get("next");
const nextPath = nextParam && nextParam.startsWith("/") && !/^\/[/\\]|[\x00-\x1f]/.test(nextParam) ? nextParam : "/cisco/study/";
const redirect = location.origin + "/account/?next=" + encodeURIComponent(nextPath);
const keys = ["ccna-recall-lab-modules-1-4-v1", "ccna-recall-lab-modules-5-6-v1", "ccna-recall-lab-modules-5-6-preferences-v1"];

function setStatus(msg, kind = "") { statusEl.textContent = msg || ""; statusEl.dataset.kind = kind; }
function flash(msg, kind = "") { setStatus(msg, kind); if (msg) setTimeout(() => { if (statusEl.textContent === msg) setStatus(""); }, 4000); }
function markDirty(v = true) { dirty = v; saveState.textContent = v ? "Unsaved changes" : "Saved"; saveState.dataset.dirty = v ? "true" : "false"; }
function currentValues() {
  const d = new FormData(editor);
  return {
    username: String(d.get("username") || "").trim().toLowerCase(),
    display_name: String(d.get("display_name") || "").trim(),
    bio: String(d.get("bio") || "").trim(),
    accent: String(d.get("accent") || "#36d8a2"),
    avatar: String(d.get("avatar") || "fish"),
    banner: String(d.get("banner") || "#142e2a"),
    is_public: $("public-toggle").checked,
  };
}
function applyValues(v) {
  editor.elements.username.value = v.username || "";
  editor.elements.display_name.value = v.display_name || "";
  editor.elements.bio.value = v.bio || "";
  editor.elements.accent.value = v.accent || "#36d8a2";
  editor.elements.avatar.value = v.avatar || "fish";
  editor.elements.banner.value = v.banner || "#142e2a";
  $("public-toggle").checked = !!v.is_public;
  renderPreview();
}
function valuesEqual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

function avatarEmoji(v) { return ({ fish: "🐟", star: "⭐", bolt: "⚡", moon: "🌙", anchor: "⚓", wave: "🌊" })[v] || "🐟"; }
function profileUrl(username) { return location.origin + "/profile/?user=" + encodeURIComponent(username); }

function renderPreview() {
  const v = currentValues();
  const name = v.display_name || v.username || "Display name";
  $("preview-name").textContent = name;
  $("preview-name").style.color = v.accent || "#36d8a2";
  $("preview-handle").textContent = "@" + (v.username || "username");
  $("preview-bio").textContent = v.bio || "Your bio will appear here.";
  $("preview-bio").classList.toggle("muted", !v.bio);
  $("profile-preview").style.setProperty("--preview-accent", v.accent || "#36d8a2");
  const banner = $("preview-banner-btn");
  banner.style.background = v.banner || "#142e2a";
  const bannerImg = $("preview-banner-img");
  const bannerSrc = imageState.banner.loaded ? imageState.banner.src : (profile?.banner_image ? profileImageUrl(profile, "banner") : "");
  if (bannerSrc) { bannerImg.src = bannerSrc; bannerImg.hidden = false; } else { bannerImg.removeAttribute("src"); bannerImg.hidden = true; }
  const avatarImg = $("preview-avatar-img");
  const avatarFallbackEl = $("preview-avatar-fallback");
  const avatarSrc = imageState.avatar.loaded ? imageState.avatar.src : (profile?.avatar_image ? profileImageUrl(profile, "avatar") : "");
  if (avatarSrc) { avatarImg.src = avatarSrc; avatarImg.hidden = false; avatarFallbackEl.hidden = true; }
  else { avatarImg.removeAttribute("src"); avatarImg.hidden = true; avatarFallbackEl.hidden = false; avatarFallbackEl.textContent = avatarEmoji(v.avatar); }
  $("preview-avatar-btn").style.borderColor = v.accent || "#36d8a2";
}

function showAuthState(authed) {
  authCard.hidden = authed;
  shell.hidden = !authed;
  if (!authed) { editor.reset(); markDirty(false); profile = null; profileExists = false; snapshot = null; }
}

async function loadProfile(user) {
  currentUser = user;
  if (!user) { showAuthState(false); return; }
  showAuthState(true);
  $("account-email").textContent = user.email || "—";
  setStatus("Loading profile…");
  const { data, error } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) { setStatus(error.message, "error"); return; }
  profile = data || null;
  profileExists = !!data;
  const v = {
    username: data?.username || (user.email?.split("@")[0] || "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24) || "",
    display_name: data?.display_name || "",
    bio: data?.bio || "",
    accent: data?.accent || "#36d8a2",
    avatar: data?.avatar || "fish",
    banner: data?.banner || "#142e2a",
    is_public: !!data?.is_public,
  };
  snapshot = { ...v };
  applyValues(v);
  for (const kind of ["avatar", "banner"]) { resetImageState(kind); }
  markDirty(false);
  const hasUsername = !!v.username;
  profileLink.hidden = !hasUsername;
  copyProfileLink.hidden = !hasUsername;
  if (hasUsername) profileLink.href = "/profile/?user=" + encodeURIComponent(v.username);
  setStatus(data ? "" : "Finish your profile to use leaderboards and your public profile.", data ? "" : "info");
  await syncLabel();
  await listBackups();
}

function resetImageState(kind) {
  const st = imageState[kind];
  if (st.objectUrl) { URL.revokeObjectURL(st.objectUrl); st.objectUrl = ""; }
  st.src = ""; st.loaded = false; st.img = null; st.scale = 1; st.minScale = 1; st.x = 0; st.y = 0; st.sourceName = ""; st.dirty = false;
}

function collectDirty() { return !valuesEqual(currentValues(), snapshot || currentValues()) || imageState.avatar.dirty || imageState.banner.dirty; }

editor.addEventListener("input", () => { renderPreview(); markDirty(collectDirty()); });
editor.addEventListener("change", () => { renderPreview(); markDirty(collectDirty()); });

$("reset-profile").addEventListener("click", () => {
  if (!snapshot) return;
  applyValues(snapshot);
  resetImageState("avatar"); resetImageState("banner");
  renderPreview(); markDirty(false);
});

window.addEventListener("beforeunload", (e) => {
  if (collectDirty() && !saving) { e.preventDefault(); e.returnValue = ""; }
});

async function saveProfile(e) {
  e?.preventDefault();
  if (!currentUser || recovering || saving) return;
  const v = currentValues();
  if (!/^[a-z0-9_]{3,24}$/.test(v.username)) { setStatus("Username must be 3–24 characters: lowercase letters, numbers, underscore.", "error"); return; }
  saving = true; markDirty(collectDirty());
  $("save-profile").disabled = true;
  setStatus("Saving profile…");
  try {
    const payload = { ...v };
    // if no custom image exists and we didn't upload, keep flags; upload will set them
    const { error } = await (profileExists
      ? sb.from("profiles").update(payload).eq("id", currentUser.id)
      : sb.from("profiles").insert({ id: currentUser.id, ...payload }));
    if (error) throw error;
    // upload pending images
    let uploadedImage = false;
    for (const kind of ["avatar", "banner"]) {
      if (imageState[kind].dirty && imageState[kind].loaded) {
        await uploadCroppedImage(kind);
        uploadedImage = true;
      }
    }
    if (uploadedImage) bumpImageVersion();
    profileExists = true;
    await refreshProfile();
    const { data } = await sb.from("profiles").select("*").eq("id", currentUser.id).maybeSingle();
    profile = data || profile;
    snapshot = { ...currentValues() };
    for (const kind of ["avatar", "banner"]) { if (imageState[kind].dirty) resetImageState(kind); }
    markDirty(false);
    profileLink.hidden = false; copyProfileLink.hidden = false;
    profileLink.href = "/profile/?user=" + encodeURIComponent(snapshot.username);
    renderPreview();
    setStatus("Profile saved.", "ok");
  } catch (err) {
    setStatus(err?.message || "Could not save profile.", "error");
  } finally {
    saving = false; $("save-profile").disabled = false;
  }
}
editor.addEventListener("submit", saveProfile);

copyProfileLink.addEventListener("click", async () => {
  const username = currentValues().username;
  if (!username) return;
  try { await navigator.clipboard.writeText(profileUrl(username)); flash("Profile link copied."); }
  catch { setStatus("Could not copy link.", "error"); }
});

// ---------- image cropper ----------
const crop = {
  kind: "avatar",
  dialog: cropDialog,
  stage: $("crop-stage"),
  image: $("crop-image"),
  frame: $("crop-frame"),
  zoom: $("crop-zoom"),
  preview: $("crop-preview"),
  previewImg: $("crop-preview-img"),
  status: $("crop-status"),
  file: $("crop-file"),
  title: $("crop-title"),
  kindLabel: $("crop-kind-label"),
  dragging: false,
  dragStart: null,
  pointerId: null,
};

function cropSpec(kind) {
  return kind === "avatar"
    ? { label: "Avatar", aspect: 1, outW: 512, outH: 512, frameW: 280, frameH: 280, previewW: 160, previewH: 160, round: true }
    : { label: "Banner", aspect: 3.5, outW: 1400, outH: 400, frameW: 420, frameH: 120, previewW: 320, previewH: 92, round: false };
}

function setCropStatus(msg) { crop.status.textContent = msg || ""; }

function openCrop(kind, existingSrc = null) {
  activeCrop = kind;
  crop.kind = kind;
  const spec = cropSpec(kind);
  crop.title.textContent = "Customize " + spec.label.toLowerCase();
  crop.kindLabel.textContent = spec.label;
  crop.frame.style.width = spec.frameW + "px";
  crop.frame.style.height = spec.frameH + "px";
  crop.frame.style.borderRadius = spec.round ? "50%" : "10px";
  crop.preview.style.width = spec.previewW + "px";
  crop.preview.style.height = spec.previewH + "px";
  crop.preview.style.borderRadius = spec.round ? "50%" : "10px";
  crop.zoom.value = "1";
  crop.file.value = "";
  setCropStatus("");
  const st = imageState[kind];
  const src = existingSrc || st.src || (profile?.[kind + "_image"] ? profileImageUrl(profile, kind) : "");
  if (src) loadCropImage(src, st.sourceName || "");
  else { clearCropImage(); setCropStatus("Choose an image to start."); }
  cropDialog.showModal();
  // Refit after dialog layout is settled.
  requestAnimationFrame(() => {
    const st = imageState[kind];
    if (st.img) { fitCropToFrame(); drawCrop(); }
  });
}

function clearCropImage() {
  crop.image.removeAttribute("src");
  crop.image.style.width = "0px"; crop.image.style.height = "0px";
  crop.image.style.transform = "translate(0px,0px)";
  crop.previewImg.removeAttribute("src");
}

function loadCropImage(src, sourceName = "") {
  const st = imageState[crop.kind];
  const img = new Image();
  if (/^https?:/i.test(src)) img.crossOrigin = "anonymous";
  img.onload = () => {
    st.img = img; st.loaded = true; st.src = src; st.sourceName = sourceName || st.sourceName || "image";
    requestAnimationFrame(() => { fitCropToFrame(); drawCrop(); setCropStatus(""); });
  };
  img.onerror = () => { setCropStatus("Could not load that image. Try choosing the file again."); };
  img.src = src;
}

function fitCropToFrame() {
  const st = imageState[crop.kind];
  const spec = cropSpec(crop.kind);
  const img = st.img; if (!img) return;
  const frameW = spec.frameW, frameH = spec.frameH;
  const minScale = Math.max(frameW / img.naturalWidth, frameH / img.naturalHeight);
  st.minScale = minScale;
  st.scale = minScale;
  st.x = (crop.stage.clientWidth - img.naturalWidth * st.scale) / 2;
  st.y = (crop.stage.clientHeight - img.naturalHeight * st.scale) / 2;
  crop.zoom.min = "1";
  crop.zoom.max = "3";
  crop.zoom.value = "1";
  clampCrop();
}

function clampCrop() {
  const st = imageState[crop.kind]; const spec = cropSpec(crop.kind); if (!st.img) return;
  const stageW = crop.stage.clientWidth, stageH = crop.stage.clientHeight;
  const frameW = spec.frameW, frameH = spec.frameH;
  const frameLeft = (stageW - frameW) / 2;
  const frameTop = (stageH - frameH) / 2;
  const imgW = st.img.naturalWidth * st.scale;
  const imgH = st.img.naturalHeight * st.scale;
  // image must cover frame
  if (imgW <= frameW) st.x = frameLeft + (frameW - imgW) / 2;
  else { st.x = Math.min(frameLeft, Math.max(frameLeft + frameW - imgW, st.x)); }
  if (imgH <= frameH) st.y = frameTop + (frameH - imgH) / 2;
  else { st.y = Math.min(frameTop, Math.max(frameTop + frameH - imgH, st.y)); }
}

function drawCrop() {
  const st = imageState[crop.kind]; const spec = cropSpec(crop.kind); if (!st.img) return;
  clampCrop();
  crop.image.src = st.src;
  crop.image.style.width = (st.img.naturalWidth * st.scale) + "px";
  crop.image.style.height = (st.img.naturalHeight * st.scale) + "px";
  crop.image.style.transform = `translate(${st.x}px, ${st.y}px)`;
  // preview uses background-like positioning via an img in a clipped box
  const stageW = crop.stage.clientWidth, stageH = crop.stage.clientHeight;
  const frameLeft = (stageW - spec.frameW) / 2;
  const frameTop = (stageH - spec.frameH) / 2;
  const ratio = spec.previewW / spec.frameW;
  crop.previewImg.src = st.src;
  crop.previewImg.style.width = (st.img.naturalWidth * st.scale * ratio) + "px";
  crop.previewImg.style.height = (st.img.naturalHeight * st.scale * ratio) + "px";
  crop.previewImg.style.transform = `translate(${(st.x - frameLeft) * ratio}px, ${(st.y - frameTop) * ratio}px)`;
}

function setZoomFromControl() {
  const st = imageState[crop.kind]; if (!st.img) return;
  const factor = Number(crop.zoom.value || 1);
  const newScale = st.minScale * factor;
  const stageW = crop.stage.clientWidth, stageH = crop.stage.clientHeight;
  const cx = stageW / 2, cy = stageH / 2;
  const imgCx = (cx - st.x) / st.scale;
  const imgCy = (cy - st.y) / st.scale;
  st.scale = newScale;
  st.x = cx - imgCx * st.scale;
  st.y = cy - imgCy * st.scale;
  drawCrop();
}
crop.zoom.addEventListener("input", setZoomFromControl);
$("crop-zoom-in").addEventListener("click", () => { crop.zoom.value = String(Math.min(3, Number(crop.zoom.value) + 0.1)); setZoomFromControl(); });
$("crop-zoom-out").addEventListener("click", () => { crop.zoom.value = String(Math.max(1, Number(crop.zoom.value) - 0.1)); setZoomFromControl(); });
$("crop-reset").addEventListener("click", () => { if (imageState[crop.kind].img) { fitCropToFrame(); drawCrop(); } });

crop.stage.addEventListener("pointerdown", (e) => {
  if (!imageState[crop.kind].img) return;
  crop.dragging = true; crop.pointerId = e.pointerId;
  crop.dragStart = { x: e.clientX, y: e.clientY, ox: imageState[crop.kind].x, oy: imageState[crop.kind].y };
  crop.stage.setPointerCapture(e.pointerId);
});
crop.stage.addEventListener("pointermove", (e) => {
  if (!crop.dragging || e.pointerId !== crop.pointerId) return;
  const st = imageState[crop.kind];
  st.x = crop.dragStart.ox + (e.clientX - crop.dragStart.x);
  st.y = crop.dragStart.oy + (e.clientY - crop.dragStart.y);
  drawCrop();
});
function endDrag(e){ if (crop.dragging && (!e || e.pointerId === crop.pointerId)) { crop.dragging = false; crop.pointerId = null; } }
crop.stage.addEventListener("pointerup", endDrag); crop.stage.addEventListener("pointercancel", endDrag);

crop.stage.addEventListener("wheel", (e) => {
  if (!imageState[crop.kind].img) return;
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.06 : -0.06;
  crop.zoom.value = String(Math.min(3, Math.max(1, Number(crop.zoom.value) + delta)));
  setZoomFromControl();
}, { passive: false });

crop.stage.addEventListener("keydown", (e) => {
  const st = imageState[crop.kind]; if (!st.img) return;
  const step = e.shiftKey ? 18 : 4;
  let used = true;
  if (e.key === "ArrowLeft") st.x += step;
  else if (e.key === "ArrowRight") st.x -= step;
  else if (e.key === "ArrowUp") st.y += step;
  else if (e.key === "ArrowDown") st.y -= step;
  else if (e.key === "+" || e.key === "=") { crop.zoom.value = String(Math.min(3, Number(crop.zoom.value) + 0.05)); setZoomFromControl(); return; }
  else if (e.key === "-") { crop.zoom.value = String(Math.max(1, Number(crop.zoom.value) - 0.05)); setZoomFromControl(); return; }
  else used = false;
  if (used) { e.preventDefault(); drawCrop(); }
});

function pickFile() { crop.file.click(); }
$("crop-replace").addEventListener("click", pickFile);
$("edit-avatar").addEventListener("click", () => openCrop("avatar"));
$("edit-banner").addEventListener("click", () => openCrop("banner"));
$("preview-avatar-btn").addEventListener("click", () => openCrop("avatar"));
$("preview-banner-btn").addEventListener("click", () => openCrop("banner"));

crop.file.addEventListener("change", () => {
  const file = crop.file.files?.[0];
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setCropStatus("Choose a PNG, JPEG, or WebP image."); crop.file.value = ""; return; }
  if (file.size > 8 * 1024 * 1024) { setCropStatus("Choose an image under 8 MB."); crop.file.value = ""; return; }
  const url = URL.createObjectURL(file);
  objectUrls.push(url);
  const st = imageState[crop.kind];
  st.sourceName = file.name;
  st.objectUrl = url;
  loadCropImage(url, file.name);
});

function closeCrop() { if (cropDialog.open) cropDialog.close(); }
$("crop-close").addEventListener("click", closeCrop);
$("crop-cancel").addEventListener("click", closeCrop);
cropDialog.addEventListener("click", (e) => { if (e.target === cropDialog) closeCrop(); });

function computeCropRect(kind) {
  const st = imageState[kind]; const spec = cropSpec(kind);
  const stageWidth = crop.stage.clientWidth || 520;
  const stageHeight = crop.stage.clientHeight || 320;
  const frameW = spec.frameW, frameH = spec.frameH;
  const frameLeft = (stageWidth - frameW) / 2;
  const frameTop = (stageHeight - frameH) / 2;
  return {
    sx: (frameLeft - st.x) / st.scale,
    sy: (frameTop - st.y) / st.scale,
    sw: frameW / st.scale,
    sh: frameH / st.scale,
  };
}

$("crop-apply").addEventListener("click", () => {
  const st = imageState[crop.kind];
  if (!st.img) { setCropStatus("Choose an image first."); return; }
  st.cropRect = computeCropRect(crop.kind);
  st.dirty = true;
  markDirty(collectDirty());
  renderPreview();
  closeCrop();
  flash((crop.kind === "avatar" ? "Avatar" : "Banner") + " crop ready. Save changes to upload.");
});

async function renderCroppedBlob(kind) {
  const st = imageState[kind]; const spec = cropSpec(kind);
  if (!st.img || !st.cropRect) throw new Error("No image selected.");
  const { sx, sy, sw, sh } = st.cropRect;
  const canvas = document.createElement("canvas");
  canvas.width = spec.outW; canvas.height = spec.outH;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(st.img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  let quality = 0.86;
  let blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  while (blob && blob.size > 2 * 1024 * 1024 && quality > 0.5) {
    quality -= 0.08;
    blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  }
  if (!blob || blob.size > 2 * 1024 * 1024) throw new Error("Image is too large after compression. Try a smaller crop or image.");
  return blob;
}

async function uploadCroppedImage(kind) {
  if (!currentUser) throw new Error("Sign in first.");
  const blob = await renderCroppedBlob(kind);
  const path = currentUser.id + "/" + kind + ".webp";
  const { error: upErr } = await sb.storage.from("profile-images").upload(path, blob, { upsert: true, contentType: "image/webp", cacheControl: "60" });
  if (upErr) throw upErr;
  const { error: dbErr } = await sb.from("profiles").update({ [kind + "_image"]: true }).eq("id", currentUser.id);
  if (dbErr) throw dbErr;
}

async function removeImage(kind) {
  if (!currentUser || !profileExists) return;
  const label = kind === "avatar" ? "avatar" : "banner";
  if (!confirm(`Remove your custom ${label}?`)) return;
  setStatus(`Removing ${label}…`);
  try {
    const { error: dbErr } = await sb.from("profiles").update({ [kind + "_image"]: false }).eq("id", currentUser.id);
    if (dbErr) throw dbErr;
    const { error: stErr } = await sb.storage.from("profile-images").remove([currentUser.id + "/" + kind + ".webp"]);
    if (stErr) throw stErr;
    if (profile) profile[kind + "_image"] = false;
    resetImageState(kind);
    renderPreview();
    await refreshProfile();
    flash(label[0].toUpperCase() + label.slice(1) + " removed.");
  } catch (err) {
    setStatus(err?.message || `Could not remove ${label}.`, "error");
  }
}
$("remove-avatar").addEventListener("click", () => removeImage("avatar"));
$("remove-banner").addEventListener("click", () => removeImage("banner"));

// ---------- sync / backups / account management ----------
function syncKey() { return currentUser ? "recall-sync-" + currentUser.id : null; }
async function cloudRow() {
  const { data, error } = await sb.from("study_sync").select("revision,snapshot").maybeSingle();
  if (error) throw error;
  return data;
}
async function syncLabel() {
  const key = syncKey();
  if (!key) { syncStatus.textContent = "Sign in to manage cloud sync."; return; }
  const m = key ? JSON.parse(localStorage.getItem(key) || "null") : null;
  syncStatus.textContent = m?.conflict
    ? "Conflict detected. Choose to keep this device copy or use the cloud copy."
    : m?.enabled && localStorage.getItem("recall-sync-owner") === currentUser?.id
      ? "Automatic uploads are enabled on this device."
      : "Automatic sync is disabled on this device.";
  if (m?.enabled && !m.conflict) {
    try {
      const row = await cloudRow();
      if (syncKey() !== key) return;
      if (row && row.revision !== m.revision) syncStatus.textContent = "A newer cloud revision is available. Choose which copy to keep.";
    } catch { syncStatus.textContent = "Cloud status unavailable. Local progress is still on this device."; }
  }
}

async function runTool(fn) { try { await fn(); } catch (e) { setStatus(e?.message || "Request failed.", "error"); } }

$("sync-local").onclick = () => runTool(async () => {
  const key = syncKey(); if (!key) return;
  if (!confirm("Use this device’s local progress as the cloud copy and enable automatic sync?")) return;
  const row = await cloudRow();
  const snapshotNow = Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)]));
  const { data, error } = await sb.rpc("push_study_sync", { expected_revision: row?.revision ?? 0, payload: snapshotNow });
  if (error) throw error;
  if (data.conflict) throw new Error("Cloud changed while saving. Review the cloud copy and try again.");
  localStorage.setItem("recall-sync-owner", currentUser.id);
  localStorage.setItem(key, JSON.stringify({ enabled: true, revision: data.revision, last: JSON.stringify(snapshotNow) }));
  await syncLabel(); flash("This device is now syncing.");
});
$("sync-cloud").onclick = () => runTool(async () => {
  const key = syncKey(); if (!key) return;
  if (!confirm("Replace local progress on this device with the cloud copy? Close other study tabs first.")) return;
  const row = await cloudRow();
  if (!row) throw new Error("No cloud copy found yet.");
  const previous = Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)]));
  try {
    for (const k of keys) {
      const v = row.snapshot[k];
      if (v === null || v === undefined) localStorage.removeItem(k);
      else if (typeof v === "string") { JSON.parse(v); localStorage.setItem(k, v); }
      else throw new Error("Invalid cloud copy.");
    }
  } catch (e) {
    for (const k of keys) { if (previous[k] === null || previous[k] === undefined) localStorage.removeItem(k); else localStorage.setItem(k, previous[k]); }
    throw e;
  }
  localStorage.setItem("recall-sync-owner", currentUser.id);
  localStorage.setItem(key, JSON.stringify({ enabled: true, revision: row.revision, last: JSON.stringify(Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)]))) }));
  await syncLabel(); flash("Cloud copy applied to this device.");
});
$("sync-off").onclick = () => { const key = syncKey(); if (key) localStorage.removeItem(key); localStorage.removeItem("recall-sync-owner"); syncLabel(); flash("Automatic sync disabled on this device."); };

async function listBackups() {
  if (!currentUser) return;
  const { data, error } = await sb.from("study_backups").select("id,created_at").order("created_at", { ascending: false }).limit(100);
  if (error) { setStatus(error.message, "error"); return; }
  snapshots.replaceChildren();
  const placeholder = new Option(data?.length ? "Select a snapshot…" : "No snapshots yet", "");
  placeholder.disabled = true; placeholder.selected = true;
  snapshots.add(placeholder);
  for (const row of data || []) snapshots.add(new Option(new Date(row.created_at).toLocaleString(), row.id));
}
$("backup").onclick = () => runTool(async () => {
  const snap = {}; for (const k of keys) { const v = localStorage.getItem(k); if (v !== null) snap[k] = v; }
  const { error } = await sb.from("study_backups").insert({ snapshot: snap });
  if (error) throw error;
  await listBackups(); flash("Cloud snapshot saved.");
});
$("restore").onclick = () => runTool(async () => {
  if (!snapshots.value) throw new Error("Select a snapshot first.");
  if (!confirm("Replace local study records on this device with this snapshot? Save a backup first if needed.")) return;
  const { data, error } = await sb.from("study_backups").select("snapshot").eq("id", snapshots.value).single();
  if (error) throw error;
  const previous = Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)]));
  try {
    for (const k of keys) {
      const v = data.snapshot[k];
      if (v === undefined || v === null) continue;
      if (typeof v !== "string") throw new Error("Invalid snapshot.");
      JSON.parse(v); localStorage.setItem(k, v);
    }
  } catch (e) {
    for (const k of keys) { if (previous[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, previous[k]); }
    throw e;
  }
  flash("Snapshot restored. Reopen the study page to see restored progress.");
});
$("remove-backup").onclick = () => runTool(async () => {
  if (!snapshots.value) throw new Error("Select a snapshot first.");
  if (!confirm("Delete this cloud snapshot?")) return;
  const { error } = await sb.from("study_backups").delete().eq("id", snapshots.value);
  if (error) throw error;
  await listBackups(); flash("Snapshot deleted.");
});

// ---------- auth ----------
function showRecovery(on) { recovering = on; recovery.hidden = !on; form.hidden = on; }

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const email = String(data.get("email") || "").trim();
  const password = String(data.get("password") || "");
  const action = e.submitter?.value;
  if (!email || !form.elements.email.validity.valid) { setStatus("Enter a valid email address.", "error"); return; }
  if (action !== "reset" && password.length < 8) { setStatus("Enter a password of at least 8 characters.", "error"); return; }
  setStatus(action === "reset" ? "Sending reset email…" : action === "register" ? "Creating account…" : "Signing in…");
  try {
    const result = action === "reset"
      ? await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect })
      : action === "register"
        ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
        : await sb.auth.signInWithPassword({ email, password });
    if (result.error) { setStatus(result.error.message, "error"); return; }
    if (action === "reset") setStatus("If an account exists for that email, a reset link was sent.", "ok");
    else if (action === "register") setStatus("Check your email to confirm your account before signing in.", "ok");
    else { setStatus("Signed in.", "ok"); if (nextParam) location.assign(nextPath); }
  } catch { setStatus("Authentication unavailable. Try again later.", "error"); }
});

recovery.addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = String(new FormData(recovery).get("password") || "");
  if (password.length < 8) { setStatus("Use a password with at least 8 characters.", "error"); return; }
  setStatus("Updating password…");
  const { error } = await sb.auth.updateUser({ password });
  if (error) { setStatus(error.message, "error"); return; }
  showRecovery(false);
  flash("Password updated.");
});

$("password-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = String(new FormData(e.target).get("password") || "");
  if (password.length < 8) { setStatus("Use a password with at least 8 characters.", "error"); return; }
  setStatus("Updating password…");
  const { error } = await sb.auth.updateUser({ password });
  if (error) { setStatus(error.message, "error"); return; }
  e.target.reset();
  flash("Password updated.");
});

$("logout").addEventListener("click", async () => {
  if (collectDirty() && !confirm("You have unsaved profile changes. Sign out anyway?")) return;
  const { error } = await sb.auth.signOut();
  if (error) setStatus(error.message, "error");
});

$("delete-account").onclick = () => { deleteForm.reset(); deleteDialog.showModal(); };
$("cancel-delete").onclick = () => deleteDialog.close();
deleteForm.onsubmit = (e) => {
  e.preventDefault();
  const fields = new FormData(deleteForm);
  const password = String(fields.get("password") || "");
  if (fields.get("confirmation") !== "DELETE" || !password || !currentUser?.email) return;
  deleteDialog.close();
  runTool(async () => {
    setStatus("Deleting account…");
    const auth = await sb.auth.signInWithPassword({ email: currentUser.email, password });
    if (auth.error) throw auth.error;
    const images = await sb.storage.from("profile-images").remove([currentUser.id + "/avatar.webp", currentUser.id + "/banner.webp"]);
    if (images.error) throw images.error;
    const { error } = await sb.rpc("delete_my_account");
    if (error) throw error;
    await sb.auth.signOut({ scope: "local" });
    location.assign("/");
  });
};

subscribe(async (state) => {
  if (state.status === "loading") { setStatus("Loading account…"); return; }
  if (!state.user) {
    currentUser = null; profile = null; profileExists = false;
    showAuthState(false);
    setStatus("");
    return;
  }
  if (currentUser?.id !== state.user.id) {
    await loadProfile(state.user);
  } else if (state.profile) {
    // keep local profile fresh after external refresh
    profile = state.profile;
  }
});
initAuth();

sb.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") showRecovery(true);
  if (event === "SIGNED_OUT") { showRecovery(false); localStorage.removeItem("recall-sync-owner"); }
});
