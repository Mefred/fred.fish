import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

let handle;
globalThis.Deno = {
  env: { get: () => "https://example.org" },
  readFile,
  serve(handler) { handle = handler; },
};
await import("../supabase/functions/pt-solver/index.ts");
const logs = [];
let writable = false;
globalThis.fetch = async (url, options) => {
  if (url.endsWith("/auth/v1/user")) {
    const token = options.headers.authorization;
    if (token === "Bearer expired") return new Response(null, { status: 401 });
    return Response.json({ id: "verified", is_anonymous: token === "Bearer guest" });
  }
  logs.push(JSON.parse(options.body));
  return new Response(null, { status: writable ? 201 : 503 });
};
async function attempt(token, name = "practice%201.pka") {
  const response = await handle(new Request("https://example.org", {
    method: "POST",
    headers: { authorization: token, "x-filename": name },
    body: new Uint8Array(512),
  }));
  return response.status;
}
assert.equal(await attempt(""), 401);
assert.equal(await attempt("Bearer expired"), 401);
assert.equal(await attempt("Bearer guest"), 403);
assert.equal(await attempt("Bearer valid", "bad.txt"), 400);
assert.deepEqual(logs, []);
assert.equal(await attempt("Bearer valid"), 503);
writable = true;
assert.equal(await attempt("Bearer valid"), 422);
assert.equal(logs.length, 2);
assert.deepEqual(logs[1], { user_id: "verified", filename: "practice 1.pka" });

// Simulate a successful solve containing bytes that cannot round-trip through UTF-8.
const binary = Uint8Array.of(0x78, 0xff, 0, 0x80, 0x42);
const original = WebAssembly.Instance;
try {
  WebAssembly.Instance = class {
    exports = {
      memory: { buffer: new ArrayBuffer(1024) },
      prepare: () => 1,
      run: () => {
        new Uint8Array(this.exports.memory.buffer, 600).set([...binary, 16, 0, 0, 0, 14, 0, 0, 0]);
        return binary.length + 8;
      },
      output: () => 600,
    };
  };
  const response = await handle(new Request("https://example.org", {
    method: "POST",
    headers: { authorization: "Bearer valid", "x-filename": "practice.pka" },
    body: new Uint8Array(512),
  }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/octet-stream");
  assert.match(response.headers.get("content-disposition"), /^attachment/);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), binary);
} finally {
  WebAssembly.Instance = original;
}
