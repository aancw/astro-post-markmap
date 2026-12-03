export type MarkmapPost = {
  title: string;
  description: string;
  body: string;
};

function firstSentence(paragraph: string): string {
  const text = normalizeLabel(paragraph);
  const boundary = text.search(/[.!?](?:\s|$)/);
  return boundary >= 0 ? text.slice(0, boundary + 1) : text;
}

function normalizeLabel(label: string): string {
  return label
    .replace(/^[•◦▪‣]\s*/, "")
    // Use plain SVG text so Markmap's measured label width matches its layout.
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/<https?:\/\/[^>]+>/g, "")
    .replace(/<([^>]+)>/g, "$1")
    .replace(/https?:\/\//g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/\\([\\`*_{}\[\]()#+\-.!])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function tableCells(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map(cell => cell.trim());
}

export function buildMindMapMarkdown(post: MarkmapPost): string {
  const lines = (post.body ?? "").split("\n");
  const outline: string[] = [
    "## Summary",
    `- ${normalizeLabel(post.description)}`,
  ];
  let currentHeading = false;
  let sectionSummaryCount = 0;
  let overviewAdded = false;

  for (let index = 0; index < lines.length; ) {
    const line = lines[index];

    if (/^\s*(```|~~~)/.test(line)) {
      const fence = line.match(/^\s*(```|~~~)/)?.[1] ?? "```";
      index++;
      while (index < lines.length && !lines[index].trimStart().startsWith(fence)) index++;
      index++;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      outline.push(`${heading[1]} ${normalizeLabel(heading[2])}`);
      currentHeading = true;
      sectionSummaryCount = 0;
      index++;
      continue;
    }

    if (/^\s*\|/.test(line)) {
      const table: string[][] = [];
      while (index < lines.length && /^\s*\|/.test(lines[index])) {
        const cells = tableCells(lines[index]);
        if (!cells.every(cell => /^:?-{3,}:?$/.test(cell))) table.push(cells);
        index++;
      }

      if (table.length > 1) {
        if (!currentHeading) {
          outline.push("## Comparison");
          currentHeading = true;
        }
        const [headers, ...rows] = table.map(row => row.map(normalizeLabel));
        for (const row of rows) {
          if (!row[0]) continue;
          outline.push(`- ${row[0]}`);
          row.slice(1).forEach((value, cellIndex) => {
            if (value) outline.push(`  - ${headers[cellIndex + 1] ?? "Details"}: ${value}`);
          });
        }
      }
      continue;
    }

    const listItem = line.match(/^(\s*)([-+*]|\d+[.)])\s+(.+)$/);
    if (listItem) {
      const indentation = " ".repeat(Math.min(12, listItem[1].length));
      const rawContent = listItem[3].trim();
      const definition = rawContent.match(/^\*\*(.+?):\*\*\s+(.+)$/);
      const linkedReference = rawContent.match(/^(\[[^\]]+\]\([^)]+\))\s+(.+)$/);

      if (definition) {
        outline.push(`${indentation}- ${normalizeLabel(definition[1])}`, `${indentation}  - ${normalizeLabel(definition[2])}`);
      } else if (linkedReference) {
        outline.push(`${indentation}- ${normalizeLabel(linkedReference[1])}`, `${indentation}  - ${normalizeLabel(linkedReference[2])}`);
      } else {
        outline.push(`${indentation}- ${normalizeLabel(rawContent)}`);
      }
      index++;
      continue;
    }

    if (!line.trim() || /^\s*(?:>|!\[|<)/.test(line)) {
      index++;
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim()) {
      if (/^\s*(?:#{1,6}\s|[-+*]\s|\d+[.)]\s|\||```|~~~|>|!\[)/.test(lines[index])) break;
      paragraph.push(lines[index].trim());
      index++;
    }

    if (paragraph.length) {
      if (!currentHeading && !overviewAdded) {
        outline.push("## Overview");
        overviewAdded = true;
      }
      const rawParagraphText = paragraph.join(" ");
      const paragraphText = normalizeLabel(rawParagraphText);
      const summary = firstSentence(paragraphText);
      const isCaption = /^\s*(?:\*.+\*|_.+_)\s*$/.test(rawParagraphText);
      const isLeadIn = /:\s*$/.test(summary);
      if ((!currentHeading || sectionSummaryCount < 3) && !isCaption && !isLeadIn) {
        outline.push(`- ${summary}`);
        if (currentHeading) sectionSummaryCount++;
      }
    } else {
      index++;
    }
  }

  return [
    "---",
    "markmap:",
    "  layout: two-sided",
    "  colorScheme: light",
    "  wrapWidth: 360",
    "  siblingGap: 20",
    "---",
    "",
    `# ${post.title}`,
    "",
    ...outline,
    "",
  ].join("\n");
}
