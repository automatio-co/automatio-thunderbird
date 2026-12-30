// Reads one message through Thunderbird's own APIs.
function htmlToText(html) {
  const page = new DOMParser().parseFromString(html, "text/html");
  for (const node of page.querySelectorAll("script, style")) node.remove();
  for (const node of page.querySelectorAll("br, p, div, li, tr, h1, h2, h3")) node.append("\n");
  return page.body.textContent.replace(/\n{3,}/g, "\n\n").trim();
}

// The first plain text part, else the first HTML part as text. Attached files are left alone.
export function bodyOf(part) {
  const found = { plain: "", html: "" };
  (function walk(node) {
    if (node.name) return;
    if (node.body && node.contentType === "text/plain") found.plain ||= node.body;
    if (node.body && node.contentType === "text/html") found.html ||= node.body;
    node.parts?.forEach(walk);
  })(part);
  return found.plain.trim() || (found.html ? htmlToText(found.html) : "");
}

export async function readMail(header) {
  const full = await messenger.messages.getFull(header.id);
  return { author: header.author, subject: header.subject, body: bodyOf(full) };
}
