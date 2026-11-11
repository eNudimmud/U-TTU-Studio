// A published version is a named snapshot of the board, the montage and the
// conversation. It has no public address. An old snapshot without a montage or
// a conversation still opens: those parts are empty, and the board is kept.

import { lireStoryboard, type Storyboard } from "../storyboard/storyboard.ts";
import { emptySwEdit, parseSwEdit, type SwEdit } from "./timeline.ts";

export interface SwChatLine {
  id: string;
  role: "you" | "uttu";
  text: string;
  refs: string[];
}

export interface SwVersion {
  id: string;
  /** "1", "2", … — the screen says « Version N ». */
  name: string;
  savedAt: string;
  board: Storyboard;
  edit: SwEdit;
  chat: SwChatLine[];
}

export function versionsPath(boardId: string): string {
  return `.uttu/sw-versions-${boardId}.json`;
}

export function chatPath(boardId: string): string {
  return `.uttu/sw-chat-${boardId}.json`;
}

export function parseChat(value: unknown): SwChatLine[] {
  if (!Array.isArray(value)) return [];
  const out: SwChatLine[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<SwChatLine>;
    if ((row.role !== "you" && row.role !== "uttu") || typeof row.text !== "string" || !row.text.trim()) continue;
    const refs = Array.isArray(row.refs) ? row.refs.filter((ref): ref is string => typeof ref === "string" && ref.startsWith("Projets/")).slice(0, 12) : [];
    out.push({ id: String(row.id ?? "").slice(0, 40) || `c${out.length + 1}`, role: row.role, text: row.text.slice(0, 4000), refs });
  }
  return out.slice(0, 40);
}

/** Blank is an empty conversation. Invalid JSON is corrupt. */
export function readChat(raw: string | null | undefined): SwChatLine[] | null {
  if (raw == null || raw.trim() === "") return [];
  try { return parseChat(JSON.parse(raw) as unknown); } catch { return null; }
}

export function chatJson(lines: readonly SwChatLine[]): string {
  return `${JSON.stringify(lines.map(item => ({ id: item.id, role: item.role, text: item.text, refs: item.refs })))}\n`;
}

/**
 * Blank is an empty list. Invalid JSON, or a value that is not a list, is corrupt
 * (`null`): the caller leaves the file where it is.
 */
export function parseVersions(raw: string | null | undefined): SwVersion[] | null {
  if (raw == null || raw.trim() === "") return [];
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(data)) return null;
  const out: SwVersion[] = [];
  for (const row of data) {
    if (!row || typeof row !== "object") continue;
    const item = row as Partial<SwVersion> & { board?: unknown; edit?: unknown; chat?: unknown };
    const board = lireStoryboard(JSON.stringify(item.board ?? null));
    if (!board || typeof item.id !== "string" || typeof item.savedAt !== "string") continue;
    const name = typeof item.name === "string" && item.name.trim() ? item.name.trim().slice(0, 8) : String(out.length + 1);
    const edit = item.edit && typeof item.edit === "object" ? parseSwEdit(JSON.stringify(item.edit)) : emptySwEdit();
    out.push({ id: item.id.slice(0, 80), name, savedAt: item.savedAt, board, edit, chat: parseChat(item.chat) });
  }
  return out;
}

/** Appends the next Version N. The live project is copied; nothing is published to a URL. */
export function publishVersion(
  versions: readonly SwVersion[],
  board: Storyboard,
  now: string,
  extra: { edit?: SwEdit; chat?: readonly SwChatLine[] } = {},
): SwVersion[] {
  const name = String(versions.length + 1);
  const id = `v${name}-${now.replace(/[^\d]/g, "").slice(0, 14) || "0"}`;
  return [...versions, {
    id, name, savedAt: now, board: structuredClone(board),
    edit: structuredClone(extra.edit ?? emptySwEdit()),
    chat: parseChat(extra.chat ?? []),
  }];
}

export function versionsJson(versions: readonly SwVersion[]): string {
  return `${JSON.stringify(versions.map(item => ({
    id: item.id, name: item.name, savedAt: item.savedAt, board: item.board, edit: item.edit, chat: item.chat,
  })), null, 2)}\n`;
}
