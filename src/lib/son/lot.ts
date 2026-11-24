// Several Router calls, one bill. A generation id that was already counted
// (a replayed response) is not added again. A missing header makes the sum
// unreadable rather than an invented number.

export interface AppelSon {
  tool: "son-voix" | "son-dialogue" | "son-bruitage";
  prompt: string;
  voiceId?: string;
  voices?: Readonly<Record<string, string>>;
  seed?: number;
  seconds?: number;
}

export interface CoutVu {
  ids: string[];
  credits: number | null;
}

export interface RetourAppel {
  id: string | null;
  credits: number | null;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export function ajouterCouts(seen: CoutVu, items: readonly RetourAppel[]): CoutVu {
  const ids = [...seen.ids];
  const known = new Set(ids);
  let credits = seen.credits;
  for (const item of items) {
    if (item.id && known.has(item.id)) continue;
    if (item.id) {
      known.add(item.id);
      ids.push(item.id);
    }
    if (credits === null || item.credits === null) {
      credits = null;
      continue;
    }
    credits = round2(credits + item.credits);
  }
  return { ids, credits };
}
