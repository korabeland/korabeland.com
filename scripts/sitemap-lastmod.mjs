import { readFileSync } from "node:fs";

export function pageLastModified(url) {
  const parts = new URL(url).pathname.split("/").filter(Boolean);
  if (parts.length !== 2 || !["work", "lab", "notes"].includes(parts[0]))
    return undefined;
  const collection = parts[0] === "notes" ? "posts" : "projects";
  if (!/^[a-z0-9-]+$/.test(parts[1])) return undefined;
  try {
    const source = readFileSync(
      `src/content/${collection}/${parts[1]}/index.mdoc`,
      "utf8",
    );
    const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const date = frontmatter?.[1].match(
      /^lastModified:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m,
    )?.[1];
    if (
      !date ||
      Number.isNaN(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      return undefined;
    return date;
  } catch {
    return undefined;
  }
}
