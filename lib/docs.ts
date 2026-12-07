// Markdown docs from content/ (front matter: title, group, order). Read at build time.
import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

export interface Doc { slug: string; title: string; group: string; order: number; html: string }

function parse(file: string, slug: string): Doc {
  const raw = fs.readFileSync(file, "utf8");
  const m = /^---\n([\s\S]*?)\n---\n/.exec(raw);
  const meta: Record<string, string> = {};
  if (m) for (const line of m[1].split("\n")) { const i = line.indexOf(":"); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  const body = m ? raw.slice(m[0].length) : raw;
  return { slug, title: meta.title ?? slug, group: meta.group ?? "", order: Number(meta.order ?? 99), html: marked.parse(body, { async: false }) as string };
}

export function docs(dir = "docs"): Doc[] {
  const root = path.join(process.cwd(), "content", dir);
  return fs.readdirSync(root).filter((f) => f.endsWith(".md")).map((f) => parse(path.join(root, f), f === "index.md" ? "" : f.replace(/\.md$/, ""))).sort((a, b) => a.order - b.order);
}

export function doc(slug: string, dir = "docs"): Doc | null {
  return docs(dir).find((d) => d.slug === slug) ?? null;
}
