import { solve } from "../../supabase/functions/pt-solver/solve.js";

self.onmessage = async ({ data: { file, wasmUrl } }) => {
  try {
    const response = await fetch(wasmUrl);
    if (!response.ok) throw new Error();
    const module = await WebAssembly.compile(await response.arrayBuffer());
    try {
      const bytes = solve(module, new Uint8Array(await file.arrayBuffer()));
      self.postMessage({ bytes }, [bytes.buffer]);
    } catch {
      self.postMessage({ error: "Unable to solve this activity. Check the file and Packet Tracer version." });
    }
  } catch {
    self.postMessage({ error: "Could not load the local solver. Reload the page and try again." });
  }
};
