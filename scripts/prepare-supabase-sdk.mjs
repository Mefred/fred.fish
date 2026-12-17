import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "fred-supabase-"));
try {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const output = execFileSync(npm, ["pack", "@supabase/supabase-js@2.89.0", "--ignore-scripts", "--json", "--pack-destination", temp], { encoding: "utf8", shell: process.platform === "win32" });
  const [{ filename }] = JSON.parse(output);
  execFileSync("tar", ["-xf", join(temp, filename), "-C", temp, "package/dist/umd/supabase.js"]);
  const destination = join(root, "public", "vendor");
  mkdirSync(destination, { recursive: true });
  copyFileSync(join(temp, "package/dist/umd/supabase.js"), join(destination, "supabase-2.89.0.js"));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
