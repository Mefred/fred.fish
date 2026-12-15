// Shared Recall Lab formatting utilities (mirror of public/recall-format.js),
// used by the study engine so ranked results use the same formatting as the
// leaderboard and public profile pages.
// The two copies exist because page scripts (public/) cannot import from src/,
// and the bundled study module cannot import from public/.
export const CATEGORIES = {
  all: { id: "all", label: "Complete exam", group: "complete", questionCount: 132, moduleNumbers: null },
  "modules-1-4": { id: "modules-1-4", label: "Modules 1–4", group: "module-group", questionCount: 77, moduleNumbers: "1–4" },
  "modules-5-6": { id: "modules-5-6", label: "Modules 5–6", group: "module-group", questionCount: 55, moduleNumbers: "5–6" },
  "module-1": { id: "module-1", label: "Module 1", group: "individual-module", questionCount: 24, moduleNumbers: "1" },
  "module-2": { id: "module-2", label: "Module 2", group: "individual-module", questionCount: 12, moduleNumbers: "2" },
  "module-3": { id: "module-3", label: "Module 3", group: "individual-module", questionCount: 25, moduleNumbers: "3" },
  "module-4": { id: "module-4", label: "Module 4", group: "individual-module", questionCount: 15, moduleNumbers: "4" },
  "module-5": { id: "module-5", label: "Module 5", group: "individual-module", questionCount: 30, moduleNumbers: "5" },
  "module-6": { id: "module-6", label: "Module 6", group: "individual-module", questionCount: 25, moduleNumbers: "6" },
  "module-7": { id: "module-7", label: "Module 7", group: "individual-module", questionCount: 1, moduleNumbers: "7" },
};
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
  if (!entry) return { id, label: String(id), group: "individual-module", questionCount: 0, moduleNumbers: null, title: "" };
  return { ...entry, title: CATEGORY_TITLES[id] || "" };
}
export function categoryGroup(id) { return resolveCategory(id).group; }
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
