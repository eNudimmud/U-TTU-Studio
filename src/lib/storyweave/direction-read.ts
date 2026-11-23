// Whether an online StoryWeave message posts the artistic text read.
// A greeting or a question does not: same split as the intention classifier.

import { readsDirection } from "./talk.ts";

/** One text read, or none. The caller posts nothing when this returns null. */
export async function runDirectionRead(
  text: string,
  online: boolean,
  complete: () => Promise<string | null>,
): Promise<string | null> {
  if (!online || !readsDirection(text)) return null;
  try { return await complete(); } catch { return null; }
}
