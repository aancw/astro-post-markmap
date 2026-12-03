import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMindMapMarkdown,
  filterMarkmapEntries,
  renderMindMapHtml,
} from "../dist/index.js";

const post = {
  title: "A <Mind Map>",
  description: "A short overview.",
  body: "Intro sentence. More detail.\n\n## Details\nA useful section.\n\n- One item\n- **Label:** value",
};

test("filters route entries when the adapter supplies a predicate", () => {
  const entries = [{ draft: false }, { draft: true }, { draft: false }];
  assert.deepEqual(
    filterMarkmapEntries(entries, entry => !entry.draft),
    [entries[0], entries[2]],
  );
  assert.deepEqual(filterMarkmapEntries(entries), entries);
});

test("builds portable outline Markdown from post content", () => {
  const markdown = buildMindMapMarkdown(post);
  assert.match(markdown, /^# A <Mind Map>$/m);
  assert.match(markdown, /^## Summary$/m);
  assert.match(markdown, /^## Details$/m);
  assert.match(markdown, /^- Label\n  - value$/m);
  assert.match(markdown, /layout: two-sided/);
});

test("renders a safe interactive HTML page with the Markmap theme", () => {
  const html = renderMindMapHtml({
    post,
    markdown: buildMindMapMarkdown(post),
    articleUrl: '/posts/a?x="<unsafe>"',
    filename: "a-post-mind-map",
  });
  assert.match(html, /A &lt;Mind Map> — Mind map/);
  assert.match(html, /href="\/posts\/a\?x=&quot;&lt;unsafe>&quot;"/);
  assert.match(html, /@markmap\/autoloader@1\.1\.2/);
  assert.match(html, /theme\.font\.family="Arial"/);
  assert.match(html, /"a-post-mind-map"\.replace\([\s\S]*\)\+"\.svg"/);
  assert.doesNotMatch(html, /<script type="text\/markdown">[\s\S]*<Mind Map>/);
});

test("keeps an untrusted filename out of the raw script element", () => {
  const html = renderMindMapHtml({
    post,
    markdown: "# Safe",
    articleUrl: "/post/",
    filename: "</script><script>alert(1)</script>",
  });
  assert.doesNotMatch(html, /download=<\/script>/);
  assert.match(html, /\\u003c\/script>/);
});
