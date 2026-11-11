/** 3D gesture ids. The Hunyuan / TRELLIS templates stay in mesh-gestes.ts. */

export const MESH_GESTES = ["prise-volume-perso", "prise-volume-objet"] as const;
export type MeshGesteId = (typeof MESH_GESTES)[number];

export function isMeshGeste(id: string): id is MeshGesteId {
  return (MESH_GESTES as readonly string[]).includes(id);
}
