export type LegacySearch = Record<string, string | string[] | undefined>;

/** Keep shared-link options when retiring an old route. The destination is fixed by the page. */
export function withSearchParams(destination: string, search: LegacySearch): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (Array.isArray(value)) value.forEach(item => query.append(key, item));
    else if (value !== undefined) query.append(key, value);
  }
  return query.size ? `${destination}?${query}` : destination;
}

/** `/anime` and `/look` open the anime studio home. One query string, never a second `?`. */
export function studioHome(universe: "cinema" | "anime", search: LegacySearch): string {
  const query = new URLSearchParams();
  query.set("u", universe);
  for (const [key, value] of Object.entries(search)) {
    if (key === "u" || key === "step") continue;
    if (Array.isArray(value)) value.forEach(item => query.append(key, item));
    else if (value !== undefined) query.append(key, value);
  }
  return `/studio?${query}`;
}
