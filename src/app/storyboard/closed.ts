/**
 * Public StoryWeave Alpha on /storyboard.
 * Flip this one line to true to put the holding page back (see storyboardMount).
 * The studio bar, the project chain and the landing page use `storyweaveHref()`.
 * `?storyboard=sw` still opens StoryWeave. `?storyboard=legacy` is the old board.
 * `?storyboard=0` still hides the door.
 */
export const STORYBOARD_CLOSED = false;

/** True when this address should show the holding page. `sw` is never held. */
export function storyboardHeld(asked: string | null | undefined, closed = STORYBOARD_CLOSED): boolean {
  if (asked === "sw") return false;
  return closed;
}

/**
 * Look-page links that would open the holding page (Storyboard, My boards, Keep my current look).
 * While the board is closed they go to the studio; flipping `STORYBOARD_CLOSED` restores `href`.
 */
export function storyboardDoor(href: string, closed = STORYBOARD_CLOSED): string {
  return closed ? "/studio" : href;
}

export type StoryboardMount = "storyweave" | "holding" | "legacy";

/**
 * What /storyboard mounts. `sw` is StoryWeave whatever the gate says. While the gate is closed,
 * everything else is the holding page. Once it opens, /storyboard is StoryWeave too, and the old
 * board stays reachable only on `?storyboard=legacy`, so flipping STORYBOARD_CLOSED never brings
 * the old board back as the default.
 */
export function storyboardMount(asked: string | null | undefined, closed = STORYBOARD_CLOSED): StoryboardMount {
  if (asked === "sw") return "storyweave";
  if (closed) return "holding";
  return asked === "legacy" ? "legacy" : "storyweave";
}

/** The one address the studio, the project chain and the landing page use for StoryWeave. */
export function storyweaveHref(closed = STORYBOARD_CLOSED): string {
  return closed ? "/storyboard?storyboard=sw" : "/storyboard";
}
