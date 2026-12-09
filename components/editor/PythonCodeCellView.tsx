"use client";

import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Check, ChevronDown, ChevronRight, Copy, Play, Terminal } from "lucide-react";
import { useState } from "react";
import { runPython } from "@/lib/python-runner-client";

export default function PythonCodeCellView({ node, updateAttributes }: NodeViewProps) {
  const [running, setRunning] = useState(false);
  const [showOutput, setShowOutput] = useState(Boolean(node.attrs.output));
  const [copied, setCopied] = useState(false);
  const output = node.attrs.output as string;
  const error = node.attrs.error as string;

  const run = async () => {
    setRunning(true);
    updateAttributes({ error: "" });
    try {
      const result = await runPython(node.attrs.code as string);
      updateAttributes({ output: result.output, error: result.error || "" });
      setShowOutput(true);
    } finally {
      setRunning(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(node.attrs.code as string);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <NodeViewWrapper className="python-cell my-5 overflow-hidden rounded-lg border border-slate-700 bg-[#0b1118] text-slate-100 not-prose" contentEditable={false}>
      <div className="flex items-center justify-between bg-slate-700 px-4 py-2 text-sm font-medium">
        <span className="flex items-center gap-2"><Terminal size={16} /> Python</span>
        <div className="flex gap-2">
          <button type="button" onClick={copy} className="rounded p-1.5 hover:bg-slate-600" aria-label="Copy Python code" title="Copy code">{copied ? <Check size={16} /> : <Copy size={16} />}</button>
          <button type="button" onClick={run} disabled={running} className="flex items-center gap-1 rounded bg-sky-700 px-2 py-1 text-xs hover:bg-sky-600 disabled:opacity-60"><Play size={14} />{running ? "Running…" : "Run"}</button>
        </div>
      </div>
      <textarea
        value={node.attrs.code as string}
        onChange={(event) => updateAttributes({ code: event.target.value })}
        aria-label="Python code"
        spellCheck={false}
        className="block min-h-28 w-full resize-y border-0 bg-[#0b1118] p-4 font-mono text-sm leading-6 text-slate-100 outline-none focus:ring-0"
      />
      <div className="border-t border-slate-700 px-4 py-2 text-xs text-slate-400">Runs in your browser. The Python runtime and imported packages may download on first run.</div>
      {(output || error) && <div className="border-t border-slate-700">
        <button type="button" onClick={() => setShowOutput(!showOutput)} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-800">{showOutput ? <ChevronDown size={16} /> : <ChevronRight size={16} />}Output</button>
        {showOutput && <pre className="m-0 overflow-x-auto whitespace-pre-wrap px-4 pb-4 font-mono text-sm text-slate-100">{error ? `Error: ${error}${output ? `\n${output}` : ""}` : output || "(No output)"}</pre>}
      </div>}
    </NodeViewWrapper>
  );
}
