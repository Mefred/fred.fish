import { initAuth, subscribe } from "/recall-auth.js";
import { getSupabase } from "/recall-supabase.js";

const signin = document.querySelector("#signin");
const form = signin.nextElementSibling;
const status = document.querySelector("#solver-status");
const result = status.nextElementSibling;
const button = form.querySelector("button");
let account;
let generation = 0;

function clearResult() {
  generation++;
  status.textContent = "";
  if (result.hasAttribute("href")) {
    URL.revokeObjectURL(result.href);
    result.removeAttribute("href");
  }
  result.hidden = true;
  button.disabled = false;
}
subscribe(({ user }) => {
  const id = user && !user.is_anonymous ? user.id : null;
  if (account === id) return;
  account = id;
  clearResult();
  form.reset();
  signin.hidden = Boolean(id);
  form.hidden = !id;
});
initAuth();
form.addEventListener("change", clearResult);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!account || button.disabled) return;
  clearResult();
  const current = generation;
  const file = form.querySelector("input").files[0];
  if (!file?.size || file.size > 8388608 || !/\.pka$/i.test(file.name)) {
    status.textContent = "Select a nonempty .pka file up to 8 MiB.";
    return;
  }
  button.disabled = true;
  status.textContent = "Processing activity…";
  try {
    const { data, error } = await getSupabase().functions.invoke("pt-solver", {
      headers: { "x-filename": encodeURIComponent(file.name), "Content-Type": "application/octet-stream" },
      body: file,
    });
    if (current !== generation) return;
    if (error) {
      const code = error.context?.status;
      status.textContent = code === 401 || code === 403 ? "Please sign in again."
        : [400, 413, 422].includes(code) ? "Check the filename, size and activity format. This file could not be solved."
        : "Solver unavailable. Please try again later.";
      return;
    }
    if (!(data instanceof Blob) || !data.size) {
      status.textContent = "The solver did not return a downloadable file. Try again later.";
      return;
    }
    result.download = file.name.replace(/\.pka$/i, "-solved.pka");
    result.href = URL.createObjectURL(data);
    result.hidden = false;
    status.textContent = "Solution ready. Download it and open it in Packet Tracer.";
  } catch {
    if (current === generation) status.textContent = "Unable to reach the solver.";
  } finally {
    if (current === generation) button.disabled = false;
  }
});
