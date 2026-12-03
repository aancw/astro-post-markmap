import type { AstroIntegration } from "astro";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export { buildMindMapMarkdown } from "./markdown.js";
export type { MarkmapPost } from "./markdown.js";
export { renderMindMapHtml } from "./html.js";

export function filterMarkmapEntries<T>(
  entries: T[],
  filterEntry?: (entry: T) => boolean,
): T[] {
  return typeof filterEntry === "function"
    ? entries.filter(filterEntry)
    : entries;
}

export interface MarkmapOptions {
  /** Astro content collection to turn into mind maps. */
  collection: string;
  /** Module specifier exporting getSlug, getUrl, getTitle, getDescription, and getBody. */
  adapter: string;
  /** Route suffixes; defaults to index.markmap.md and index.markmap.html. */
  markdownRoute?: string;
  htmlRoute?: string;
}

export function markmap(options: MarkmapOptions): AstroIntegration {
  const markdownRoute = options.markdownRoute ?? "index.markmap.md";
  const htmlRoute = options.htmlRoute ?? "index.markmap.html";

  return {
    name: "astro-post-markmap",
    hooks: {
      "astro:config:setup": async ({ injectRoute, createCodegenDir }) => {
        const dir = createCodegenDir();
        const adapterImport = `import * as adapter from ${JSON.stringify(options.adapter)};`;
        const common = `import { getCollection } from "astro:content";\n${adapterImport}\nimport { buildMindMapMarkdown, filterMarkmapEntries, renderMindMapHtml } from "astro-post-markmap";\nconst entries = await getCollection(${JSON.stringify(options.collection)});\n`;
        const paths = `export async function getStaticPaths(){return filterMarkmapEntries(entries,adapter.filterEntry).map(entry=>({params:{slug:String(adapter.getSlug(entry)).replace(/^\\/+|\\/+$/g,"")},props:{entry}}))}\n`;
        const mdSource = `${common}${paths}export const GET=async({props})=>{const entry=props.entry;const post={title:adapter.getTitle(entry),description:adapter.getDescription(entry),body:adapter.getBody(entry)};const text=buildMindMapMarkdown(post);return new Response(text,{headers:{"Content-Type":"text/markdown; charset=utf-8","Content-Disposition":\`attachment; filename="\${String(entry.id??"post").split("/").pop()}-mind-map.md"\`}})};\n`;
        const htmlSource = `${common}${paths}export const GET=async({props})=>{const entry=props.entry;const post={title:adapter.getTitle(entry),description:adapter.getDescription(entry),body:adapter.getBody(entry)};const markdown=buildMindMapMarkdown(post);const html=renderMindMapHtml({post,markdown,articleUrl:adapter.getUrl(entry),filename:String(entry.id??"post").split("/").pop()+"-mind-map"});return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8"}})};\n`;
        const mdFile = new URL("./markmap-md.ts", dir);
        const htmlFile = new URL("./markmap-html.ts", dir);
        await mkdir(fileURLToPath(dir), { recursive: true });
        await Promise.all([
          writeFile(mdFile, mdSource),
          writeFile(htmlFile, htmlSource),
        ]);
        injectRoute({ pattern: `/[...slug]/${markdownRoute}`, entrypoint: mdFile });
        injectRoute({ pattern: `/[...slug]/${htmlRoute}`, entrypoint: htmlFile });
      },
    },
  };
}

export default markmap;
