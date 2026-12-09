import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import PythonCodeCellView from "./PythonCodeCellView";

export const PythonCodeCell = Node.create({
  name: "pythonCodeCell",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      code: { default: "", parseHTML: (element) => element.getAttribute("data-code") || element.querySelector("code")?.textContent || "", renderHTML: () => ({}) },
      output: { default: "", parseHTML: (element) => element.getAttribute("data-output") || element.querySelector("details pre")?.textContent || "", renderHTML: () => ({}) },
      error: { default: "", renderHTML: () => ({}) },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="python-code-cell"]' }, { tag: 'figure[data-type="python-code-cell"]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const details = node.attrs.output
      ? ["details", { open: "" }, ["summary", {}, "Output"], ["pre", {}, node.attrs.output]]
      : ["details", {}, ["summary", {}, "Output"], ["pre", {}, ""]];
    return ["div", mergeAttributes(HTMLAttributes, {
      "data-type": "python-code-cell",
      "data-code": node.attrs.code,
      "data-output": node.attrs.output,
      class: "python-code-cell",
    }), ["pre", {}, ["code", {}, node.attrs.code]], details];
  },
  addNodeView() {
    return ReactNodeViewRenderer(PythonCodeCellView);
  },
});
