import { initAuth, subscribe } from "/recall-auth.js";

const signin = document.querySelector("#signin");
const form = signin.nextElementSibling;
const status = document.querySelector("#solver-status");
const result = status.nextElementSibling;
const button = form.querySelector("button");
let account;
let worker;

function clearResult() {
  worker?.terminate();
  worker = null;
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
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!account || button.disabled) return;
  clearResult();
  const file = form.querySelector("input").files[0];
  if (!file?.size || file.size > 8388608 || !/\.pka$/i.test(file.name)) {
    status.textContent = "Select a nonempty .pka file up to 8 MiB.";
    return;
  }
  button.disabled = true;
  status.textContent = "Processing activity on this device…";
  const finish = message => {
    worker?.terminate();
    worker = null;
    button.disabled = false;
    status.textContent = message;
  };
  try {
    const current = new Worker(form.dataset.worker);
    worker = current;
    current.onerror = () => {
      if (worker === current) finish("Could not start the local solver. Reload the page and try again.");
    };
    current.onmessage = ({ data }) => {
      if (worker !== current) return;
      if (data.error) return finish(data.error);
      result.download = file.name.replace(/\.pka$/i, "-solved.pka");
      result.href = URL.createObjectURL(new Blob([data.bytes], { type: "application/octet-stream" }));
      result.hidden = false;
      finish("Solution ready. Download it and open it in Packet Tracer.");
    };
    current.postMessage({ file, wasmUrl: form.dataset.wasm });
  } catch {
    finish("Could not start the local solver in this browser.");
  }
});
