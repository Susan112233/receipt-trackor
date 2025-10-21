import { parse } from "node-html-parser";

export function extractTextFromHtml(html: string): string {
  const root = parse(html);
  // Remove scripts/styles
  root.querySelectorAll("script,style").forEach(n => n.remove());
  return root.text.replace(/\s+/g, " ").trim();
}
