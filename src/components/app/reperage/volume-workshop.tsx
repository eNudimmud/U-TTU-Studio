"use client";

// The invented scene, once Uttu has placed it. Drag a piece, or tell her what to change.
// The two suggestions are computed from the pieces that are here now.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { formatEstimate } from "@/lib/credits";
import { volumeQuote } from "@/lib/volumes/text";
import { useStudio } from "../studio-session";
import { addKind, nudgePiece, type Nudge } from "@/lib/volumes/edit";
import { historyCoalesce, historyOf, historyPush, historyRedo, historyUndo, type History } from "@/lib/volumes/history";
import { degreesOf, duplicateVolume, formatMetres, parseMetres, setFacing, setMetres } from "@/lib/volumes/precision";
import { addCamera, moveCamera, setCameraAspect, setCameraFocal, setCameraHeight, setCameraSensor, setCameraTilt, setCameraYaw, turnCamera, type CinemaCamera } from "@/lib/volumes/cameras";
import { moveShot, renderBoard, renameShot, type CinemaShot } from "@/lib/volumes/shots";
import { ASPECT_RATIO, ASPECTS, PRIMES, fovFor, verticalFov, type AspectId, type SensorId } from "@/lib/volumes/lens";
import { PERSON_HEIGHTS, POSES, withPose, type Pose } from "@/lib/volumes/pose";
import { writeBlockout } from "@/lib/volumes/store";
import { definite, indefinite, nearPhrase, ofPhrase, withIndex } from "@/lib/volumes/phrases";
import { acceptScene, listedVolumes, pieceIndex, type Volume, type VolumeChange, type VolumeScene } from "@/lib/volumes/schema";
import { suggestions, type Suggestion } from "@/lib/volumes/suggest";
import { VolumeStage } from "./volume-stage";

const ADD_KINDS = ["wall", "person", "chair", "table", "car", "lamp", "plant", "box"] as const;

function readPieceWindow(pieces: HTMLElement | null): { shown: number; total: number } | null {
  if (!pieces) return null;
  const buttons = [...pieces.querySelectorAll<HTMLElement>("[data-volume-piece]")];
  if (!buttons.length || pieces.scrollHeight <= pieces.clientHeight + 1) return null;
  const host = pieces.getBoundingClientRect();
  if (host.height < 20) return null;
  let shown = 0;
  for (const button of buttons) {
    const box = button.getBoundingClientRect();
    if (box.height >= 20 && box.top >= host.top - 1 && box.bottom <= host.bottom + 1) shown += 1;
  }
  return { shown, total: buttons.length };
}

function fitPiecesInCard(list: HTMLElement, pieces: HTMLElement) {
  const buttons = [...pieces.querySelectorAll<HTMLElement>("[data-volume-piece]")];
  if (!buttons.length) return;
  const first = buttons[0].getBoundingClientRect();
  const row = first.height;
  if (row < 20) return;
  const below = buttons.find(button => button.getBoundingClientRect().top > first.top + row * 0.5);
  const pitch = below ? below.getBoundingClientRect().top - first.top : row;
  if (pitch < row) return;
  let used = 0;
  for (const node of list.children) {
    if (node === pieces || !(node instanceof HTMLElement)) continue;
    used += node.getBoundingClientRect().height;
  }
  const style = getComputedStyle(list);
  const pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  const gap = parseFloat(style.rowGap || style.gap) || 0;
  const available = list.clientHeight - used - pad - Math.max(0, list.children.length - 1) * gap;
  let rows = 0;
  while (row + rows * pitch <= available + 0.5) rows += 1;
  if (rows < 1) rows = 1;
  const height = Math.ceil(row + (rows - 1) * pitch);
  pieces.style.flex = `0 0 ${height}px`;
  pieces.style.maxHeight = `${height}px`;
  pieces.style.overflowX = "hidden";
  pieces.style.overflowY = pieces.scrollHeight > height + 1 ? "scroll" : "hidden";
}

function releaseListFit(list: HTMLElement, pieces: HTMLElement | null) {
  list.style.paddingTop = "";
  list.style.paddingBottom = "";
  if (!pieces) return;
  pieces.style.flex = "";
  pieces.style.maxHeight = "";
  pieces.style.overflowX = "";
  pieces.style.overflowY = "";
}

// A partial row reads as a cut piece. Keep only whole rows, and take the pixels for one more row from the list's own padding.
function snapPieceRows(list: HTMLElement, pieces: HTMLElement) {
  releaseListFit(list, pieces);
  const buttons = [...pieces.querySelectorAll<HTMLElement>("[data-volume-piece]")];
  if (!buttons.length) return;
  const first = buttons[0].getBoundingClientRect();
  const row = first.height;
  if (row < 20) return;
  const below = buttons.find(button => button.getBoundingClientRect().top > first.top + row * 0.5);
  const gap = parseFloat(getComputedStyle(pieces).rowGap || getComputedStyle(pieces).gap) || 0;
  const pitch = below ? below.getBoundingClientRect().top - first.top : row + gap;
  if (pitch < row) return;
  const heightFor = (count: number) => (count <= 0 ? 0 : row + (count - 1) * pitch);
  const rowsIn = (height: number) => {
    if (height < row - 0.5) return 0;
    let count = 1;
    while (heightFor(count + 1) <= height + 0.5) count += 1;
    return count;
  };
  if (pieces.scrollHeight <= pieces.clientHeight + 1) return;
  const minPad = 4;
  const padTop = parseFloat(getComputedStyle(list).paddingTop) || 0;
  const padBottom = parseFloat(getComputedStyle(list).paddingBottom) || 0;
  const recoverable = Math.max(0, padTop - minPad) + Math.max(0, padBottom - minPad);
  let rows = rowsIn(pieces.clientHeight);
  const need = heightFor(rows + 1) - pieces.clientHeight;
  if (need > 0.5 && need <= recoverable + 0.5) {
    let cut = need;
    const fromBottom = Math.min(Math.max(0, padBottom - minPad), cut);
    cut -= fromBottom;
    const fromTop = Math.min(Math.max(0, padTop - minPad), cut);
    list.style.paddingTop = `${padTop - fromTop}px`;
    list.style.paddingBottom = `${padBottom - fromBottom}px`;
    const grown = rowsIn(pieces.clientHeight);
    if (grown > rows) rows = grown;
    else {
      list.style.paddingTop = "";
      list.style.paddingBottom = "";
    }
  }
  const snapped = heightFor(rows);
  pieces.style.flex = `0 0 ${snapped}px`;
  pieces.style.maxHeight = `${snapped}px`;
  pieces.style.overflowX = "hidden";
  const overflows = pieces.scrollHeight > pieces.clientHeight + 1;
  pieces.style.overflowY = overflows ? "scroll" : "hidden";
  if (!overflows) return;
  const picked = pieces.querySelector<HTMLElement>("[aria-pressed='true']");
  if (!picked) return;
  const hostOf = () => pieces.getBoundingClientRect();
  const boxOf = () => picked.getBoundingClientRect();
  if (boxOf().top < hostOf().top - 1) pieces.scrollTop += boxOf().top - hostOf().top;
  else if (boxOf().bottom > hostOf().bottom + 1) pieces.scrollTop += boxOf().bottom - hostOf().bottom;
  const maxScroll = Math.max(0, pieces.scrollHeight - pieces.clientHeight);
  pieces.scrollTop = Math.min(maxScroll, Math.max(0, Math.round(pieces.scrollTop / pitch) * pitch));
  if (boxOf().top < hostOf().top - 1 || boxOf().bottom > hostOf().bottom + 1) {
    const index = Math.max(0, Math.round((boxOf().top - hostOf().top + pieces.scrollTop) / pitch));
    pieces.scrollTop = Math.min(maxScroll, index * pitch);
  }
}

function listFrame(): { top: number; bottom: number; height: number } {
  const top = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
  const bottom = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
  return { top, bottom, height: Math.max(0, bottom - top - 2) };
}

// A sent exchange already sits between the bars. Pulling the list back under the header would hide it.
function exchangeOnScreen(): boolean {
  const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
  const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
  const you = document.querySelector("[data-volume-bubble='you-last']");
  const uttu = document.querySelector("[data-volume-bubble='last']");
  const chips = [...document.querySelectorAll<HTMLElement>("[data-volume-suggest]")];
  const estimate = document.querySelector("[data-volume-estimate]");
  const field = document.querySelector("[data-volume-input]");
  const send = document.querySelector("[data-volume-send]");
  if (!(you instanceof HTMLElement) || !(uttu instanceof HTMLElement) || chips.length < 2 || !(estimate instanceof HTMLElement) || !(field instanceof HTMLElement) || !(send instanceof HTMLElement)) return false;
  for (const node of [you, uttu, chips[0], chips[1], estimate, field, send]) {
    const box = node.getBoundingClientRect();
    if (box.height < (node === estimate ? 14 : 43) || box.top < head - 1 || box.bottom > foot + 1) return false;
  }
  return true;
}

// The exchange is in the frame, or a translation just pushed the field a few pixels past the footer.
function exchangeNear(): boolean {
  const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
  const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
  const you = document.querySelector("[data-volume-bubble='you-last']");
  const field = document.querySelector("[data-volume-input]");
  if (!(you instanceof HTMLElement) || !(field instanceof HTMLElement) || foot < 40) return false;
  const youBox = you.getBoundingClientRect();
  const fieldBox = field.getBoundingClientRect();
  return youBox.height > 20 && fieldBox.height > 20 && youBox.bottom > head + 8 && fieldBox.top < foot + 48 && fieldBox.bottom > head;
}

// Add stays on the top row. A label that does not fit beside it takes the next line, whole, with the cue under it.
function placeLabel(list: HTMLElement): void {
  const row = list.querySelector(".u-vol-panel-top");
  const label = row?.querySelector(".u-rv-label");
  const add = row?.querySelector("[data-volume-add]");
  if (!(row instanceof HTMLElement) || !(label instanceof HTMLElement) || !(add instanceof HTMLElement)) return;
  if (window.matchMedia("(min-width: 1100px)").matches) {
    delete row.dataset.volumeLabelWrap;
    return;
  }
  const crowded = label.scrollWidth + add.offsetWidth + 8 > row.clientWidth + 0.5;
  if (crowded) row.dataset.volumeLabelWrap = "1";
  else delete row.dataset.volumeLabelWrap;
}

// Below the desktop columns the list grows with its pieces. When that card would pass the footer, or the title would straddle the header, the card parks under the header. Only the height that still overflows the frame is capped. A shorter card keeps its own height.
function capToFrame(list: HTMLElement, pieces: HTMLElement): void {
  const frame = listFrame();
  if (list.getBoundingClientRect().height <= frame.height + 0.5) return;
  list.dataset.volumeCapped = "1";
  const fitted = `${Math.floor(frame.height)}px`;
  list.style.maxHeight = fitted;
  list.style.height = fitted;
  snapPieceRows(list, pieces);
}

function clearChatShift(chat: ParentNode): void {
  for (const node of chat.querySelectorAll<HTMLElement>("[data-volume-shift]")) {
    node.style.marginTop = "";
    delete node.dataset.volumeShift;
  }
}

// Whole chat rows only. A selected card keeps the normal gap under the list; the first row that would be
// cut by the footer moves down inside the chat, and the rows above it stay where they are.
function settleChat(): void {
  const chat = document.querySelector(".u-vol-chat");
  const fold = document.querySelector("[data-volume-fold]");
  const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
  if (!(chat instanceof HTMLElement) || !(fold instanceof HTMLElement) || !(list instanceof HTMLElement)) return;
  clearChatShift(chat);
  if (window.matchMedia("(min-width: 1100px)").matches) return;
  const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
  if (foot < 40) return;
  fold.style.height = "0px";
  fold.style.display = "none";
  const rows: HTMLElement[] = [];
  const label = chat.querySelector(":scope > .u-rv-label");
  if (label instanceof HTMLElement) rows.push(label);
  rows.push(...chat.querySelectorAll<HTMLElement>(":scope > .u-vol-log > [data-volume-bubble]"));
  const chips = chat.querySelector(":scope > .u-vol-chips");
  if (chips instanceof HTMLElement) rows.push(chips);
  const estimate = chat.querySelector(":scope > [data-volume-estimate]");
  if (estimate instanceof HTMLElement) rows.push(estimate);
  const compose = chat.querySelector(":scope > .u-vol-compose");
  if (compose instanceof HTMLElement) rows.push(compose);
  // A reply that has already parked the list under the header scrolls clear of the footer. While the list is in the band, the cut row moves below the footer instead, so the list stays put.
  const scroller = chat.closest(".u-rv-body");
  const listTop = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect().top ?? 0;
  const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
  const parked = listTop < head - 1;
  if (parked && scroller instanceof HTMLElement) {
    let drop = 0;
    for (const row of rows) {
      const box = row.getBoundingClientRect();
      if (box.height < 8 || box.width < 8) continue;
      if (box.top < foot - 1 && box.bottom > foot + 1) drop = Math.max(drop, box.bottom - (foot - 8));
    }
    if (drop > 0.5) scroller.scrollTop += drop;
    return;
  }
  for (const row of rows) {
    const box = row.getBoundingClientRect();
    if (box.height < 8 || box.width < 8) continue;
    if (box.top < foot - 1 && box.bottom > foot + 1) {
      row.style.marginTop = `${Math.ceil(foot - box.top + 1)}px`;
      row.dataset.volumeShift = "1";
    }
  }
}

// A new piece, or the cue under the label, can push the actions out of a card whose height stays put. Shrink the piece pane in place and leave the page scroll on the exchange.
function refitActsInCard(list: HTMLElement, pieces: HTMLElement, scroller: HTMLElement | null): void {
  if (!list.dataset.volumeCapped) return;
  const scroll = scroller?.scrollTop ?? 0;
  const acts = [...list.querySelectorAll<HTMLElement>("[data-volume-act]")];
  const past = () => {
    const edge = list.getBoundingClientRect().bottom;
    return acts.reduce((over, node) => Math.max(over, node.getBoundingClientRect().bottom - edge), 0);
  };
  const hidden = pieces.scrollHeight > pieces.clientHeight + 1 && getComputedStyle(pieces).overflowY === "hidden";
  if (!acts.length || (past() <= 1 && !hidden)) {
    if (scroller) scroller.scrollTop = scroll;
    return;
  }
  pieces.style.flex = "";
  pieces.style.maxHeight = "";
  pieces.style.overflowY = "";
  snapPieceRows(list, pieces);
  const still = past();
  if (still > 1) {
    const room = Math.max(44, Math.floor(pieces.clientHeight - still - 1));
    pieces.style.flex = `0 0 ${room}px`;
    pieces.style.maxHeight = `${room}px`;
    pieces.style.overflowX = "hidden";
    pieces.style.overflowY = "scroll";
  }
  if (scroller) scroller.scrollTop = scroll;
}

function fitNarrowList(list: HTMLElement, pieces: HTMLElement | null, scroller: HTMLElement | null): void {
  placeLabel(list);
  const scroll = pieces?.scrollTop ?? 0;
  list.style.maxHeight = "";
  list.style.height = "";
  delete list.dataset.volumeCapped;
  releaseListFit(list, pieces);
  const frame = listFrame();
  if (!pieces || frame.height < 120) return;
  const adding = list.querySelector("[data-volume-add]")?.getAttribute("aria-expanded") === "true";
  const listBox = list.getBoundingClientRect();
  const taller = listBox.height > frame.height + 0.5;
  // Add open keeps the previous rule: only a card taller than the frame is capped, and the existing pin places it.
  if (adding) {
    if (!taller) {
      if (scroll > 0) pieces.scrollTop = scroll;
      return;
    }
    capToFrame(list, pieces);
    return;
  }
  const title = document.querySelector(".u-vol-head")?.getBoundingClientRect();
  const stage = document.querySelector(".u-vol-stage")?.getBoundingClientRect();
  const straddles = (box: DOMRect | undefined) => !!box && box.height > 2 && box.top < frame.top - 1 && box.bottom > frame.top + 1;
  const past = listBox.bottom > frame.bottom + 1;
  const underHeader = listBox.top < frame.top - 1;
  if (!past && !taller && !straddles(title) && !straddles(stage) && !underHeader) {
    if (scroll > 0) pieces.scrollTop = scroll;
    settleChat();
    return;
  }
  const stackTop = title?.top ?? stage?.top ?? listBox.top;
  const fits = listBox.bottom - stackTop <= frame.height + 8;
  // A stack that still fits belongs to the existing scroll. A label that has scrolled under the header comes back with the title.
  if (fits && !underHeader) {
    if (scroll > 0) pieces.scrollTop = scroll;
    settleChat();
    return;
  }
  if (fits && underHeader && scroller && title) {
    const back = frame.top - title.top;
    if (back > 0.5) scroller.scrollTop -= back;
    if (scroll > 0) pieces.scrollTop = scroll;
    settleChat();
    return;
  }
  if (scroller) {
    const delta = list.getBoundingClientRect().top - frame.top;
    if (Math.abs(delta) > 0.5) scroller.scrollTop += delta;
  }
  const parked = list.getBoundingClientRect();
  const frameNow = listFrame();
  if (parked.height > frameNow.height + 0.5 || parked.bottom > frameNow.bottom + 1) {
    capToFrame(list, pieces);
    if (pieces.style.overflowY !== "scroll") pieces.style.flex = "0 0 auto";
  } else if (scroll > 0) pieces.scrollTop = scroll;
  settleChat();
}

// The stage and a short piece card share one phone screen. Scroll the stage under the header, then give
// height back from the stage and from extra piece rows until Add and the actions both sit inside the bars.
function clearCompact(scroller: HTMLElement): void {
  const work = scroller.querySelector(".u-vol-work");
  if (!(work instanceof HTMLElement)) return;
  delete work.dataset.volumeCompact;
  const dock = work.querySelector(".u-vol-dock");
  if (dock instanceof HTMLElement) {
    dock.style.maxHeight = "";
    dock.style.minHeight = "";
    dock.style.overflowY = "";
  }
}

function seatSelection(scroller: HTMLElement): void {
  if (window.matchMedia("(min-width: 1100px)").matches) {
    clearCompact(scroller);
    return;
  }
  const stage = scroller.querySelector(".u-vol-stage");
  const list = scroller.querySelector(".u-vol-panel:not(.u-vol-chat)");
  const pieces = list?.querySelector(".u-vol-pieces");
  const head = document.querySelector(".u-rv-top");
  const foot = document.querySelector(".u-rv-foot");
  const work = stage?.closest(".u-vol-work");
  if (!(stage instanceof HTMLElement) || !(list instanceof HTMLElement) || !(pieces instanceof HTMLElement) || !(head instanceof HTMLElement) || !(foot instanceof HTMLElement) || !(work instanceof HTMLElement)) return;
  if (list.querySelectorAll("[data-volume-piece]").length > 6) {
    clearCompact(scroller);
    return;
  }
  work.dataset.volumeCompact = "1";
  delete list.dataset.volumeCapped;
  list.style.maxHeight = "";
  list.style.height = "";
  releaseListFit(list, pieces);
  stage.style.height = "";
  stage.style.minHeight = "";
  const dock = work.querySelector(".u-vol-dock");
  if (dock instanceof HTMLElement) {
    dock.style.maxHeight = "";
    dock.style.minHeight = "";
    dock.style.overflowY = "";
  }
  const header = () => head.getBoundingClientRect().bottom;
  const footer = () => foot.getBoundingClientRect().top;
  const align = () => {
    const delta = stage.getBoundingClientRect().top - (header() + 8);
    if (Math.abs(delta) > 0.5) scroller.scrollTop += delta;
  };
  const past = () => {
    const lowest = [...list.querySelectorAll("[data-volume-act]")].reduce((end, node) => Math.max(end, node.getBoundingClientRect().bottom), list.getBoundingClientRect().bottom);
    return lowest - footer();
  };
  align();
  let over = past();
  if (over > 1) {
    const next = Math.max(120, Math.floor(stage.getBoundingClientRect().height - over - 1));
    stage.style.height = `${next}px`;
    stage.style.minHeight = `${next}px`;
    align();
    over = past();
  }
  if (over > 1) {
    const buttons = [...pieces.querySelectorAll<HTMLElement>("[data-volume-piece]")];
    const first = buttons[0];
    if (first) {
      const row = first.getBoundingClientRect().height;
      const below = buttons.find(button => button.getBoundingClientRect().top > first.getBoundingClientRect().top + row * 0.5);
      const pitch = below ? below.getBoundingClientRect().top - first.getBoundingClientRect().top : row;
      if (pitch >= row && row >= 20) {
        const rowsNow = Math.max(1, Math.round(pieces.getBoundingClientRect().height / pitch));
        const rows = Math.max(1, rowsNow - Math.ceil(over / pitch));
        const height = Math.ceil(row + (rows - 1) * pitch);
        pieces.style.flex = `0 0 ${height}px`;
        pieces.style.maxHeight = `${height}px`;
        pieces.style.overflowX = "hidden";
        pieces.style.overflowY = pieces.scrollHeight > height + 1 ? "scroll" : "hidden";
        align();
      }
    }
  }
  align();
  // Measured after the stage is parked. Shorten what is below that park, and do not align again:
  // another align would push the piece row back through the footer.
  let overflow = past();
  if (overflow > 1 && dock instanceof HTMLElement) {
    const next = Math.max(44 * 2, Math.floor(dock.getBoundingClientRect().height - overflow - 1));
    dock.style.maxHeight = `${next}px`;
    dock.style.minHeight = "0";
    dock.style.overflowY = "auto";
    overflow = past();
  }
  if (overflow > 1) {
    const next = Math.max(90, Math.floor(stage.getBoundingClientRect().height - overflow - 1));
    stage.style.height = `${next}px`;
    stage.style.minHeight = `${next}px`;
  }
}

function pinCappedList(list: HTMLElement, scroller: HTMLElement): void {
  if (!list.dataset.volumeCapped || exchangeOnScreen()) return;
  const edge = () => document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
  const top = () => document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? scroller.getBoundingClientRect().top;
  if (list.getBoundingClientRect().bottom > edge() - 1) scroller.scrollTop += list.getBoundingClientRect().bottom - (edge() - 2);
  if (list.getBoundingClientRect().top < top() - 1) scroller.scrollTop -= top() - list.getBoundingClientRect().top;
}

type UttuNote = "hello" | "need" | "account" | "closed" | "invalid" | "invalidKeep";

type Line =
  | { who: "you"; text: string }
  | { who: "uttu"; note: UttuNote }
  | { who: "uttu"; note: "change"; change: VolumeChange };

interface Props {
  scene: VolumeScene;
  onScene(scene: VolumeScene): void;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  cameras?: CinemaCamera[];
  onCameras?(cameras: CinemaCamera[]): void;
  onActiveCamera?(id: string | null): void;
  shots?: CinemaShot[];
  onShots?(shots: CinemaShot[]): void;
  onRender?(cameraId: string): void;
}

interface Snap {
  scene: VolumeScene;
  cameras: CinemaCamera[];
  shots: CinemaShot[];
}

export function VolumeWorkshop({ scene, onScene, headingRef, cameras = [], onCameras, onActiveCamera, shots = [], onShots, onRender }: Props) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { agentAuth } = useStudio();
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<VolumeStage | null>(null);
  const foldRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const piecesRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [stick, setStick] = useState(false);
  const [pieceWindow, setPieceWindow] = useState<{ shown: number; total: number } | null>(null);
  const [lines, setLines] = useState<Line[]>([{ who: "uttu", note: "hello" }]);
  const [pane, setPane] = useState<"objects" | "cameras" | "shots">("objects");
  const [steps, setSteps] = useState({ undo: false, redo: false });
  const [turnOn, setTurnOn] = useState(true);
  const [gridOn, setGridOn] = useState(true);
  const [view, setView] = useState<"persp" | "top">("persp");
  const [drawing, setDrawing] = useState(false);
  const [lightsOpen, setLightsOpen] = useState(false);
  const [ownedCameras, setOwnedCameras] = useState<CinemaCamera[]>(cameras);
  const cameraList = onCameras ? cameras : ownedCameras;
  const camerasRef = useRef(cameraList);
  camerasRef.current = cameraList;
  const camerasSink = useRef<(next: CinemaCamera[], coalesce?: boolean) => void>(() => {});
  const [ownedShots, setOwnedShots] = useState<CinemaShot[]>(shots);
  const shotList = onShots ? shots : ownedShots;
  const shotsRef = useRef(shotList);
  shotsRef.current = shotList;
  const [camId, setCamId] = useState<string | null>(null);
  const camIdRef = useRef<string | null>(null);
  camIdRef.current = camId;
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;
  const [looking, setLooking] = useState(false);
  const [thirds, setThirds] = useState(true);
  const historyRef = useRef<History<Snap> | null>(null);
  const commitRef = useRef<(next: VolumeScene, keep: string | null, coalesce?: boolean) => void>(() => {});
  const undoRef = useRef<() => void>(() => {});
  const redoRef = useRef<() => void>(() => {});
  const skip = useRef(true);
  const listWatch = useRef({ adding: false, selected: null as string | null, ready: false });
  const localeSeen = useRef(locale);
  const sceneRef = useRef(scene);
  const structureRef = useRef("");
  sceneRef.current = scene;
  const placed = listedVolumes(scene);
  const selectedPiece = placed.find(volume => volume.id === selected) ?? null;
  const ideas = useMemo(() => suggestions(scene), [scene]);

  function nameOf(volume: Volume): string {
    return withIndex(t(`rep3d.invent.kind.${volume.kind}`), pieceIndex(scene, volume));
  }

  function reply(change: VolumeChange): string {
    if (change.type === "none" || change.type === "invalid" || !("kind" in change)) return t("rep3d.invent.need");
    const label = withIndex(t(`rep3d.invent.kind.${change.kind}`), change.index);
    if (change.type === "move") return t("rep3d.invent.didMove", { name: definite(label, change.kind, locale), where: t(`rep3d.invent.where.${change.dir}`) });
    if (change.type === "resize") return t("rep3d.invent.didResize", { of: ofPhrase(label, change.kind, locale) });
    if (change.type === "add") return t("rep3d.invent.didAdd", { name: indefinite(label, change.kind, locale) });
    return t("rep3d.invent.didRemove", { name: definite(label, change.kind, locale) });
  }

  function ideaText(item: Suggestion): string {
    if (item.type === "closer") {
      const name = definite(withIndex(t(`rep3d.invent.kind.${item.kind}`), item.index), item.kind, locale);
      return t("rep3d.invent.sugCloser", { name });
    }
    return t("rep3d.invent.sugAdd", {
      object: indefinite(t(`rep3d.invent.kind.${item.kind}`), item.kind, locale),
      near: nearPhrase(t(`rep3d.invent.kind.${item.near}`), item.near, locale),
    });
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const stage = new VolumeStage(host);
    stageRef.current = stage;
    stage.onSelect = id => {
      if (id && camerasRef.current.some(camera => camera.id === id)) {
        setCamId(id);
        onActiveCamera?.(id);
        return;
      }
      setCamId(null);
      setLooking(false);
      onActiveCamera?.(null);
      setSelected(id);
    };
    stage.onPlace = (id, x, z, final) => {
      if (camerasRef.current.some(camera => camera.id === id)) {
        const moved = moveCamera(camerasRef.current, id, x, z);
        if (final !== true) {
          historyRef.current = historyPush(historyRef.current ?? historyOf(snapNow()), snapNow(sceneRef.current, moved));
          return;
        }
        camerasSink.current(moved, true);
        return;
      }
      const current = sceneRef.current;
      const next = {
        ...current,
        volumes: current.volumes.map(volume => volume.id === id
          ? { ...volume, pos: [x, volume.kind === "ground" ? volume.pos[1] : 0, z] as VolumeScene["volumes"][number]["pos"] }
          : volume),
      };
      if (final !== true) {
        const accepted = acceptScene(JSON.stringify(next));
        if (accepted.ok) historyRef.current = historyPush(historyRef.current ?? historyOf(snapNow(current)), snapNow(accepted.scene));
        return;
      }
      commitRef.current(next, id, true);
    };
    stage.onWall = ({ x1, z1, x2, z2 }) => {
      const snap = (value: number) => stage.gridSnap ? Math.round(value / 0.25) * 0.25 : value;
      const ax = snap(x1);
      const az = snap(z1);
      const bx = snap(x2);
      const bz = snap(z2);
      const dx = bx - ax;
      const dz = bz - az;
      const length = Math.hypot(dx, dz);
      if (length < 0.4) return;
      const current = sceneRef.current;
      let count = current.volumes.length + 1;
      while (current.volumes.some(volume => volume.id === `wall-${count}`)) count += 1;
      const id = `wall-${count}`;
      const height = 2.4;
      const wall: VolumeScene["volumes"][number] = {
        id,
        name: "Wall",
        kind: "wall",
        shape: "wall",
        pos: [(ax + bx) / 2, 0, (az + bz) / 2],
        size: [Math.round(length * 100) / 100, height, 0.2],
        rotY: Math.atan2(dz, dx),
      };
      commitRef.current({ ...current, volumes: [...current.volumes, wall] }, id);
    };
    stage.onRotate = (id, degrees) => {
      if (camerasRef.current.some(camera => camera.id === id)) {
        camerasSink.current(setCameraYaw(camerasRef.current, id, degrees));
        return;
      }
      commitRef.current(setFacing(sceneRef.current, id, degrees, stage.turnSnap), id);
    };
    stage.setScene(scene.volumes, scene.night, true);
    stage.setLight(scene.light ?? (scene.night ? { preset: "night", azimuth: 210, altitude: 28 } : { preset: "day", azimuth: 140, altitude: 55 }));
    structureRef.current = structureOf(scene);
    return () => {
      stage.dispose();
      stageRef.current = null;
    };
    // The stage is created once. Later scene edits go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (skip.current) {
      skip.current = false;
      return;
    }
    const structure = structureOf(scene);
    if (structureRef.current !== structure) {
      structureRef.current = structure;
      stage.setScene(scene.volumes, scene.night, false);
      stage.setCameras(camerasRef.current);
      stage.select(camIdRef.current ?? selectedRef.current);
    } else stage.sync(scene.volumes);
    stage.setLight(scene.light ?? (scene.night ? { preset: "night", azimuth: 210, altitude: 28 } : { preset: "day", azimuth: 140, altitude: 55 }));
  }, [scene]);

  useEffect(() => {
    stageRef.current?.select(camId ?? selected);
  }, [selected, camId]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.setCameras(cameraList);
    const active = cameraList.find(camera => camera.id === camId) ?? null;
    if (looking && active) stage.lookThrough(active, verticalFov(fovFor(active.focalMm, active.sensor, active.aspect), active.aspect));
  }, [cameraList, camId, looking]);

  useEffect(() => {
    if (looking) return;
    stageRef.current?.lookThrough(null, 42);
  }, [looking]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undoRef.current();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redoRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      writeBlockout(window.localStorage, { version: 1, scene, cameras: cameraList, shots: shotList, savedAt: new Date().toISOString() });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [scene, cameraList, shotList]);

  useLayoutEffect(() => {
    const fold = foldRef.current;
    const scroller = fold?.closest(".u-rv-body");
    if (!fold || !(scroller instanceof HTMLElement)) return;
    const wide = window.matchMedia("(min-width: 1100px)").matches;
    if (wide || lines.length > 1 || adding) {
      fold.style.height = "0px";
      // An empty row between the list and the chat is the dark band. Drop it while Ajouter is open.
      fold.style.display = !wide && adding ? "none" : "";
      const chat = document.querySelector(".u-vol-chat");
      if (chat) clearChatShift(chat);
      return;
    }
    // A selected card keeps its own height. Filling the fold here is the black stripe under the last action.
    if (selected) {
      fold.style.height = "0px";
      fold.style.display = "none";
      settleChat();
      return;
    }
    fold.style.display = "";
    const scrollerBox = scroller.getBoundingClientRect();
    const foldBox = fold.getBoundingClientRect();
    const top = scroller.scrollTop + (foldBox.top - scrollerBox.top);
    const extra = Math.max(0, scroller.clientHeight - top);
    fold.style.height = `${extra}px`;
  }, [lines.length, scene, adding, selected]);

  useLayoutEffect(() => {
    const localeChanged = localeSeen.current !== locale;
    localeSeen.current = locale;
    const log = logRef.current;
    const you = log?.querySelector("[data-volume-bubble='you-last']");
    const uttu = log?.querySelector("[data-volume-bubble='last']");
    const wide = window.matchMedia("(min-width: 1100px)").matches;
    if (log && uttu instanceof HTMLElement) {
      const anchor = you instanceof HTMLElement && you.offsetTop <= uttu.offsetTop ? you : uttu;
      const pair = uttu.offsetTop + uttu.offsetHeight - anchor.offsetTop;
      if (wide) {
        log.style.setProperty("--u-vol-pair", `${Math.ceil(pair + 2)}px`);
        const next = anchor.getBoundingClientRect().top - log.getBoundingClientRect().top;
        if (Math.abs(next) > 1) log.scrollTop += next;
      } else {
        log.style.removeProperty("--u-vol-pair");
      }
    }
    const list = listRef.current;
    const side = list?.parentElement;
    if (wide && list && side && chatRef.current) {
      const chat = chatRef.current;
      chat.style.removeProperty("min-height");
      const sideGap = parseFloat(getComputedStyle(side).rowGap || getComputedStyle(side).gap) || 0;
      const dock = side.querySelector(".u-vol-dock");
      const dockHeight = dock instanceof HTMLElement ? dock.getBoundingClientRect().height : 0;
      // The chat keeps its chips and the estimate. The dock keeps its own rows. The list gets what is left.
      const room = side.clientHeight - chat.getBoundingClientRect().height - dockHeight - sideGap * 2;
      placeLabel(list);
      const minList = 132;
      list.style.maxHeight = `${Math.max(minList, Math.floor(room))}px`;
      list.style.overflow = "hidden";
      list.scrollTop = 0;
      const pieces = piecesRef.current;
      if (pieces) {
        fitPiecesInCard(list, pieces);
        const acts = list.querySelector(".u-vol-acts");
        if (acts instanceof HTMLElement) {
          const past = acts.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
          const field = chat.querySelector("[data-volume-input]");
          const footTop = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
          const spare = field instanceof HTMLElement ? footTop - field.getBoundingClientRect().bottom : 0;
          const open = list.querySelector("[data-volume-add]")?.getAttribute("aria-expanded") === "true";
          const grow = open ? past + 2 : Math.min(past + 2, Math.max(0, spare - 1));
          if (past > 0.5 && grow > 0.5) list.style.maxHeight = `${Math.ceil(list.getBoundingClientRect().height + grow)}px`;
        }
        const picked = pieces.querySelector<HTMLElement>("[aria-pressed='true']");
        if (picked) {
          const host = pieces.getBoundingClientRect();
          const box = picked.getBoundingClientRect();
          if (box.top < host.top - 1) pieces.scrollTop += box.top - host.top;
          else if (box.bottom > host.bottom + 1) pieces.scrollTop += box.bottom - host.bottom;
        }
      }
    } else if (list) {
      chatRef.current?.style.removeProperty("min-height");
      const body = list.closest(".u-rv-body");
      const holdExchange = exchangeOnScreen() || (localeChanged && exchangeNear());
      if (body instanceof HTMLElement && holdExchange) {
        placeLabel(list);
        if (piecesRef.current) refitActsInCard(list, piecesRef.current, body);
      } else fitNarrowList(list, piecesRef.current, body instanceof HTMLElement ? body : null);
    }
    const scroller = (listRef.current ?? chatRef.current)?.closest(".u-rv-body");
    const foot = document.querySelector(".u-rv-foot");
    const field = chatRef.current?.querySelector("[data-volume-input]");
    const listChanged = listWatch.current.ready && (listWatch.current.adding !== adding || listWatch.current.selected !== selected);
    listWatch.current = { adding, selected, ready: true };
    if (!wide && scroller instanceof HTMLElement && foot) {
      const scrollerTop = () => scroller.getBoundingClientRect().top;
      const limit = () => foot.getBoundingClientRect().top - 8;
      const footTop = () => foot.getBoundingClientRect().top;
      if ((stick || (localeChanged && exchangeNear())) && uttu instanceof HTMLElement && field instanceof HTMLElement && chatRef.current) {
        const send = chatRef.current.querySelector("[data-volume-send]");
        const boxes = [field, uttu, ...(you instanceof HTMLElement ? [you] : []), ...(send instanceof HTMLElement ? [send] : []), ...chatRef.current.querySelectorAll("[data-volume-suggest], [data-volume-estimate]")];
        const lowest = Math.max(...boxes.map(node => node.getBoundingClientRect().bottom));
        if (lowest > limit()) scroller.scrollTop += lowest - limit() + 1;
        const highest = Math.min(...boxes.map(node => node.getBoundingClientRect().top));
        const over = scrollerTop() - highest;
        const spare = limit() - Math.max(...boxes.map(node => node.getBoundingClientRect().bottom));
        if (over > 1 && spare > 1) scroller.scrollTop -= Math.min(over, spare);
      } else if (adding && !selected && listRef.current && foldRef.current && !listRef.current.dataset.volumeCapped) {
        const fold = foldRef.current;
        const listCard = listRef.current;
        fold.style.height = "0px";
        fold.style.display = "none";
        const headBottom = () => document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? scrollerTop();
        const title = document.querySelector(".u-vol-head");
        listCard.style.paddingTop = "";
        listCard.style.paddingBottom = "";
        if (title instanceof HTMLElement) {
          const header = headBottom();
          const footer = footTop();
          const titleBox = title.getBoundingClientRect();
          const listBox = listCard.getBoundingClientRect();
          const fits = listBox.bottom - titleBox.top <= footer - header + 24;
          if (fits) {
            const overflow = listBox.bottom - (footer - 1);
            if (overflow > 0.5) {
              const padTop = parseFloat(getComputedStyle(listCard).paddingTop) || 0;
              const padBottom = parseFloat(getComputedStyle(listCard).paddingBottom) || 0;
              let cut = overflow + 1;
              const minPad = 4;
              const fromBottom = Math.min(Math.max(0, padBottom - minPad), cut);
              cut -= fromBottom;
              const fromTop = Math.min(Math.max(0, padTop - minPad), cut);
              if (fromTop + fromBottom > 0) {
                listCard.style.paddingTop = `${padTop - fromTop}px`;
                listCard.style.paddingBottom = `${padBottom - fromBottom}px`;
              }
            }
            const under = headBottom() - title.getBoundingClientRect().top;
            if (under > 0.5) scroller.scrollTop -= under;
            const listNow = listCard.getBoundingClientRect();
            const footerNow = footTop();
            if (listNow.bottom > footerNow - 1) {
              const spare = title.getBoundingClientRect().top - headBottom();
              const want = listNow.bottom - (footerNow - 1);
              if (spare > 1) scroller.scrollTop += Math.min(want, spare - 1);
            }
            const chat = chatRef.current;
            if (chat) {
              let past = 0;
              const footerEdge = footTop();
              for (const node of chat.querySelectorAll("#u-vol-chat, [data-volume-bubble], [data-volume-suggest], [data-volume-estimate], [data-volume-input]")) {
                const box = node.getBoundingClientRect();
                if (box.height < 2 || box.top >= footerEdge - 1 || box.bottom <= footerEdge + 1) continue;
                past = Math.max(past, box.bottom - footerEdge + 1);
              }
              const spare = title.getBoundingClientRect().top - headBottom();
              const shift = Math.min(past, Math.max(0, spare));
              if (shift > 0.5) scroller.scrollTop += shift;
            }
          }
        }
      } else if (listChanged && adding && listRef.current && chatRef.current && foldRef.current) {
        const fold = foldRef.current;
        const listCard = listRef.current;
        const chat = chatRef.current;
        fold.style.height = "0px";
        fold.style.display = "none";
        const headBottom = () => document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? scrollerTop();
        const pinList = () => {
          const top = headBottom();
          const edge = footTop();
          const box = listCard.getBoundingClientRect();
          if (box.height > edge - top + 1) return;
          if (box.bottom > edge - 2) scroller.scrollTop += box.bottom - (edge - 2);
          const next = listCard.getBoundingClientRect();
          if (next.top < top - 1) scroller.scrollTop -= top - next.top;
        };
        pinList();
        const clearStraddle = (node: Element | null) => {
          if (!node) return;
          const top = headBottom();
          const edge = footTop();
          const box = node.getBoundingClientRect();
          if (box.height < 2 || box.top >= top - 1 || box.bottom <= top + 1) return;
          const listBox = listCard.getBoundingClientRect();
          const out = box.bottom - top + 1;
          if (listBox.top - out >= top - 1 && listBox.bottom - out <= edge + 1) {
            scroller.scrollTop += out;
            return;
          }
          const back = top - box.top + 1;
          if (listBox.bottom + back <= edge + 1 && listBox.top + back >= top - 1) scroller.scrollTop -= back;
        };
        const marks = () => [...chat.querySelectorAll("[data-volume-bubble], [data-volume-suggest], [data-volume-estimate], [data-volume-input]")];
        for (let pass = 0; pass < 8; pass += 1) {
          const node = marks().find(item => {
            const box = item.getBoundingClientRect();
            if (box.height < 2 || box.width < 2) return false;
            const top = headBottom();
            const edge = footTop();
            return (box.top < edge - 1 && box.bottom > edge + 1) || (box.top < top - 1 && box.bottom > top + 1);
          });
          if (!node) break;
          const box = node.getBoundingClientRect();
          const top = headBottom();
          const edge = footTop();
          const cutsFoot = box.top < edge - 1 && box.bottom > edge + 1;
          if (!cutsFoot) {
            scroller.scrollTop -= top - box.top + 2;
            continue;
          }
          const up = box.bottom - edge + 2;
          const down = edge - box.top + 2;
          const listBox = listCard.getBoundingClientRect();
          const upKeepsList = listBox.top - up >= top - 1 && listBox.bottom - up <= edge + 1;
          const downKeepsList = listBox.bottom + down <= edge + 1 && listBox.top + down >= top - 1;
          if (upKeepsList && (!downKeepsList || up <= down)) scroller.scrollTop += up;
          else if (downKeepsList) scroller.scrollTop -= down;
          else break;
        }
        clearStraddle(document.querySelector(".u-vol-head"));
        clearStraddle(document.querySelector(".u-vol-stage"));
      }
      if (listRef.current?.dataset.volumeCapped) {
        if ((exchangeOnScreen() || exchangeNear()) && piecesRef.current) refitActsInCard(listRef.current, piecesRef.current, scroller);
        else pinCappedList(listRef.current, scroller);
      }
      // The scroll above keeps the list in the frame. A short open list can still leave one chat row across
      // the footer, and the page is already at the top, so that row moves fully below the footer on its own.
      // A selected piece used to scroll the stage above the header, so a drag from the selection mark missed the canvas.
      // Bring the stage back under the header and keep the piece card, from Add through its actions, inside the same band.
      if (selected && !adding) seatSelection(scroller);
      else clearCompact(scroller);
      const card = listRef.current;
      const bar = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
      const edge = foot.getBoundingClientRect().top;
      const fieldBox = chatRef.current?.querySelector("[data-volume-input]")?.getBoundingClientRect();
      if (card) {
        const over = bar + 1 - card.getBoundingClientRect().top;
        const spare = edge - (fieldBox?.bottom ?? card.getBoundingClientRect().bottom);
        // Pulling the list down after a send pushes the reply back through the footer. Leave the field a few pixels clear.
        if (over > 1 && spare > 8) {
          scroller.scrollTop = Math.max(0, scroller.scrollTop - Math.min(over, spare - 8));
          const still = bar + 1 - card.getBoundingClientRect().top;
          const room = edge - (chatRef.current?.querySelector("[data-volume-input]")?.getBoundingClientRect().bottom ?? card.getBoundingClientRect().bottom);
          if (still > 1 && room > 1) card.style.marginTop = `${Math.min(Math.ceil(still), Math.floor(room - 1))}px`;
          else card.style.marginTop = "";
        } else card.style.marginTop = "";
      }
      if (listRef.current && !listRef.current.dataset.volumeCapped) settleChat();
      if (stick && field instanceof HTMLElement) {
        const edgeNow = foot.getBoundingClientRect().top;
        const box = field.getBoundingClientRect();
        if (box.height > 8 && box.bottom > edgeNow - 8) scroller.scrollTop += box.bottom - (edgeNow - 8);
      }
    }
    if (stick) setStick(false);
    const nextWindow = readPieceWindow(piecesRef.current);
    setPieceWindow(prev => {
      if (!nextWindow && !prev) return prev;
      if (nextWindow && prev && nextWindow.shown === prev.shown && nextWindow.total === prev.total) return prev;
      return nextWindow;
    });
  }, [stick, lines, locale, adding, selected, placed.length]);

  // Undo, redo and a tab change do not always resize the list, so the chat is settled on its own.
  useLayoutEffect(() => {
    if (window.matchMedia("(min-width: 1100px)").matches) {
      settleChat();
      return;
    }
    const scroller = document.querySelector(".u-rv-body");
    const add = document.querySelector("[data-volume-add]");
    const head = document.querySelector(".u-rv-top");
    if (scroller instanceof HTMLElement && add instanceof HTMLElement && head instanceof HTMLElement) {
      const top = head.getBoundingClientRect().bottom;
      const box = add.getBoundingClientRect();
      const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
      const overlap = top - box.top;
      if (overlap > 0.5 && overlap < 24 && box.bottom + overlap <= foot + 1) scroller.scrollTop -= overlap + 1;
    }
    settleChat();
  }, [scene, pane, selected, lines, adding]);

  useLayoutEffect(() => {
    const scroller = document.querySelector(".u-rv-body");
    const head = document.querySelector(".u-rv-top");
    const foot = document.querySelector(".u-rv-foot");
    if (!(scroller instanceof HTMLElement) || !(head instanceof HTMLElement) || !(foot instanceof HTMLElement)) return;
    const rows = scroller.querySelectorAll(".u-vol-acts, .u-vol-camrow, .u-vol-bubble, [data-volume-add-camera], [data-volume-add-shot], [data-volume-export], .u-vol-chat .u-rv-label");
    for (let pass = 0; pass < 6; pass += 1) {
      const top = head.getBoundingClientRect().bottom;
      const edge = foot.getBoundingClientRect().top;
      const cut = [...rows].find(node => {
        const box = node.getBoundingClientRect();
        if (box.height < 8 || box.width < 8) return false;
        return (box.top < edge - 1 && box.bottom > edge + 1) || (box.top < top - 1 && box.bottom > top + 1);
      });
      if (!cut) return;
      const box = cut.getBoundingClientRect();
      const topNow = head.getBoundingClientRect().bottom;
      const edgeNow = foot.getBoundingClientRect().top;
      if (box.top < topNow - 1 && box.bottom > topNow + 1) scroller.scrollTop -= topNow + 4 - box.top;
      else scroller.scrollTop += box.bottom - edgeNow + 4;
    }
  }, [scene, pane, selected, lines, adding, view]);

  useLayoutEffect(() => {
    const list = listRef.current;
    const pieces = piecesRef.current;
    if (!list || !pieces || window.matchMedia("(min-width: 1100px)").matches) return;
    const scroller = list.closest(".u-rv-body");
    if (scroller instanceof HTMLElement && (exchangeOnScreen() || exchangeNear())) {
      refitActsInCard(list, pieces, scroller);
      const nextWindow = readPieceWindow(pieces);
      setPieceWindow(prev => {
        if (!nextWindow && !prev) return prev;
        if (nextWindow && prev && nextWindow.shown === prev.shown && nextWindow.total === prev.total) return prev;
        return nextWindow;
      });
      return;
    }
    if (!list.dataset.volumeCapped) return;
    const frame = listFrame();
    const box = list.getBoundingClientRect();
    const acts = list.querySelector(".u-vol-acts")?.getBoundingClientRect();
    const spills = box.bottom > frame.bottom + 1 || box.height > frame.height + 1.5 || (acts != null && (acts.bottom > frame.bottom + 1 || acts.bottom > box.bottom + 1));
    if (!spills) return;
    fitNarrowList(list, pieces, scroller instanceof HTMLElement ? scroller : null);
    if (scroller instanceof HTMLElement) pinCappedList(list, scroller);
    settleChat();
    const nextWindow = readPieceWindow(pieces);
    setPieceWindow(prev => {
      if (!nextWindow && !prev) return prev;
      if (nextWindow && prev && nextWindow.shown === prev.shown && nextWindow.total === prev.total) return prev;
      return nextWindow;
    });
  }, [pieceWindow]);

  // A short open list fits under the header. A chat row cut by the footer must not scroll that title away.
  useLayoutEffect(() => {
    const stage = document.querySelector(".u-vol-stage");
    const resetStage = () => {
      if (!(stage instanceof HTMLElement)) return;
      stage.style.height = "";
      stage.style.minHeight = "";
    };
    // A selected narrow stage keeps the height seatSelection just chose. Resetting it here pushes the card past the footer.
    if (selected && !adding && !window.matchMedia("(min-width: 1100px)").matches) return;
    // Choosing a piece while Add is open scrolls that row into view and can leave the card a few pixels past the footer.
    // Move it back only while its top stays under the header. Shortening the stage here hides the action row.
    if (selected && adding && !window.matchMedia("(min-width: 1100px)").matches) {
      resetStage();
      const card = listRef.current;
      const scroller = card?.closest(".u-rv-body");
      const head = document.querySelector(".u-rv-top");
      const foot = document.querySelector(".u-rv-foot");
      if (card instanceof HTMLElement && scroller instanceof HTMLElement && head instanceof HTMLElement && foot instanceof HTMLElement) {
        const overflow = card.getBoundingClientRect().bottom - (foot.getBoundingClientRect().top - 1);
        const room = card.getBoundingClientRect().top - (head.getBoundingClientRect().bottom + 1);
        if (overflow > 0.5 && room > 1) scroller.scrollTop += Math.min(overflow, room);
      }
      return;
    }
    if (!adding || selected || window.matchMedia("(min-width: 1100px)").matches) {
      resetStage();
      return;
    }
    const list = listRef.current;
    if (!list || list.dataset.volumeCapped || list.querySelector("[aria-pressed='true']")) {
      resetStage();
      return;
    }
    const scroller = list.closest(".u-rv-body");
    const head = document.querySelector(".u-rv-top");
    const foot = document.querySelector(".u-rv-foot");
    const title = document.querySelector(".u-vol-head");
    if (!(scroller instanceof HTMLElement) || !(head instanceof HTMLElement) || !(foot instanceof HTMLElement) || !(title instanceof HTMLElement)) return;
    resetStage();
    const header = head.getBoundingClientRect().bottom;
    const footer = foot.getBoundingClientRect().top;
    const measure = () => {
      const titleBox = title.getBoundingClientRect();
      const stageBox = stage instanceof HTMLElement ? stage.getBoundingClientRect() : undefined;
      const listBox = list.getBoundingClientRect();
      const need = titleBox.height + (stageBox?.height ?? 0) + listBox.height + 28;
      const under = header - titleBox.top;
      const spare = footer - listBox.bottom;
      return { need, under, spare, stageHeight: stageBox?.height ?? 0 };
    };
    let box = measure();
    if (box.need > footer - header + 8) {
      const listTop = () => list.getBoundingClientRect().top;
      if (stage instanceof HTMLElement && box.spare < -1) {
        const next = Math.max(48, Math.floor(box.stageHeight + box.spare - 1));
        stage.style.height = `${next}px`;
        stage.style.minHeight = `${next}px`;
        box = measure();
      }
      const above = header + 1 - listTop();
      if (above > 1 && box.spare > above) scroller.scrollTop -= above;
      return;
    }
    // The title can already sit clear of the header while the list still crosses the footer. The stage is
    // between them, so shortening it lifts only the list.
    if (stage instanceof HTMLElement && box.spare < -1) {
      const next = Math.max(48, Math.floor(box.stageHeight + box.spare - 1));
      stage.style.height = `${next}px`;
      stage.style.minHeight = `${next}px`;
      box = measure();
    }
    if (box.under <= 0.5 || box.under > box.spare + 1) return;
    scroller.scrollTop -= box.under;
  }, [adding, selected, placed.length, locale, lines]);

  useEffect(() => {
    if (adding || !selected || window.matchMedia("(min-width: 1100px)").matches) return;
    const scroller = document.querySelector(".u-rv-body");
    if (!(scroller instanceof HTMLElement)) return;
    const fix = () => {
      const list = scroller.querySelector(".u-vol-panel:not(.u-vol-chat)");
      const dock = scroller.querySelector(".u-vol-dock");
      const edge = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
      if (!(list instanceof HTMLElement) || !(dock instanceof HTMLElement) || edge < 40) return;
      const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
      const field = document.querySelector("[data-volume-input]")?.getBoundingClientRect();
      const fieldInBand = !!field && field.height > 8 && field.top >= head - 1 && field.bottom <= edge + 1;
      const listOver = head + 1 - list.getBoundingClientRect().top;
      const listSpare = edge - list.getBoundingClientRect().bottom;
      if (!fieldInBand && listOver > 1 && listSpare > 1) {
        scroller.scrollTop -= Math.min(listOver, listSpare - 1);
        const edgeNow = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
        for (const node of scroller.querySelectorAll<HTMLElement>(".u-vol-chat > .u-rv-label, .u-vol-chat [data-volume-bubble], .u-vol-chat .u-vol-chips, .u-vol-chat [data-volume-estimate], .u-vol-chat .u-vol-compose")) {
          const box = node.getBoundingClientRect();
          if (box.height < 8 || box.top >= edgeNow - 1 || box.bottom <= edgeNow + 1) continue;
          node.style.marginTop = `${Math.ceil(edgeNow - box.top + 1)}px`;
        }
      }
      const lowest = [...list.querySelectorAll("[data-volume-act], [data-volume-piece]")].reduce((end, node) => Math.max(end, node.getBoundingClientRect().bottom), list.getBoundingClientRect().bottom);
      const over = lowest - edge;
      if (over <= 1) return;
      const dockBox = dock.getBoundingClientRect();
      const dockNext = Math.max(44 * 2, Math.floor(dockBox.height - over - 1));
      dock.style.maxHeight = `${dockNext}px`;
      dock.style.minHeight = "0";
      dock.style.overflowY = "auto";
      const bottomOver = list.getBoundingClientRect().bottom - edge;
      const topRoom = list.getBoundingClientRect().top - (head + 1);
      if (bottomOver > 1 && topRoom > 1) scroller.scrollTop += Math.min(bottomOver + 1, topRoom);
    };
    scroller.addEventListener("scroll", fix);
    return () => scroller.removeEventListener("scroll", fix);
  }, [adding, selected]);

  useEffect(() => {
    if (!adding) return;
    const scroller = document.querySelector(".u-rv-body");
    if (!(scroller instanceof HTMLElement)) return;
    const fix = () => {
      if (window.matchMedia("(min-width: 1100px)").matches) return;
      const card = listRef.current;
      const bar = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
      if (!(card instanceof HTMLElement)) return;
      const edge = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
      const field = document.querySelector("[data-volume-input]")?.getBoundingClientRect();
      const fieldInBand = !!field && field.height > 8 && field.top >= bar - 1 && field.bottom <= edge + 1;
      const over = bar + 1 - card.getBoundingClientRect().top;
      const spare = edge - card.getBoundingClientRect().bottom;
      // A send that has the reply in the band stays put. A click that slid the list under the header comes back
      // while the card still has room above the footer.
      if (!fieldInBand && over > 1 && over < 96 && spare > 1) scroller.scrollTop = Math.max(0, scroller.scrollTop - Math.min(over, spare - 1));
    };
    scroller.addEventListener("scroll", fix);
    return () => scroller.removeEventListener("scroll", fix);
  }, [adding]);

  useLayoutEffect(() => {
    if (window.matchMedia("(min-width: 1100px)").matches) return;
    const card = listRef.current;
    const scroller = card?.closest(".u-rv-body");
    const bar = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
    if (card instanceof HTMLElement && scroller instanceof HTMLElement) {
      card.style.marginTop = "";
      const edge = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
      const field = document.querySelector("[data-volume-input]")?.getBoundingClientRect();
      const over = bar + 1 - card.getBoundingClientRect().top;
      const spare = edge - (field?.bottom ?? card.getBoundingClientRect().bottom);
      if (over > 1 && spare > 8) {
        scroller.scrollTop = Math.max(0, scroller.scrollTop - Math.min(over, spare - 8));
        const still = bar + 1 - card.getBoundingClientRect().top;
        const room = edge - (document.querySelector("[data-volume-input]")?.getBoundingClientRect().bottom ?? card.getBoundingClientRect().bottom);
        if (still > 1 && room > 1) card.style.marginTop = `${Math.min(Math.ceil(still), Math.floor(room - 1))}px`;
      }
      // A click can leave the closed card a few pixels past the footer while its title is still under the header.
      if (selected && !adding) {
        const edgeNow = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
        const headNow = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
        const box = card.getBoundingClientRect();
        const bottomOver = box.bottom - (edgeNow - 1);
        const topRoom = box.top - (headNow + 1);
        if (bottomOver > 0.5 && topRoom > 1) scroller.scrollTop += Math.min(bottomOver, topRoom);
        const stage = scroller.querySelector(".u-vol-stage");
        if (stage instanceof HTMLElement) {
          const stageBox = stage.getBoundingClientRect();
          const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? headNow;
          const footEdge = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? edgeNow;
          if (stageBox.height > 2 && stageBox.top < head - 1 && stageBox.bottom > head + 1) {
            const listBox = card.getBoundingClientRect();
            const down = head + 1 - stageBox.top;
            const roomBelow = footEdge - 1 - listBox.bottom;
            if (roomBelow >= down) scroller.scrollTop -= down;
            else {
              const up = stageBox.bottom - (head - 1);
              const listRoom = listBox.top - (head + 1);
              if (listRoom >= up) scroller.scrollTop += up;
            }
          }
        }
      }
    }
    settleChat();
  }, [adding, selected, placed.length, locale, lines, pieceWindow]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.gridSnap = gridOn;
    stage.turnSnap = turnOn;
  }, [gridOn, turnOn]);

  useEffect(() => {
    if (!lightsOpen) return;
    const close = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".u-vol-lightpop, [data-volume-lights]")) return;
      setLightsOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [lightsOpen]);

  useEffect(() => {
    const pieces = piecesRef.current;
    if (!pieces) return;
    const onScroll = () => {
      const nextWindow = readPieceWindow(pieces);
      setPieceWindow(prev => {
        if (!nextWindow && !prev) return prev;
        if (nextWindow && prev && nextWindow.shown === prev.shown && nextWindow.total === prev.total) return prev;
        return nextWindow;
      });
    };
    pieces.addEventListener("scroll", onScroll, { passive: true });
    return () => pieces.removeEventListener("scroll", onScroll);
  }, [placed.length, adding, selected, lines.length]);

  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector(".u-vol-panel-top");
    if (!list || !(row instanceof HTMLElement)) return;
    const observer = new ResizeObserver(() => {
      const before = row.dataset.volumeLabelWrap;
      placeLabel(list);
      if (before === row.dataset.volumeLabelWrap || window.matchMedia("(min-width: 1100px)").matches) return;
      const scroller = list.closest(".u-rv-body");
      if (scroller instanceof HTMLElement && exchangeOnScreen()) return;
      const pieces = list.querySelector(".u-vol-pieces");
      fitNarrowList(list, pieces instanceof HTMLElement ? pieces : null, scroller instanceof HTMLElement ? scroller : null);
    });
    observer.observe(row);
    const scroller = list.closest(".u-rv-body");
    if (scroller instanceof HTMLElement) observer.observe(scroller);
    placeLabel(list);
    return () => observer.disconnect();
  }, [locale]);

  function snapNow(sceneNow = sceneRef.current, camerasNow = camerasRef.current, shotsNow = shotsRef.current): Snap {
    return { scene: sceneNow, cameras: camerasNow, shots: shotsNow };
  }

  function remember(history: History<Snap>) {
    historyRef.current = history;
    setSteps({ undo: history.past.length > 0, redo: history.future.length > 0 });
  }

  function applyHistory(history: History<Snap>) {
    remember(history);
    const present = history.present;
    camerasRef.current = present.cameras;
    shotsRef.current = present.shots;
    setOwnedCameras(present.cameras);
    setOwnedShots(present.shots);
    onCameras?.(present.cameras);
    onShots?.(present.shots);
    setSelected(current => current && present.scene.volumes.some(volume => volume.id === current) ? current : null);
    onScene(present.scene);
  }

  function record(next: Snap, coalesce = false) {
    const history = historyRef.current ?? historyOf(snapNow());
    remember(coalesce ? historyCoalesce(history, next) : historyPush(history, next));
  }

  function commit(next: VolumeScene, keep: string | null, coalesce = false) {
    const accepted = acceptScene(JSON.stringify(next));
    if (!accepted.ok) return;
    record(snapNow(accepted.scene), coalesce);
    setSelected(keep);
    onScene(accepted.scene);
  }
  commitRef.current = commit;

  function undo() {
    const history = historyRef.current;
    if (!history) return;
    const next = historyUndo(history);
    if (next) applyHistory(next);
  }
  function redo() {
    const history = historyRef.current;
    if (!history) return;
    const next = historyRedo(history);
    if (next) applyHistory(next);
  }
  undoRef.current = undo;
  redoRef.current = redo;

  if (!historyRef.current) historyRef.current = historyOf(snapNow());

  function addOpening(kind: "door" | "window") {
    const piece = scene.volumes.find(volume => volume.id === selected);
    if (!piece || piece.kind !== "wall") return;
    const length = piece.size[0];
    const opening = kind === "door"
      ? { kind, at: Math.max(0.15, length * 0.28), width: Math.min(0.9, Math.max(0.6, length * 0.35)), height: Math.min(2.1, piece.size[1] - 0.15), sill: 0 }
      : { kind, at: Math.max(0.15, length * 0.55), width: Math.min(1.2, Math.max(0.6, length * 0.3)), height: Math.min(1.1, piece.size[1] * 0.45), sill: Math.min(0.9, piece.size[1] * 0.35) };
    const openings = [...(piece.openings ?? []).filter(item => item.kind !== kind), opening];
    commit({ ...scene, volumes: scene.volumes.map(volume => volume.id === piece.id ? { ...volume, openings } : volume) }, piece.id);
  }

  function chooseLight(preset: "day" | "dusk" | "night") {
    const base = { day: { azimuth: 140, altitude: 55 }, dusk: { azimuth: 255, altitude: 12 }, night: { azimuth: 210, altitude: 28 } }[preset];
    commit({ ...scene, night: preset === "night", light: { preset, ...base } }, selected);
  }

  function setSun(azimuth: number, altitude: number) {
    if (!Number.isFinite(azimuth) || !Number.isFinite(altitude)) return;
    const preset = scene.light?.preset ?? (scene.night ? "night" : "day");
    commit({ ...scene, night: preset === "night", light: { preset, azimuth, altitude } }, selected);
  }

  function applyLocal(next: VolumeScene, keep: string | null) {
    commit(next, keep);
  }

  function turn(delta: number) {
    if (!selected) return;
    const piece = scene.volumes.find(volume => volume.id === selected);
    if (!piece) return;
    commit(setFacing(scene, selected, degreesOf(piece.rotY) + delta, turnOn), selected);
  }

  function duplicate() {
    if (!selected) return;
    const next = duplicateVolume(scene, selected, gridOn);
    const added = next.volumes.find(volume => !scene.volumes.some(item => item.id === volume.id));
    if (added) commit(next, added.id);
  }

  function thumbsFor(cameras: CinemaCamera[], shots: CinemaShot[]): CinemaShot[] {
    return shots.map(shot => {
      const camera = cameras.find(item => item.id === shot.cameraId);
      if (!camera) return shot;
      try {
        const thumb = stageRef.current?.thumbnail(camera) ?? shot.thumb;
        return thumb === shot.thumb ? shot : { ...shot, thumb };
      } catch {
        return shot;
      }
    });
  }

  function updateCameras(next: CinemaCamera[], coalesce = false) {
    const shots = thumbsFor(next, shotsRef.current);
    record(snapNow(sceneRef.current, next, shots), coalesce);
    camerasRef.current = next;
    shotsRef.current = shots;
    setOwnedCameras(next);
    setOwnedShots(shots);
    onCameras?.(next);
    onShots?.(shots);
  }
  camerasSink.current = updateCameras;

  function updateShots(next: CinemaShot[]) {
    record(snapNow(sceneRef.current, camerasRef.current, next));
    shotsRef.current = next;
    setOwnedShots(next);
    onShots?.(next);
  }

  function saveFile(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function addCinemaShot() {
    const next = addCamera(cameraList, scene.volumes);
    const added = next[next.length - 1];
    if (!added) return;
    let thumb = "";
    try { thumb = stageRef.current?.thumbnail(added) ?? ""; } catch { thumb = ""; }
    const shots = [...shotsRef.current, { id: `shot-${added.id}`, cameraId: added.id, name: added.name, thumb }];
    record(snapNow(sceneRef.current, next, shots));
    camerasRef.current = next;
    shotsRef.current = shots;
    setOwnedCameras(next);
    setOwnedShots(shots);
    onCameras?.(next);
    onShots?.(shots);
    chooseCamera(added.id);
  }

  function shotLine(shot: CinemaShot, index: number): string {
    const camera = cameraList.find(item => item.id === shot.cameraId);
    return t("rep3d.invent.shotLine", { n: index + 1, focal: camera?.focalMm ?? 35, aspect: camera?.aspect ?? "16:9", height: formatMetres(camera?.pos[1] ?? 1.6, locale) });
  }

  function exportBoard() {
    try {
      const images = Array.from(document.querySelectorAll<HTMLImageElement>("[data-volume-pane='shots'] img"));
      const rows = shotList.map((shot, index) => ({ line: shotLine(shot, index), image: images[index] ?? null }));
      const plan = shotList.map((shot, index) => {
        const camera = cameraList.find(item => item.id === shot.cameraId);
        return {
          x: camera?.pos[0] ?? 0,
          z: camera?.pos[2] ?? 0,
          yaw: camera?.yaw ?? 0,
          n: index + 1,
          fov: camera ? fovFor(camera.focalMm, camera.sensor, camera.aspect) : 40,
        };
      });
      const pieces = scene.volumes.filter(volume => volume.kind !== "ground").map(volume => ({
        x: volume.pos[0], z: volume.pos[2], w: volume.size[0], d: volume.size[2], rot: volume.rotY ?? 0,
      }));
      saveFile(renderBoard(rows, plan, pieces), "board.png");
    } catch (error) {
      console.error(error instanceof Error ? error.message : "board");
    }
  }

  async function exportGlb() {
    const blob = await stageRef.current?.exportGlb();
    if (blob) saveFile(blob, "scene.glb");
  }

  function exportPass(camera: CinemaCamera, pass: "color" | "normal" | "mask" | "depth" | "lines") {
    const blob = stageRef.current?.exportPass(camera, pass);
    if (blob) saveFile(blob, `${pass}.png`);
  }

  function chooseCamera(id: string | null) {
    setCamId(id);
    onActiveCamera?.(id);
  }

  function choosePose(pose: Pose) {
    if (!selected) return;
    commit(withPose(scene, selected, pose), selected);
  }

  function setDim(field: "w" | "h" | "d" | "x" | "z", metres: number) {
    if (!selected) return;
    commit(setMetres(scene, selected, field, metres), selected);
  }

  function applyIdea(item: Suggestion) {
    if (item.type === "closer") {
      const piece = scene.volumes.filter(volume => volume.kind === item.kind)[item.index - 1];
      if (!piece) return;
      const next = nudgePiece(scene, piece.id, "near");
      commit(next, piece.id);
      setLines(current => [...current, { who: "you", text: ideaText(item) }, { who: "uttu", note: "change", change: { type: "move", kind: piece.kind, index: item.index, dir: "closer" } }]);
      return;
    }
    const next = addKind(scene, item.kind);
    const added = next.volumes[next.volumes.length - 1];
    if (!added) return;
    commit(next, added.id);
    setLines(current => [...current, { who: "you", text: ideaText(item) }, { who: "uttu", note: "change", change: { type: "add", kind: item.kind, index: pieceIndex(next, added) } }]);
  }

  function nudge(act: Nudge) {
    if (!selected) return;
    const next = nudgePiece(scene, selected, act);
    applyLocal(next, act === "remove" ? null : selected);
  }

  function add(kind: string) {
    const next = addKind(scene, kind);
    const added = next.volumes[next.volumes.length - 1];
    applyLocal(next, added?.id ?? null);
    setAdding(false);
  }

  async function send(text: string) {
    const line = text.trim();
    if (!line || busy) return;
    setLines(current => [...current, { who: "you", text: line }]);
    setDraft("");
    setBusy(true);
    setStick(true);
    const auth = await agentAuth();
    try {
      const response = await fetch("/api/volumes", {
        method: "POST",
        headers: { "content-type": "application/json", ...(auth ?? {}) },
        body: JSON.stringify({ text: line, scene }),
      });
      const data = await response.json().catch(() => null) as { ok?: boolean; reason?: string; scene?: VolumeScene; change?: VolumeChange } | null;
      const accepted = data?.scene ? acceptScene(JSON.stringify(data.scene)) : { ok: false as const };
      if (!data?.ok || !accepted.ok) {
        const note = data?.reason === "auth" ? "account" : data?.reason === "closed" ? "closed" : "invalidKeep";
        setLines(current => [...current, { who: "uttu", note }]);
        return;
      }
      const change = data.change ?? { type: "none" as const };
      if (change.type === "none" || change.type === "invalid") {
        setLines(current => [...current, { who: "uttu", note: "need" }]);
        return;
      }
      commitRef.current(accepted.scene, selected);
      setLines(current => [...current, { who: "uttu", note: "change", change }]);
    } catch {
      setLines(current => [...current, { who: "uttu", note: "invalidKeep" }]);
    } finally {
      setBusy(false);
      setStick(true);
    }
  }

  const lastUttu = lines.reduce((at, line, index) => line.who === "uttu" ? index : at, -1);
  const lastYou = lines.reduce((at, line, index) => line.who === "you" ? index : at, -1);

  function uttuText(line: Extract<Line, { who: "uttu" }>): string {
    switch (line.note) {
      case "hello": return t("rep3d.invent.hello");
      case "need": return t("rep3d.invent.need");
      case "account": return t("rep3d.invent.account");
      case "closed": return t("rep3d.invent.closed");
      case "invalid": return t("rep3d.invent.invalid");
      case "invalidKeep": return t("rep3d.invent.invalidKeep");
      case "change": return reply(line.change);
    }
  }

  return <section className="u-rv-screen u-vol-screen" data-rv-screen="1" data-invent="work">
    <div className="u-vol-work">
      <div className="u-vol-head">
        <h1 className="u-rv-display is-sm" ref={headingRef} tabIndex={-1}>{t("rep3d.invent.workTitle")}</h1>
        <p className="u-rv-place" data-volume-label="">{scene.label}</p>
        <div className="u-vol-free">
          <button type="button" data-volume-lights="" aria-expanded={lightsOpen} onMouseDown={event => event.preventDefault()} onClick={() => setLightsOpen(value => !value)}>{t("rep3d.invent.lights")}</button>
          <button type="button" data-volume-draw="wall" aria-pressed={drawing} onMouseDown={event => event.preventDefault()} onClick={() => { const next = !drawing; setDrawing(next); stageRef.current?.setView("top"); setView("top"); stageRef.current?.setDraw(next); }}>{t("rep3d.invent.drawWall")}</button>
          {lightsOpen && <div className="u-vol-lightpop">
            {(["day", "dusk", "night"] as const).map(preset => <button key={preset} type="button" data-volume-light={preset} aria-pressed={(scene.light?.preset ?? (scene.night ? "night" : "day")) === preset} onMouseDown={event => event.preventDefault()} onClick={() => chooseLight(preset)}>{t(`rep3d.invent.sun.${preset}`)}</button>)}
            <label className="u-vol-metre">{t("rep3d.invent.sunDir")}<input data-volume-azimuth="" inputMode="decimal" defaultValue={String(scene.light?.azimuth ?? 140)} key={`az-${scene.light?.azimuth ?? 140}`} onBlur={event => setSun(Number(event.target.value), scene.light?.altitude ?? 55)} /></label>
            <label className="u-vol-metre">{t("rep3d.invent.sunHeight")}<input data-volume-altitude="" inputMode="decimal" defaultValue={String(scene.light?.altitude ?? 55)} key={`al-${scene.light?.altitude ?? 55}`} onBlur={event => setSun(scene.light?.azimuth ?? 140, Number(event.target.value))} /></label>
          </div>}
        </div>
      </div>
      <div className="u-vol-main">
      <div className="u-vol-stage">
        <div className="u-vol-host" ref={hostRef} data-volume-stage="" role="img" aria-label={t("rep3d.invent.stage")}>
          {looking && cameraList.some(camera => camera.id === camId) && <AspectMatte ratio={ASPECT_RATIO[cameraList.find(camera => camera.id === camId)!.aspect]} thirds={thirds} />}
        </div>
        <p className="u-vol-hint" data-volume-hint="">{selected ? t("rep3d.invent.hintOn") : t("rep3d.invent.hint")}</p>
        <p className="u-vol-scale" data-volume-scale="">{t("rep3d.invent.gridScale")}</p>
        {view === "top" && selectedPiece && <p className="u-vol-planlabel" data-volume-plan="">{formatMetres(selectedPiece.size[0], locale)} × {formatMetres(selectedPiece.size[2], locale)} m</p>}
      </div>
      </div>
      <div className="u-vol-side">
      <div className="u-vol-dock">
      <div className="u-vol-history" role="group" aria-label={t("rep3d.invent.undo")}>
        <button type="button" data-volume-undo="" disabled={!steps.undo} aria-describedby={!steps.undo ? "u-vol-undo-why" : undefined} onMouseDown={event => event.preventDefault()} onClick={() => undo()}>{t("rep3d.invent.undo")}</button>
        <button type="button" data-volume-redo="" disabled={!steps.redo} aria-describedby={!steps.redo ? "u-vol-redo-why" : undefined} onMouseDown={event => event.preventDefault()} onClick={() => redo()}>{t("rep3d.invent.redo")}</button>
        {!steps.undo && <p className="sr-only" id="u-vol-undo-why">{t("rep3d.invent.undoWhy")}</p>}
        {!steps.redo && <p className="sr-only" id="u-vol-redo-why">{t("rep3d.invent.redoWhy")}</p>}
      </div>
      <div className="u-vol-tabs" role="tablist" aria-label={t("rep3d.invent.tabs")} onKeyDown={event => {
        const order = ["objects", "cameras", "shots"] as const;
        const index = order.indexOf(pane);
        const next = event.key === "ArrowRight" || event.key === "ArrowDown" ? order[(index + 1) % 3] : event.key === "ArrowLeft" || event.key === "ArrowUp" ? order[(index + 2) % 3] : null;
        if (!next) return;
        event.preventDefault();
        setPane(next);
        setLightsOpen(false);
        if (next !== "cameras") { setLooking(false); chooseCamera(null); }
        requestAnimationFrame(() => document.getElementById(`u-vol-tab-${next}`)?.focus());
      }}>
        {(["objects", "cameras", "shots"] as const).map(id => <button key={id} type="button" role="tab" id={`u-vol-tab-${id}`} aria-controls={`u-vol-panel-${id}`} data-volume-tab={id} aria-selected={pane === id} tabIndex={pane === id ? 0 : -1} onMouseDown={event => event.preventDefault()} onClick={() => { setPane(id); setLightsOpen(false); if (id !== "cameras") { setLooking(false); chooseCamera(null); } }}>{t(`rep3d.invent.tab${id === "objects" ? "Objects" : id === "cameras" ? "Cameras" : "Shots"}`)}</button>)}
      </div>
      <div className="u-vol-precise" data-volume-precise="">
          <button type="button" data-volume-frame="" onMouseDown={event => event.preventDefault()} onClick={() => stageRef.current?.frameAll()}>{t("rep3d.invent.frameAll")}</button>
          <button type="button" data-volume-view="" aria-pressed={view === "top"} onMouseDown={event => event.preventDefault()} onClick={() => { const next = view === "top" ? "persp" : "top"; setView(next); stageRef.current?.setView(next); }}>{t("rep3d.invent.topView")}</button>
          <button type="button" data-volume-zoom="in" aria-label={t("rep3d.invent.zoomIn")} onMouseDown={event => event.preventDefault()} onClick={() => stageRef.current?.zoomBy(0.8)}>+</button>
          <button type="button" data-volume-zoom="out" aria-label={t("rep3d.invent.zoomOut")} onMouseDown={event => event.preventDefault()} onClick={() => stageRef.current?.zoomBy(1.25)}>−</button>
          {selectedPiece && <>
            <button type="button" data-volume-turn="-15" onMouseDown={event => event.preventDefault()} onClick={() => turn(-15)}>{t("rep3d.invent.turnLeft")}</button>
            <button type="button" data-volume-turn="15" onMouseDown={event => event.preventDefault()} onClick={() => turn(15)}>{t("rep3d.invent.turnRight")}</button>
            <button type="button" data-volume-snap="turn" aria-pressed={turnOn} onMouseDown={event => event.preventDefault()} onClick={() => setTurnOn(value => !value)}>{t("rep3d.invent.snapTurn")}</button>
            <button type="button" data-volume-snap="grid" aria-pressed={gridOn} onMouseDown={event => event.preventDefault()} onClick={() => setGridOn(value => !value)}>{t("rep3d.invent.snapGrid")}</button>
            <button type="button" data-volume-duplicate="" onMouseDown={event => event.preventDefault()} onClick={() => duplicate()}>{t("rep3d.invent.duplicate")}</button>
            {(["w", "h", "d", "x", "z"] as const).map(field => <MetreField key={field} field={field} metres={field === "w" ? selectedPiece.size[0] : field === "h" ? selectedPiece.size[1] : field === "d" ? selectedPiece.size[2] : field === "x" ? selectedPiece.pos[0] : selectedPiece.pos[2]} locale={locale} label={t(`rep3d.invent.dim.${field}`)} onCommit={value => setDim(field, value)} />)}
            {selectedPiece.kind === "person" && POSES.map(pose => <button key={pose} type="button" data-volume-pose={pose} aria-pressed={(selectedPiece.pose ?? "stand") === pose} onMouseDown={event => event.preventDefault()} onClick={() => choosePose(pose)}>{t(`rep3d.invent.pose.${pose}`)}</button>)}
            {selectedPiece.kind === "person" && PERSON_HEIGHTS.map(height => <button key={height} type="button" data-volume-height={height} aria-pressed={Math.abs(selectedPiece.size[1] - height) < 0.02} onMouseDown={event => event.preventDefault()} onClick={() => setDim("h", height)}>{formatMetres(height, locale)}</button>)}
          </>}
        </div>
      </div>
      {pane === "cameras" && <section className="u-vol-panel u-vol-pane" id="u-vol-panel-cameras" role="tabpanel" aria-labelledby="u-vol-tab-cameras" data-volume-pane="cameras">
        <button type="button" className="u-rv-secondary" data-volume-add-camera="" onMouseDown={event => event.preventDefault()} onClick={() => addCinemaShot()}>{t("rep3d.invent.addCamera")}</button>
        {cameraList.length === 0 && <p className="u-rv-note">{t("rep3d.invent.camerasEmpty")}</p>}
        {cameraList.map(camera => <button key={camera.id} type="button" className="u-vol-piece" data-volume-camera={camera.id} data-focal={camera.focalMm} data-aspect={camera.aspect} aria-pressed={camera.id === camId} onClick={() => chooseCamera(camera.id)}>{t("rep3d.invent.cameraName", { n: camera.name })} — {camera.focalMm} mm — {camera.aspect} — h {formatMetres(camera.pos[1], locale)} m</button>)}
        {cameraList.filter(camera => camera.id === camId).map(active => <div key={active.id} className="u-vol-cam">
          <div className="u-vol-camrow" role="group" aria-label={t("rep3d.invent.focal")}>
            {PRIMES.map(mm => <button key={mm} type="button" data-volume-focal={mm} aria-pressed={active.focalMm === mm} onMouseDown={event => event.preventDefault()} onClick={() => updateCameras(setCameraFocal(cameraList, active.id, mm))}>{mm}</button>)}
          </div>
          <label>{t("rep3d.invent.focal")}<input data-volume-focal-free="" inputMode="decimal" defaultValue={String(active.focalMm)} key={`${active.id}-f-${active.focalMm}`} onBlur={event => { const value = Number(event.target.value); if (Number.isFinite(value)) updateCameras(setCameraFocal(cameraList, active.id, value)); }} /></label>
          <label>{t("rep3d.invent.sensorLabel")}<select data-volume-sensor="" value={active.sensor} onChange={event => updateCameras(setCameraSensor(cameraList, active.id, event.target.value as SensorId))}>{(["s35", "ff", "m43", "phone"] as const).map(id => <option key={id} value={id}>{t(`rep3d.invent.sensor.${id}`)}</option>)}</select></label>
          <label>{t("rep3d.invent.aspect")}<select data-volume-aspect="" value={active.aspect} onChange={event => updateCameras(setCameraAspect(cameraList, active.id, event.target.value as AspectId))}>{ASPECTS.map(id => <option key={id} value={id}>{id}</option>)}</select></label>
          <div className="u-vol-camrow">
            <button type="button" data-volume-cam-turn="-15" onMouseDown={event => event.preventDefault()} onClick={() => updateCameras(turnCamera(cameraList, active.id, -15, turnOn))}>{t("rep3d.invent.turnLeft")}</button>
            <button type="button" data-volume-cam-turn="15" onMouseDown={event => event.preventDefault()} onClick={() => updateCameras(turnCamera(cameraList, active.id, 15, turnOn))}>{t("rep3d.invent.turnRight")}</button>
            <button type="button" data-volume-look="" aria-pressed={looking} onMouseDown={event => event.preventDefault()} onClick={() => setLooking(value => !value)}>{t("rep3d.invent.look")}</button>
            <button type="button" data-volume-thirds-toggle="" aria-pressed={thirds} onMouseDown={event => event.preventDefault()} onClick={() => setThirds(value => !value)}>{t("rep3d.invent.thirds")}</button>
          </div>
          <label>{t("rep3d.invent.dim.h")}<input data-volume-cam-h="" inputMode="decimal" defaultValue={formatMetres(active.pos[1], locale)} key={`${active.id}-h-${active.pos[1]}`} onBlur={event => { const parsed = parseMetres(event.target.value); if (parsed != null) updateCameras(setCameraHeight(cameraList, active.id, parsed)); }} /></label>
          <label>{t("rep3d.invent.tilt")}<input data-volume-tilt="" inputMode="decimal" value={String(Math.round((active.pitch * 180) / Math.PI))} onChange={event => { const value = Number(event.target.value); if (Number.isFinite(value)) updateCameras(setCameraTilt(cameraList, active.id, value)); }} /></label>
        </div>)}
      </section>}
      {pane === "shots" && <section className="u-vol-panel u-vol-pane" id="u-vol-panel-shots" role="tabpanel" aria-labelledby="u-vol-tab-shots" data-volume-pane="shots">
        <div className="u-vol-camrow">
          <button type="button" data-volume-add-shot="" onMouseDown={event => event.preventDefault()} onClick={() => addCinemaShot()}>{t("rep3d.invent.addShot")}</button>
          <button type="button" data-volume-export="board" onClick={() => exportBoard()}>{t("rep3d.invent.exportBoard")}</button>
          <button type="button" data-volume-export="glb" onClick={() => void exportGlb()}>{t("rep3d.invent.exportGlb")}</button>
        </div>
        <div className="u-vol-shotlist">
        {shotList.length === 0 && <p className="u-rv-note">{t("rep3d.invent.shotsEmpty")}</p>}
        {shotList.map((shot, index) => {
          const camera = cameraList.find(item => item.id === shot.cameraId);
          const line = t("rep3d.invent.shotLine", { n: index + 1, focal: camera?.focalMm ?? 35, aspect: camera?.aspect ?? "16:9", height: formatMetres(camera?.pos[1] ?? 1.6, locale) });
          return <div key={shot.id} className="u-vol-shot" data-volume-shot={shot.id} data-shot-line={line}>
            {shot.thumb && <img src={shot.thumb} alt="" width={80} height={45} />}
            <p>{line}</p>
            <label>{t("rep3d.invent.rename")}<input data-volume-shot-name="" defaultValue={shot.name} key={`${shot.id}-${shot.name}`} onBlur={event => updateShots(renameShot(shotList, shot.id, event.target.value))} /></label>
            <div className="u-vol-camrow">
              <button type="button" data-volume-shot-move="up" aria-label={t("rep3d.invent.moveUp")} onMouseDown={event => event.preventDefault()} onClick={() => updateShots(moveShot(shotList, shot.id, -1))}>↑</button>
              <button type="button" data-volume-shot-move="down" aria-label={t("rep3d.invent.moveDown")} onMouseDown={event => event.preventDefault()} onClick={() => updateShots(moveShot(shotList, shot.id, 1))}>↓</button>
              {!camera && <p className="sr-only" id={`u-vol-shot-why-${shot.id}`}>{t("rep3d.invent.camerasEmpty")}</p>}
              <button type="button" data-volume-export="normal" disabled={!camera} aria-describedby={!camera ? `u-vol-shot-why-${shot.id}` : undefined} onMouseDown={event => event.preventDefault()} onClick={() => camera && exportPass(camera, "normal")}>{t("rep3d.invent.exportNormal")}</button>
              <button type="button" data-volume-export="mask" disabled={!camera} aria-describedby={!camera ? `u-vol-shot-why-${shot.id}` : undefined} onMouseDown={event => event.preventDefault()} onClick={() => camera && exportPass(camera, "mask")}>{t("rep3d.invent.exportMask")}</button>
              <button type="button" data-volume-export="color" disabled={!camera} onMouseDown={event => event.preventDefault()} onClick={() => camera && exportPass(camera, "color")}>{t("rep3d.invent.exportColor")}</button>
              <button type="button" data-volume-export="depth" disabled={!camera} onMouseDown={event => event.preventDefault()} onClick={() => camera && exportPass(camera, "depth")}>{t("rep3d.invent.exportDepth")}</button>
              <button type="button" data-volume-export="lines" disabled={!camera} onMouseDown={event => event.preventDefault()} onClick={() => camera && exportPass(camera, "lines")}>{t("rep3d.invent.exportLines")}</button>
              <button type="button" data-volume-export="camera" disabled={!camera} onMouseDown={event => event.preventDefault()} onClick={() => camera && saveFile(new Blob([JSON.stringify({ pos: camera.pos, yaw: camera.yaw, pitch: camera.pitch, roll: camera.roll, focalMm: camera.focalMm, sensor: camera.sensor, aspect: camera.aspect }, null, 2)], { type: "application/json" }), "camera.json")}>{t("rep3d.invent.exportCamera")}</button>
              <button type="button" data-volume-render="" disabled={!camera} aria-describedby={!camera ? `u-vol-shot-why-${shot.id}` : undefined} onMouseDown={event => event.preventDefault()} onClick={() => camera && onRender?.(camera.id)}>{t("rep3d.invent.renderShot")}</button>
            </div>
          </div>;
        })}
        </div>
      </section>}
      {pane === "objects" && <section className="u-vol-panel" id="u-vol-panel-objects" role="tabpanel" aria-labelledby="u-vol-tab-objects" ref={listRef}>
        <div className="u-vol-panel-top">
          <div className="u-vol-head-copy">
            <p className="u-rv-label" id="u-vol-pieces">{t("rep3d.invent.pieces")}</p>
            {pieceWindow && <p className="u-vol-more" id="u-vol-more" data-volume-more="" data-shown={pieceWindow.shown} data-total={pieceWindow.total}>{t("rep3d.invent.more", { shown: pieceWindow.shown, total: pieceWindow.total })}</p>}
          </div>
          <button type="button" className="u-rv-secondary u-vol-add" data-volume-add="" aria-expanded={adding} onClick={() => setAdding(open => !open)}>{t("rep3d.invent.add")}</button>
        </div>
        {!adding && <p className="u-rv-note">{t("rep3d.invent.addHint")}</p>}
        {adding && <div className="u-vol-chips" role="group" aria-label={t("rep3d.invent.add")}>
          {ADD_KINDS.map(kind => <button key={kind} type="button" data-volume-add-kind={kind} onClick={() => add(kind)}>{t(`rep3d.invent.kind.${kind}`)}</button>)}
        </div>}
        <div className="u-vol-pieces" ref={piecesRef}>
          {placed.map(volume => <button key={volume.id} type="button" className="u-vol-piece" data-volume-piece={volume.kind} data-pos={`${volume.pos[0]},${volume.pos[2]}`} data-rot={degreesOf(volume.rotY)} data-size={volume.size.join(",")} data-pose={volume.kind === "person" ? volume.pose ?? "stand" : undefined} aria-pressed={selected === volume.id} onClick={() => setSelected(volume.id)}>
            <i data-swatch={volume.kind} aria-hidden="true" />
            <span>{nameOf(volume)}</span>
          </button>)}
        </div>
        {selected && <div className="u-vol-acts" role="group" aria-label={t("rep3d.invent.pieces")}>
          {(["left", "right", "near", "far", "bigger", "smaller", "remove"] as const).map(act => <button key={act} type="button" data-volume-act={act} onClick={() => nudge(act)}>{t(`rep3d.invent.act.${act}`)}</button>)}
          {scene.volumes.find(volume => volume.id === selected)?.kind === "wall" && (["door", "window"] as const).map(kind => <button key={kind} type="button" data-volume-opening={kind} onClick={() => addOpening(kind)}>{t(`rep3d.invent.opening.${kind}`)}</button>)}
        </div>}
      </section>}
      <div className="u-vol-fold" ref={foldRef} data-volume-fold="" />
      <section className="u-vol-panel u-vol-chat" ref={chatRef} aria-labelledby="u-vol-chat">
        <p className="u-rv-label" id="u-vol-chat">{t("rep3d.invent.chat")}</p>
        <div className="u-vol-log" ref={logRef} data-volume-chat="">
          {lines.map((line, index) => <p key={`${line.who}-${index}`} className={line.who === "you" ? "u-vol-bubble is-you" : "u-vol-bubble"} data-volume-bubble={line.who === "uttu" && index === lastUttu ? "last" : line.who === "you" && index === lastYou ? "you-last" : line.who}>
            <b>{line.who === "you" ? t("rep3d.invent.you") : "Uttu"}</b>
            <span>{line.who === "you" ? line.text : uttuText(line)}</span>
          </p>)}
        </div>
        <div className="u-vol-chips" role="group" aria-label={t("rep3d.invent.chat")}>
          {ideas.map(item => <button key={item.id} type="button" data-volume-suggest={item.type} disabled={busy} aria-describedby={busy ? "u-vol-send-why" : undefined} onClick={() => applyIdea(item)}>{ideaText(item)}</button>)}
        </div>
        <p className="u-rv-note" data-volume-estimate="">{t("rep3d.quote", { n: volumeQuote(draft, scene), credits: formatEstimate(volumeQuote(draft, scene), locale) })}</p>
        <form className="u-vol-compose" onSubmit={event => { event.preventDefault(); void send(draft); }}>
          <input data-volume-input="" value={draft} maxLength={240} placeholder={t("rep3d.invent.chatPh")} aria-label={t("rep3d.invent.chatPh")} onChange={event => setDraft(event.target.value)} />
          <button type="submit" className="u-rv-secondary" data-volume-send="" disabled={busy || draft.trim().length < 2} aria-describedby={busy || draft.trim().length < 2 ? "u-vol-send-why" : undefined}>{t("rep3d.invent.send")}</button>
          {(busy || draft.trim().length < 2) && <p className="sr-only" id="u-vol-send-why">{busy ? t("rep3d.invent.busyWhy") : t("rep3d.invent.sendWhy")}</p>}
        </form>
      </section>
      </div>
    </div>
  </section>;
}

function structureOf(scene: VolumeScene): string {
  return scene.volumes.map(volume => `${volume.id}:${volume.pose ?? ""}:${(volume.openings ?? []).map(opening => opening.kind).join(",")}`).join("|") + (scene.night ? "n" : "d");
}

function MetreField({ field, metres, locale, label, onCommit }: { field: string; metres: number; locale: string; label: string; onCommit: (value: number) => void }) {
  const [text, setText] = useState(formatMetres(metres, locale));
  const focus = useRef(false);
  useEffect(() => {
    if (!focus.current) setText(formatMetres(metres, locale));
  }, [metres, locale]);
  return <label className="u-vol-metre">
    <span>{label}</span>
    <input data-volume-dim={field} inputMode="decimal" aria-label={label} value={text} onFocus={() => { focus.current = true; }} onBlur={() => {
      focus.current = false;
      const parsed = parseMetres(text);
      if (parsed == null) setText(formatMetres(metres, locale));
      else {
        onCommit(parsed);
        setText(formatMetres(parsed, locale));
      }
    }} onChange={event => {
      setText(event.target.value);
      const parsed = parseMetres(event.target.value);
      if (parsed != null) onCommit(parsed);
    }} />
  </label>;
}

/** Letterbox for one aspect, measured from the stage it sits in. */
export function AspectMatte({ ratio, thirds }: { ratio: number; thirds: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const node = ref.current;
    const host = node?.parentElement;
    if (!node || !host) return;
    const fit = () => {
      const width = Math.min(host.clientWidth, host.clientHeight * ratio);
      const height = width / ratio;
      setBox(prev => Math.abs(prev.w - width) < 0.5 && Math.abs(prev.h - height) < 0.5 ? prev : { w: width, h: height });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    return () => observer.disconnect();
  }, [ratio]);
  return <div ref={ref} className="u-vol-matte">
    {box.w > 0 && <div data-volume-matte="" style={{ width: box.w, height: box.h }}>{thirds && <div data-volume-thirds="" />}</div>}
  </div>;
}
