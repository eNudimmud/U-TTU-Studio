// Camera and stem choices shown in the tool panel. No Comfy template.

export type OutilAspect = "horizontal" | "vertical";

export interface OutilFiles {
  /** Uploaded input names. images[0] is required when the tool takes an image. */
  images?: readonly string[];
  video?: string;
  audio?: string;
  /** The voice a recording takes on (Changer de voix). */
  audio2?: string;
}

/** Novice camera choices for the one-angle tool (CameraAngle: h 0–360, v −30…60, zoom 0–10). */
export const CAMERAS = {
  "trois-quarts": { horizontal_angle: 45, vertical_angle: 0, zoom: 5 },
  face: { horizontal_angle: 0, vertical_angle: 0, zoom: 5 },
  profil: { horizontal_angle: 90, vertical_angle: 0, zoom: 5 },
  dos: { horizontal_angle: 180, vertical_angle: 0, zoom: 5 },
  plongee: { horizontal_angle: 0, vertical_angle: 45, zoom: 5 },
  "contre-plongee": { horizontal_angle: 0, vertical_angle: -30, zoom: 5 },
  "gros-plan": { horizontal_angle: 0, vertical_angle: 0, zoom: 8 },
  large: { horizontal_angle: 0, vertical_angle: 0, zoom: 2 },
} as const;
export type OutilCamera = keyof typeof CAMERAS;
export const OUTIL_CAMERAS = Object.keys(CAMERAS) as OutilCamera[];

/** Which stem the separation keeps (MelBandRoFormerSampler outputs: 0 vocals, 1 instruments). */
export const PISTES = { voix: 0, musique: 1 } as const;
export type OutilPiste = keyof typeof PISTES;
export const OUTIL_PISTES = Object.keys(PISTES) as OutilPiste[];
