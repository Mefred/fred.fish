import { solve } from "./solve.js";

const base = Deno.env.get("SUPABASE_URL")!;
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const wasm = await WebAssembly.compile(await Deno.readFile(
  new URL("./pka_solver.wasm", import.meta.url)
));
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-filename",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
function reply(status: number, message: string) {
  return new Response(message, { status, headers });
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return reply(200, "");
  if (request.method !== "POST") return reply(405, "Use POST.");
  try {
    const authorization = request.headers.get("authorization") || "";
    if (!/^Bearer \S+$/i.test(authorization)) return reply(401, "Sign in first.");
    const auth = await fetch(base + "/auth/v1/user", {
      headers: { apikey: key, authorization },
    });
    if (!auth.ok) return reply(401, "Sign in again.");
    const user = await auth.json();
    if (!user.id || user.is_anonymous) return reply(403, "An account is required.");

    let filename;
    try {
      filename = decodeURIComponent(request.headers.get("x-filename") || "");
    } catch {
      return reply(400, "Invalid filename.");
    }
    if (!/^[^/\\\x00-\x1f\x7f]{1,251}\.pka$/i.test(filename))
      return reply(400, "Choose a .pka file with a valid filename.");
    const limit = 8 * 1024 * 1024;
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (!request.body) return reply(400, "Missing upload.");
    for await (const chunk of request.body) {
      size += chunk.length;
      if (size > limit) return reply(413, "Choose a file up to 8 MiB.");
      chunks.push(chunk);
    }
    if (!size) return reply(400, "Empty upload.");
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const log = await fetch(base + "/rest/v1/pt_solver_log", {
      method: "POST",
      headers: { apikey: key, authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id, filename }),
    });
    if (!log.ok) return reply(503, "Unable to record this request. Try again later.");
    try {
      return new Response(solve(wasm, bytes), {
        headers: {
          ...headers,
          "Content-Type": "application/octet-stream",
          "Content-Disposition": 'attachment; filename="solution.pka"',
        },
      });
    } catch {
      return reply(422, "Unable to solve this activity. Check the file and Packet Tracer version.");
    }
  } catch {
    return reply(503, "Solver temporarily unavailable.");
  }
});
