// The workshop view. Drag a chosen object along the floor; drag empty space to turn.
// The gold mark is a cross on the floor, only while the object is moving.

import * as THREE from "three";
import type { CinemaCamera } from "@/lib/volumes/cameras";
import { ASPECT_RATIO, captureSize, fovFor, verticalFov } from "@/lib/volumes/lens";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { clampDistance, degreesOf, snapDegrees, snapPoint } from "@/lib/volumes/precision";
import { buildVolumeGroup, disposeVolumeGroup, frameVolumes, measureVolumes, volumeBox, type VolumeLike } from "./volume-meshes";

export type StageVolume = VolumeLike;

export class VolumeStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.05, 200);
  private readonly ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 400);
  private readonly ray = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly hit = new THREE.Vector3();
  private group: THREE.Group | null = null;
  private cameraGroup: THREE.Group | null = null;
  private volumes: StageVolume[] = [];
  private cameras: CinemaCamera[] = [];
  private looking = false;
  private readonly normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  private readonly maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private lookSaved: { target: THREE.Vector3; yaw: number; pitch: number; distance: number } | null = null;
  private selected: string | null = null;
  private target = new THREE.Vector3(0, 0.8, 0);
  private yaw = 0.6;
  private pitch = 0.4;
  private distance = 8;
  private mode: "none" | "drag" | "orbit" | "tap" | "spin" | "pan" | "pinch" | "draw" = "none";
  private view: "persp" | "top" = "persp";
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private scaleBar: HTMLElement | null = null;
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
  private readonly fill = new THREE.DirectionalLight(0xc5d4e8, 0.45);
  private readonly ambient = new THREE.AmbientLight(0x9098a0, 0.35);
  private rig = { preset: "day" as "day" | "dusk" | "night", azimuth: 140, altitude: 55 };
  private readonly onDown: (event: PointerEvent) => void;
  private readonly onMove: (event: PointerEvent) => void;
  private readonly onUp: (event: PointerEvent) => void;
  private readonly onWheel: (event: Event) => void;

  onSelect: (id: string | null) => void = () => {};
  onPlace: (id: string, x: number, z: number, final?: boolean) => void = () => {};
  onRotate: (id: string, degrees: number) => void = () => {};
  onWall: (ends: { x1: number; z1: number; x2: number; z2: number }) => void = () => {};
  private drawing = false;
  private drawStart: { x: number; z: number } | null = null;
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
    this.scene.add(this.hemi, this.sun, this.fill, this.ambient, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0008;
    this.gizmo = this.makeCross();
    this.gizmo.visible = false;
    this.scene.add(this.gizmo);
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.scaleBar = document.createElement("span");
    this.scaleBar.className = "u-vol-scalebar";
    this.scaleBar.dataset.volumeScalebar = "";
    host.appendChild(this.scaleBar);
    this.onDown = event => this.down(event);
    this.onMove = event => this.move(event);
    this.onUp = event => this.up(event);
    this.onWheel = event => this.wheel(event);
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onUp);
    canvas.addEventListener("wheel", this.onWheel, { passive: false });
    canvas.addEventListener("contextmenu", this.onWheel);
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

  setDraw(on: boolean): void {
    this.drawing = on;
    this.drawStart = null;
    this.host.dataset.draw = on ? "wall" : "";
  }

  setView(view: "persp" | "top"): void {
    this.view = view;
    if (view === "top") this.frameAll();
    else {
      this.applyCamera();
      this.publish();
    }
  }

  zoomBy(factor: number): void {
    this.distance = clampDistance(this.distance * factor);
    this.applyCamera();
    this.publish();
  }

  frameAll(): void {
    if (!this.volumes.length) return;
    const box = new THREE.Box3();
    for (const volume of this.volumes) {
      box.expandByPoint(new THREE.Vector3(volume.pos[0] - volume.size[0] / 2, volume.pos[1], volume.pos[2] - volume.size[2] / 2));
      box.expandByPoint(new THREE.Vector3(volume.pos[0] + volume.size[0] / 2, volume.pos[1] + volume.size[1], volume.pos[2] + volume.size[2] / 2));
    }
    for (const camera of this.cameras) {
      box.expandByPoint(new THREE.Vector3(camera.pos[0], 0, camera.pos[2]));
      box.expandByPoint(new THREE.Vector3(camera.pos[0] + Math.sin(camera.yaw) * 2.4, 0, camera.pos[2] - Math.cos(camera.yaw) * 2.4));
    }
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    this.target.set(center.x, Math.min(1.2, Math.max(0.4, center.y)), center.z);
    const aspect = Math.max(0.2, this.host.clientWidth / Math.max(1, this.host.clientHeight));
    this.distance = clampDistance(Math.max(size.x / aspect, size.z, size.y) * 1.35);
    if (this.view === "persp") {
      this.yaw = 0.6;
      this.pitch = 0.55;
    }
    this.applyCamera();
    this.publish();
  }

  select(id: string | null): void {
    this.selected = id;
    this.placeWire();
    this.placeRing();
    this.publish();
  }

  setCameras(cameras: readonly CinemaCamera[]): void {
    this.cameras = cameras.map(camera => ({ ...camera, pos: [...camera.pos] as CinemaCamera["pos"] }));
    this.rebuildCameras();
    this.placeRing();
    if (this.view === "top") this.frameAll();
    else this.publish();
  }

  /** Look through one cinema camera, or return to the orbit when passed null. */
  lookThrough(camera: CinemaCamera | null, vertical: number): void {
    if (!camera) {
      this.looking = false;
      this.camera.fov = 42;
      if (this.lookSaved) {
        this.target.copy(this.lookSaved.target);
        this.yaw = this.lookSaved.yaw;
        this.pitch = this.lookSaved.pitch;
        this.distance = this.lookSaved.distance;
        this.lookSaved = null;
      }
      this.view = "persp";
      this.applyCamera();
      this.publish();
      return;
    }
    if (!this.lookSaved) {
      this.lookSaved = { target: this.target.clone(), yaw: this.yaw, pitch: this.pitch, distance: this.distance };
    }
    this.looking = true;
    this.view = "persp";
    const pitch = camera.pitch;
    const dir = new THREE.Vector3(Math.sin(camera.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(camera.yaw) * Math.cos(pitch));
    this.camera.up.set(0, 1, 0);
    this.camera.position.set(camera.pos[0], camera.pos[1], camera.pos[2]);
    this.camera.fov = vertical;
    this.target.set(camera.pos[0] + dir.x, camera.pos[1] + dir.y, camera.pos[2] + dir.z);
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
    this.publish();
  }

  private poseCamera(camera: CinemaCamera, width: number, height: number): THREE.PerspectiveCamera {
    const cam = this.camera.clone();
    const pitch = camera.pitch;
    const dir = new THREE.Vector3(Math.sin(camera.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(camera.yaw) * Math.cos(pitch));
    cam.aspect = width / Math.max(1, height);
    cam.fov = verticalFov(fovFor(camera.focalMm, camera.sensor, camera.aspect), camera.aspect);
    cam.position.set(camera.pos[0], camera.pos[1], camera.pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(camera.pos[0] + dir.x, camera.pos[1] + dir.y, camera.pos[2] + dir.z);
    cam.updateProjectionMatrix();
    return cam;
  }

  private readCamera(camera: CinemaCamera, pass: "color" | "normal" | "mask" | "depth" | "lines", width: number, height: number): Uint8Array {
    const target = new THREE.WebGLRenderTarget(width, height);
    const cam = this.poseCamera(camera, width, height);
    const prevMat = this.scene.overrideMaterial;
    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;
    const grid = this.grid?.visible;
    const props = this.cameraGroup?.visible;
    if (pass !== "color") {
      if (this.grid) this.grid.visible = false;
      if (this.cameraGroup) this.cameraGroup.visible = false;
    }
    if (pass === "normal") this.scene.overrideMaterial = this.normalMat;
    const depthMat = pass === "depth" ? new THREE.MeshDepthMaterial() : null;
    const lineMat = pass === "lines" ? new THREE.MeshBasicMaterial({ color: 0x111111, wireframe: true }) : null;
    if (depthMat) {
      this.scene.overrideMaterial = depthMat;
      cam.near = 0.1;
      cam.far = 40;
      cam.updateProjectionMatrix();
    }
    if (lineMat) {
      this.scene.overrideMaterial = lineMat;
      this.scene.background = new THREE.Color(0xffffff);
      this.scene.fog = null;
    }
    if (pass === "mask") {
      this.scene.overrideMaterial = this.maskMat;
      this.scene.background = new THREE.Color(0x000000);
      this.scene.fog = null;
    }
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, cam);
    const pixels = new Uint8Array(width * height * 4);
    this.renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    this.renderer.setRenderTarget(null);
    this.scene.overrideMaterial = prevMat;
    this.scene.background = prevBg;
    this.scene.fog = prevFog;
    if (this.grid) this.grid.visible = grid ?? true;
    if (this.cameraGroup) this.cameraGroup.visible = props ?? true;
    target.dispose();
    depthMat?.dispose();
    lineMat?.dispose();
    return pixels;
  }

  private pixelsToCanvas(pixels: Uint8Array, width: number, height: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    const image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y += 1) image.data.set(pixels.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  thumbnail(camera: CinemaCamera): string {
    const ratio = ASPECT_RATIO[camera.aspect];
    const width = 320;
    const height = Math.max(8, Math.round(width / ratio));
    const canvas = this.pixelsToCanvas(this.readCamera(camera, "color", width, height), width, height);
    return canvas.toDataURL("image/jpeg", 0.7);
  }

  exportPass(camera: CinemaCamera, pass: "color" | "normal" | "mask" | "depth" | "lines"): Blob {
    const size = captureSize(camera.aspect);
    const canvas = this.pixelsToCanvas(this.readCamera(camera, pass, size.width, size.height), size.width, size.height);
    const data = canvas.toDataURL("image/png").split(",")[1] ?? "";
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: "image/png" });
  }

  async exportGlb(): Promise<Blob> {
    const exporter = new GLTFExporter();
    const root = new THREE.Group();
    const parent = this.group?.parent ?? null;
    if (this.group) root.add(this.group);
    for (const camera of this.cameras) {
      const node = new THREE.PerspectiveCamera(verticalFov(fovFor(camera.focalMm, camera.sensor, camera.aspect), camera.aspect), ASPECT_RATIO[camera.aspect], 0.1, 100);
      node.name = camera.id;
      const pitch = camera.pitch;
      const dir = new THREE.Vector3(Math.sin(camera.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(camera.yaw) * Math.cos(pitch));
      node.position.set(camera.pos[0], camera.pos[1], camera.pos[2]);
      node.up.set(0, 1, 0);
      node.lookAt(camera.pos[0] + dir.x, camera.pos[1] + dir.y, camera.pos[2] + dir.z);
      root.add(node);
    }
    const buffer = await exporter.parseAsync(root, { binary: true });
    if (this.group && parent) parent.add(this.group);
    const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new Uint8Array(buffer as ArrayBuffer);
    return new Blob([bytes], { type: "model/gltf-binary" });
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onDown);
    canvas.removeEventListener("pointermove", this.onMove);
    canvas.removeEventListener("pointerup", this.onUp);
    canvas.removeEventListener("pointercancel", this.onUp);
    canvas.removeEventListener("wheel", this.onWheel);
    canvas.removeEventListener("contextmenu", this.onWheel);
    this.scaleBar?.remove();
    disposeVolumeGroup(this.group);
    disposeVolumeGroup(this.cameraGroup);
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
    this.normalMat.dispose();
    this.maskMat.dispose();
    this.renderer.forceContextLoss();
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

  setLight(light: { preset: "day" | "dusk" | "night"; azimuth: number; altitude: number }): void {
    this.rig = {
      preset: light.preset,
      azimuth: Math.max(0, Math.min(360, light.azimuth)),
      altitude: Math.max(5, Math.min(85, light.altitude)),
    };
    this.night = light.preset === "night";
    this.applySky();
    this.publish();
  }

  private applySky(): void {
    const preset = this.rig.preset;
    const night = preset === "night" || this.night;
    const indoor = this.indoor;
    const sky = preset === "dusk" ? 0x2a2438 : night ? 0x121722 : indoor ? 0x2a303a : 0x3c4654;
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, night ? 8 : 14, night ? 32 : 48);
    this.hemi.color.set(preset === "dusk" ? 0xffc4a2 : night ? 0x243044 : 0xc5d0dc);
    this.hemi.groundColor.set(night ? 0x2a2118 : 0x6a645c);
    this.hemi.intensity = night ? 0.4 : preset === "dusk" ? 0.55 : 0.85;
    this.sun.color.set(preset === "dusk" ? 0xffb07a : night ? 0x9bb7ff : 0xfff4e4);
    this.sun.intensity = preset === "night" ? 0.35 : preset === "dusk" ? 1.15 : 1.45;
    const azimuth = this.rig.azimuth * Math.PI / 180;
    const altitude = this.rig.altitude * Math.PI / 180;
    const reach = 12;
    this.sun.position.set(Math.sin(azimuth) * Math.cos(altitude) * reach, Math.sin(altitude) * reach, Math.cos(azimuth) * Math.cos(altitude) * reach);
    this.fill.color.set(preset === "dusk" ? 0x6a5a78 : night ? 0x243044 : 0xc5d4e8);
    this.fill.intensity = preset === "night" ? 0.18 : preset === "dusk" ? 0.28 : 0.5;
    this.fill.position.set(-this.sun.position.x * 0.6, 4, -this.sun.position.z * 0.6);
    this.ambient.intensity = night ? 0.22 : indoor ? 0.4 : 0.28;
    this.host.dataset.light = `${preset},${Math.round(this.rig.azimuth)},${Math.round(this.rig.altitude)}`;
  }

  /** Screen position of a point. Top view maps the plan directly; the orbit uses the perspective camera. */
  private planPoint(world: THREE.Vector3): { x: number; y: number } {
    if (this.view === "top") {
      const span = Math.max(0.2, this.distance);
      const aspect = Math.max(0.2, this.host.clientWidth / Math.max(1, this.host.clientHeight));
      return {
        x: (world.x - this.target.x) / (span * aspect) + 0.5,
        y: (world.z - this.target.z) / span + 0.5,
      };
    }
    const projected = world.clone().project(this.camera);
    return { x: projected.x * 0.5 + 0.5, y: -projected.y * 0.5 + 0.5 };
  }

  private viewCamera(): THREE.Camera {
    return this.view === "top" ? this.ortho : this.camera;
  }

  private applyCamera(): void {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.distance = clampDistance(this.distance);
    if (this.view === "top") {
      const span = this.distance;
      const aspect = width / height;
      this.ortho.top = span / 2;
      this.ortho.bottom = -span / 2;
      this.ortho.left = (-span / 2) * aspect;
      this.ortho.right = (span / 2) * aspect;
      this.ortho.position.set(this.target.x, this.target.y + this.distance, this.target.z);
      this.ortho.up.set(0, 0, -1);
      this.ortho.lookAt(this.target);
      this.ortho.updateProjectionMatrix();
    } else {
      const cp = Math.cos(this.pitch);
      this.camera.position.set(
        this.target.x + Math.sin(this.yaw) * cp * this.distance,
        this.target.y + Math.sin(this.pitch) * this.distance,
        this.target.z + Math.cos(this.yaw) * cp * this.distance,
      );
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(this.target);
    }
    this.sun.target.position.copy(this.target);
    if (this.scaleBar) {
      const px = this.view === "top" ? (0.5 * height) / this.distance : 0;
      this.scaleBar.style.width = `${Math.max(8, Math.round(px))}px`;
      this.scaleBar.style.display = this.view === "top" ? "block" : "none";
    }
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
    this.distance = clampDistance(frame.distance);
    if (this.cameras.length) {
      const box = new THREE.Box3().setFromCenterAndSize(this.target, new THREE.Vector3(2, 1, 2));
      for (const camera of this.cameras) {
        box.expandByPoint(new THREE.Vector3(camera.pos[0], 0, camera.pos[2]));
        box.expandByPoint(new THREE.Vector3(camera.pos[0] + Math.sin(camera.yaw) * 2.4, 0, camera.pos[2] - Math.cos(camera.yaw) * 2.4));
      }
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      this.target.set(center.x, this.target.y, center.z);
      this.distance = clampDistance(Math.max(this.distance, Math.max(size.x / Math.max(0.2, width / height), size.z) * 0.72));
    }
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
    if (!this.looking && this.volumes.length && (!this.framed || (jumped && this.mode === "none" && !this.dragging))) this.placeFrame();
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.reveal < this.volumes.length) {
      this.reveal += this.volumes.length / 60;
      this.showRevealed();
      if (this.reveal >= this.volumes.length) this.host.dataset.volumeReady = "1";
    }
    this.renderer.render(this.scene, this.viewCamera());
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

  private selectedCamera(): CinemaCamera | undefined {
    return this.cameras.find(camera => camera.id === this.selected);
  }

  private rebuildCameras(): void {
    disposeVolumeGroup(this.cameraGroup);
    const group = new THREE.Group();
    group.name = "cinema-cameras";
    const material = new THREE.MeshLambertMaterial({ color: 0xd7c48a });
    const line = new THREE.LineBasicMaterial({ color: 0xe2c27a });
    for (const camera of this.cameras) {
      const prop = new THREE.Group();
      prop.position.set(camera.pos[0], camera.pos[1], camera.pos[2]);
      prop.rotation.order = "YXZ";
      prop.rotation.y = camera.yaw;
      prop.rotation.x = camera.pitch;
      prop.userData.cameraId = camera.id;
      prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.3), material));
      const fov = (fovFor(camera.focalMm, camera.sensor, camera.aspect) * Math.PI) / 180;
      const length = 2.4;
      const halfW = Math.tan(fov / 2) * length;
      const halfH = halfW / ASPECT_RATIO[camera.aspect];
      const corners = [
        [-halfW, -halfH, -length],
        [halfW, -halfH, -length],
        [halfW, halfH, -length],
        [-halfW, halfH, -length],
      ];
      const points: number[] = [];
      for (const corner of corners) points.push(0, 0, 0, corner[0], corner[1], corner[2]);
      for (let i = 0; i < 4; i += 1) {
        const a = corners[i];
        const b = corners[(i + 1) % 4];
        points.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      }
      const frustum = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3)), line);
      prop.add(frustum);
      group.add(prop);
    }
    this.cameraGroup = group;
    this.scene.add(group);
  }

  private pick(event: PointerEvent): string | null {
    this.ndc(event);
    this.ray.setFromCamera(this.pointer, this.viewCamera());
    const rect = this.renderer.domElement.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;
    let best: { id: string; score: number } | null = null;
    const point = new THREE.Vector3();
    for (const camera of this.cameras) {
      const box = new THREE.Box3(
        new THREE.Vector3(camera.pos[0] - 0.2, camera.pos[1] - 0.15, camera.pos[2] - 0.2),
        new THREE.Vector3(camera.pos[0] + 0.2, camera.pos[1] + 0.15, camera.pos[2] + 0.2),
      );
      if (!this.ray.ray.intersectBox(box, point)) continue;
      const center = new THREE.Vector3(camera.pos[0], camera.pos[1], camera.pos[2]).project(this.viewCamera());
      const sx = (center.x * 0.5 + 0.5) * rect.width;
      const sy = (-center.y * 0.5 + 0.5) * rect.height;
      const score = (sx - clickX) ** 2 + (sy - clickY) ** 2;
      if (!best || score < best.score) best = { id: camera.id, score };
    }
    for (const volume of this.volumes) {
      if (volume.kind === "ground") continue;
      if (!this.ray.ray.intersectBox(volumeBox(volume), point)) continue;
      const center = new THREE.Vector3(volume.pos[0], volume.size[1] * 0.5, volume.pos[2]).project(this.viewCamera());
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
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.moved = 0;
    if (this.fingers.size >= 2) {
      this.mode = "pinch";
      this.pinch = this.fingerSpan();
      this.host.dataset.pointer = this.mode;
      return;
    }
    if (this.drawing) {
      this.mode = "draw";
      this.host.dataset.pointer = this.mode;
      return;
    }
    if (event.button === 2 || event.shiftKey || this.view === "top" && !this.onRing(event) && !this.pick(event)) this.mode = "pan";
    else if (this.onRing(event)) this.mode = "spin";
    else {
      const id = this.pick(event);
      if (id && id === this.selected) this.mode = "drag";
      else if (id) this.mode = "tap";
      else this.mode = "orbit";
    }
    this.host.dataset.pointer = this.mode;
  }

  private move(event: PointerEvent): void {
    if (this.fingers.has(event.pointerId)) this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.mode === "none") return;
    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.moved += Math.abs(dx) + Math.abs(dy);
    if (this.mode === "pinch") {
      const span = this.fingerSpan();
      if (this.pinch > 8 && span > 8) this.distance = clampDistance(this.distance * (this.pinch / span));
      this.pinch = span;
      this.panBy(dx, dy);
      this.applyCamera();
      this.publish();
      return;
    }
    if (this.mode === "pan") {
      this.panBy(dx, dy);
      this.applyCamera();
      this.publish();
      return;
    }
    if (this.mode === "tap") return;
    const spun = this.selectedCamera();
    if (this.mode === "spin" && spun) {
      const hit = this.groundAt(event);
      if (!hit) return;
      const degrees = snapDegrees(THREE.MathUtils.radToDeg(Math.atan2(-(hit.z - spun.pos[2]), hit.x - spun.pos[0])), this.turnSnap);
      spun.yaw = (degrees * Math.PI) / 180;
      const node = this.cameraGroup?.children.find(child => child.userData.cameraId === spun.id);
      if (node) node.rotation.y = spun.yaw;
      this.publish();
      this.renderer.render(this.scene, this.viewCamera());
      return;
    }
    if (this.mode === "drag" && spun) {
      if (!this.dragging && this.moved < 3) return;
      this.dragging = true;
      if (!this.grab) {
        this.grab = new THREE.Vector3(spun.pos[0], spun.pos[1], spun.pos[2]);
        this.dragX = event.clientX;
        this.dragY = event.clientY;
      }
      const body: StageVolume = { id: spun.id, kind: "camera", shape: "box", pos: spun.pos, size: [0.3, 0.2, 0.3], rotY: spun.yaw };
      const moved = this.view === "top" ? this.planDelta(event.clientX, event.clientY) : this.groundDelta(event.clientX - this.dragX, event.clientY - this.dragY, body);
      const snapped = snapPoint(body, this.grab.x + moved.x, this.grab.z + moved.z, this.volumes, this.gridSnap);
      spun.pos = [snapped.x, spun.pos[1], snapped.z];
      const node = this.cameraGroup?.children.find(child => child.userData.cameraId === spun.id);
      if (node) node.position.set(spun.pos[0], spun.pos[1], spun.pos[2]);
      this.placeRing();
      this.publish();
      this.renderer.render(this.scene, this.viewCamera());
      return;
    }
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
      this.renderer.render(this.scene, this.viewCamera());
      return;
    }
    if (this.mode === "drag" && this.selected) {
      if (!this.dragging && this.moved < 3) return;
      const started = !this.dragging;
      if (started) this.clearWire();
      this.dragging = true;
      const volume = this.volumes.find(item => item.id === this.selected);
      if (!volume || !this.group) return;
      if (!this.grab) {
        this.grab = new THREE.Vector3(volume.pos[0], volume.pos[1], volume.pos[2]);
        this.dragX = event.clientX;
        this.dragY = event.clientY;
      }
      const moved = this.view === "top"
        ? this.planDelta(event.clientX, event.clientY)
        : this.groundDelta(event.clientX - this.dragX, event.clientY - this.dragY, volume);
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
      if (started) this.onPlace(volume.id, volume.pos[0], volume.pos[2], false);
      this.renderer.render(this.scene, this.viewCamera());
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
    this.fingers.delete(event.pointerId);
    if (this.mode === "draw" && this.moved < 8) this.placeWallPoint(event);
    if (this.mode === "tap" && this.moved < 8) {
      const id = this.pick(event);
      if (id) {
        this.selected = id;
        this.onSelect(id);
        this.placeWire();
      }
    }
    const spun = this.selectedCamera();
    if (this.mode === "spin" && spun) this.onRotate(spun.id, degreesOf(spun.yaw));
    else if (this.mode === "spin" && this.selected) {
      const volume = this.volumes.find(item => item.id === this.selected);
      if (volume) this.onRotate(volume.id, degreesOf(volume.rotY));
    }
    if (this.dragging && spun) this.onPlace(spun.id, spun.pos[0], spun.pos[2], true);
    else if (this.dragging && this.selected) {
      const volume = this.volumes.find(item => item.id === this.selected);
      if (volume) this.onPlace(volume.id, volume.pos[0], volume.pos[2], true);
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
    const measured = measureVolumes(this.viewCamera(), this.volumes, width, height);
    const selected = this.volumes.find(volume => volume.id === this.selected);
    const camera = this.selectedCamera();
    let selX = 0;
    let selY = 0;
    let headY = 0;
    if (selected) {
      const world = new THREE.Vector3(selected.pos[0], selected.kind === "person" ? selected.size[1] * 0.55 : selected.size[1] * 0.5, selected.pos[2]);
      const projectedPoint = this.planPoint(world);
      selX = projectedPoint.x;
      selY = projectedPoint.y;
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
    const view = this.viewCamera();
    this.camera.updateMatrixWorld(true);
    this.ortho.updateMatrixWorld(true);
    this.camera.updateProjectionMatrix();
    this.ortho.updateProjectionMatrix();
    host.dataset.view = this.view;
    host.dataset.up = view.up.toArray().map(value => String(Math.round(value))).join(",");
    host.dataset.cam = view.position.toArray().map(value => Math.round(value * 100) / 100).join(",");
    host.dataset.pos = camera ? `${camera.pos[0]},${camera.pos[2]}` : selected ? `${selected.pos[0]},${selected.pos[2]}` : "";
    host.dataset.rot = camera ? String(degreesOf(camera.yaw)) : selected && selected.kind !== "ground" ? String(degreesOf(selected.rotY)) : "";
    if (camera) host.dataset.focal = String(camera.focalMm);
    else delete host.dataset.focal;
    host.dataset.grid = "0.5";
    host.dataset.openings = selected?.kind === "wall" ? (selected.openings ?? []).map(opening => opening.kind).join(",") : "";
    this.publishRing(camera
      ? { id: camera.id, kind: "camera", shape: "box", pos: camera.pos, size: [0.4, 0.2, 0.4], rotY: camera.yaw }
      : selected);
    host.dataset.volumeReady = this.reveal >= this.volumes.length ? "1" : "0";
  }

  private ringRadius(volume: StageVolume): number {
    return Math.max(volume.size[0], volume.size[2]) * 0.5 + 0.32;
  }

  private placeWallPoint(event: PointerEvent): void {
    const hit = this.groundAt(event);
    if (!hit) return;
    if (!this.drawStart) {
      this.drawStart = { x: hit.x, z: hit.z };
      this.host.dataset.draw = "wall-start";
      return;
    }
    this.onWall({ x1: this.drawStart.x, z1: this.drawStart.z, x2: hit.x, z2: hit.z });
    this.drawStart = null;
    this.host.dataset.draw = "wall";
  }

  private groundAt(event: PointerEvent): THREE.Vector3 | null {
    this.ndc(event);
    this.ray.setFromCamera(this.pointer, this.viewCamera());
    const hit = new THREE.Vector3();
    return this.ray.ray.intersectPlane(this.floor, hit) ? hit : null;
  }

  private clientGround(x: number, y: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    this.pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((y - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(this.pointer, this.viewCamera());
    const hit = new THREE.Vector3();
    return this.ray.ray.intersectPlane(this.floor, hit) ? hit : null;
  }

  private planDelta(x: number, y: number): THREE.Vector3 {
    const now = this.clientGround(x, y);
    const start = this.clientGround(this.dragX, this.dragY);
    if (!now || !start) return new THREE.Vector3();
    return new THREE.Vector3(now.x - start.x, 0, now.z - start.z);
  }

  private panBy(dx: number, dy: number): void {
    const next = this.clientGround(this.lastX, this.lastY);
    const prev = this.clientGround(this.lastX - dx, this.lastY - dy);
    if (!next || !prev) return;
    this.target.x += prev.x - next.x;
    this.target.z += prev.z - next.z;
  }

  private fingerSpan(): number {
    const points = [...this.fingers.values()];
    if (points.length < 2) return 0;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  }

  private wheel(event: Event): void {
    event.preventDefault();
    if (!(event instanceof WheelEvent)) return;
    this.distance = clampDistance(this.distance * Math.exp(event.deltaY * 0.0012));
    this.applyCamera();
    this.publish();
  }

  private onRing(event: PointerEvent): boolean {
    const camera = this.selectedCamera();
    if (camera) {
      const hit = this.groundAt(event);
      if (!hit) return false;
      const dist = Math.hypot(hit.x - camera.pos[0], hit.z - camera.pos[2]);
      return Math.abs(dist - 0.62) <= 0.18;
    }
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
    const camera = this.selectedCamera();
    const volume = camera ? null : this.volumes.find(item => item.id === this.selected && item.kind !== "ground");
    if (!volume && !camera) {
      this.clearRing();
      return;
    }
    const radius = camera ? 0.62 : this.ringRadius(volume!);
    const at = camera ? camera.pos : volume!.pos;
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
    this.ring?.position.set(at[0], 0.04, at[2]);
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
    const project = (angle: number) => this.planPoint(new THREE.Vector3(
      selected.pos[0] + Math.cos(angle) * radius,
      0,
      selected.pos[2] - Math.sin(angle) * radius,
    ));
    const handle = project(selected.rotY || 0);
    const aim = project((selected.rotY || 0) + Math.PI / 2);
    const round = (value: number) => String(Math.round(value * 1000) / 1000);
    host.dataset.ringX = round(handle.x);
    host.dataset.ringY = round(handle.y);
    host.dataset.ring90X = round(aim.x);
    host.dataset.ring90Y = round(aim.y);
  }
}
