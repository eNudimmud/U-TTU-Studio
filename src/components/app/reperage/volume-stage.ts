// The workshop view. Drag a chosen object along the floor; drag empty space to turn.
// The gold mark is a cross on the floor, only while the object is moving.

import * as THREE from "three";
import { degreesOf, snapDegrees, snapPoint } from "@/lib/volumes/precision";
import { buildVolumeGroup, disposeVolumeGroup, frameVolumes, measureVolumes, volumeBox, type VolumeLike } from "./volume-meshes";

export type StageVolume = VolumeLike;

export class VolumeStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.05, 200);
  private readonly ray = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly hit = new THREE.Vector3();
  private group: THREE.Group | null = null;
  private volumes: StageVolume[] = [];
  private selected: string | null = null;
  private target = new THREE.Vector3(0, 0.8, 0);
  private yaw = 0.6;
  private pitch = 0.4;
  private distance = 8;
  private mode: "none" | "drag" | "orbit" | "tap" | "spin" = "none";
  private lastX = 0;
  private lastY = 0;
  private moved = 0;
  private dragging = false;
  private grab: THREE.Vector3 | null = null;
  private dragX = 0;
  private dragY = 0;
  private gizmo: THREE.Group | null = null;
  private wire: THREE.LineSegments | null = null;
  private ring: THREE.Mesh | null = null;
  private grid: THREE.GridHelper | null = null;
  private ringSpan = 0;
  private reveal = 0;
  private reduced = false;
  private framed = false;
  private framedW = 0;
  private framedH = 0;
  private observer: ResizeObserver | null = null;
  private raf = 0;
  private disposed = false;
  private night = false;
  private indoor = false;
  private readonly hemi = new THREE.HemisphereLight(0xc5d0dc, 0x6a645c, 0.9);
  private readonly sun = new THREE.DirectionalLight(0xfff4e4, 1.3);
  private readonly ambient = new THREE.AmbientLight(0x9098a0, 0.35);
  private readonly onDown: (event: PointerEvent) => void;
  private readonly onMove: (event: PointerEvent) => void;
  private readonly onUp: (event: PointerEvent) => void;

  onSelect: (id: string | null) => void = () => {};
  onPlace: (id: string, x: number, z: number) => void = () => {};
  onRotate: (id: string, degrees: number) => void = () => {};
  gridSnap = true;
  turnSnap = true;

  constructor(private readonly host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const canvas = this.renderer.domElement;
    canvas.className = "u-vol-canvas";
    canvas.style.touchAction = "none";
    canvas.setAttribute("data-volume-canvas", "");
    host.appendChild(canvas);
    this.scene.add(this.hemi, this.sun, this.ambient, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0008;
    this.gizmo = this.makeCross();
    this.gizmo.visible = false;
    this.scene.add(this.gizmo);
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.onDown = event => this.down(event);
    this.onMove = event => this.move(event);
    this.onUp = event => this.up(event);
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onUp);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    this.loop();
  }

  setScene(volumes: StageVolume[], night: boolean, reveal: boolean): void {
    this.night = night;
    this.volumes = volumes.map(volume => ({ ...volume, pos: [...volume.pos] as StageVolume["pos"], size: [...volume.size] as StageVolume["size"] }));
    disposeVolumeGroup(this.group);
    this.group = buildVolumeGroup(this.volumes, night);
    this.scene.add(this.group);
    this.placeGrid();
    this.applySky();
    this.placeFrame();
    this.selected = null;
    this.clearWire();
    this.clearRing();
    this.reveal = reveal && !this.reduced ? 0 : this.volumes.length;
    this.showRevealed();
    this.host.dataset.volumeReady = this.reveal >= this.volumes.length ? "1" : "0";
    this.publish();
  }

  sync(volumes: StageVolume[]): void {
    this.volumes = volumes.map(volume => ({ ...volume, pos: [...volume.pos] as StageVolume["pos"], size: [...volume.size] as StageVolume["size"] }));
    if (!this.group) return;
    for (const volume of this.volumes) {
      const node = this.group.children.find(child => child.userData.volumeId === volume.id);
      if (!node) continue;
      const base = node.userData.base as [number, number, number] | undefined;
      if (volume.kind === "ground") node.position.set(volume.pos[0], volume.pos[1], volume.pos[2]);
      else node.position.set(volume.pos[0], 0, volume.pos[2]);
      if (base) node.scale.set(volume.size[0] / base[0], volume.size[1] / base[1], volume.size[2] / base[2]);
      node.rotation.y = volume.rotY || 0;
    }
    this.placeWire();
    this.placeRing();
    this.publish();
  }

  select(id: string | null): void {
    this.selected = id;
    this.placeWire();
    this.placeRing();
    this.publish();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onDown);
    canvas.removeEventListener("pointermove", this.onMove);
    canvas.removeEventListener("pointerup", this.onUp);
    canvas.removeEventListener("pointercancel", this.onUp);
    disposeVolumeGroup(this.group);
    this.clearWire();
    this.clearRing();
    this.clearGrid();
    this.gizmo?.traverse(node => {
      const mesh = node as THREE.Mesh;
      mesh.geometry?.dispose();
      const material = mesh.material as THREE.Material | undefined;
      material?.dispose();
    });
    this.observer?.disconnect();
    this.renderer.dispose();
    canvas.remove();
  }

  private makeCross(): THREE.Group {
    const group = new THREE.Group();
    group.name = "gizmo-cross";
    const material = new THREE.MeshBasicMaterial({
      color: 0xe2c27a,
      fog: false,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    material.toneMapped = false;
    const a = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.02, 0.06), material);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 1.15), material);
    a.renderOrder = 2;
    b.renderOrder = 2;
    group.renderOrder = 2;
    group.add(a, b);
    return group;
  }

  private applySky(): void {
    const night = this.night;
    const indoor = this.indoor;
    this.scene.background = new THREE.Color(night ? 0x121722 : indoor ? 0x2a303a : 0x3c4654);
    this.scene.fog = new THREE.Fog(night ? 0x121722 : indoor ? 0x2a303a : 0x3c4654, night ? 8 : 14, night ? 32 : 48);
    this.hemi.color.set(night ? 0x243044 : 0xc5d0dc);
    this.hemi.groundColor.set(night ? 0x2a2118 : 0x6a645c);
    this.hemi.intensity = night ? 0.55 : 0.85;
    this.sun.color.set(night ? 0xffc48a : 0xfff4e4);
    this.sun.intensity = night ? 1.15 : 1.35;
    this.sun.position.set(-5, night ? 2.4 : 8, 3);
    this.ambient.intensity = night ? 0.42 : indoor ? 0.4 : 0.28;
  }

  private applyCamera(): void {
    const cp = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * cp * this.distance,
      this.target.y + Math.sin(this.pitch) * this.distance,
      this.target.z + Math.cos(this.yaw) * cp * this.distance,
    );
    this.camera.lookAt(this.target);
    this.sun.target.position.copy(this.target);
  }

  private placeFrame(): void {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!this.volumes.length || width < 8 || height < 8) {
      this.framed = false;
      return;
    }
    const frame = frameVolumes(this.camera, this.volumes, width / height);
    this.indoor = frame.indoor;
    this.target.copy(frame.target);
    this.yaw = frame.yaw;
    this.pitch = frame.pitch;
    this.distance = frame.distance;
    this.applyCamera();
    this.applySky();
    this.framed = true;
    this.framedW = width;
    this.framedH = height;
    this.publish();
  }

  private resize(): void {
    const width = Math.max(2, this.host.clientWidth);
    const height = Math.max(2, this.host.clientHeight);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    const jumped = Math.abs(width - this.framedW) > 8 || Math.abs(height - this.framedH) > 8;
    if (this.volumes.length && (!this.framed || (jumped && this.mode === "none" && !this.dragging))) this.placeFrame();
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.reveal < this.volumes.length) {
      this.reveal += this.volumes.length / 60;
      this.showRevealed();
      if (this.reveal >= this.volumes.length) this.host.dataset.volumeReady = "1";
    }
    this.renderer.render(this.scene, this.camera);
  };

  private showRevealed(): void {
    if (!this.group) return;
    const count = Math.floor(this.reveal);
    this.group.children.forEach((child, index) => {
      const kind = child.userData.kind as string;
      child.visible = kind === "ground" || index < count;
    });
  }

  private ndc(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pick(event: PointerEvent): string | null {
    this.ndc(event);
    this.ray.setFromCamera(this.pointer, this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;
    let best: { id: string; score: number } | null = null;
    const point = new THREE.Vector3();
    for (const volume of this.volumes) {
      if (volume.kind === "ground") continue;
      if (!this.ray.ray.intersectBox(volumeBox(volume), point)) continue;
      const center = new THREE.Vector3(volume.pos[0], volume.size[1] * 0.5, volume.pos[2]).project(this.camera);
      const sx = (center.x * 0.5 + 0.5) * rect.width;
      const sy = (-center.y * 0.5 + 0.5) * rect.height;
      const score = (sx - clickX) ** 2 + (sy - clickY) ** 2;
      if (!best || score < best.score) best = { id: volume.id, score };
    }
    return best?.id ?? null;
  }

  private down(event: PointerEvent): void {
    if (event.pointerType === "touch") event.preventDefault();
    this.renderer.domElement.setPointerCapture(event.pointerId);
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.moved = 0;
    if (this.onRing(event)) this.mode = "spin";
    else {
      const id = this.pick(event);
      if (id && id === this.selected) this.mode = "drag";
      else if (id) this.mode = "tap";
      else this.mode = "orbit";
    }
    this.host.dataset.pointer = this.mode;
  }

  private move(event: PointerEvent): void {
    if (this.mode === "none") return;
    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.moved += Math.abs(dx) + Math.abs(dy);
    if (this.mode === "tap") return;
    if (this.mode === "spin" && this.selected) {
      const volume = this.volumes.find(item => item.id === this.selected);
      const hit = this.groundAt(event);
      if (!volume || !hit || !this.group) return;
      const degrees = snapDegrees(THREE.MathUtils.radToDeg(Math.atan2(-(hit.z - volume.pos[2]), hit.x - volume.pos[0])), this.turnSnap);
      volume.rotY = (degrees * Math.PI) / 180;
      const node = this.group.children.find(child => child.userData.volumeId === volume.id);
      if (node) node.rotation.y = volume.rotY;
      this.placeWire();
      this.publish();
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.mode === "drag" && this.selected) {
      if (!this.dragging && this.moved < 3) return;
      if (!this.dragging) this.clearWire();
      this.dragging = true;
      const volume = this.volumes.find(item => item.id === this.selected);
      if (!volume || !this.group) return;
      if (!this.grab) {
        this.grab = new THREE.Vector3(volume.pos[0], volume.pos[1], volume.pos[2]);
        this.dragX = event.clientX;
        this.dragY = event.clientY;
      }
      const moved = this.groundDelta(event.clientX - this.dragX, event.clientY - this.dragY, volume);
      const rawX = this.grab.x + moved.x;
      const rawZ = this.grab.z + moved.z;
      const snapped = volume.kind === "ground" ? { x: rawX, z: rawZ } : snapPoint(volume, rawX, rawZ, this.volumes, this.gridSnap);
      volume.pos = [snapped.x, volume.kind === "ground" ? volume.pos[1] : 0, snapped.z];
      const node = this.group.children.find(child => child.userData.volumeId === volume.id);
      if (node) node.position.set(volume.pos[0], volume.kind === "ground" ? volume.pos[1] : 0, volume.pos[2]);
      this.placeGizmo(volume);
      this.placeRing();
      this.placeWire();
      this.publish();
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.mode === "orbit") {
      this.yaw -= dx * 0.008;
      this.pitch = Math.max(0.18, Math.min(1.05, this.pitch + dy * 0.005));
      this.applyCamera();
      this.publish();
    }
  }

  private up(event: PointerEvent): void {
    if (this.mode === "tap" && this.moved < 8) {
      const id = this.pick(event);
      if (id) {
        this.selected = id;
        this.onSelect(id);
        this.placeWire();
      }
    }
    if (this.mode === "spin" && this.selected) {
      const volume = this.volumes.find(item => item.id === this.selected);
      if (volume) this.onRotate(volume.id, degreesOf(volume.rotY));
    }
    if (this.dragging && this.selected) {
      const volume = this.volumes.find(item => item.id === this.selected);
      if (volume) this.onPlace(volume.id, volume.pos[0], volume.pos[2]);
    }
    this.dragging = false;
    this.grab = null;
    this.mode = "none";
    if (this.gizmo) this.gizmo.visible = false;
    this.host.dataset.pointer = "none";
    this.publish();
  }

  private groundDelta(dx: number, dy: number, volume: StageVolume): THREE.Vector3 {
    const distance = Math.max(1.5, Math.hypot(this.camera.position.x - volume.pos[0], this.camera.position.z - volume.pos[2]));
    const height = Math.max(1, this.renderer.domElement.getBoundingClientRect().height);
    const scale = (distance * 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) / height;
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
    right.y = 0;
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    else right.normalize();
    const toward = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 2);
    toward.y = 0;
    if (toward.lengthSq() < 1e-6) toward.set(0, 0, 1);
    else toward.normalize();
    return new THREE.Vector3().addScaledVector(right, dx * scale).addScaledVector(toward, dy * scale);
  }

  private placeGizmo(volume: StageVolume): void {
    if (!this.gizmo) return;
    this.gizmo.visible = true;
    this.gizmo.position.set(volume.pos[0], 0.035, volume.pos[2]);
    const span = Math.max(1.35, Math.max(volume.size[0], volume.size[2]) * 1.85);
    this.gizmo.scale.set(span, 1, span);
  }

  private clearWire(): void {
    if (!this.wire) return;
    this.scene.remove(this.wire);
    this.wire.geometry.dispose();
    (this.wire.material as THREE.Material).dispose();
    this.wire = null;
  }

  private placeWire(): void {
    this.clearWire();
    if (!this.selected || this.dragging || !this.group) return;
    const node = this.group.children.find(child => child.userData.volumeId === this.selected);
    if (!node) return;
    node.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(node);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z));
    this.wire = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xd7c48a }));
    this.wire.position.copy(center);
    this.wire.name = "selection-wire";
    this.scene.add(this.wire);
  }

  private publish(): void {
    const canvas = this.renderer.domElement;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const measured = measureVolumes(this.camera, this.volumes, width, height);
    const selected = this.volumes.find(volume => volume.id === this.selected);
    let selX = 0;
    let selY = 0;
    let headY = 0;
    if (selected) {
      const world = new THREE.Vector3(selected.pos[0], selected.kind === "person" ? selected.size[1] * 0.55 : selected.size[1] * 0.5, selected.pos[2]);
      const projectedPoint = world.clone().project(this.camera);
      selX = projectedPoint.x * 0.5 + 0.5;
      selY = -projectedPoint.y * 0.5 + 0.5;
      headY = selected.kind === "ground" ? 0 : selected.size[1];
    }
    const host = this.host;
    host.dataset.night = this.night ? "1" : "0";
    host.dataset.indoor = this.indoor ? "1" : "0";
    host.dataset.span = String(measured.span);
    host.dataset.sinkPx = String(measured.sinkPx);
    host.dataset.personPx = String(measured.personPx);
    host.dataset.fridgePx = String(measured.fridgePx);
    host.dataset.tablePx = String(measured.tablePx);
    host.dataset.gizmo = this.dragging ? "cross" : "";
    host.dataset.gizmoY = this.dragging && this.gizmo ? String(this.gizmo.position.y) : "";
    host.dataset.headY = String(Math.round(headY * 100) / 100);
    host.dataset.selX = String(Math.round(selX * 1000) / 1000);
    host.dataset.selY = String(Math.round(selY * 1000) / 1000);
    host.dataset.cam = this.camera.position.toArray().map(value => Math.round(value * 100) / 100).join(",");
    host.dataset.pos = selected ? `${selected.pos[0]},${selected.pos[2]}` : "";
    host.dataset.rot = selected && selected.kind !== "ground" ? String(degreesOf(selected.rotY)) : "";
    host.dataset.grid = "0.5";
    this.publishRing(selected);
    host.dataset.volumeReady = this.reveal >= this.volumes.length ? "1" : "0";
  }

  private ringRadius(volume: StageVolume): number {
    return Math.max(volume.size[0], volume.size[2]) * 0.5 + 0.32;
  }

  private groundAt(event: PointerEvent): THREE.Vector3 | null {
    this.ndc(event);
    this.ray.setFromCamera(this.pointer, this.camera);
    const hit = new THREE.Vector3();
    return this.ray.ray.intersectPlane(this.floor, hit) ? hit : null;
  }

  private onRing(event: PointerEvent): boolean {
    const volume = this.volumes.find(item => item.id === this.selected);
    if (!volume || volume.kind === "ground") return false;
    const hit = this.groundAt(event);
    if (!hit) return false;
    const dist = Math.hypot(hit.x - volume.pos[0], hit.z - volume.pos[2]);
    return Math.abs(dist - this.ringRadius(volume)) <= 0.18;
  }

  private placeGrid(): void {
    this.clearGrid();
    const ground = this.volumes.find(volume => volume.kind === "ground");
    const span = Math.max(4, ground ? Math.max(ground.size[0], ground.size[2]) : 8);
    const cells = Math.max(2, Math.round(span / 0.5));
    const grid = new THREE.GridHelper(cells * 0.5, cells, 0xb7bdc6, 0x6d7480);
    grid.position.set(ground?.pos[0] ?? 0, 0.012, ground?.pos[2] ?? 0);
    this.grid = grid;
    this.scene.add(grid);
  }

  private clearGrid(): void {
    if (!this.grid) return;
    this.scene.remove(this.grid);
    this.grid.geometry.dispose();
    const materials = this.grid.material;
    if (Array.isArray(materials)) for (const material of materials) material.dispose();
    else materials.dispose();
    this.grid = null;
  }

  private clearRing(): void {
    if (!this.ring) return;
    this.scene.remove(this.ring);
    this.ring.geometry.dispose();
    (this.ring.material as THREE.Material).dispose();
    this.ring = null;
    this.ringSpan = 0;
  }

  private placeRing(): void {
    const volume = this.volumes.find(item => item.id === this.selected && item.kind !== "ground");
    if (!volume) {
      this.clearRing();
      return;
    }
    const radius = this.ringRadius(volume);
    if (!this.ring || Math.abs(this.ringSpan - radius) > 0.001) {
      this.clearRing();
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.035, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xe2c27a, depthTest: false }),
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.renderOrder = 3;
      mesh.name = "floor-ring";
      this.ring = mesh;
      this.ringSpan = radius;
      this.scene.add(mesh);
    }
    this.ring?.position.set(volume.pos[0], 0.04, volume.pos[2]);
  }

  private publishRing(selected: StageVolume | undefined): void {
    const host = this.host;
    if (!selected || selected.kind === "ground") {
      delete host.dataset.ringX;
      delete host.dataset.ringY;
      delete host.dataset.ring90X;
      delete host.dataset.ring90Y;
      return;
    }
    const radius = this.ringRadius(selected);
    const project = (angle: number) => {
      const point = new THREE.Vector3(
        selected.pos[0] + Math.cos(angle) * radius,
        0,
        selected.pos[2] - Math.sin(angle) * radius,
      ).project(this.camera);
      return { x: point.x * 0.5 + 0.5, y: -point.y * 0.5 + 0.5 };
    };
    const handle = project(selected.rotY || 0);
    const aim = project((selected.rotY || 0) + Math.PI / 2);
    const round = (value: number) => String(Math.round(value * 1000) / 1000);
    host.dataset.ringX = round(handle.x);
    host.dataset.ringY = round(handle.y);
    host.dataset.ring90X = round(aim.x);
    host.dataset.ring90Y = round(aim.y);
  }
}
