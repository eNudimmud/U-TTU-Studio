/** Video-gesture ids and whether each one needs text. No template graph. */

export const VIDEO_GESTES = ["prise-previs", "prise-raccord", "prise-camera", "prise-elargir", "prise-effacer"] as const;
export type VideoGesteId = (typeof VIDEO_GESTES)[number];

/** Whether the gesture needs the visitor's text. Élargir works without one. */
export const VIDEO_GESTE_TEXT: Record<VideoGesteId, boolean> = {
  "prise-previs": true,
  "prise-raccord": true,
  "prise-camera": true,
  "prise-elargir": false,
  "prise-effacer": true,
};

export function isVideoGeste(id: string): id is VideoGesteId {
  return (VIDEO_GESTES as readonly string[]).includes(id);
}
