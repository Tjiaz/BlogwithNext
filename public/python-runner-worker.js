import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

let runtime;

self.onmessage = async ({ data }) => {
  const { id, code } = data;
  let output = "";
  try {
    runtime ??= await loadPyodide();
    runtime.setStdout({ batched: (line) => { output += `${line}\n`; } });
    runtime.setStderr({ batched: (line) => { output += `${line}\n`; } });
    await runtime.loadPackagesFromImports(code);
    const result = await runtime.runPythonAsync(code);
    if (result !== undefined && result !== null) {
      const text = result.toString();
      if (text && text !== "None") output += `${text}\n`;
      result.destroy?.();
    }
    self.postMessage({ id, output: output.trimEnd() || "(No output)" });
  } catch (error) {
    self.postMessage({ id, output: output.trimEnd(), error: error?.message || "Python execution failed" });
  }
};
