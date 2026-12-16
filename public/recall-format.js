// Shared Recall Lab formatting and presentation utilities.
// Used by the leaderboard and public profile pages (and mirrored in
// src/lib/recall-lab/format.js for the study engine) so that accuracy,
// durations, ranks and category names are formatted identically everywhere.
import { avatarFallback, profileImageUrl } from "/recall-auth.js";

// Canonical category metadata. Mirrors src/lib/recall-lab/quizzes.js.
// Question counts are computed from the live banks:
// modules-1-4 = 77, modules-5-6 = 55, all = 132.
export const CATEGORIES = {
  all: {
    id: "all",
    label: "Complete exam",
    group: "complete",
    questionCount: 132,
    moduleNumbers: null,
  },
  "modules-1-4": {
    id: "modules-1-4",
    label: "Modules 1–4",
    group: "module-group",
    questionCount: 77,
    moduleNumbers: "1–4",
  },
  "modules-5-6": {
    id: "modules-5-6",
    label: "Modules 5–6",
    group: "module-group",
    questionCount: 55,
    moduleNumbers: "5–6",
  },
  "module-1": { id: "module-1", label: "Module 1", group: "individual-module", questionCount: 24, moduleNumbers: "1" },
  "module-2": { id: "module-2", label: "Module 2", group: "individual-module", questionCount: 12, moduleNumbers: "2" },
  "module-3": { id: "module-3", label: "Module 3", group: "individual-module", questionCount: 25, moduleNumbers: "3" },
  "module-4": { id: "module-4", label: "Module 4", group: "individual-module", questionCount: 15, moduleNumbers: "4" },
  "module-5": { id: "module-5", label: "Module 5", group: "individual-module", questionCount: 30, moduleNumbers: "5" },
  "module-6": { id: "module-6", label: "Module 6", group: "individual-module", questionCount: 25, moduleNumbers: "6" },
  "module-7": { id: "module-7", label: "Module 7", group: "individual-module", questionCount: 1, moduleNumbers: "7" },
};

// Human-readable descriptive title per category group (shown alongside the label).
export const CATEGORY_TITLES = {
  all: "All modules (132 questions)",
  "modules-1-4": "Switching Concepts, VLANs, and Inter-VLAN Routing",
  "modules-5-6": "Redundant Networks",
  "module-1": "Basic Device Configuration",
  "module-2": "Switching Concepts",
  "module-3": "VLANs",
  "module-4": "Inter-VLAN Routing",
  "module-5": "Spanning Tree",
  "module-6": "EtherChannel",
  "module-7": "DHCPv4 (bonus)",
};

export function resolveCategory(id) {
  const entry = CATEGORIES[id];
  if (!entry) {
    return { id, label: String(id), group: "individual-module", questionCount: 0, moduleNumbers: null };
  }
  return { ...entry, title: CATEGORY_TITLES[id] || "" };
}

export function categoryGroup(id) {
  return resolveCategory(id).group;
}

// ---------- Duration / accuracy / speed formatting ----------
// Preserve full precision for rankings; formatting is for display only.
// 160410 ms -> "2m 40.41s"; 2920 ms -> "2.92s".
export function formatDuration(ms) {
  if (ms == null || !Number.isFinite(ms)) return "—";
  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const secStr = seconds.toFixed(2);
  return minutes > 0 ? `${minutes}m ${secStr}s` : `${secStr}s`;
}

export function formatAccuracy(correct, total) {
  if (!total) return "—";
  return ((correct / total) * 100).toFixed(1) + "%";
}

export function formatAvgTime(ms, total) {
  if (!total || ms == null || !Number.isFinite(ms)) return "—";
  return (ms / total / 1000).toFixed(2) + "s/question";
}

export function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

// ---------- Rank indicators ----------
// Gold / silver / bronze for the top three, plain number afterwards.
// Consistent with speedrunning / competitive-gaming leaderboards.
export function rankBadge(rank) {
  const badge = document.createElement("span");
  badge.className = "rank-badge";
  badge.textContent = String(rank);
  if (rank === 1) badge.classList.add("rank-1");
  else if (rank === 2) badge.classList.add("rank-2");
  else if (rank === 3) badge.classList.add("rank-3");
  return badge;
}

export function rankPlacementText(rank, totalPlayers) {
  if (rank == null) return "Unranked";
  if (totalPlayers != null) return "#" + rank + " of " + totalPlayers;
  return "#" + rank;
}

// ---------- Player identity (avatar + display name + @username) ----------
export function createPlayerIdentity(profile) {
  const username = profile ? String(profile.username || "") : "";
  const displayName = profile && profile.display_name ? String(profile.display_name) : username || "Player";
  const accent = profile && profile.accent ? String(profile.accent) : "#36d8a2";
  const link = document.createElement("a");
  link.className = "player-identity";
  link.href = "/profile/?user=" + encodeURIComponent(username);
  link.ariaLabel = "View " + displayName + "'s profile";
  link.style.setProperty("--player-accent", accent);

  const avatarWrap = document.createElement("span");
  avatarWrap.className = "player-avatar";
  avatarWrap.style.borderColor = accent;
  const avatarUrl = profile && profile.avatar_image ? profileImageUrl(profile, "avatar") : "";
  if (avatarUrl) {
    const img = document.createElement("img");
    img.src = avatarUrl;
    img.alt = "";
    img.className = "player-avatar-img";
    img.onerror = () => {
      avatarWrap.replaceChildren();
      avatarWrap.textContent = avatarFallback(profile);
      avatarWrap.style.borderColor = accent;
    };
    avatarWrap.append(img);
  } else {
    avatarWrap.textContent = avatarFallback(profile);
  }

  const nameWrap = document.createElement("span");
  nameWrap.className = "player-name";
  const name = document.createElement("span");
  name.className = "player-display";
  name.textContent = displayName;
  const handle = document.createElement("span");
  handle.className = "player-handle";
  handle.textContent = "@" + (username || "user");
  nameWrap.append(name, handle);

  link.append(avatarWrap, nameWrap);
  return link;
}

export function profilePicture(profile) {
  if (!profile || !profile.avatar_image) return null;
  const img = document.createElement("img");
  img.src = profileImageUrl(profile, "avatar");
  img.alt = "";
  img.className = "profile-picture";
  img.onerror = () => {
    img.replaceWith(document.createTextNode(avatarFallback(profile)));
  };
  return img;
}

// ---------- Personal record presentation ----------
export function createPersonalRecord(record) {
  const category = resolveCategory(record.category);
  const correct = Number(record.correct) || 0;
  const total = Number(record.total) || 0;
  const accuracy = total ? (correct / total) * 100 : 0;
  const elapsedMs = Number(record.elapsed_ms) || 0;

  const item = document.createElement("article");
  item.className = "personal-record";
  if (correct === total && total > 0) item.classList.add("perfect");
  if (record.leaderboard_rank === 1) item.classList.add("first-place");
  if (!record.is_current_version) item.classList.add("previous-version");

  const header = document.createElement("div");
  header.className = "personal-record-header";
  const catLink = document.createElement("a");
  catLink.className = "personal-record-category";
  catLink.href = "/cisco/leaderboard/?category=" + encodeURIComponent(record.category) + "&version=" + encodeURIComponent(record.bank_version);
  catLink.textContent = category.label;
  if (correct === total && total > 0) {
    const tag = document.createElement("span");
    tag.className = "perfect-tag";
    tag.textContent = "Perfect score";
    catLink.append(tag);
  }
  if (record.leaderboard_rank === 1) {
    const tag = document.createElement("span");
    tag.className = "first-tag";
    tag.textContent = "#1 on leaderboard";
    catLink.append(tag);
  }
  const catRange = document.createElement("span");
  catRange.className = "personal-record-range muted";
  catRange.textContent = category.title ? category.title + " · " + category.moduleNumbers + " (" + category.questionCount + " questions)" : category.label;
  header.append(catLink, catRange);

  const stats = document.createElement("div");
  stats.className = "personal-record-stats";

  const acc = document.createElement("div");
  acc.className = "personal-stat";
  const accBig = document.createElement("span");
  accBig.className = "personal-stat-value";
  accBig.textContent = formatAccuracy(correct, total);
  const accSub = document.createElement("span");
  accSub.className = "personal-stat-label muted";
  accSub.textContent = "accuracy · " + correct + "/" + total + " correct";
  acc.append(accBig, accSub);

  const time = document.createElement("div");
  time.className = "personal-stat";
  const timeBig = document.createElement("span");
  timeBig.className = "personal-stat-value";
  timeBig.textContent = formatDuration(elapsedMs) + " completion time";
  const timeSub = document.createElement("span");
  timeSub.className = "personal-stat-label muted";
  timeSub.textContent = formatAvgTime(elapsedMs, total) + " · " + formatDate(record.completed_at);
  time.append(timeBig, timeSub);

  const place = document.createElement("div");
  place.className = "personal-stat";
  const placeBig = document.createElement("span");
  placeBig.className = "personal-stat-value";
  placeBig.textContent = record.leaderboard_rank ? rankPlacementText(record.leaderboard_rank) : "—";
  const placeSub = document.createElement("span");
  placeSub.className = "personal-stat-label muted";
  placeSub.textContent = record.leaderboard_rank === 1 ? "Top of the leaderboard" : "Leaderboard placement";
  place.append(placeBig, placeSub);

  stats.append(acc, time, place);
  item.append(header, stats);
  return item;
}

export function groupRecords(records) {
  const groups = {
    complete: [],
    "module-group": [],
    "individual-module": [],
  };
  for (const record of records || []) {
    const g = categoryGroup(record.category);
    groups[g].push(record);
  }
  return groups;
}
