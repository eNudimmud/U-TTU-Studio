import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Comfy Cloud, simulated: same contract as the novice spec. Nothing leaves, nothing is spent.
const still = readFileSync('public/exemples/cast-dj.webp');
const video = readFileSync('e2e/fixtures/prise-5s-vp9.mp4');

type Job = { kind: 'image' | 'video'; at: number; still: Buffer; video: Buffer; save: string; loaded: Record<string, string> };

export async function simulateComfy(page: Page) {
  const jobs = new Map<string, Job>();
  const prompts: { kind: string; text: string }[] = [];
  let n = 0;
  let nextStill: Buffer = still;
  let nextVideo: Buffer = video;
  await page.addInitScript(() => localStorage.setItem('u-ttu-rendu', JSON.stringify({ mode: 'key', key: 'audit-fake-key-0123456789' })));
  await page.route(/overpass|nominatim|photon|panoramax|mapillary|tiles\.openfreemap|fal\.ai/, route => route.abort());
  await page.route(/\/api\/user$/, route => route.fulfill({ json: { id: 'novice' } }));
  await page.route(/\/api\/billing\/usage\/timeseries|customers\/balance/, route => route.fulfill({ json: { summary: { balance: { amount_micros: 500_000_000 } } } }));
  await page.route(/\/api\/upload\/image$/, route => route.fulfill({ json: { name: `entree-${++n}.webp` } }));
  await page.route(/\/api\/prompt$/, route => {
    const graph = route.request().postDataJSON()?.prompt ?? {};
    const nodes = Object.values(graph) as { class_type?: string; inputs?: Record<string, unknown> }[];
    const kind = nodes.some(node => /Video|LTXV|MiniMax/i.test(String(node.class_type))) ? 'video' : 'image';
    const text = nodes.flatMap(node => Object.values(node.inputs ?? {}).filter(value => typeof value === 'string' && value.length > 40)).join('\n');
    const id = `novice-job-${String(++n).padStart(4, '0')}`;
    // Like Comfy Cloud: the save node, and the loaded files listed as outputs too (type input).
    const entries = Object.entries(graph) as [string, { class_type?: string; inputs?: Record<string, unknown> }][];
    const save = entries.find(([, node]) => /^(Save|VHS_VideoCombine$)/.test(String(node.class_type)))?.[0] ?? 'save';
    const loaded = Object.fromEntries(entries.filter(([, node]) => /^Load(Video|Image)$/.test(String(node.class_type)) && typeof (node.inputs?.file ?? node.inputs?.image) === 'string').map(([key, node]) => [key, String(node.inputs?.file ?? node.inputs?.image)]));
    jobs.set(id, { kind, at: Date.now(), still: nextStill, video: nextVideo, save, loaded });
    prompts.push({ kind, text });
    return route.fulfill({ json: { prompt_id: id, node_errors: {} } });
  });
  await page.route(/\/api\/job\/([^/]+)\/status$/, route => {
    const id = /job\/([^/]+)\/status/.exec(route.request().url())?.[1] ?? '';
    const job = jobs.get(id);
    return route.fulfill({ json: { status: job && Date.now() - job.at > 1200 ? 'success' : 'in_progress' } });
  });
  await page.route(/\/api\/jobs\/([^/?]+)$/, route => {
    const id = route.request().url().split('/').pop() ?? '';
    const job = jobs.get(id);
    const outputs: Record<string, unknown> = Object.fromEntries(Object.entries(job?.loaded ?? {}).map(([key, file]) => [key, { images: [{ filename: file, subfolder: '', type: 'input' }] }]));
    outputs[job?.save ?? 'save'] = { images: [{ filename: `${id}.${job?.kind === 'video' ? 'mp4' : 'webp'}`, subfolder: '', type: 'output' }] };
    return route.fulfill({ json: { status: 'success', outputs } });
  });
  // Router stands in for the partner tools. Nothing reaches api.comfy.org.
  await page.route(/\/api\/router\//, route => {
    const url = route.request().url();
    if (url.includes("/customers/balance")) return route.fulfill({ json: { amount_micros: 500_000_000, currency: "usd" } });
    if (url.includes("/customers/cloud-subscription-status")) {
      if (route.request().method() !== "GET") return route.fulfill({ status: 405, body: "GET" });
      return route.fulfill({ json: { is_active: true } });
    }
    if (route.request().method() === "POST" && /\/requests$/.test(url)) {
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ request_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", status: "IN_QUEUE", estimate: { credits: 1.5, amount: 0.007 } }) });
    }
    if (url.endsWith("/status")) return route.fulfill({ json: { status: "COMPLETED" } });
    const png = still;
    if (url.includes("/file") || route.request().method() === "POST") return route.fulfill({ contentType: "image/png", body: png });
    return route.fulfill({ json: { status: "COMPLETED" } });
  });
  await page.route(/\/api\/view\?/, route => {
    const file = new URL(route.request().url()).searchParams.get('filename') ?? '';
    if (file.endsWith('.mp4')) return route.fulfill({ contentType: 'video/mp4', body: jobs.get(file.split('.')[0])?.video ?? video });
    return route.fulfill({ contentType: 'image/webp', body: jobs.get(file.split('.')[0])?.still ?? still });
  });
  return { prompts, setStill(next: Buffer) { nextStill = next; }, setVideo(next: Buffer) { nextVideo = next; } };
}

