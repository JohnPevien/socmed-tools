export type InlineToken =
  | { type: "text"; text: string }
  | { type: "bold"; children: InlineToken[] }
  | { type: "italic"; children: InlineToken[] }
  | { type: "strikethrough"; children: InlineToken[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string | null; children: InlineToken[] };

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; tokens: InlineToken[] }
  | { type: "paragraph"; tokens: InlineToken[] }
  | { type: "codeBlock"; language: string; text: string }
  | { type: "blockquote"; tokens: InlineToken[] }
  | { type: "unorderedList"; items: InlineToken[][] }
  | { type: "orderedList"; items: InlineToken[][] };

const SAFE_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/** True only for absolute http/https/mailto URLs with no embedded whitespace. */
export function isSafeUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!url || /\s/.test(url)) return false;
  try {
    return SAFE_PROTOCOLS.has(new URL(url).protocol.toLowerCase());
  } catch {
    return false;
  }
}

function parseLinkAt(text: string, start: number): { token: InlineToken; end: number } | null {
  const labelEnd = text.indexOf("](", start + 1);
  if (labelEnd === -1) return null;
  const label = text.slice(start + 1, labelEnd);
  if (!label) return null;
  const urlEnd = text.indexOf(")", labelEnd + 2);
  if (urlEnd === -1) return null;
  const rawUrl = text.slice(labelEnd + 2, urlEnd).trim();
  return {
    token: {
      type: "link",
      href: isSafeUrl(rawUrl) ? rawUrl : null,
      children: parseInlineTokens(label),
    },
    end: urlEnd + 1,
  };
}

function parseDelimited(
  text: string,
  start: number,
  delimiter: string,
): { text: string; end: number } | null {
  const contentStart = start + delimiter.length;
  const closeIndex = text.indexOf(delimiter, contentStart);
  if (closeIndex === -1) return null;
  const content = text.slice(contentStart, closeIndex);
  if (!content) return null;
  return { text: content, end: closeIndex + delimiter.length };
}

export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let cursor = 0;
  let textStart = 0;

  const flushText = (end: number) => {
    if (end > textStart) {
      tokens.push({ type: "text", text: text.slice(textStart, end) });
    }
  };

  while (cursor < text.length) {
    const char = text[cursor];

    if (char === "`") {
      const parsed = parseDelimited(text, cursor, "`");
      if (parsed) {
        flushText(cursor);
        tokens.push({ type: "code", text: parsed.text });
        cursor = parsed.end;
        textStart = cursor;
        continue;
      }
    } else if (char === "[") {
      const parsed = parseLinkAt(text, cursor);
      if (parsed) {
        flushText(cursor);
        tokens.push(parsed.token);
        cursor = parsed.end;
        textStart = cursor;
        continue;
      }
    } else if (char === "*" && text.startsWith("**", cursor)) {
      const parsed = parseDelimited(text, cursor, "**");
      if (parsed) {
        flushText(cursor);
        tokens.push({ type: "bold", children: parseInlineTokens(parsed.text) });
        cursor = parsed.end;
        textStart = cursor;
        continue;
      }
      cursor += 2; // unmatched "**" stays literal; don't reinterpret the second "*"
      continue;
    } else if (char === "~" && text.startsWith("~~", cursor)) {
      const parsed = parseDelimited(text, cursor, "~~");
      if (parsed) {
        flushText(cursor);
        tokens.push({ type: "strikethrough", children: parseInlineTokens(parsed.text) });
        cursor = parsed.end;
        textStart = cursor;
        continue;
      }
      cursor += 2;
      continue;
    } else if (char === "*") {
      const parsed = parseDelimited(text, cursor, "*");
      if (parsed) {
        flushText(cursor);
        tokens.push({ type: "italic", children: parseInlineTokens(parsed.text) });
        cursor = parsed.end;
        textStart = cursor;
        continue;
      }
    }
    cursor += 1;
  }
  flushText(text.length);
  return tokens;
}

const HEADING_RE = /^(#{1,3})\s+(.*)$/;
const BLOCKQUOTE_RE = /^>\s?(.*)$/;
const UNORDERED_RE = /^[-*+]\s+(.*)$/;
const ORDERED_RE = /^\d+[.)]\s+(.*)$/;
const FENCE_RE = /^```([A-Za-z0-9_-]*)\s*$/;

function isBlockStart(line: string): boolean {
  return (
    FENCE_RE.test(line) ||
    HEADING_RE.test(line) ||
    BLOCKQUOTE_RE.test(line) ||
    UNORDERED_RE.test(line) ||
    ORDERED_RE.test(line)
  );
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = FENCE_RE.exec(line);
    if (fence) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !FENCE_RE.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push({ type: "codeBlock", language: fence[1] ?? "", text: codeLines.join("\n") });
      continue;
    }

    const heading = HEADING_RE.exec(line);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        tokens: parseInlineTokens(heading[2].trim()),
      });
      index += 1;
      continue;
    }

    if (BLOCKQUOTE_RE.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && BLOCKQUOTE_RE.test(lines[index])) {
        quoteLines.push(BLOCKQUOTE_RE.exec(lines[index])?.[1] ?? "");
        index += 1;
      }
      blocks.push({ type: "blockquote", tokens: parseInlineTokens(quoteLines.join(" ")) });
      continue;
    }

    if (UNORDERED_RE.test(line)) {
      const items: InlineToken[][] = [];
      while (index < lines.length && UNORDERED_RE.test(lines[index])) {
        items.push(parseInlineTokens(UNORDERED_RE.exec(lines[index])?.[1] ?? ""));
        index += 1;
      }
      blocks.push({ type: "unorderedList", items });
      continue;
    }

    if (ORDERED_RE.test(line)) {
      const items: InlineToken[][] = [];
      while (index < lines.length && ORDERED_RE.test(lines[index])) {
        items.push(parseInlineTokens(ORDERED_RE.exec(lines[index])?.[1] ?? ""));
        index += 1;
      }
      blocks.push({ type: "orderedList", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
      paragraphLines.push(lines[index]);
      index += 1;
    }
    blocks.push({ type: "paragraph", tokens: parseInlineTokens(paragraphLines.join("\n")) });
  }

  return blocks;
}
