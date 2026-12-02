"use client";

// « Un vrai lieu en décor », mockup v4: one question and one main action per screen.
// 1 Où ? (search) → 2 Choisis ta vue (drag the 3D, three heights, free) → 3 Crée ton décor: the kept
// Volumes colour frame drives InstantX + Lotus (depth lock); the place and what the view shows
// (OSM names, heights, camera, sun) go in the prompt. No photo needed. « Préciser avec des photos »
// auto-fills up to 3 open photos of the view (360° of the spot when available, else diversified
// Panoramax / Commons / KartaView / Mapillary) — changeable; they colour the prompt only in v1.
// → 4 the result, saved in the décor gallery, picked for a shot.
// Open data only (OpenStreetMap, Terrain Tiles, swisstopo in Switzerland).
// The place search and the camera step spend nothing. Describing an invented scene
// asks the visitor's own Comfy Router account, and the screen shows that estimate.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import { BrandMark, BrandName } from "@/components/brand";
import { PoweredBy } from "@/components/powered-by";
import { useStudio } from "../studio-session";
import { RunsMark } from "../runs-mark";
import type { SubscriptionProbe } from "@/lib/render/cloud-subscription";
import { assetPath } from "@/lib/site";
import { RueViewer, type RueHandle } from "../rue-viewer";
import { creationAllowed } from "@/lib/creation/quotes";
import { formatCredits, formatEstimate, withCreditCounts } from "@/lib/credits";
import { CADRE_AMBIANCES, CADRE_DEFAULT_MODEL, CADRE_DETAIL_MAX, CADRE_MODELS, CADRE_PHOTOS_MAX, cadreImages, cadrePrompt, cadreQuote, type CadreAmbiance } from "@/lib/creation/decor-cadre";
import { ComfyProgress, useComfyElapsed, typicalFor } from "../comfy-progress";
import { CameraCraft } from "./camera-craft";
import { captureSize, ASPECT_RATIO, fovFor, verticalFov } from "@/lib/volumes/lens";
import type { CinemaCamera } from "@/lib/volumes/cameras";
import type { CinemaShot } from "@/lib/volumes/shots";
import { AspectMatte, VolumeWorkshop } from "./volume-workshop";
import { volumeQuote } from "@/lib/volumes/text";
import { buildCaptureMeta, captureNote, type CaptureMeta } from "@/lib/repere3d/capture";
import { BlockedCamera, type ClearanceReason } from "@/lib/repere3d/clearance";
import {
  MOVE_LIMITS, ORBIT_RISE, SHOT_SECONDS, applyPreset, chooseUttuMove, clearShot, deleteShot, exportWindow, insertShot, moveKeys, moveShot,
  proposalShots, pushShotKey, sampleTimeline, setShotSeconds, shotWindow, timelineSeconds, uttuDecision,
  type CameraTimeline, type EaseName, type MoveId,
} from "@/lib/repere3d/camera-moves";
import { numbersFrom, type CameraNumbers, type PathKey } from "@/lib/repere3d/pose";
import { phaseFromLoad } from "@/lib/repere3d/pace";
import { previsQuote, previsReady } from "@/lib/repere3d/previs";
import { lignesContexte, tagsContexte, type Contexte } from "@/lib/repere3d/contexte";
import { LocalFrame } from "@/lib/repere3d/geo";
import { createGeocoder, type GeocodeResult, type Lieu3d } from "@/lib/repere3d/geocode";
import { attributionLine, type SourceId } from "@/lib/repere3d/sources";
import { DEFAULT_SETTINGS, FRAMINGS, loadRadius, pixelRatioCap, type Framing } from "@/lib/repere3d/styles";
import { SAISONS, SUN_PRESETS, saisonDu, sunFor, type Saison, type SunPreset } from "@/lib/repere3d/sun";
import { chargerZone } from "@/lib/repere/direct";
import { coverageCredits } from "@/lib/repere/couverture";
import { MAPILLARY_ATTRIBUTION, mapillaryToken } from "@/lib/repere/mapillary";
import { parseFichier } from "@/lib/repere/fichier";
import { creditRue, distanceMeters, photoLicenseUrl, photoSourceUrl, reusablePhoto, type PhotoRue } from "@/lib/repere/panoramax";
import { randomSeed } from "@/lib/seed";
import { ecrireFiche, ficheProche, FICHES_FILE, lireFiches, type FicheLieu } from "@/lib/repere3d/fiche";
import { EtEnsuite } from "../et-ensuite";
import { outilsPublics } from "@/lib/outils/catalogue";
import { DECOR_3D_HEIGHT, DECOR_3D_WIDTH } from "@/lib/render/decor-3d";
import type { CaptureResult, LoadState, Reperage3D as Engine, RoofState, ViewInfo } from "./engine";
import { acceptScene, type VolumeScene } from "@/lib/volumes/schema";
import { BLOCKOUT_KEY, clearBlockout, readBlockout } from "@/lib/volumes/store";

interface CaptureSaved {
  sceneId: string;
  name: string;
  color: Blob;
  credit: string;
}

interface StreetPhotoFile {
  id: string;
  author: string;
  credit: string;
  blob: Blob;
}

interface Props {
  onClose(): void;
  onCapture(input: CaptureInput): Promise<{ sceneId: string } | null>;
  onCaptured(saved: CaptureSaved): void;
  onStreetPhoto(place: { name: string; lat: number; lon: number }, photo: StreetPhotoFile): Promise<boolean>;
  /** The décor is filed: go to PRISE with it picked. */
  onPrise(): void;
  /** Show the DÉCOR gallery. */
  onDecor(): void;
}

interface CaptureInput {
  name: string;
  note: string;
  color: Blob;
  depth: Blob;
  lines: Blob;
  /** Free guide video for prise-previs, when a path was recorded. */
  guide?: Blob;
  /** The block around the view, for PRISE's maquette (JSON, Quartier format). */
  quartier?: string;
  meta(files: { color: string; depth: string; lines: string; guide?: string }): { json: string; note: string };
}

export const EXEMPLES_3D: readonly Lieu3d[] = [
  { name: "Lausanne", detail: "Vaud, Suisse", lat: 46.5206, lon: 6.6326 },
  { name: "Shibuya", detail: "Tokyo, Japon", lat: 35.6595, lon: 139.7005 },
  { name: "Times Square", detail: "New York, États-Unis", lat: 40.758, lon: -73.9855 },
  { name: "Romainmôtier", detail: "Vaud, Suisse", lat: 46.6934, lon: 6.4612 },
];

type Step = 1 | 2 | 3 | 4;
type Phase = "search" | "loading" | LoadState | "nogl";
type RueState = "idle" | "load" | "ready" | "none" | "rate" | "fail" | "demo";
type Modal = "picker" | "pano" | "credits" | "ask" | "previs" | null;
type CamField = keyof CameraNumbers;

/**
 * One photo that can go with the view, of THIS place only: an open photo of the visible area (fetched
 * when the décor is made), a frame kept from the 360° sphere, or the visitor's own image.
 */
interface PoolItem {
  key: string;
  kind: "rue" | "pano" | "import";
  name: string;
  thumb: string;
  photo?: PhotoRue;
  blob?: Blob;
  /** Metres from the camera, for open photos. */
  dist?: number;
}

/** Open photos offered over the visible area, already diversified (one per spot and series). */
const RUE_POOL = 12;
/** Pose per view height (fov sent with the frame). */
const FOVS: Record<Framing, number> = { large: 45, moyen: 45, sol: 62 };

/** Step 2 stays mounted while step 1 is up, parked at a fixed off-screen width. Wait for its real box. */
async function shownStage(host: HTMLElement | null): Promise<void> {
  for (let frame = 0; frame < 8; frame += 1) {
    if (host && !host.closest(".is-parked") && host.clientWidth >= 2 && host.clientHeight >= 2) return;
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  }
}

export function Reperage3DSheet({ onClose, onCapture, onCaptured, onStreetPhoto, onPrise }: Props) {
  const { t } = useI18n();
  const { locale, setLocale } = useLocaleSwitch();
  const { demo, connected, balance, creating, createDecor, setSheet, runVideoGeste, readProjectFile, writeProjectFile, cloudQueue, outilsFiltre, agentAuth } = useStudio();
  const enlargeable = outilsPublics(outilsFiltre).some(item => item.id === "ret-finaliser");
  // « Créer le décor » (FLUX.1 [dev]) and « Filmer ce mouvement » (LTX-2.3) run on Comfy Cloud GPUs:
  // Comfy queues them only for an active Cloud subscription. Asked before the confirm (one free GET),
  // so an account without one is told before anything is sent, not after a 402.
  const [queue, setQueue] = useState<SubscriptionProbe | "checking" | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const geocoder = useMemo(() => createGeocoder((url, init) => fetch(url, init)), []);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Lieu3d[]>([]);
  const [searchNote, setSearchNote] = useState("");
  const [searching, setSearching] = useState(false);
  const [fileNote, setFileNote] = useState("");
  const [place, setPlace] = useState<Lieu3d | null>(null);
  const [phase, setPhase] = useState<Phase>("search");
  const [sources, setSources] = useState<SourceId[]>(["osm"]);
  const [framing, setFraming] = useState<Framing>("moyen");
  const [street, setStreet] = useState(false);
  const [view, setView] = useState<ViewInfo | null>(null);
  const [roofs, setRoofs] = useState<RoofState>("off");
  const [hintSeen, setHintSeen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [captureFail, setCaptureFail] = useState("");
  const [captured, setCaptured] = useState<{ sceneId: string; name: string; frame: Blob; depth: Blob; near: number; far: number; lines: Blob; json: string; url: string; block: number; width: number; height: number } | null>(null);
  const [timeline, setTimeline] = useState<CameraTimeline>({ shots: [] });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [preset, setPreset] = useState<MoveId | null>(null);
  const [moveAmount, setMoveAmount] = useState(MOVE_LIMITS.pan.amount);
  const [moveRise, setMoveRise] = useState(0);
  const [moveEase, setMoveEase] = useState<EaseName>("easeInOut");
  const [moveSeconds, setMoveSeconds] = useState(SHOT_SECONDS);
  const [playhead, setPlayhead] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [uttu, setUttu] = useState<"open" | "closed">("open");
  const [pathNote, setPathNote] = useState("");
  const [showSteps, setShowSteps] = useState(true);
  const [draft, setDraft] = useState<Partial<Record<CamField, string>>>({});
  const [blocked, setBlocked] = useState<ClearanceReason>("clear");
  const [guideBlob, setGuideBlob] = useState<Blob | null>(null);
  const [guideUrl, setGuideUrl] = useState("");
  const [guideNote, setGuideNote] = useState("");
  const bodyRef = useRef<HTMLElement>(null);
  const footRef = useRef<HTMLElement>(null);
  const [previsPrompt, setPrevisPrompt] = useState("");
  const [previsNote, setPrevisNote] = useState("");
  const [step, setStep] = useState<Step>(1);
  const [inventText, setInventText] = useState("");
  const [inventChip, setInventChip] = useState<string | null>(null);
  const [invent, setInvent] = useState<"form" | "reading" | "work">("form");
  const [inventScene, setInventScene] = useState<VolumeScene | null>(null);
  const [inventNote, setInventNote] = useState("");
  const [resume, setResume] = useState<VolumeScene | null>(null);
  const [resumeCameras, setResumeCameras] = useState<CinemaCamera[]>([]);
  const [inventCameras, setInventCameras] = useState<CinemaCamera[]>([]);
  const [inventCamId, setInventCamId] = useState<string | null>(null);
  const [inventShots, setInventShots] = useState<CinemaShot[]>([]);
  const [resumeShots, setResumeShots] = useState<CinemaShot[]>([]);
  const [resumeAt, setResumeAt] = useState("");
  const [replaceAsk, setReplaceAsk] = useState(false);
  useEffect(() => {
    const file = readBlockout(window.localStorage.getItem(BLOCKOUT_KEY));
    setResume(file?.scene ?? null);
    setResumeCameras(file?.cameras ?? []);
    setResumeShots(file?.shots ?? []);
    setResumeAt(file?.savedAt ?? "");
  }, []);
  useLayoutEffect(() => {
    if (!resume || step !== 1 || invent !== "form") return;
    const body = bodyRef.current;
    const offer = body?.querySelector("[data-volume-resume]");
    const head = document.querySelector(".u-rv-top");
    if (!body || !(offer instanceof HTMLElement) || !(head instanceof HTMLElement)) return;
    const place = () => {
      const screen = offer.closest("[data-rv-screen]");
      if (screen instanceof HTMLElement) screen.style.paddingTop = "";
      const gap = head.getBoundingClientRect().bottom + 8 - offer.getBoundingClientRect().top;
      if (gap > 1 && body.scrollTop > 0) body.scrollTop = Math.max(0, body.scrollTop - gap);
      const still = head.getBoundingClientRect().bottom + 8 - offer.getBoundingClientRect().top;
      if (still > 1 && screen instanceof HTMLElement) screen.style.paddingTop = `${still}px`;
      offer.dataset.resumeTop = String(Math.round(offer.getBoundingClientRect().top));
      offer.dataset.resumeGap = String(Math.round(still));
    };
    place();
    const frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, [resume, step, invent, locale]);
  useLayoutEffect(() => {
    if (step !== 2) return;
    const scroller = bodyRef.current;
    const head = document.querySelector(".u-rv-top");
    const foot = footRef.current;
    if (!scroller || !(head instanceof HTMLElement) || !foot) return;
    const rows = scroller.querySelectorAll(".u-rv-presets, .u-rv-light, .u-rv-advanced, .u-rv-intro, .u-rv-track");
    for (let pass = 0; pass < 5; pass += 1) {
      const top = head.getBoundingClientRect().bottom;
      const edge = foot.getBoundingClientRect().top;
      const cut = [...rows].find(node => {
        const box = node.getBoundingClientRect();
        return box.height > 8 && ((box.top < edge - 1 && box.bottom > edge + 1) || (box.top < top - 1 && box.bottom > top + 1));
      });
      if (!cut) return;
      const box = cut.getBoundingClientRect();
      if (box.top < top - 1) scroller.scrollTop -= top + 4 - box.top;
      else scroller.scrollTop += box.bottom - edge + 4;
    }
  }, [step, phase, locale, framing]);
  const [fromInvent, setFromInvent] = useState(false);
  const inventReady = inventText.trim().length >= 4;

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const foot = footRef.current;
    if (!body) return;
    const apply = () => {
      const wideWork = invent === "work" && window.matchMedia("(min-width: 1100px)").matches;
      if (!foot || foot.getClientRects().length === 0 || wideWork) {
        body.style.paddingBottom = "";
        body.style.scrollPaddingBottom = "";
        return;
      }
      const height = Math.ceil(foot.getBoundingClientRect().height);
      const pad = `calc(${height}px + env(safe-area-inset-bottom) + 16px)`;
      body.style.paddingBottom = pad;
      body.style.scrollPaddingBottom = pad;
    };
    apply();
    const observer = new ResizeObserver(apply);
    if (foot) observer.observe(foot);
    const media = window.matchMedia("(min-width: 1100px)");
    media.addEventListener("change", apply);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", apply);
    };
  }, [step, invent]);

  useEffect(() => {
    if (step !== 2 || !guideUrl) return;
    const scroller = bodyRef.current;
    const foot = footRef.current;
    const result = scroller?.querySelector("[data-rep3d-result]");
    if (!scroller || !foot || !(result instanceof HTMLElement)) return;
    // The next-step line can be taller than the opening, so pinning the result top
    // hides the guide under the footer. Follow the video instead.
    const reveal = () => {
      const node = result.querySelector("video");
      const video = node instanceof HTMLElement ? node : result;
      const footTop = foot.getBoundingClientRect().top;
      const box = video.getBoundingClientRect();
      if (box.height < 2) return;
      const limit = footTop - 16;
      if (box.bottom <= limit) return;
      const top = scroller.scrollTop + (box.bottom - limit);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      scroller.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    };
    const frame = window.requestAnimationFrame(reveal);
    const video = result.querySelector("video");
    video?.addEventListener("loadedmetadata", reveal);
    return () => {
      window.cancelAnimationFrame(frame);
      video?.removeEventListener("loadedmetadata", reveal);
    };
  }, [guideUrl, step]);

  useLayoutEffect(() => {
    if (step !== 2 || !preset) return;
    const scroller = bodyRef.current;
    const foot = footRef.current;
    const row = scroller?.querySelector(".u-rv-amount");
    if (!scroller || !foot || !(row instanceof HTMLElement)) return;
    const footTop = foot.getBoundingClientRect().top;
    const box = row.getBoundingClientRect();
    if (box.bottom <= footTop) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [preset, step]);
  const [rue, setRue] = useState<{ state: RueState; photos: PhotoRue[]; pano: PhotoRue | null; mapillary: boolean }>({ state: "idle", photos: [], pano: null, mapillary: false });
  const [extra, setExtra] = useState<PoolItem[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  // Thumbnails a server no longer gives (old KartaView files): the tile goes away instead of an empty frame.
  const [broken, setBroken] = useState<ReadonlySet<string>>(() => new Set());
  // The light of the shoot: a moment of the day and a season. They move the 3D sun (real shadows),
  // go in the capture JSON and in the décor's text.
  const [moment, setMoment] = useState<SunPreset>("midi");
  const [saison, setSaison] = useState<Saison>(() => saisonDu(new Date(), 46.5));
  const [contexte, setContexte] = useState<Contexte | null>(null);
  const [panoCap, setPanoCap] = useState(0);
  const [panoNote, setPanoNote] = useState("");
  const pano = useRef<RueHandle>(null);
  const [pickNote, setPickNote] = useState("");
  const [ambiance, setAmbiance] = useState<CadreAmbiance>("photos");
  const [decorName, setDecorName] = useState("");
  /** « Décris ce que tu veux »: the visitor's own words, sent with or without photos (decor-cadre.ts). */
  const [wish, setWish] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [made, setMade] = useState<{ id: string; name: string; url: string; path: string; cost: number | null; quote: number } | null>(null);
  const [makeNote, setMakeNote] = useState("");
  const [busy, setBusy] = useState(false);
  const loadSeq = useRef(0);
  // Fiche lieu: the settings of the last décor made at this place, offered again so the plans match.
  const [fiche, setFiche] = useState<FicheLieu | null>(null);
  const [keepFiche, setKeepFiche] = useState(true);
  const ficheText = useRef("");
  const fichePhotos = useRef("");
  const rueSeq = useRef(0);
  const shotSeq = useRef(0);
  const playRef = useRef(0);
  const exportedSig = useRef("");

  // Escape: the open card first, then the sheet.
  const modalRef = useRef<Modal>(null);
  useEffect(() => { modalRef.current = modal; }, [modal]);
  useEffect(() => {
    setTimeout(() => {
      input.current?.focus({ preventScroll: true });
      const body = bodyRef.current;
      const offer = body?.querySelector("[data-volume-resume]");
      const head = document.querySelector(".u-rv-top");
      if (!body || !(offer instanceof HTMLElement) || !(head instanceof HTMLElement)) return;
      const gap = head.getBoundingClientRect().bottom + 8 - offer.getBoundingClientRect().top;
      if (gap > 1) body.scrollTop = Math.max(0, body.scrollTop - gap);
    }, 0);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (modalRef.current) { setModal(null); return; }
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(playRef.current);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [onClose]);

  // Each new screen: the question takes focus (the search field on screen 1).
  useEffect(() => {
    if (step === 1 && invent === "form") input.current?.focus({ preventScroll: true });
    else heading.current?.focus({ preventScroll: true });
    const body = bodyRef.current;
    const offer = body?.querySelector("[data-volume-resume]");
    const head = document.querySelector(".u-rv-top");
    if (!body || !(offer instanceof HTMLElement) || !(head instanceof HTMLElement)) return;
    const fix = () => {
      const gap = head.getBoundingClientRect().bottom + 8 - offer.getBoundingClientRect().top;
      if (gap > 1) body.scrollTop = Math.max(0, body.scrollTop - gap);
      offer.dataset.resumeGap = String(Math.round(head.getBoundingClientRect().bottom + 8 - offer.getBoundingClientRect().top));
    };
    fix();
    const started = performance.now();
    let frame = 0;
    const tick = () => {
      fix();
      if (performance.now() - started < 800) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const timer = window.setTimeout(fix, 30);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [step, invent, resume]);

  useEffect(() => () => { if (captured) URL.revokeObjectURL(captured.url); }, [captured]);
  useEffect(() => () => { if (made) URL.revokeObjectURL(made.url); }, [made]);
  const extraUrls = useRef<string[]>([]);
  useEffect(() => { extraUrls.current = extra.filter(item => item.kind === "import").map(item => item.thumb); }, [extra]);
  useEffect(() => () => { for (const url of extraUrls.current) URL.revokeObjectURL(url); }, []);

  const ensureEngine = useCallback(async (): Promise<Engine | null> => {
    if (engine.current) return engine.current;
    const host = stage.current;
    if (!host) return null;
    const module = await import("./engine");
    if (!module.webglAvailable()) return null;
    const mobile = window.matchMedia("(max-width: 799px)").matches;
    try {
      engine.current = new module.Reperage3D(host, {
        mobile,
        pixelRatio: pixelRatioCap(mobile, window.devicePixelRatio),
        events: {
          onView: next => {
            setView(next);
            if (!engine.current) return;
            setSources(engine.current.usedSources());
            setBlocked(engine.current.clearance().reason);
          },
          onRoofs: state => {
            setRoofs(state);
            if (engine.current) setSources(engine.current.usedSources());
          },
        },
      });
    } catch {
      return null;
    }
    return engine.current;
  }, []);

  /**
   * Open photos of the area the kept frame looks over, never before the view exists.
   * A newer place or a newer frame wins: an old answer never lands on the current screen.
   */
  const findRue = useCallback(async (shot: { lat: number; lon: number; heading: number; fov: number }, pin?: { lat: number; lon: number }) => {
    const seq = ++rueSeq.current;
    // The demo never calls the street photo servers.
    if (demo) { setRue({ state: "demo", photos: [], pano: null, mapillary: false }); return; }
    setRue({ state: "load", photos: [], pano: null, mapillary: false });
    try {
      const found = await chargerZone(shot, RUE_POOL, pin);
      if (seq !== rueSeq.current) return;
      const usable = found.photos.filter(photo => reusablePhoto(photo) && (photo.view || photo.thumb)).slice(0, RUE_POOL);
      const sphere = found.pano && reusablePhoto(found.pano) && found.pano.view ? found.pano : null;
      setRue({
        state: usable.length || sphere ? "ready" : found.panoramax === "fail" && found.commons !== "ok" && found.kartaview !== "ok" ? "fail" : "none",
        photos: usable,
        pano: sphere,
        mapillary: [...usable, ...(sphere ? [sphere] : [])].some(photo => photo.source === "mapillary"),
      });
      // Restore auto-pick (removed when photos became optional in #135/#136): 360° of the
      // precise spot when available, else up to 3 diversified area photos — never one object alone.
      setChosen(prev => {
        if (prev.length > 0) return prev;
        const keys: string[] = [];
        if (sphere) keys.push(`pano-${sphere.id}`);
        // Prefer Mapillary/KartaView/Panoramax near the camera; demote Commons park titles.
        const ordered = [...usable].sort((a, b) => {
          const rank = (p: typeof a) => (p.source === "mapillary" ? 0 : p.source === "kartaview" ? 1 : p.source === "panoramax" ? 2 : 3);
          const labelScore = (p: typeof a) => {
            const label = p.label ?? "";
            if (/\b(streets?|avenues?|boulevards?|rues?|buildings?|immeubles?|fa[cç]ades?)\b/i.test(label)) return 1;
            if (/\b(parks?|gardens?|jardins?|lakes?|lawns?)\b/i.test(label)) return -1;
            return 0;
          };
          return rank(a) - rank(b) || labelScore(b) - labelScore(a)
            || distanceMeters(shot.lat, shot.lon, a.lat, a.lon) - distanceMeters(shot.lat, shot.lon, b.lat, b.lon);
        });
        for (const photo of ordered) {
          if (keys.length >= CADRE_PHOTOS_MAX) break;
          if (sphere && photo.id === sphere.id) continue;
          keys.push(`rue-${photo.id}`);
        }
        return keys;
      });
    } catch {
      if (seq === rueSeq.current) setRue({ state: "fail", photos: [], pano: null, mapillary: false });
    }
  }, [demo]);

  const open = useCallback(async (next: Lieu3d) => {
    const seq = ++loadSeq.current;
    setFromInvent(false);
    setInvent("form");
    setPlace(next);
    setResults([]);
    setSearchNote("");
    setCaptured(null);
    setMade(null);
    setModal(null);
    setStep(2);
    setPhase("loading");
    setStreet(false);
    setFraming("moyen");
    setRoofs("off");
    setCaptureFail("");
    setTimeline({ shots: [] });
    setActiveId(null);
    setPreset(null);
    setPlayhead(0);
    setUttu("open");
    setPathNote("");
    setShowSteps(true);
    shotSeq.current = 0;
    exportedSig.current = "";
    cancelAnimationFrame(playRef.current);
    setDraft({});
    setBlocked("clear");
    setGuideBlob(null);
    setGuideUrl("");
    setGuideNote("");
    setPrevisPrompt(next.name.slice(0, 240));
    setPrevisNote("");
    setChosen([]);
    setExtra([]);
    setContexte(null);
    rueSeq.current += 1;
    setRue({ state: "idle", photos: [], pano: null, mapillary: false });
    setDecorName(next.name.slice(0, 40));
    setFiche(null);
    setKeepFiche(true);
    ficheText.current = "";
    fichePhotos.current = "";
    void readProjectFile(FICHES_FILE).then(text => {
      if (seq === loadSeq.current) setFiche(ficheProche(lireFiches(text), next.lat, next.lon));
    }).catch(() => { /* no fiche: every décor starts fresh */ });
    // Step 2 is in the DOM while step 1 is showing, parked off-screen at 640 px.
    // A WebGL context created there stays that size. Wait until the stage is on screen.
    await shownStage(stage.current);
    if (seq !== loadSeq.current) return;
    const e = await ensureEngine();
    if (seq !== loadSeq.current) return;
    if (!e) { setPhase("nogl"); return; }
    const host = stage.current;
    if (host && !host.closest(".is-parked") && host.clientWidth >= 2 && host.clientHeight >= 2) e.resize();
    // One base look only: Volumes (shaded masses), the colour frame InstantX locks to. Midday light.
    e.setLook("volumes");
    const season = saisonDu(new Date(), next.lat);
    setMoment("midi");
    setSaison(season);
    e.setSun(sunFor("midi", season, next.lat));
    e.setLine(DEFAULT_SETTINGS.line);
    e.setTone(DEFAULT_SETTINGS.tone);
    const mobile = window.matchMedia("(max-width: 799px)").matches;
    const result = await e.load(next, loadRadius(mobile));
    if (seq !== loadSeq.current) return;
    e.setFov(FOVS.moyen);
    const nextPhase = phaseFromLoad(result.state);
    if (!nextPhase) return;
    setSources(e.usedSources());
    setPhase(nextPhase);
    setView(e.view());
  }, [ensureEngine]);

  async function openFile(file: File | null) {
    if (!file) return;
    setFileNote("");
    try {
      const point = await parseFichier(file.name, new Uint8Array(await file.arrayBuffer()));
      if (!point) { setFileNote(t("rep3d.file.off")); return; }
      setQuery(point.name);
      void open({ name: point.name.slice(0, 80), detail: file.name.slice(0, 60), lat: point.lat, lon: point.lon });
    } catch {
      setFileNote(t("rep3d.file.off"));
    }
  }

  async function search() {
    if (searching || query.trim().length < 2) return;
    setSearching(true);
    setSearchNote("");
    try {
      const found: GeocodeResult = await geocoder.search(query, locale);
      if (found.kind === "point") { void open(found.lieu); return; }
      if (found.kind === "list") {
        if (found.lieux.length === 1) void open(found.lieux[0]);
        else setResults(found.lieux);
        return;
      }
      setResults([]);
      setSearchNote(t(`rep3d.search.${found.kind}`));
    } finally {
      setSearching(false);
    }
  }

  function pickFraming(next: Framing) {
    setFraming(next);
    setHintSeen(true);
    const e = engine.current;
    if (!e) return;
    e.frameShot(next);
    if (!fromInvent) e.setFov(FOVS[next]);
    setStreet(e.isStreet());
  }

  function editCam(field: CamField, raw: string) {
    setDraft(current => ({ ...current, [field]: raw }));
    const e = engine.current;
    if (!e || !view) return;
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const next = { ...numbersFrom(view, view.fov), [field]: value };
    e.setNumbers(next);
  }

  function nextShotId() {
    shotSeq.current += 1;
    return `shot-${shotSeq.current}`;
  }

  function framingNow(): PathKey | null {
    const e = engine.current;
    if (!e) return null;
    const shot = e.view();
    const roll = e.roll();
    return { lat: shot.lat, lon: shot.lon, heading: shot.heading, tilt: shot.pitch, fov: shot.fov, height: shot.height, ...(Math.abs(roll) > 0.05 ? { roll } : {}) };
  }

  function noteLimit(reason: "count" | "length") {
    setPathNote(t(reason === "count" ? "rep3d.path.full" : "rep3d.path.long"));
  }

  function addKey() {
    setPathNote("");
    const pose = framingNow();
    if (!pose) return;
    const current = timeline.shots.find(shot => shot.id === activeId);
    if (!current) {
      const id = nextShotId();
      const added = insertShot(timeline, activeId, { id, name: t("rep3d.path.shot", { n: timeline.shots.length + 1 }), seconds: SHOT_SECONDS, keys: [pose] });
      if (!added.ok) { noteLimit(added.reason); return; }
      setTimeline(added.timeline);
      setActiveId(added.activeId);
    } else {
      setTimeline(pushShotKey(timeline, current.id, pose));
    }
    setPathNote("");
    exportedSig.current = "";
  }

  function playSpan(from: number, to: number) {
    const e = engine.current;
    const span = to - from;
    if (!e || span <= 0) { setGuideNote(t("rep3d.path.need")); return; }
    cancelAnimationFrame(playRef.current);
    const started = performance.now();
    const snap = timeline;
    const tick = (now: number) => {
      const u = Math.min(1, (now - started) / (span * 1000));
      const time = from + u * span;
      setPlayhead(time);
      try { e.setPose(sampleTimeline(snap, time)); } catch { /* a shot with no keys holds the last pose */ }
      if (u < 1) playRef.current = requestAnimationFrame(tick);
    };
    playRef.current = requestAnimationFrame(tick);
  }

  function playPath() {
    setPathNote("");
    const shot = timeline.shots.find(item => item.id === activeId);
    if (!shot || shot.keys.length < 2) { setGuideNote(t("rep3d.path.need")); return; }
    const span = shotWindow(timeline, shot.id);
    if (!span || span.to <= span.from) { setGuideNote(t("rep3d.path.need")); return; }
    setGuideNote("");
    playSpan(span.from, span.to);
  }

  function playAll() {
    setPathNote("");
    const total = timelineSeconds(timeline);
    if (total <= 0) { setGuideNote(t("rep3d.path.need")); return; }
    setGuideNote("");
    playSpan(0, total);
  }

  function applyMove() {
    setPathNote("");
    if (!preset) return;
    const pose = framingNow();
    if (!pose) return;
    const seconds = Math.max(0.5, moveSeconds);
    const made = moveKeys(pose, preset, moveAmount, seconds, moveEase, preset === "orbit" ? moveRise : 0);
    const existing = timeline.shots.find(shot => shot.id === activeId);
    const id = existing ? existing.id : nextShotId();
    const name = existing ? existing.name : t("rep3d.path.shot", { n: timeline.shots.length + 1 });
    const result = applyPreset(timeline, existing ? existing.id : null, { id, name, seconds, keys: made });
    if (!result.ok) { noteLimit(result.reason); return; }
    setTimeline(result.timeline);
    setActiveId(result.activeId);
    setPathNote("");
    exportedSig.current = "";
  }

  function addShot() {
    setPathNote("");
    const pose = framingNow();
    if (!pose) return;
    const id = nextShotId();
    const added = insertShot(timeline, activeId, { id, name: t("rep3d.path.shot", { n: timeline.shots.length + 1 }), seconds: SHOT_SECONDS, keys: [pose] });
    if (!added.ok) { noteLimit(added.reason); return; }
    setTimeline(added.timeline);
    setActiveId(added.activeId);
    setPathNote("");
    exportedSig.current = "";
  }

  function applyUttu() {
    setPathNote("");
    const pose = framingNow();
    if (!pose) return;
    const active = timeline.shots.find(shot => shot.id === activeId);
    const picked = chooseUttuMove({ height: pose.height, tilt: pose.tilt, keys: active?.keys.length ?? 0 });
    const count = timeline.shots.length;
    const proposed = proposalShots(pose, picked, { first: nextShotId(), second: nextShotId() }, {
      first: active ? active.name : t("rep3d.path.shot", { n: count + 1 }),
      second: t("rep3d.path.shot", { n: count + (active ? 1 : 2) }),
    });
    const result = uttuDecision(timeline, "apply", proposed, active ? active.id : null);
    if (!result.ok) { noteLimit(result.reason); return; }
    setTimeline(result.timeline);
    if (result.activeId) setActiveId(result.activeId);
    setUttu("closed");
    setPathNote("");
    exportedSig.current = "";
  }

  async function writeGuide(snap: CameraTimeline, reuse: Blob | null): Promise<Blob | undefined> {
    const e = engine.current;
    const total = timelineSeconds(snap);
    const window = exportWindow(total);
    if (!e || !window.ok || !snap.shots.some(shot => shot.keys.length)) return undefined;
    const sig = JSON.stringify(snap);
    if (reuse && exportedSig.current === sig) return reuse;
    const lens = inventCameras.find(camera => camera.id === inventCamId) ?? inventCameras[0] ?? null;
    const aspect = stage.current && stage.current.clientHeight > stage.current.clientWidth ? "9:16" as const : "16:9" as const;
    const blob = await e.guideVideo(snap.shots.flatMap(shot => shot.keys), {
      aspect,
      ...(fromInvent ? { size: captureSize(lens?.aspect ?? "16:9") } : {}),
      seconds: window.seconds,
      at: time => sampleTimeline(snap, Math.min(time, total)),
    });
    exportedSig.current = sig;
    setGuideBlob(blob);
    setGuideUrl(current => { if (current) URL.revokeObjectURL(current); return URL.createObjectURL(blob); });
    return blob;
  }

  async function exportGuide() {
    setPathNote("");
    const total = timelineSeconds(timeline);
    if (!exportWindow(total).ok) { setGuideNote(t("rep3d.path.short")); return; }
    if (!timeline.shots.some(shot => shot.keys.length)) { setGuideNote(t("rep3d.path.need")); return; }
    setExporting(true);
    setGuideNote("");
    try {
      const blob = await writeGuide(timeline, guideBlob);
      if (blob) setGuideNote(t("rep3d.path.guide"));
    } catch {
      setGuideNote(t("rep3d.path.fail"));
    } finally {
      setExporting(false);
    }
  }

  function saveBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function capture() {
    const e = engine.current;
    if (!e || !place || capturing) return;
    const gate = e.clearance();
    setBlocked(gate.reason);
    if (!gate.ok) { setCaptureFail(t(`rep3d.clear.${gate.reason}`)); return; }
    setCapturing(true);
    setCaptureFail("");
    try {
      let guide: Blob | undefined;
      if (exportWindow(timelineSeconds(timeline)).ok && timeline.shots.some(shot => shot.keys.length)) {
        try {
          guide = await writeGuide(timeline, guideBlob);
          if (guide) setGuideNote(t("rep3d.path.guide"));
        } catch {
          setGuideNote(t("rep3d.path.fail"));
        }
      }
      if (fromInvent) {
        const lens = inventCameras.find(camera => camera.id === inventCamId) ?? inventCameras[0] ?? null;
        if (lens) e.poseInvented(lens);
      }
      const shot: CaptureResult = await e.capture();
      const name = `${place.name} · ${t("rep3d.cadre")}`.slice(0, 40);
      let metaOut: CaptureMeta | null = null;
      const block = e.quartier(place.name);
      const seen = e.contexte(place);
      const read = seen ? { ...seen, saison } : null;
      const fov = e.champ();
      const saved = await onCapture({
        name,
        note: "",
        quartier: block && block.buildings.length + block.streets.length > 0 ? JSON.stringify(block) : undefined,
        color: shot.color,
        depth: shot.depth,
        lines: shot.lines,
        guide,
        meta: files => {
          metaOut = buildCaptureMeta({
            place,
            camera: { lat: shot.view.lat, lon: shot.view.lon, heading: shot.view.heading, pitch: shot.view.pitch, fov: shot.fov, height: shot.view.height },
            sun: fromInvent && inventScene?.light ? { azimuth: inventScene.light.azimuth, altitude: inventScene.light.altitude } : sunFor(moment, saison, place.lat),
            preset: fromInvent && inventScene?.light ? (inventScene.light.preset === "night" ? "manuel" : inventScene.light.preset === "dusk" ? "soir" : "midi") : moment,
            saison,
            look: "volumes",
            near: shot.near,
            far: shot.far,
            sources: shot.sources,
            files,
            width: shot.width,
            height: shot.height,
            path: timeline.shots.length ? {
              shots: timeline.shots.map(shot => ({
                name: shot.name,
                seconds: shot.seconds,
                keys: shot.keys.map(key => ({
                  lat: key.lat, lon: key.lon, heading: key.heading, tilt: key.tilt, fov: key.fov, height: key.height,
                  ...(typeof key.roll === "number" ? { roll: key.roll } : {}),
                })),
              })),
            } : undefined,
          });
          return { json: JSON.stringify(metaOut, null, 2), note: captureNote(metaOut) };
        },
      });
      const meta = metaOut as CaptureMeta | null;
      if (!saved || !meta) { setCaptureFail(t("rep3d.captureFail")); return; }
      setCaptured({ sceneId: saved.sceneId, name, frame: shot.color, depth: shot.depth, near: shot.near, far: shot.far, lines: shot.lines, json: JSON.stringify(meta, null, 2), url: URL.createObjectURL(shot.color), block: block ? block.buildings.length + block.streets.length : 0, width: shot.width, height: shot.height });
      setContexte(read);
      // A new frame is a new question: photos picked for another view do not carry over.
      setChosen([]);
      setStep(3);
      if (!fromInvent) void findRue({ lat: shot.view.lat, lon: shot.view.lon, heading: shot.view.heading, fov }, { lat: place.lat, lon: place.lon });
      onCaptured({ sceneId: saved.sceneId, name, color: shot.color, credit: meta.credit });
    } catch (error) {
      if (error instanceof BlockedCamera) { setBlocked(error.reason); setCaptureFail(t(`rep3d.clear.${error.reason}`)); return; }
      setCaptureFail(t("rep3d.captureFail"));
    } finally {
      setCapturing(false);
    }
  }

  async function film() {
    const quote = previsQuote();
    if (!captured || !guideBlob || !quote || creating) return;
    const prompt = previsPrompt.trim();
    if (!prompt) { setPrevisNote(t("rep3d.previs.need")); return; }
    if (!previsReady({ image: true, video: true, confirmed: true }).ok) return;
    setModal(null);
    setPrevisNote("");
    const result = await runVideoGeste({
      geste: "prise-previs",
      files: {
        image_1: new File([captured.frame], "cadre.jpg", { type: captured.frame.type || "image/jpeg" }),
        video_1: new File([guideBlob], "guide.mp4", { type: guideBlob.type || "video/mp4" }),
      },
      prompt,
      confirmed: true,
      aspect: "horizontal",
      onStage: () => undefined,
    });
    if (!result.ok) setPrevisNote(result.message);
  }

  const here = captured && view ? { lat: view.lat, lon: view.lon } : place;
  const pool: PoolItem[] = [
    ...extra,
    ...(rue.pano && !broken.has(`pano-${rue.pano.id}`) && !extra.some(item => item.key.startsWith("pano-")) ? [{
      key: `pano-${rue.pano.id}`,
      kind: "pano" as const,
      name: rueCredit(rue.pano),
      thumb: rue.pano.thumb || rue.pano.view,
      photo: rue.pano,
      dist: here ? Math.round(distanceMeters(here.lat, here.lon, rue.pano.lat, rue.pano.lon)) : undefined,
    }] : []),
    ...rue.photos.filter(photo => !broken.has(`rue-${photo.id}`)).map(photo => ({
      key: `rue-${photo.id}`,
      kind: "rue" as const,
      name: rueCredit(photo),
      thumb: photo.thumb || photo.view,
      photo,
      dist: here ? Math.round(distanceMeters(here.lat, here.lon, photo.lat, photo.lon)) : undefined,
    })),
  ];
  const picked = chosen.map(key => pool.find(item => item.key === key)).filter((item): item is PoolItem => Boolean(item));
  // Each new frame of a place with a fiche starts from its ambiance, wish and photos (when they are still around).
  const frameId = step === 3 && captured ? captured.sceneId : "";
  const rueSettled = rue.state !== "idle" && rue.state !== "load";
  useEffect(() => {
    if (!frameId || !fiche || !keepFiche) return;
    if (ficheText.current !== frameId) {
      ficheText.current = frameId;
      setAmbiance(fiche.ambiance);
      setWish(fiche.wish);
    }
    if (rueSettled && fichePhotos.current !== frameId) {
      fichePhotos.current = frameId;
      const there = fiche.photos.filter(key => pool.some(item => item.key === key));
      if (there.length > 0) setChosen(there);
    }
  }, [frameId, fiche, keepFiche, rueSettled, pool]);
  const activeCameraId = inventShots.find(shot => shot.id === activeId)?.cameraId ?? "";
  useEffect(() => {
    if (!fromInvent || step !== 2 || phase !== "ready" || !activeCameraId) return;
    const camera = inventCameras.find(item => item.id === activeCameraId);
    if (camera) engine.current?.poseInvented(camera);
  }, [fromInvent, step, phase, activeCameraId, inventCameras]);

  function toggle(key: string) {
    setPickNote("");
    setChosen(list => list.includes(key) ? list.filter(item => item !== key) : list.length >= CADRE_PHOTOS_MAX ? list : [...list, key]);
  }

  function importPhotos(files: File[]) {
    const images = files.filter(file => file.type.startsWith("image/")).slice(0, CADRE_PHOTOS_MAX);
    if (!images.length) { setPickNote(t("rep3d.pk.fail")); return; }
    const items = images.map((file, index) => ({ key: `import-${Date.now()}-${index}`, kind: "import" as const, name: file.name.slice(0, 40), thumb: URL.createObjectURL(file), blob: file as Blob }));
    setExtra(list => [...items, ...list]);
    setChosen(list => [...list, ...items.map(item => item.key)].slice(-CADRE_PHOTOS_MAX));
  }

  /** Keeps the frame turned in the 360° sphere as a picked photo (the sphere itself if the capture fails). */
  async function keepPano() {
    const sphere = rue.pano;
    if (!sphere) return;
    const blob = await pano.current?.capture().catch(() => null) ?? null;
    const key = `pano-${sphere.id}-${Date.now()}`;
    const item: PoolItem = blob
      ? { key, kind: "pano", name: rueCredit(sphere), thumb: URL.createObjectURL(blob), blob, photo: sphere }
      : { key, kind: "rue", name: rueCredit(sphere), thumb: sphere.thumb || sphere.view, photo: sphere };
    setExtra(list => [item, ...list.filter(other => other.kind !== "pano")]);
    setChosen(list => [...list.filter(other => !other.startsWith("pano-")), key].slice(-CADRE_PHOTOS_MAX));
    setModal("picker");
  }

  /** The bytes for one picked photo. Open photos keep author and licence in Mes créations › Lieux. */
  async function bytesFor(item: PoolItem): Promise<Blob> {
    let blob = item.blob ?? null;
    if (!blob) {
      const url = item.photo ? item.photo.view || item.photo.thumb : "";
      const response = await fetch(url, { credentials: "omit" });
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.startsWith("image/")) throw new Error("photo");
      blob = await response.blob();
    }
    if (blob.size < 32) throw new Error("photo");
    if (item.photo && place) {
      const photo = item.photo;
      const credit = `${rueCredit(photo)}. ${photo.sourceUrl || photoSourceUrl(photo)} — ${photo.licenseUrl || photoLicenseUrl(photo.license)}`;
      await onStreetPhoto(place, { id: photo.id, author: photo.author, credit, blob }).catch(() => false);
    }
    return blob;
  }

  async function make() {
    const quoted = cadreQuote(picked.length);
    if (!captured || !quoted || creating || busy) return;
    setMakeNote("");
    setBusy(true);
    setModal(null);
    try {
      const blobs = await Promise.all(picked.map(bytesFor));
      const frame = new File([captured.frame], "cadre-3d.png", { type: captured.frame.type || "image/png" });
      const photos = blobs.map((blob, index) => new File([blob], `photo-${index + 1}.${blob.type.includes("png") ? "png" : "jpg"}`, { type: blob.type || "image/jpeg" }));
      // The exact depth of the view (no Lotus guess); the colour frame only if the browser cannot re-encode it.
      // Nano Banana 2.1 keeps the real place from the colour view. The depth map stays on disk with the capture.
      const packed = cadreImages({ frame, depth: null, photos });
      let filed: { id: string; name: string; image: Blob; path: string } | null = null;
      const seed = keepFiche && fiche ? fiche.seed : randomSeed();
      const ok = await createDecor({
        name: decorName.trim() || (place?.name ?? "").slice(0, 40),
        prompt: cadrePrompt({ photos: packed.photos, ambiance, detail: wish, contexte: contexte ? lignesContexte(contexte) : [], layout: packed.layout }),
        source: "photo",
        file: packed.files[0] ?? frame,
        files: packed.files,
        confirmed: true,
        geste: "decor-photo",
        cadre: { photos: packed.photos, layout: packed.layout },
        credits: [...new Set(picked.filter(item => item.photo).map(item => `${rueCredit(item.photo!)} (${item.photo!.sourceUrl || photoSourceUrl(item.photo!)})`))],
        seed,
        onFiled: value => { filed = value; },
      });
      const done = filed as { id: string; name: string; image: Blob; path: string; cost: number | null; quote: number } | null;
      if (!ok || !done) { setMakeNote(t("rep3d.make.fail")); return; }
      setMade({ id: done.id, name: done.name, url: URL.createObjectURL(done.image), path: done.path, cost: done.cost, quote: done.quote });
      if (place) void keepFicheLieu({
        name: place.name.slice(0, 80), lat: place.lat, lon: place.lon, seed, ambiance, wish,
        photos: picked.map(item => item.key).filter(key => /^(rue|pano)-/.test(key)),
        decor: done.name, updated: new Date().toISOString(),
      });
      setStep(4);
    } catch {
      setMakeNote(t("rep3d.make.fail"));
    } finally {
      setBusy(false);
    }
  }

  async function keepFicheLieu(next: FicheLieu) {
    try {
      await writeProjectFile(FICHES_FILE, ecrireFiche(lireFiches(await readProjectFile(FICHES_FILE)), next));
      setFiche(next);
      setKeepFiche(true);
    } catch { /* the décor is filed; only the fiche is missing */ }
  }

  function toggleFiche() {
    const on = !keepFiche;
    setKeepFiche(on);
    // Back on: the fiche's settings come back for this frame.
    if (on) { ficheText.current = ""; fichePhotos.current = ""; }
  }

  function pickLight(nextMoment: SunPreset, nextSaison: Saison) {
    setMoment(nextMoment);
    setSaison(nextSaison);
    if (engine.current && place) engine.current.setSun(sunFor(nextMoment, nextSaison, place.lat));
  }

  async function openPaid(next: "ask" | "previs") {
    if (connected && !demo) {
      setQueue("checking");
      const answer = await cloudQueue().catch(() => "retry" as const);
      setQueue(answer);
    } else setQueue(null);
    setModal(next);
  }

  const queueClosed = connected && !demo && (queue === "closed" || queue === "retry");
  const queueLine = queue === "closed" ? <p data-rep3d-ask-why="cloud">{t("rep3d.ask.cloud")}</p> : queue === "retry" ? <p data-rep3d-ask-why="cloud-check">{t("rep3d.ask.cloudCheck")}</p> : null;

  function inventReason(reason: string | undefined): string {
    if (reason === "auth") return t("rep3d.invent.account");
    if (reason === "closed") return t("rep3d.invent.closed");
    return t("rep3d.invent.invalid");
  }

  function offerResume(scene: VolumeScene) {
    setResume(scene);
    setResumeCameras(inventCameras);
    setResumeShots(inventShots);
    setResumeAt(readBlockout(window.localStorage.getItem(BLOCKOUT_KEY))?.savedAt ?? new Date().toISOString());
  }

  async function buildInvent() {
    const text = inventText.trim();
    if (text.length < 4 || invent === "reading") return;
    if (resume && !replaceAsk) { setReplaceAsk(true); return; }
    setReplaceAsk(false);
    setInventNote("");
    setInvent("reading");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const auth = await agentAuth();
    try {
      const [response] = await Promise.all([
        fetch("/api/volumes", {
          method: "POST",
          headers: { "content-type": "application/json", ...(auth ?? {}) },
          body: JSON.stringify({ text }),
        }),
        reduced ? Promise.resolve() : new Promise<void>(resolve => setTimeout(resolve, 350)),
      ]);
      const data = await response.json().catch(() => null) as { ok?: boolean; reason?: string; scene?: unknown } | null;
      const accepted = data?.scene ? acceptScene(JSON.stringify(data.scene)) : { ok: false as const };
      if (!data?.ok || !accepted.ok) {
        setInvent("form");
        setInventNote(inventReason(data?.reason));
        return;
      }
      setInventCameras([]);
      setInventCamId(null);
      setInventShots([]);
      setInventScene(accepted.scene);
      setInvent("work");
    } catch {
      setInvent("form");
      setInventNote(t("rep3d.invent.invalid"));
    }
  }

  async function openInvent(cameraId?: string) {
    if (!inventScene) return;
    const seq = ++loadSeq.current;
    const scene = inventScene;
    setFromInvent(true);
    setPlace({ name: scene.label, detail: "", lat: 0, lon: 0 });
    setResults([]);
    setSearchNote("");
    setCaptured(null);
    setMade(null);
    setModal(null);
    setStep(2);
    setPhase("loading");
    setStreet(false);
    setRoofs("off");
    setCaptureFail("");
    const frame = new LocalFrame(0, 0);
    const chosen = inventCameras.find(camera => camera.id === (cameraId ?? inventCamId)) ?? inventCameras[0] ?? null;
    setTimeline({
      shots: inventShots.map(shot => {
        const camera = inventCameras.find(item => item.id === shot.cameraId);
        const aspect = camera?.aspect ?? "16:9";
        const at = camera ? frame.toLonLat(camera.pos[0], camera.pos[2]) : { lat: 0, lon: 0 };
        return {
          id: shot.id,
          name: shot.name,
          seconds: 5,
          keys: [{
            lat: at.lat,
            lon: at.lon,
            heading: camera ? (camera.yaw * 180) / Math.PI : 0,
            tilt: camera ? (camera.pitch * 180) / Math.PI : 0,
            fov: camera ? verticalFov(fovFor(camera.focalMm, camera.sensor, aspect), aspect) : 42,
            height: camera?.pos[1] ?? 1.6,
            ...(camera && Math.abs(camera.roll) > 1e-4 ? { roll: (camera.roll * 180) / Math.PI } : {}),
          }],
        };
      }),
    });
    setActiveId(inventShots.find(shot => shot.cameraId === chosen?.id)?.id ?? inventShots[0]?.id ?? null);
    setPreset(null);
    setPlayhead(0);
    setUttu("open");
    setPathNote("");
    setShowSteps(true);
    shotSeq.current = 0;
    exportedSig.current = "";
    cancelAnimationFrame(playRef.current);
    setDraft({});
    setBlocked("clear");
    setGuideBlob(null);
    setGuideUrl("");
    setGuideNote("");
    setPrevisPrompt(scene.label.slice(0, 240));
    setPrevisNote("");
    setChosen([]);
    setExtra([]);
    setContexte(null);
    rueSeq.current += 1;
    setRue({ state: "idle", photos: [], pano: null, mapillary: false });
    setDecorName(scene.label.slice(0, 40));
    setHintSeen(false);
    await shownStage(stage.current);
    if (seq !== loadSeq.current) return;
    if (engine.current?.contextLost()) {
      engine.current.dispose();
      engine.current = null;
    }
    const engineNow = await ensureEngine();
    if (seq !== loadSeq.current) return;
    if (!engineNow) { setPhase("nogl"); return; }
    const host = stage.current;
    if (host && !host.closest(".is-parked") && host.clientWidth >= 2 && host.clientHeight >= 2) engineNow.resize();
    engineNow.setLook("volumes");
    const lens = inventCameras.find(camera => camera.id === (cameraId ?? inventCamId)) ?? inventCameras[0] ?? null;
    if (lens) setInventCamId(lens.id);
    engineNow.setCinema(lens ? { focalMm: lens.focalMm, sensor: lens.sensor, aspect: lens.aspect } : null);
    if (!lens) engineNow.setFov(42);
    engineNow.presentVolumes(scene.volumes, scene.night);
    if (lens) engineNow.poseInvented(lens);
    const light = scene.light ?? (scene.night
      ? { preset: "night" as const, azimuth: 210, altitude: 28 }
      : { preset: "day" as const, azimuth: 140, altitude: 55 });
    engineNow.setVolumeLight(light);
    setSources(engineNow.usedSources());
    setPhase("ready");
    setView(engineNow.view());
    setBlocked(engineNow.clearance().reason);
  }

  function back() {
    setModal(null);
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
    else if (invent !== "form") {
      if (inventScene) offerResume(inventScene);
      setInvent("form");
      requestAnimationFrame(() => {
        const body = document.querySelector(".u-rv-body");
        if (body instanceof HTMLElement) body.scrollTop = 0;
      });
    }
    else onClose();
  }

  function rueCredit(photo: PhotoRue): string {
    return creditRue(photo);
  }

  const ready = phase === "ready" || phase === "empty";
  const problem = phase === "offline" || phase === "rate" || phase === "fail" || phase === "nogl";
  const quoted = cadreQuote(picked.length);
  const covered = quoted !== null && creationAllowed(connected, balance?.credits ?? null, quoted.high);
  const making = busy || creating;
  const makingElapsed = useComfyElapsed(making);
  const shownStep = step === 4 ? 3 : step;
  const rueCredits = [...new Set(picked.filter(item => item.photo).map(item => rueCredit(item.photo!)))];
  const tags = contexte ? tagsContexte(contexte) : [];
  const leadIsBack = step === 2 || step === 3 || invent !== "form";

  const card = (id: string, title: string, body: ReactNode, foot: ReactNode, data: Record<string, string>) => <div className="u-rv-modal" onClick={event => { if (event.target === event.currentTarget) setModal(null); }}>
    <div className="u-rv-card" role="dialog" aria-modal="true" aria-labelledby={id} {...data}>
      <h2 id={id}>{title}</h2>
      {body}
      <div className="u-rv-card-foot">{foot}</div>
    </div>
  </div>;

  const cam = view ? numbersFrom(view, view.fov) : null;
  const filmed = previsQuote();
  const activeKeys = timeline.shots.find(shot => shot.id === activeId)?.keys ?? [];
  const uttuChoice = chooseUttuMove({ height: view?.height ?? 2, tilt: view?.pitch ?? 0, keys: activeKeys.length });
  return <div className="u-rep3d u-rv" role="dialog" aria-modal="true" aria-label={t("rep3d.title")} data-rep3d-state={phase} data-rep3d-roofs={roofs} data-look="volumes" data-street={street ? "1" : "0"} data-rep3d-step={step} data-invent={step === 1 ? invent : fromInvent ? "camera" : "place"} data-rep3d-heading={view ? Math.round(view.heading) : ""} data-rep3d-pitch={view ? Math.round(view.pitch) : ""} data-rep3d-height={view ? Math.round(view.height) : ""} data-rep3d-clearance={blocked} data-rep3d-keys={activeKeys.length}>
    <header className="u-rv-top">
      <button type="button" className="u-rv-icon" data-rep3d-lead={leadIsBack ? "back" : "close"} aria-label={leadIsBack ? t("rep3d.back") : t("rep3d.close")} onClick={leadIsBack ? back : onClose}><span aria-hidden="true">{leadIsBack ? "←" : "×"}</span></button>
      <span className="u-rv-brand" aria-label="U*TTU Studio" role="img"><BrandMark /><BrandName /></span>
      <ol className="u-rv-dots" aria-label={t("rep3d.steps.label", { n: shownStep })}>
        {(["ou", "vue", "creer"] as const).map((key, index) => <li key={key} className={index + 1 === shownStep ? "is-now" : index + 1 < shownStep || step === 4 ? "is-done" : ""} aria-current={index + 1 === shownStep ? "step" : undefined}>
          <i aria-hidden="true">{index + 1}</i><span>{t(`rep3d.steps.${key}`)}</span>
        </li>)}
      </ol>
      <div className="u-rv-langs" role="group" aria-label={t("lang.label")}>
        {LOCALES.map(code => <button key={code} type="button" aria-pressed={locale === code} onMouseDown={event => event.preventDefault()} onClick={() => setLocale(code as Locale)}>{code.toUpperCase()}</button>)}
      </div>
      <PoweredBy className="u-rv-comfy" />
    </header>

    <main className="u-rv-body" ref={bodyRef}>
      {step === 1 && invent === "form" && <section className="u-rv-screen u-rv-s1" data-rv-screen="1" data-invent="form">
        <h1 className="u-rv-display">{t("rep3d.s1.title")} <em>{t("rep3d.s1.titleEm")}</em></h1>
        <figure className="u-rv-eq" data-rep3d-example="">
          <div className="u-rv-eq-tile"><img src={assetPath("/exemples/reperage/sf-vue3d.webp")} alt="" width={960} height={540} decoding="async" /><span>{t("rep3d.eq.view")}</span></div>
          <b className="u-rv-eq-op" aria-hidden="true">+</b>
          <div className="u-rv-eq-tile"><img src={assetPath("/exemples/reperage/sf-rue.webp")} alt="" width={960} height={540} decoding="async" /><span>{t("rep3d.eq.photos")}</span></div>
          <figcaption className="u-rv-eg" data-rep3d-example-note="">{t("rep3d.eq.note")}</figcaption>
        </figure>
        <div className="u-vol-paths">
          <form className="u-rv-where u-vol-card" role="search" onSubmit={event => { event.preventDefault(); void search(); }}>
            <label htmlFor="u-rv-q" className="u-rv-q">{t("rep3d.s1.q")}</label>
            <p className="u-rv-note">{t("rep3d.s1.lead")}</p>
            <div className="u-rv-q-row">
              <input id="u-rv-q" ref={input} type="search" enterKeyHint="search" autoComplete="off" value={query} maxLength={200} aria-label={t("rep3d.searchLabel")} placeholder={t("rep3d.searchLabel")} aria-describedby={query.trim().length < 2 ? "u-rv-why" : undefined} onChange={event => setQuery(event.target.value)} />
              <button type="submit" className={inventReady ? "u-rv-secondary" : "u-rv-primary"} disabled={searching || query.trim().length < 2}>{searching ? t("rep3d.searching") : t("rep3d.search.go")}</button>
            </div>
            {query.trim().length < 2 && <p className="sr-only" id="u-rv-why">{t("rep3d.searchWhy")}</p>}
            <FilePick label={t("rep3d.file.open")} onFile={file => void openFile(file)} />
            {(results.length > 0 || searchNote || fileNote) && <div className="u-rv-results" role="region" aria-label={t("rep3d.results")}>
              {searchNote && <p className="u-rv-note" role="status" data-rep3d-search-note="">{searchNote}</p>}
              {fileNote && <p className="u-rv-note" role="status">{fileNote}</p>}
              {results.length > 0 && <ul>
                {results.map(item => <li key={`${item.name}-${item.lat}-${item.lon}`}>
                  <button type="button" onClick={() => void open(item)}><b>{item.name}</b>{item.detail && <span>{item.detail}</span>}</button>
                </li>)}
              </ul>}
            </div>}
          </form>
          <p className="u-vol-or" aria-hidden="true">{t("rep3d.invent.or")}</p>
          <div className="u-vol-card">
            <h2 className="u-rv-q">{t("rep3d.invent.title")}</h2>
            {resume && <div className="u-vol-resume" role="group" aria-label={t("rep3d.invent.resume")}>
              <button type="button" data-volume-resume="" onClick={() => { setReplaceAsk(false); setInventScene(resume); setInventCameras(resumeCameras); setInventCamId(resumeCameras[0]?.id ?? null); setInventShots(resumeShots); setInvent("work"); }}>{t("rep3d.invent.resumeNamed", { name: resume.label, time: resumeAt ? new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(new Date(resumeAt)) : "" })}</button>
              <button type="button" data-volume-start="" onClick={() => { clearBlockout(window.localStorage); setResume(null); setResumeAt(""); setReplaceAsk(false); }}>{t("rep3d.invent.startOver")}</button>
            </div>}
            {inventNote && <p className="u-rv-note" role="alert" data-invent-note="">{inventNote}</p>}
            <textarea data-invent-text="" rows={3} maxLength={400} value={inventText} placeholder={t("rep3d.invent.ph")} aria-label={t("rep3d.invent.ph")} onChange={event => { setInventText(event.target.value); setInventChip(null); }} />
            <div className="u-vol-chips" role="group" aria-label={t("rep3d.invent.title")}>
              {(["alley", "salon", "forest", "station"] as const).map(id => <button key={id} type="button" data-invent-chip={id} aria-pressed={inventChip === id} onClick={() => { setInventChip(id); setInventText(t(`rep3d.invent.chip.${id}.text`)); }}>{t(`rep3d.invent.chip.${id}.label`)}</button>)}
            </div>
            <p className="u-rv-note" data-volume-estimate="">{t("rep3d.quote", { n: volumeQuote(inventText, null), credits: formatEstimate(volumeQuote(inventText, null), locale) })}</p>
            {replaceAsk && <p className="u-rv-note" role="status">{t("rep3d.invent.replaceAsk")}</p>}
            <button type="button" className={inventReady ? "u-rv-primary" : "u-rv-secondary"} data-invent-build="" data-volume-replace={replaceAsk ? "" : undefined} disabled={!inventReady} aria-describedby={!inventReady ? "u-vol-build-why" : undefined} onClick={() => void buildInvent()}>{replaceAsk ? t("rep3d.invent.replaceYes") : t("rep3d.invent.build")}</button>
            {replaceAsk && <button type="button" className="u-rv-secondary" data-volume-keep="" onClick={() => setReplaceAsk(false)}>{t("rep3d.invent.replaceNo")}</button>}
            {!inventReady && <p className="sr-only" id="u-vol-build-why">{t("rep3d.invent.buildWhy")}</p>}
          </div>
        </div>
      </section>}

      {step === 1 && invent === "reading" && <section className="u-rv-screen u-vol-reading" data-invent="reading">
        <p role="status" data-volume-reading="">{t("rep3d.invent.reading")}</p>
      </section>}

      {step === 1 && invent === "work" && inventScene && <VolumeWorkshop scene={inventScene} onScene={setInventScene} headingRef={heading} cameras={inventCameras} onCameras={setInventCameras} onActiveCamera={setInventCamId} shots={inventShots} onShots={setInventShots} onRender={id => void openInvent(id)} />}

      <section className={step === 2 ? "u-rv-screen u-rv-s2" : "u-rv-screen u-rv-s2 is-parked"} data-rv-screen="2" aria-hidden={step !== 2 || undefined}>
        <div className="u-rv-head">
          {step === 2 && <h1 className="u-rv-display is-sm" ref={heading} tabIndex={-1}>{t("rep3d.s2.title")}</h1>}
          {place && <p className="u-rv-place" data-rep3d-place="">{place.name}{place.detail ? `, ${place.detail}` : ""}</p>}
        </div>
        {showSteps && <div className="u-rv-intro" data-rep3d-intro="">
          <p className="u-rv-label">{t("rep3d.path.intro.title")}</p>
          <ol>
            <li>{t("rep3d.path.intro.one")}</li>
            <li>{t("rep3d.path.intro.two")}</li>
            <li>{t("rep3d.path.intro.three")}</li>
          </ol>
          <button type="button" className="u-rv-secondary" data-rep3d-intro-dismiss="" onClick={() => setShowSteps(false)}>{t("rep3d.path.intro.dismiss")}</button>
        </div>}
        <div className="u-rep3d-stage u-rv-stage" ref={stage} data-rep3d-stage="" onPointerDown={() => setHintSeen(true)} onWheel={() => setHintSeen(true)}>
          {ready && !hintSeen && <button type="button" className="u-rv-hint" data-rep3d-hint="" onClick={() => setHintSeen(true)}>
            <span className="u-rv-hand" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M8 24h32M8 24l6-6M8 24l6 6M40 24l-6-6M40 24l-6 6" /></svg></span>
            <span>{t("rep3d.s2.hint")}</span>
          </button>}
          {(phase === "loading" || capturing) && <p className="u-rv-over" role="status" id="u-rv-stage-why">{capturing ? t("rep3d.capturing") : t("rep3d.loading")}</p>}
          {problem && <div className="u-rv-over is-problem" role="alert" id="u-rv-stage-why">
            <p>{t(`rep3d.state.${phase}`)}</p>
            {phase !== "nogl" && place && <button type="button" className="u-rv-secondary" onClick={() => void open(place)}>{t("rep3d.retry")}</button>}
          </div>}
          {phase === "empty" && <p className="u-rv-flag" role="status">{t("rep3d.state.empty")}</p>}
          {fromInvent && inventCameras.length > 0 && <AspectMatte ratio={ASPECT_RATIO[(inventCameras.find(camera => camera.id === inventCamId) ?? inventCameras[0]).aspect]} thirds={true} />}
          {place && !fromInvent && <button type="button" className="u-rv-copy" data-rep3d-credits="" aria-label={t("rep3d.creditsBtn")} onClick={() => setModal("credits")}><span aria-hidden="true">©</span></button>}
        </div>
        <div className="u-rv-presets" role="group" aria-label={t("rep3d.s2.presets")}>
          {FRAMINGS.map(item => <button key={item} type="button" data-framing={item} aria-pressed={framing === item} disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={() => pickFraming(item)}>
            <PresetIcon framing={item} /><span>{t(fromInvent ? `rep3d.invent.frame.${item}` : `rep3d.p.${item}`)}</span>
          </button>)}
        </div>
        <div className="u-rv-light" data-rep3d-light="">
          <div className="u-rv-chips" role="group" aria-label={t("rep3d.light.moment")}>
            {SUN_PRESETS.map(item => <button key={item} type="button" data-moment={item} aria-pressed={moment === item} disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={() => pickLight(item, saison)}>{t(`rep3d.light.m.${item}`)}</button>)}
          </div>
          <div className="u-rv-chips" role="group" aria-label={t("rep3d.light.saison")}>
            {SAISONS.map(item => <button key={item} type="button" data-saison={item} aria-pressed={saison === item} disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={() => pickLight(moment, item)}>{t(`rep3d.light.s.${item}`)}</button>)}
          </div>
        </div>
        {cam && <details className="u-rv-advanced">
          <summary data-rep3d-advanced="">{t("rep3d.cam.advanced")}</summary>
          <p className="u-rv-note">{t("rep3d.cam.advancedHint")}</p>
          <fieldset className="u-rv-numbers" data-rep3d-numbers="" aria-label={t("rep3d.cam.label")}>
            {(["lat", "lon", "heading", "tilt", "focal", "height"] as const).filter(field => !fromInvent || (field !== "lat" && field !== "lon")).map(field => <label key={field}>{t(`rep3d.cam.${field}`)}
              <input data-cam={field} inputMode="decimal" value={draft[field] ?? String(cam[field])} onChange={event => editCam(field, event.target.value)} onBlur={() => setDraft(current => { const next = { ...current }; delete next[field]; return next; })} />
            </label>)}
          </fieldset>
        </details>}
        <CameraCraft
          ready={ready}
          preset={preset}
          amount={moveAmount}
          rise={moveRise}
          ease={moveEase}
          seconds={moveSeconds}
          timeline={timeline}
          activeId={activeId}
          playhead={playhead}
          exporting={exporting}
          uttu={uttu}
          choice={uttuChoice}
          pathNote={pathNote}
          guideUrl={step === 2 ? guideUrl : ""}
          guideNote={guideNote}
          onPreset={id => { setPathNote(""); setPreset(id); setMoveAmount(MOVE_LIMITS[id].amount); }}
          onAmount={value => { setPathNote(""); setMoveAmount(Math.max(MOVE_LIMITS[preset ?? "pan"].min, Math.min(MOVE_LIMITS[preset ?? "pan"].max, value))); }}
          onRise={value => { setPathNote(""); setMoveRise(Math.max(ORBIT_RISE.min, Math.min(ORBIT_RISE.max, value))); }}
          onEase={ease => { setPathNote(""); setMoveEase(ease); }}
          onSeconds={value => { setPathNote(""); setMoveSeconds(Math.max(0.5, Math.min(30, value))); }}
          onApply={applyMove}
          onAddKey={addKey}
          onPlay={playPath}
          onPlayAll={playAll}
          onClear={() => { setPathNote(""); if (!activeId) return; setTimeline(clearShot(timeline, activeId)); exportedSig.current = ""; }}
          onNewShot={addShot}
          onActivate={id => { setPathNote(""); setActiveId(id); }}
          onMove={(id, dir) => { setPathNote(""); setTimeline(moveShot(timeline, id, dir)); exportedSig.current = ""; }}
          onDelete={id => {
            setPathNote("");
            const next = deleteShot(timeline, id);
            setTimeline(next);
            setActiveId(current => current === id ? (next.shots[0]?.id ?? null) : current);
            exportedSig.current = "";
          }}
          onShotSeconds={(id, value) => {
            setPathNote("");
            const result = setShotSeconds(timeline, id, value);
            if (!result.ok) { noteLimit(result.reason); return; }
            setTimeline(result.timeline);
            setPathNote("");
            exportedSig.current = "";
          }}
          onExport={() => void exportGuide()}
          onUttuApply={applyUttu}
          onUttuLater={() => { setPathNote(""); setUttu("closed"); }}
          onUttuAsk={() => { setPathNote(""); setUttu("open"); }}
        />
        {blocked !== "clear" && <p className="u-rv-note" role="alert" data-rep3d-clear="">{t(`rep3d.clear.${blocked}`)}</p>}
        {captureFail && <p className="u-rv-note" role="alert">{captureFail}</p>}
      </section>

      {step === 3 && captured && <section className="u-rv-screen u-rv-s3" data-rv-screen="3" data-rep3d-decor="">
        <div className="u-rv-head"><h1 className="u-rv-display is-sm" ref={heading} tabIndex={-1}>{t("rep3d.s3.title")}</h1></div>
        <div className="u-rv-mix">
          <figure className="u-rv-mix-view" data-capture-done="" data-capture-w={captured.width} data-capture-h={captured.height} data-rep3d-block={captured.block}><img src={captured.url} alt="" /><figcaption>{t("rep3d.s3.view")}</figcaption></figure>
          <div className="u-rv-exports" data-rep3d-exports="">
            <button type="button" onClick={() => saveBlob(captured.frame, "cadre.jpg")}>{t("rep3d.exports.color")}</button>
            <button type="button" onClick={() => saveBlob(captured.depth, "cadre.depth.png")}>{t("rep3d.exports.depth")}</button>
            <button type="button" onClick={() => saveBlob(captured.lines, "cadre.lines.png")}>{t("rep3d.exports.lines")}</button>
            <button type="button" onClick={() => saveBlob(new Blob([captured.json], { type: "application/json" }), "cadre.json")}>{t("rep3d.exports.camera")}</button>
          </div>
          {guideUrl && <figure className="u-rv-guide" data-rep3d-guide=""><video src={guideUrl} controls playsInline /></figure>}
          <div className="u-rv-mix-photos" data-rep3d-refs={picked.length}>
            <p className="u-rv-mix-line" data-rep3d-direct="">{t("rep3d.s3.lead")}</p>
            <p className="u-rv-mix-line" data-rep3d-runs=""><RunsMark on="cloud" /></p>
            {tags.length > 0 && <ul className="u-rv-tags" aria-label={t("rep3d.s3.tags")} data-rep3d-tags={tags.length}>
              {tags.map(tag => <li key={`${tag.kind}-${"text" in tag ? tag.text : tag.key}`} data-tag={tag.kind}>{"text" in tag ? tag.text : t(`rep3d.tag.${tag.key}`)}</li>)}
            </ul>}
            <section className="u-rv-refine" aria-labelledby="u-rv-refine-h" data-rep3d-refine="">
              <h2 className="u-rv-refine-h" id="u-rv-refine-h">{t("rep3d.s3.refineTitle")} <span className="u-rv-opt-tag">{t("rep3d.s3.optional")}</span></h2>
              <p className="u-rv-refine-lead">{t("rep3d.s3.refineLead")}</p>
              {fiche && <div className="u-rv-fiche" data-rep3d-fiche={keepFiche ? "on" : "off"}>
                <p className="u-rv-note">{t("rep3d.fiche.found", { decor: fiche.decor || fiche.name })}</p>
                <button type="button" className="u-rv-secondary" aria-pressed={keepFiche} data-rep3d-fiche-keep="" onClick={toggleFiche}>{t(keepFiche ? "rep3d.fiche.on" : "rep3d.fiche.off")}</button>
              </div>}
              <div className="u-rv-refine-card" data-rep3d-wish-card="">
                <label className="u-rv-refine-label" htmlFor="u-rv-wish"><span aria-hidden="true">✎</span>{t("rep3d.s3.wish")}</label>
                <textarea id="u-rv-wish" rows={2} value={wish} maxLength={CADRE_DETAIL_MAX} placeholder={t("rep3d.s3.wishHint")} data-rep3d-wish="" onChange={event => setWish(event.target.value)} />
                <div className="u-rv-chips" role="group" aria-label={t("rep3d.s3.ideas")}>
                  {(["couchant", "neige", "brume"] as const).map(key => {
                    const text = t(`rep3d.s3.idea.${key}`);
                    const parts = wish.split(",").map(part => part.trim()).filter(Boolean);
                    const on = parts.some(part => part.toLowerCase() === text.toLowerCase());
                    const next = on ? parts.filter(part => part.toLowerCase() !== text.toLowerCase()) : [...parts, parts.length ? text.charAt(0).toLocaleLowerCase() + text.slice(1) : text];
                    return <button key={key} type="button" aria-pressed={on} data-rep3d-idea={key} onClick={() => setWish(next.join(", ").slice(0, CADRE_DETAIL_MAX))}>{text}</button>;
                  })}
                </div>
              </div>
              <div className="u-rv-refine-card" data-rep3d-photos-card="">
                <p className="u-rv-refine-lead" data-rep3d-photos-rule="">{t("rep3d.s3.photosRule")}</p>
                {picked.length > 0 && <>
                  <p className="u-rv-mix-line"><b aria-hidden="true">+</b> {picked.every(item => item.kind !== "import")
                    ? picked.length === 1 ? t("rep3d.s3.rue1") : t("rep3d.s3.rue", { n: picked.length })
                    : picked.length === 1 ? t("rep3d.s3.mix1") : t("rep3d.s3.mix", { n: picked.length })}</p>
                  <ul className="u-rv-thumbs">
                    {picked.map((item, index) => <li key={item.key} data-rep3d-photo={item.kind}><img src={item.thumb} alt={t("rep3d.refs.alt", { n: index + 1, name: item.name })} referrerPolicy="no-referrer" /></li>)}
                  </ul>
                </>}
                <div className="u-rv-row">
                  <button type="button" className="u-rv-refine-btn" data-rep3d-change-photos="" onClick={() => setModal("picker")}>
                    <span aria-hidden="true">{picked.length ? "↺" : "＋"}</span>
                    <span>{picked.length ? t("rep3d.s3.change") : t("rep3d.s3.addPhotos")}{!picked.length && <small>{t("rep3d.s3.addPhotosHint")}</small>}</span>
                  </button>
                  {rueCredits.length > 0 && <button type="button" className="u-rv-copy is-inline" aria-label={t("rep3d.creditsBtn")} onClick={() => setModal("credits")}><span aria-hidden="true">©</span></button>}
                </div>
              </div>
            </section>
            <details className="u-rv-opts" data-rep3d-more="">
              <summary>{t("rep3d.s3.options")}</summary>
              <div className="u-rv-opts-in">
                <p className="u-rv-label" id="u-rv-model">{t("outils.model")}</p>
                <div className="u-rv-chips" role="group" aria-labelledby="u-rv-model" data-rep3d-models={CADRE_MODELS.join(" ")} data-rep3d-model={CADRE_DEFAULT_MODEL}>
                  {CADRE_MODELS.map(id => <button key={id} type="button" aria-pressed={id === CADRE_DEFAULT_MODEL} data-rep3d-model-choice={id}>{t(`outils.modelName.${id}`)}</button>)}
                </div>
                <p className="u-rv-label" id="u-rv-mood">{t("rep3d.s3.mood")}</p>
                <div className="u-rv-chips" role="group" aria-labelledby="u-rv-mood">
                  {CADRE_AMBIANCES.map(item => <button key={item} type="button" aria-pressed={ambiance === item} data-ambiance={item} onClick={() => setAmbiance(item)}>{t(item === "photos" && picked.length === 0 ? "rep3d.ambiance.jour" : `rep3d.ambiance.${item}`)}</button>)}
                </div>
                <label className="u-rv-label" htmlFor="u-rv-name">{t("rep3d.s3.name")}</label>
                <input id="u-rv-name" value={decorName} maxLength={40} autoComplete="off" data-rep3d-name="" onChange={event => setDecorName(event.target.value)} />
              </div>
            </details>
          </div>
        </div>
        {makeNote && <p className="u-rv-note" role="alert">{makeNote}</p>}
      </section>}

      {step === 4 && made && <section className="u-rv-screen u-rv-s4" data-rv-screen="4" data-rep3d-made={made.id}>
        <div className="u-rv-head">
          <h1 className="u-rv-display is-sm" ref={heading} tabIndex={-1}>{t("rep3d.s4.title")}</h1>
          <p className="u-rv-place" data-rep3d-saved="">{t("rep3d.s4.saved")}</p>
          <p className="u-rv-note" data-rep3d-cost="">{made.cost === null ? t("finaliser.costUnknown") : t("finaliser.cost", withCreditCounts({ credits: formatCredits(made.cost) }, "credits"))}</p>
        </div>
        <figure className="u-rv-result"><img src={made.url} alt={made.name} /></figure>
        {/* The décor comes out under HD: the catalogue's Enlarge (2K, nothing redrawn) is the way to a client-sized picture. */}
        {enlargeable && <>
          <p className="u-rv-note" data-rep3d-size="">{t("rep3d.s4.size", { w: DECOR_3D_WIDTH, h: DECOR_3D_HEIGHT })}</p>
          <EtEnsuite source={{ kind: "image", url: made.url, name: made.name, path: made.path, aspect: "horizontal" }} only={["suite-finaliser-image"]} defaultOpen />
        </>}
      </section>}
    </main>

    {(step !== 1 || invent === "work") && <footer className="u-rv-foot" ref={footRef}>
      {step === 1 && invent === "work" && <>
        <p className="u-vol-foot-note">{t("rep3d.invent.foot")}</p>
        <button type="button" className="u-rv-primary" data-volume-next="" onClick={() => void openInvent()}>{t("rep3d.invent.next")}</button>
      </>}
      {step === 2 && <button type="button" className={guideUrl ? "u-rv-primary" : "u-rv-secondary"} data-rep3d-capture="" disabled={!ready || capturing || blocked !== "clear"} aria-describedby={!ready || capturing || blocked !== "clear" ? "u-rv-stage-why" : undefined} onClick={() => void capture()}>{capturing ? t("rep3d.capturing") : t("rep3d.s2.go")}</button>}
      {step === 3 && guideBlob && filmed && <button type="button" className="u-rv-secondary" data-rep3d-previs="" disabled={queue === "checking"} onClick={() => { setPrevisNote(""); void openPaid("previs"); }}>{t("rep3d.previs.go")} · {t("rep3d.quote", { n: filmed.credits, credits: formatEstimate(filmed.credits, locale) })}</button>}
      {step === 3 && <button type="button" className="u-rv-primary" data-rep3d-create="" data-rep3d-credits={quoted?.credits ?? ""} data-runs={quoted ? "cloud" : undefined} disabled={!quoted || making || queue === "checking"} onClick={() => void openPaid("ask")}>
        {t("rep3d.s3.go")}{quoted ? ` · ${t("rep3d.quote", { n: quoted.credits, credits: formatEstimate(quoted.credits, locale) })} · ${t("toolsPage.runsCloud")}` : ""}
      </button>}
      {step === 4 && <>
        <button type="button" className="u-rv-secondary" data-rep3d-again="" onClick={() => { setMade(null); setStep(3); }}>{t("rep3d.s4.again")}</button>
        <button type="button" className="u-rv-primary" data-rep3d-to-prise="" onClick={onPrise}>{t("rep3d.s4.go")}</button>
      </>}
    </footer>}

    {modal === "picker" && card("u-rv-pk", t("rep3d.pk.title"), <>
      <p className="u-rv-pk-sub" id="u-rv-pk-sub">{t("rep3d.pk.sub", { max: CADRE_PHOTOS_MAX })}</p>
      {rue.pano && <button type="button" className="u-rv-pano-row" data-rep3d-pano={rue.pano.source} onClick={() => { setPanoNote(""); setModal("pano"); }}>
        <img src={rue.pano.thumb || rue.pano.view} alt="" loading="lazy" referrerPolicy="no-referrer" />
        <span><b>{t("rep3d.pk.pano")}</b><small>{here ? t("rep3d.pk.panoAt", { m: Math.round(distanceMeters(here.lat, here.lon, rue.pano.lat, rue.pano.lon)) }) : ""}</small></span>
        <em>{t("rep3d.pk.panoGo")}</em>
      </button>}
      <ul className="u-rv-pk" data-rep3d-pool-count={pool.length}>
        <li><label className="u-rv-pk-import" data-rep3d-pick="import"><input type="file" accept="image/*" multiple onChange={event => { importPhotos([...(event.target.files ?? [])]); event.target.value = ""; }} /><span aria-hidden="true">＋</span><span>{t("rep3d.pk.import")}</span></label></li>
        {pool.map(item => <li key={item.key} className={item.photo ? "has-by" : undefined}><button type="button" aria-pressed={chosen.includes(item.key)} data-rep3d-pool={item.kind} data-source={item.photo?.source ?? ""} aria-label={item.photo ? t("rep3d.pk.alt", { author: item.photo.author }) : item.name} disabled={!chosen.includes(item.key) && chosen.length >= CADRE_PHOTOS_MAX} aria-describedby={!chosen.includes(item.key) && chosen.length >= CADRE_PHOTOS_MAX ? "u-rv-pk-sub" : undefined} onClick={() => toggle(item.key)}>
          <img src={item.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" onError={item.photo ? () => { setBroken(set => new Set(set).add(item.key)); setChosen(list => list.filter(key => key !== item.key)); } : undefined} /><i aria-hidden="true">✓</i>
          {item.dist !== undefined && <span className="u-rv-pk-dist" aria-hidden="true">{t("rep3d.pk.dist", { m: item.dist })}</span>}
        </button>
        {item.photo && <a className="u-rv-pk-by" data-rep3d-pk-credit="" data-source={item.photo.source} href={item.photo.sourceUrl || photoSourceUrl(item.photo)} target="_blank" rel="noopener noreferrer" title={rueCredit(item.photo)}>{rueCredit(item.photo)}</a>}
        </li>)}
      </ul>
      {rue.state === "load" && <p className="u-rv-note" role="status" data-rep3d-rue="load">{t("rep3d.pk.loading")}</p>}
      {(rue.state === "none" || rue.state === "fail" || rue.state === "rate" || rue.state === "demo") && <p className="u-rv-note" data-rep3d-rue={rue.state}>{t("rep3d.pk.none")}</p>}
      {pickNote && <p className="u-rv-note" role="alert">{pickNote}</p>}
    </>, <button type="button" className="u-rv-primary" data-rep3d-pick-ok="" onClick={() => setModal(null)}>{chosen.length === 0 ? t("rep3d.pk.ok") : chosen.length === 1 ? t("rep3d.pk.add1") : t("rep3d.pk.add", { n: chosen.length })}</button>, { "data-rep3d-picker": "" })}

    {modal === "pano" && rue.pano && card("u-rv-pano", t("rep3d.pano.title"), <>
      <div className="u-rv-pano" aria-label={t("rep3d.pano.alt", { author: rue.pano.author })} role="img">
        <RueViewer ref={pano} photo={rue.pano} demo={false} cap={panoCap} onCap={setPanoCap} onFail={() => setPanoNote(t("rep3d.pano.fail"))} />
      </div>
      <p className="u-rv-pk-credit"><a href={rue.pano.sourceUrl || photoSourceUrl(rue.pano)} target="_blank" rel="noopener noreferrer">{rueCredit(rue.pano)}</a></p>
      {panoNote && <p className="u-rv-note" role="alert">{panoNote}</p>}
    </>, <>
      <button type="button" className="u-rv-secondary" data-rep3d-pano-other="" onClick={() => setModal("picker")}>{t("rep3d.pano.other")}</button>
      <button type="button" className="u-rv-primary" data-rep3d-pano-keep="" onClick={() => void keepPano()}>{t("rep3d.pano.keep")}</button>
    </>, { "data-rep3d-pano-card": "" })}

    {modal === "credits" && card("u-rv-cr", t("rep3d.cr.title"), <ul className="u-rv-cr">
      <li data-rep3d-credit="">{t("rep3d.cr.map")} {attributionLine(sources)}</li>
      <li data-rep3d-coverage="">{coverageCredits(mapillaryToken())}</li>
      {rueCredits.length > 0 && <li data-rep3d-rue-credit="">{t("rep3d.cr.photos")} {rueCredits.join(" · ")}</li>}
      {picked.some(item => item.photo?.source === "mapillary") && <li data-rep3d-mly-credit="">{MAPILLARY_ATTRIBUTION}</li>}
      <li>{t("rep3d.cr.noGoogle")}</li>
    </ul>, <button type="button" className="u-rv-secondary" onClick={() => setModal(null)}>{t("rep3d.cr.close")}</button>, { "data-rep3d-credits-card": "" })}

    {modal === "previs" && filmed && card("u-rv-previs", t("rep3d.previs.title"), <>
      <p data-rep3d-previs-quote="">{t("rep3d.previs.line", withCreditCounts({ credits: formatEstimate(filmed.credits), high: formatEstimate(filmed.high) }, "credits", "high"))}</p>
      <label className="u-rv-label" htmlFor="u-rv-previs">{t("rep3d.previs.prompt")}</label>
      <textarea id="u-rv-previs" rows={2} value={previsPrompt} maxLength={400} onChange={event => setPrevisPrompt(event.target.value)} />
      {previsNote && <p className="u-rv-note" role="alert">{previsNote}</p>}
      {queueClosed && queueLine}
    </>, <>
      <button type="button" className="u-rv-secondary" onClick={() => setModal(null)}>{t("rep3d.previs.cancel")}</button>
      {!queueClosed && <button type="button" className="u-rv-primary" data-rep3d-previs-yes="" onClick={() => void film()}>{t("rep3d.previs.yes")}</button>}
    </>, { "data-rep3d-previs-ask": "" })}

    {modal === "ask" && quoted && card("u-rv-ask", t("rep3d.ask.title"), !connected
      ? <p data-rep3d-ask-why="connect">{t("rep3d.ask.connect")}</p>
      : queueClosed
        ? queueLine
      : !covered
        ? <p data-rep3d-ask-why="low">{t("rep3d.ask.low", withCreditCounts({ high: formatEstimate(quoted.high) }, "high"))}</p>
        : <>
          <p data-rep3d-quote="">{t("rep3d.ask.line", { credits: quoted.credits, high: quoted.high })}</p>
          <p data-rep3d-billing=""><span data-runs="cloud">{t("toolsPage.runsCloud")}</span></p>
        </>,
    <>
      <button type="button" className="u-rv-secondary" onClick={() => setModal(null)}>{t("rep3d.ask.cancel")}</button>
      {!connected
        ? <button type="button" className="u-rv-primary" data-connect-link="" onClick={() => { onClose(); setSheet("connect"); }}>{t("outils.link")}</button>
        : covered && !queueClosed && <button type="button" className="u-rv-primary" data-rep3d-yes="" onClick={() => void make()}>{t("rep3d.ask.yes")}</button>}
    </>, { "data-rep3d-ask": "" })}

    {making && captured && <div className="u-rv-making" data-rep3d-making="">
      <img src={captured.url} alt="" />
      <ComfyProgress
        label={t("rep3d.making")}
        elapsedSec={makingElapsed}
        typicalSec={typicalFor("cadre-decor")}
        note={t("finaliser.keepOpen")}
        marker="rep3d"
      />
    </div>}
  </div>;
}

function PresetIcon({ framing }: { framing: Framing }) {
  return <svg viewBox="0 0 40 28" aria-hidden="true">
    {framing === "large" && <><path d="M4 24h32M20 4v6M14 10h12" /><path d="M8 24l5-8h14l5 8" /></>}
    {framing === "moyen" && <><path d="M4 24h32M28 8l-6 4" /><path d="M8 24v-9h8v9M20 24v-6h10v6" /></>}
    {framing === "sol" && <><path d="M4 24h32M8 24V8h9v16M23 24V12h9v12" /><circle cx="20" cy="22" r="1.6" /></>}
  </svg>;
}

function FilePick({ label, onFile }: { label: string; onFile(file: File | null): void }) {
  return <label className="u-rv-link u-rv-file" data-rep3d-file="">
    {label}
    <input className="sr-only" type="file" accept=".kml,.kmz,.geojson,.json,application/geo+json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz" onChange={event => { onFile(event.target.files?.[0] ?? null); event.target.value = ""; }} />
  </label>;
}
