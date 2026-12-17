// Each request gets isolated input and output memory.
export function solve(module, bytes) {
  const { memory, prepare, run, output } = new WebAssembly.Instance(module).exports;
  const pointer = prepare(bytes.length);
  if (!pointer) throw new Error("Input rejected");
  new Uint8Array(memory.buffer, pointer, bytes.length).set(bytes);
  const length = run();
  if (length <= 0) throw new Error("Unsupported activity");
  return new TextDecoder().decode(new Uint8Array(memory.buffer, output(), length));
}
