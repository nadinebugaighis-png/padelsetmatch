export type MessagePart = { text: string; href?: string };

/** Link only web addresses, preserving query strings and surrounding prose. */
export function messageParts(body: string): MessagePart[] {
  const parts: MessagePart[] = [];
  let cursor = 0;
  for (const match of body.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi)) {
    const index = match.index;
    let text = match[0].replace(/[.,!?:;]+$/, "");
    while (text.endsWith(")") && (text.match(/\)/g)?.length ?? 0) > (text.match(/\(/g)?.length ?? 0)) text = text.slice(0, -1);
    const href = /^www\./i.test(text) ? `https://${text}` : text;
    try {
      const url = new URL(href);
      if (!url.hostname || !["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
    } catch { continue; }
    if (index > cursor) parts.push({ text: body.slice(cursor, index) });
    parts.push({ text, href });
    cursor = index + text.length;
  }
  if (cursor < body.length) parts.push({ text: body.slice(cursor) });
  return parts;
}