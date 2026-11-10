// StoryWeave is the public board on /storyboard (see storyboardMount).
// This helper is only the explicit `?storyboard=sw` flag.

/** True when this address asked for the StoryWeave shell. */
export function storyboardSwActif(search: string): boolean {
  return new URLSearchParams(search).get("storyboard") === "sw";
}
