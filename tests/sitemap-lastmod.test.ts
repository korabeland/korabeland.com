// @vitest-environment node
import { createReader } from "@keystatic/core/reader";
import { expect, it } from "vitest";
import config from "../keystatic.config";
import { pageLastModified } from "../scripts/sitemap-lastmod.mjs";

it("uses recorded content dates and leaves undated pages out of the sitemap", async () => {
  const reader = createReader(process.cwd(), config);
  const note = await reader.collections.posts.read("pascals-nebula");
  const project = await reader.collections.projects.read("ai-chatbot");
  expect(note?.lastModified).toBeTruthy();
  expect(project?.lastModified).toBeTruthy();
  expect(pageLastModified("https://korabeland.com/notes/pascals-nebula")).toBe(
    note?.lastModified,
  );
  expect(pageLastModified("https://korabeland.com/work/ai-chatbot")).toBe(
    project?.lastModified,
  );
  expect(pageLastModified("https://korabeland.com/about")).toBeUndefined();
});
