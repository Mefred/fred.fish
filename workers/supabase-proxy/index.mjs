const PREFIX = "/api/supabase";
const ALLOWED = /^\/(auth|rest|storage|realtime|functions)\/v1(?:\/|$)/;
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.slice(PREFIX.length);
    if (!url.pathname.startsWith(PREFIX + "/") || !ALLOWED.test(path)) {
      return new Response("Not found", { status: 404 });
    }
    const upstream = new URL(env.SUPABASE_ORIGIN);
    if (upstream.protocol !== "https:" || !upstream.hostname.endsWith(".supabase.co")) {
      return new Response("Invalid upstream configuration", { status: 503 });
    }
    upstream.pathname = path;
    upstream.search = url.search;
    const headers = new Headers(request.headers);
    for (const name of ["host", "cookie", "referer", "cf-connecting-ip", "x-forwarded-for"]) headers.delete(name);
    const response = await fetch(upstream, {
      method: request.method, headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      redirect: "manual",
      cf: { cacheEverything: false, cacheTtl: 0 }
    });
    if (response.status === 101) return response;
    const result = new Response(response.body, response);
    result.headers.set("Cache-Control", "no-store");
    result.headers.delete("set-cookie");
    const location = result.headers.get("location");
    if (location) {
      const target = new URL(location, upstream);
      if (target.origin === upstream.origin) {
        result.headers.set("location", url.origin + PREFIX + target.pathname + target.search + target.hash);
      }
    }
    return result;
  }
};
