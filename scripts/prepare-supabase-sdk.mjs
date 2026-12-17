import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "fred-supabase-"));
try {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  writeFileSync(join(temp, "package.json"), JSON.stringify({ private: true }));
  execFileSync(npm, ["install", "--no-audit", "--no-fund", "--save-exact", "@supabase/supabase-js@2.89.0", "esbuild@0.27.0"], { cwd: temp, stdio: "inherit", shell: process.platform === "win32" });
  const entry = join(temp, "entry.mjs");
  writeFileSync(entry, 'export { createClient } from "@supabase/supabase-js";\n');
  const destination = join(root, "public", "vendor");
  mkdirSync(destination, { recursive: true });
  const build = join(temp, "build.cjs");
  writeFileSync(build, 'require("esbuild").buildSync(JSON.parse(process.argv[2]));');
  execFileSync(process.execPath, [build, JSON.stringify({ entryPoints: [entry], bundle: true, platform: "browser", format: "esm", target: "es2022", minify: true, outfile: join(destination, "supabase-2.89.0.js") })], { stdio: "inherit" });
} finally {
  rmSync(temp, { recursive: true, force: true });
}
