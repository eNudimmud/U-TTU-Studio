// Grey volumes for an invented scene. Shapes stay simple and recognisable.
// The gold mark is never built here: the stage draws the ground cross while a piece is dragged.

import * as THREE from "three";

export interface VolumeLike {
  id: string;
  kind: string;
  shape: string;
  pos: [number, number, number];
  size: [number, number, number];
  rotY: number;
  pose?: "stand" | "sit" | "walk" | "point";
  openings?: { kind: "door" | "window"; at: number; width: number; height: number; sill: number }[];
}

const COLOR: Record<string, number> = {
  ground: 0x6a645c,
  wall: 0x7c776f,
  parapet: 0x756e66,
  railing: 0xc4c8ce,
  post: 0x9a9aa2,
  chair: 0x8d7f72,
  table: 0x8a735c,
  person: 0xefeae2,
  fridge: 0xd4d4dc,
  sink: 0xc6c6ce,
  car: 0x3c3e46,
  lamp: 0x8e8e96,
  tree: 0x5c564c,
  plant: 0x4d5c46,
  sofa: 0x6a6560,
  building: 0x8e8e96,
  box: 0x7a7a82,
};

function colorOf(kind: string, night: boolean): number {
  if (kind === "ground" && night) return 0x4e4944;
  return COLOR[kind] ?? 0x8a8a90;
}

function mat(color: number): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color });
}

function box(w: number, h: number, d: number, y: number, color: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.04, w), Math.max(0.04, h), Math.max(0.04, d)), mat(color));
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function limb(w: number, h: number, d: number, x: number, y: number, z: number, color: number): THREE.Mesh {
  const mesh = box(w, h, d, y, color);
  mesh.position.x = x;
  mesh.position.z = z;
  return mesh;
}

/** Head, torso, arms and legs. The nose wedge is the face, so a turn is visible. */
function mannequin(group: THREE.Group, w: number, h: number, d: number, pose: "stand" | "sit" | "walk" | "point", tone: number): void {
  const skin = 0xe7e0d6;
  const eye = pose === "sit" ? h * (1.2 / 1.8) : h * 0.93;
  const hip = pose === "sit" ? 0.45 : h * 0.48;
  const head = limb(w * 0.34, h * 0.14, d * 0.4, 0, eye, 0, skin);
  group.add(head);
  group.add(limb(w * 0.1, h * 0.06, d * 0.16, 0, eye, d * 0.28, 0xc4a574));
  group.add(limb(w * 0.46, pose === "sit" ? h * 0.28 : h * 0.32, d * 0.34, 0, hip + (pose === "sit" ? h * 0.14 : h * 0.16), 0, tone));
  if (pose === "sit") {
    group.add(limb(w * 0.16, d * 0.7, h * 0.12, -w * 0.12, 0.45, d * 0.35, tone));
    group.add(limb(w * 0.16, d * 0.7, h * 0.12, w * 0.12, 0.45, d * 0.35, tone));
    group.add(limb(w * 0.1, h * 0.28, d * 0.12, -w * 0.34, hip + h * 0.1, 0, skin));
    group.add(limb(w * 0.1, h * 0.28, d * 0.12, w * 0.34, hip + h * 0.1, 0, skin));
    return;
  }
  const step = pose === "walk" ? d * 0.35 : 0;
  group.add(limb(w * 0.14, hip, d * 0.16, -w * 0.12, hip / 2, step, tone));
  group.add(limb(w * 0.14, hip, d * 0.16, w * 0.12, hip / 2, -step, tone));
  if (pose === "point") {
    group.add(limb(w * 0.1, h * 0.28, d * 0.12, -w * 0.34, hip + h * 0.12, 0, skin));
    group.add(limb(d * 0.55, h * 0.1, d * 0.12, w * 0.2, hip + h * 0.2, d * 0.4, skin));
    return;
  }
  group.add(limb(w * 0.1, h * 0.3, d * 0.12, -w * 0.34, hip + h * 0.08, pose === "walk" ? -step : 0, skin));
  group.add(limb(w * 0.1, h * 0.3, d * 0.12, w * 0.34, hip + h * 0.08, pose === "walk" ? step : 0, skin));
}

/** A piece standing on the floor, built in metres, origin at the bottom centre. */
function standing(volume: VolumeLike): THREE.Group {
  const [w, h, d] = volume.size;
  const group = new THREE.Group();
  const tone = colorOf(volume.kind, false);
  const shape = volume.shape;
  if (shape === "person" || volume.kind === "person") {
    mannequin(group, w, h, d, volume.pose ?? "stand", tone);
    return group;
  }
  if (shape === "chair" || volume.kind === "chair") {
    const seat = h * 0.5;
    group.add(box(w * 0.86, 0.07, d * 0.86, seat, tone));
    group.add(box(w * 0.86, h - seat, 0.07, seat + (h - seat) / 2, 0x7a6e62));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      group.add(box(0.06, seat, 0.06, seat / 2, 0x6e645c));
      group.children[group.children.length - 1].position.x = sx * w * 0.36;
      group.children[group.children.length - 1].position.z = sz * d * 0.36;
    }
    return group;
  }
  if (shape === "table" || volume.kind === "table") {
    group.add(box(w, 0.08, d, h - 0.04, tone));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      const leg = box(0.08, h - 0.08, 0.08, (h - 0.08) / 2, 0x6a5e52);
      leg.position.x = sx * (w * 0.4);
      leg.position.z = sz * (d * 0.4);
      group.add(leg);
    }
    return group;
  }
  if (shape === "fridge" || volume.kind === "fridge") {
    group.add(box(w, h, d, h / 2, tone));
    group.add(box(w * 0.92, 0.03, 0.02, h * 0.62, 0x9a9aa4));
    return group;
  }
  if (shape === "sink" || volume.kind === "sink") {
    group.add(box(w, h * 0.86, d, h * 0.43, tone));
    group.add(box(w * 0.62, 0.08, d * 0.48, h * 0.9, 0x9ea0a8));
    return group;
  }
  if (shape === "railing" || volume.kind === "railing") {
    const alongX = w >= d;
    const length = alongX ? w : d;
    const posts = Math.max(2, Math.round(length / 1.05));
    for (let i = 0; i < posts; i += 1) {
      const post = box(0.06, h, 0.06, h / 2, tone);
      const t = posts === 1 ? 0 : (i / (posts - 1) - 0.5) * length;
      if (alongX) post.position.x = t;
      else post.position.z = t;
      group.add(post);
    }
    for (const height of [h * 0.42, h * 0.92]) {
      const rail = box(alongX ? length : 0.05, 0.04, alongX ? 0.05 : length, height, tone);
      group.add(rail);
    }
    return group;
  }
  if (shape === "car" || volume.kind === "car") {
    group.add(box(w, h * 0.42, d, h * 0.28, tone));
    const cabin = box(w * 0.72, h * 0.4, d * 0.42, h * 0.68, 0x5a5c66);
    cabin.position.z = -d * 0.06;
    group.add(cabin);
    return group;
  }
  if (shape === "lamp" || volume.kind === "lamp") {
    group.add(box(0.08, h * 0.86, 0.08, h * 0.43, tone));
    group.add(box(w, h * 0.1, d, h * 0.94, 0xd8d4c8));
    return group;
  }
  if (shape === "tree" || volume.kind === "tree") {
    group.add(box(w * 0.22, h * 0.42, d * 0.22, h * 0.21, 0x6a5a48));
    group.add(box(w, h * 0.55, d, h * 0.7, tone));
    return group;
  }
  if (shape === "plant" || volume.kind === "plant") {
    group.add(box(w * 0.55, h * 0.28, d * 0.55, h * 0.14, 0x6a5a48));
    group.add(box(w, h * 0.62, d, h * 0.62, tone));
    return group;
  }
  if (volume.kind === "wall" && volume.openings?.length) {
    wallWithOpenings(group, w, h, d, volume.openings, tone);
    return group;
  }
  group.add(box(w, h, d, h / 2, tone));
  return group;
}

/** A wall is a run of solid metres. A door is a gap from the floor; a window keeps a sill and a head. */
function wallWithOpenings(group: THREE.Group, length: number, height: number, thick: number, openings: NonNullable<VolumeLike["openings"]>, tone: number): void {
  const start = -length / 2;
  let cursor = 0;
  const place = (width: number, rise: number, y: number, at: number) => {
    if (width < 0.02 || rise < 0.02) return;
    const mesh = box(width, rise, thick, y, tone);
    mesh.position.x = start + at + width / 2;
    group.add(mesh);
  };
  for (const opening of [...openings].sort((a, b) => a.at - b.at)) {
    const left = Math.max(0, Math.min(length, opening.at));
    const right = Math.max(left, Math.min(length, left + opening.width));
    place(left - cursor, height, height / 2, cursor);
    if (opening.kind === "window") {
      const sill = Math.max(0, Math.min(height, opening.sill));
      const top = Math.max(sill, Math.min(height, sill + opening.height));
      place(right - left, sill, sill / 2, left);
      place(right - left, height - top, top + (height - top) / 2, left);
    } else {
      const top = Math.max(0, Math.min(height, opening.height));
      place(right - left, height - top, top + (height - top) / 2, left);
    }
    cursor = right;
  }
  place(length - cursor, height, height / 2, cursor);
}

export function buildVolumeGroup(volumes: readonly VolumeLike[], night: boolean): THREE.Group {
  const root = new THREE.Group();
  root.name = "volumes";
  for (const volume of volumes) {
    const piece = new THREE.Group();
    piece.name = volume.id;
    piece.userData.volumeId = volume.id;
    piece.userData.kind = volume.kind;
    piece.userData.base = [...volume.size];
    if (volume.kind === "ground") {
      const mesh = box(volume.size[0], volume.size[1], volume.size[2], 0, colorOf("ground", night));
      piece.add(mesh);
      piece.position.set(volume.pos[0], volume.pos[1], volume.pos[2]);
    } else {
      const body = standing(volume);
      for (const child of body.children) {
        const material = (child as THREE.Mesh).material as THREE.MeshLambertMaterial;
        if (night && volume.kind !== "person") material.color.offsetHSL(0, 0, -0.04);
      }
      piece.add(body);
      piece.position.set(volume.pos[0], 0, volume.pos[2]);
      piece.rotation.y = volume.rotY || 0;
    }
    root.add(piece);
  }
  return root;
}

export function disposeVolumeGroup(group: THREE.Object3D | null): void {
  if (!group) return;
  group.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach(item => item.dispose());
    else material?.dispose();
  });
  group.removeFromParent();
}

export interface Frame {
  indoor: boolean;
  target: THREE.Vector3;
  distance: number;
  yaw: number;
  pitch: number;
}

const SHELL = new Set(["ground", "wall", "railing", "parapet", "post"]);

/** Furniture and people. Walls and rails stay in the picture, they do not set the frame. */
export function subjectVolumes(volumes: readonly VolumeLike[]): VolumeLike[] {
  const subject = volumes.filter(volume => !SHELL.has(volume.kind));
  if (subject.length) return subject;
  const standing = volumes.filter(volume => volume.kind !== "ground");
  return standing.length ? standing : [...volumes];
}

function unionBox(volumes: readonly VolumeLike[]): THREE.Box3 {
  const box = new THREE.Box3();
  for (const volume of volumes) box.union(volumeBox(volume));
  if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1));
  return box;
}

/** Place the camera on the pieces, with about a fifth of the frame left clear. Indoors, stand at the opening. */
export function frameVolumes(camera: THREE.PerspectiveCamera, volumes: readonly VolumeLike[], aspect: number): Frame {
  const indoor = volumes.some(volume => volume.kind === "wall");
  const box = unionBox(subjectVolumes(volumes));
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const fov = 42;
  camera.fov = fov;
  camera.aspect = aspect > 0 ? aspect : 1;
  camera.near = 0.05;
  camera.far = 80;
  const target = new THREE.Vector3(center.x, Math.min(1.15, Math.max(0.8, size.y * 0.42)), center.z);
  const widest = Math.max(size.x, size.y, size.z * 0.85, 1);
  let distance = (widest * 0.5) / Math.tan(THREE.MathUtils.degToRad(fov) / 2) * 1.35;
  let yaw = indoor ? 0.05 : 0.62;
  let pitch = indoor ? 0.22 : 0.42;
  const subjects = subjectVolumes(volumes);
  const place = () => {
    const eye = Math.max(1.25, Math.min(1.85, size.y * 0.7));
    if (indoor) camera.position.set(center.x, eye, center.z - distance);
    else {
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        target.y + Math.sin(pitch) * distance,
        target.z + Math.cos(yaw) * Math.cos(pitch) * distance,
      );
    }
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  };
  place();
  const width = 640;
  const height = width / camera.aspect;
  const onScreen = (volume: VolumeLike) => {
    const box = volumeBox(volume);
    const xs: number[] = [];
    const ys: number[] = [];
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          const point = new THREE.Vector3(x, y, z).project(camera);
          if (point.z < -1 || point.z > 1) return false;
          xs.push((point.x * 0.5 + 0.5) * width);
          ys.push((-point.y * 0.5 + 0.5) * height);
        }
      }
    }
    const marginX = width * 0.03;
    const marginY = height * 0.03;
    return Math.min(...xs) >= marginX && Math.max(...xs) <= width - marginX
      && Math.min(...ys) >= marginY && Math.max(...ys) <= height - marginY;
  };
  for (let i = 0; i < 24; i += 1) {
    const projected = projectBox(camera, box, width, height);
    const fill = Math.max(projected.w / width, projected.h / height);
    const missing = subjects.some(volume => !onScreen(volume));
    if (missing || !Number.isFinite(fill) || fill > 0.8) distance *= missing ? 1.16 : Math.min(1.28, Math.max(1.06, (fill || 2) / 0.7));
    else if (fill < 0.62) distance *= Math.max(0.78, Math.min(0.92, fill / 0.7));
    else break;
    place();
  }
  const offset = camera.position.clone().sub(target);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  yaw = spherical.theta;
  pitch = Math.PI / 2 - spherical.phi;
  distance = spherical.radius;
  return { indoor, target, distance, yaw, pitch };
}

export interface VolumeMeasure {
  span: number;
  personPx: number;
  sinkPx: number;
  tablePx: number;
  fridgePx: number;
}

/** How much of the frame the furniture takes, and how big the named pieces read. */
export function measureVolumes(camera: THREE.Camera, volumes: readonly VolumeLike[], width: number, height: number): VolumeMeasure {
  const box = unionBox(subjectVolumes(volumes));
  const projected = projectBox(camera, box, Math.max(1, width), Math.max(1, height));
  const piece = (kind: string) => {
    const volume = volumes.find(item => item.kind === kind);
    if (!volume) return 0;
    const size = projectBox(camera, volumeBox(volume), Math.max(1, width), Math.max(1, height));
    return Math.round(Math.max(size.w, size.h));
  };
  const span = Math.max(projected.w / Math.max(1, width), projected.h / Math.max(1, height));
  return {
    span: Math.round(span * 100) / 100,
    personPx: piece("person"),
    sinkPx: piece("sink"),
    tablePx: piece("table"),
    fridgePx: piece("fridge"),
  };
}

/** Visible width and height inside the canvas. A piece entirely outside the frame measures 0. */
export function projectBox(camera: THREE.Camera, box: THREE.Box3, width: number, height: number): { w: number; h: number } {
  const xs: number[] = [];
  const ys: number[] = [];
  const view = (camera as THREE.PerspectiveCamera).matrixWorldInverse;
  const proj = (camera as THREE.PerspectiveCamera).projectionMatrix;
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        const clip = new THREE.Vector4(x, y, z, 1).applyMatrix4(view).applyMatrix4(proj);
        if (clip.w <= 0.001) continue;
        const nx = clip.x / clip.w;
        const ny = clip.y / clip.w;
        const nz = clip.z / clip.w;
        if (nz < -1 || nz > 1) continue;
        xs.push((nx * 0.5 + 0.5) * width);
        ys.push((-ny * 0.5 + 0.5) * height);
      }
    }
  }
  if (xs.length < 2) return { w: 0, h: 0 };
  const minX = Math.max(0, Math.min(...xs));
  const maxX = Math.min(width, Math.max(...xs));
  const minY = Math.max(0, Math.min(...ys));
  const maxY = Math.min(height, Math.max(...ys));
  const w = maxX - minX;
  const h = maxY - minY;
  if (w <= 0 || h <= 0) return { w: 0, h: 0 };
  return { w, h };
}

export function volumeBox(volume: VolumeLike): THREE.Box3 {
  const y0 = volume.kind === "ground" ? volume.pos[1] - volume.size[1] / 2 : 0;
  const y1 = volume.kind === "ground" ? volume.pos[1] + volume.size[1] / 2 : volume.size[1];
  return new THREE.Box3(
    new THREE.Vector3(volume.pos[0] - volume.size[0] / 2, y0, volume.pos[2] - volume.size[2] / 2),
    new THREE.Vector3(volume.pos[0] + volume.size[0] / 2, y1, volume.pos[2] + volume.size[2] / 2),
  );
}
