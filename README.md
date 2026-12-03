# astro-post-markmap

An Astro integration that adds two static routes for each entry in a content collection: a Markmap-ready Markdown download and an interactive HTML viewer with an SVG download button.

## Set up with an AI agent

Give this instruction to your AI coding agent:

```text
Set up `astro-post-markmap` in this Astro project. Install it from `github:aancw/astro-post-markmap`, inspect the content collection used for posts, and create an adapter module that exports `getSlug`, `getUrl`, `getTitle`, `getDescription`, and `getBody` for that collection. Export `filterEntry` if drafts or scheduled posts should be excluded. Register `markmap({ collection: "<your collection>", adapter: "<adapter module path>" })` in `astro.config.ts`. Add a link or button to each post page that points to `/[post-slug]/index.markmap.html`, then build the project and confirm that the HTML viewer and Markdown endpoint are generated for eligible posts.
```

## Example

Mind map generated for [Self-Hosting Vaultwarden with Tailscale](https://blog.petruknisme.com/2026/11/27/self-hosting-vaultwarden-with-tailscale/). [Open the interactive map](https://blog.petruknisme.com/2026/11/27/self-hosting-vaultwarden-with-tailscale/index.markmap).

![Interactive Markmap generated from an Astro post](docs/mind-map-example.png)

## Install

Install from GitHub:

```sh
npm install github:aancw/astro-post-markmap
```

After publishing to npm, install it with `npm install astro-post-markmap`.

## Configure

Provide an adapter module that maps your content entries to the fields the integration needs. The adapter is imported by the injected route handlers, so it can use project utilities and Astro aliases.

```ts
// src/utils/markmap.ts
type Entry = {
  id: string;
  body?: string;
  data: { title: string; description: string };
};

export function getSlug(entry: Entry) {
  return entry.id;
}

export function getUrl(entry: Entry) {
  return `/${entry.id}/`;
}

export function getTitle(entry: Entry) {
  return entry.data.title;
}

export function getDescription(entry: Entry) {
  return entry.data.description;
}

export function getBody(entry: Entry) {
  return entry.body ?? "";
}

// Optional: exclude drafts and scheduled entries.
export function filterEntry(entry: Entry) {
  return true;
}
```

Then register the integration:

```ts
// astro.config.ts
import { defineConfig } from "astro/config";
import markmap from "astro-post-markmap";

export default defineConfig({
  integrations: [
    markmap({ collection: "posts", adapter: "@/utils/markmap" }),
  ],
});
```

The adapter module must export `getSlug`, `getUrl`, `getTitle`, `getDescription`, and `getBody`. It may also export `filterEntry(entry)` to exclude entries before routes are generated; returning `false` omits that entry from both routes. `getSlug` returns the route path, with or without surrounding slashes. Routes default to `/[...slug]/index.markmap.md` and `/[...slug]/index.markmap.html`; set `markdownRoute` or `htmlRoute` to customize their suffixes.

The integration uses `getCollection()` at build time, so the collection must be statically enumerable. Sorting is left to the collection or content model.

## Helpers

The package also exports `buildMindMapMarkdown({ title, description, body })`, `renderMindMapHtml({ post, markdown, articleUrl, filename })`, and the `MarkmapPost` type for custom routes or other integrations.

The interactive page loads Markmap 1.1.2 from jsDelivr and uses its classic theme with Arial. The Markdown endpoint remains plain text and can be opened in the Markmap web editor. This integration is powered by [Markmap](https://markmap.js.org/); all credit for the mind-mapping renderer goes to its authors and contributors.

