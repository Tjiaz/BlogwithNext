type RunResult = { output: string; error?: string };

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, { resolve: (result: RunResult) => void; timer: ReturnType<typeof setTimeout> }>();

export function runPython(code: string): Promise<RunResult> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return Promise.resolve({ output: "", error: "Python runner is unavailable in this browser." });
  }
  worker ??= new Worker("/python-runner-worker.js", { type: "module" });
  worker.onmessage = ({ data }) => {
    const task = pending.get(data.id);
    if (!task) return;
    clearTimeout(task.timer);
    pending.delete(data.id);
    task.resolve({ output: data.output ?? "", error: data.error });
  };
  worker.onerror = () => {
    for (const [id, task] of pending) {
      clearTimeout(task.timer);
      task.resolve({ output: "", error: "Could not start the Python runtime. Check your connection and try again." });
      pending.delete(id);
    }
    worker?.terminate();
    worker = undefined;
  };
  const id = ++nextId;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve({ output: "", error: "Python took too long to finish and was stopped." });
      worker?.terminate();
      worker = undefined;
    }, 60_000);
    pending.set(id, { resolve, timer });
    worker!.postMessage({ id, code });
  });
}
