import { config } from "../config";
import { withRetry } from "../utils/retry";

const MAX_MESSAGE_LENGTH = 4000;

export interface NotificationPayload {
  repo: string;
  tag: string;
  name: string;
  url: string;
  body: string | null;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  targetCommitish: string;
  releaseId: number;
  authorLogin: string | null;
  authorAvatarUrl: string | null;
  authorUrl: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Converts GitHub markdown to Telegram HTML.
 * Handles: **bold**, [links](url), `code`, ## headers.
 */
function formatBodyForTelegram(body: string): string {
  let s = body.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Code blocks (```...```)
  s = s.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, _lang, code) => {
    return `<pre>${escapeHtml(code.trim())}</pre>\n`;
  });

  // Inline code (`...`)
  s = s.replace(/`([^`]+)`/g, (_, code) => `<code>${escapeHtml(code)}</code>`);

  // Headers first (before links, so we don't escape already-converted <a> tags)
  s = s.replace(/^### (.+)$/gm, (_, t) => `<b>${escapeHtml(t)}</b>\n`);
  s = s.replace(/^## (.+)$/gm, (_, t) => `<b>${escapeHtml(t)}</b>\n`);
  s = s.replace(/^# (.+)$/gm, (_, t) => `<b>${escapeHtml(t)}</b>\n`);

  // Links [text](url)
  s = s.replace(/\[([^\]]*)\]\(([^)]*)\)/g, (_, text, url) => {
    return `<a href="${escapeHtmlAttr(url.trim())}">${escapeHtml(text)}</a>`;
  });

  // Bold **text** and __text__
  s = s.replace(/\*\*([^*]+)\*\*/g, (_, t) => `<b>${escapeHtml(t)}</b>`);
  s = s.replace(/__([^_]+)__/g, (_, t) => `<b>${escapeHtml(t)}</b>`);

  // Horizontal rule
  s = s.replace(/<hr\s*\/?>/gi, "—");

  // Escape any remaining raw content (between our tags, plain text)
  s = escapeRemainingContent(s);

  return s.trim();
}

function escapeRemainingContent(s: string): string {
  const result: string[] = [];
  const tagRe = /<\/?[a-z][^>]*>/gi;
  let lastIndex = 0;
  let match;
  while ((match = tagRe.exec(s)) !== null) {
    result.push(escapeHtml(s.slice(lastIndex, match.index)));
    result.push(match[0]);
    lastIndex = match.index + match[0].length;
  }
  result.push(escapeHtml(s.slice(lastIndex)));
  return result.join("");
}

function buildMessage(payload: NotificationPayload): string {
  const {
    repo,
    tag,
    name,
    url,
    body,
    publishedAt,
    createdAt,
    updatedAt,
    targetCommitish,
    releaseId,
    authorLogin,
    authorUrl,
  } = payload;

  const date = new Date(publishedAt).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  let text = `🆕 <b>New Release: ${escapeHtml(repo)}</b>\n\n`;
  text += `📌 ${escapeHtml(name)} (<code>${escapeHtml(tag)}</code>)\n`;
  text += `📅 Published: ${escapeHtml(date)}\n`;
  if (authorLogin) {
    const authorLine = authorUrl
      ? `👤 Author: <a href="${escapeHtmlAttr(authorUrl)}">${escapeHtml(authorLogin)}</a>`
      : `👤 Author: ${escapeHtml(authorLogin)}`;
    text += `${authorLine}\n`;
  }
  text += `🔀 Branch: <code>${escapeHtml(targetCommitish)}</code>\n`;
  text += `🆔 Release ID: ${releaseId}\n`;
  text += `📝 Created: ${new Date(createdAt).toLocaleString("en-US")}\n`;
  text += `✏️ Updated: ${new Date(updatedAt).toLocaleString("en-US")}\n`;
  text += `\n—\n\n`;

  if (body) {
    const formatted = formatBodyForTelegram(body);
    const maxBodyLen =
      MAX_MESSAGE_LENGTH - text.length - 50; // reserve for footer
    const truncated =
      formatted.length > maxBodyLen
        ? formatted.slice(0, maxBodyLen) + "…"
        : formatted;
    text += `📋 <b>Release notes</b>\n\n${truncated}\n\n`;
  }

  text += `🔗 <a href="${escapeHtmlAttr(url)}">View release</a>`;

  if (text.length > MAX_MESSAGE_LENGTH) {
    text = text.slice(0, MAX_MESSAGE_LENGTH - 3) + "…";
  }

  return text;
}

export async function sendNotification(
  payload: NotificationPayload
): Promise<void> {
  const text = buildMessage(payload);

  await withRetry(async () => {
    const res = await fetch(
    `https://api.telegram.org/bot${config.telegram.botToken}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.telegram.chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    }
  );

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(`Telegram API: ${res.status} - ${JSON.stringify(data)}`);
    }
  });
}
