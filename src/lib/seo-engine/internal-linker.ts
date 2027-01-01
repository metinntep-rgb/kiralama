export interface InternalLinkTarget {
  phrase: string;
  href: string;
  label?: string;
}

export type InlineSegment =
  | { type: "text"; text: string }
  | { type: "link"; label: string; href: string };

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isSafeLinkHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return false;
}

/**
 * Safely parses inline markdown links `[label](href)` while rejecting
 * unsafe protocols such as `javascript:` or `data:`.
 */
export function parseInlineMarkdownLinks(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const regex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const start = match.index;
    const raw = match[0];
    const label = match[1];
    const href = match[2];

    if (start > lastIndex) {
      segments.push({ type: "text", text: text.slice(lastIndex, start) });
    }

    if (isSafeLinkHref(href)) {
      segments.push({ type: "link", label, href });
    } else {
      segments.push({ type: "text", text: raw });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", text: text.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: "text", text }];
}

function replaceOutsideExistingLinks(
  line: string,
  phrase: string,
  href: string
): { line: string; replaced: boolean } {
  if (line.includes(`(${href})`)) return { line, replaced: false };
  const pattern = new RegExp(
    `(^|[\\s(\\[,;:."'])((?:${escapeRegExp(phrase)}))(?=[\\s)\\],.;:!?'"’]|$)`,
    "i"
  );

  const linkRegex = /\[[^\]]+\]\([^)]+\)/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(line)) !== null) {
    const before = line.slice(cursor, match.index);
    const hit = pattern.exec(before);
    if (hit) {
      const fullIdx = cursor + hit.index + hit[1].length;
      const matchedText = hit[2];
      const next =
        line.slice(0, fullIdx) +
        `[${matchedText}](${href})` +
        line.slice(fullIdx + matchedText.length);
      return { line: next, replaced: true };
    }
    cursor = match.index + match[0].length;
  }

  const tail = line.slice(cursor);
  const hit = pattern.exec(tail);
  if (hit) {
    const fullIdx = cursor + hit.index + hit[1].length;
    const matchedText = hit[2];
    const next =
      line.slice(0, fullIdx) +
      `[${matchedText}](${href})` +
      line.slice(fullIdx + matchedText.length);
    return { line: next, replaced: true };
  }

  return { line, replaced: false };
}

export function injectSmartInternalLinks(
  content: string,
  targets: InternalLinkTarget[],
  maxLinks = 5
): { content: string; insertedCount: number; insertedHrefs: string[] } {
  const uniqueTargets: InternalLinkTarget[] = [];
  const seenHref = new Set<string>();
  for (const t of targets) {
    const phrase = t.phrase.trim();
    const href = t.href.trim();
    if (!phrase || phrase.length < 4 || !isSafeLinkHref(href)) continue;
    if (seenHref.has(href)) continue;
    seenHref.add(href);
    uniqueTargets.push({ phrase, href, label: t.label || phrase });
  }

  // Prefer longer, more specific phrases first
  uniqueTargets.sort((a, b) => b.phrase.length - a.phrase.length);

  const lines = content.split(/\r?\n/);
  const usedHrefs = new Set<string>();
  const insertedHrefs: string[] = [];

  for (let i = 0; i < lines.length && insertedHrefs.length < maxLinks; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Skip markdown headings
    if (/^#{1,6}\s+/.test(trimmed)) continue;

    for (const target of uniqueTargets) {
      if (insertedHrefs.length >= maxLinks) break;
      if (usedHrefs.has(target.href)) continue;

      const res = replaceOutsideExistingLinks(
        lines[i],
        target.phrase,
        target.href
      );
      if (res.replaced) {
        lines[i] = res.line;
        usedHrefs.add(target.href);
        insertedHrefs.push(target.href);
      }
    }
  }

  let nextContent = lines.join("\n");

  // Ensure at least 2 helpful internal links by appending a concise related block
  if (
    insertedHrefs.length < 2 &&
    uniqueTargets.length > 0 &&
    !/^##\s+İlgili Hizmetler ve Rehberler/im.test(nextContent)
  ) {
    const extras = uniqueTargets
      .filter((t) => !usedHrefs.has(t.href))
      .slice(0, 3);
    if (extras.length > 0) {
      const bullets = extras
        .map((t) => `- [${t.label || t.phrase}](${t.href})`)
        .join("\n");
      nextContent = `${nextContent.trim()}\n\n## İlgili Hizmetler ve Rehberler\n${bullets}`;
      for (const e of extras) {
        insertedHrefs.push(e.href);
      }
    }
  }

  return {
    content: nextContent,
    insertedCount: insertedHrefs.length,
    insertedHrefs,
  };
}
