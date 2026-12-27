// Loaded by Playwright's dedicated Next process only. A real key is never used here.
const { readFileSync } = require("node:fs");
const key = "browser-test-only";
process.env.BFL_API_KEY = key;
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input.url || input);
  if (url.hostname === "127.0.0.1" || url.hostname === "localhost") return original(input, init);
  const request = new Request(input, init);
  const header = request.headers.get("x-key");
  if (request.url === "https://delivery.us1.bfl.ai/fixture" && !header) {
    return new Response(readFileSync("public/brand/icon-v3-192.png"), { headers: { "Content-Type": "image/png" } });
  }
  if (header === key && request.url === "https://api.bfl.ai/v1/flux-3.1-image" && request.method === "POST") {
    const body = await request.json();
    if (body.prompt === "refus de test") return new Response(null, { status: 402 });
    if (body.prompt === "Retoucher la zone" || body.prompt === "Retoucher la photo") {
      const masked = body.prompt === "Retoucher la zone";
      const valid = body.resolution === "match_first_image" && body.aspect_ratio === body.resolution &&
        body.images?.length === 1 && body.images[0].startsWith("iVBORw0KGgo") &&
        (masked ? body.mask?.startsWith("iVBORw0KGgo") : !("mask" in body)) &&
        body.mode === "fast" && body.grounding === "off" && body.output_format === "png";
      if (!valid) return new Response(null, { status: 400 });
    } else if (body.images || body.mask || body.mode !== "quality" || body.aspect_ratio !== "3:2" || body.grounding !== "off" ||
        body.output_format !== "png" || body.resolution !== "1MP" || !body.prompt.includes("Plan large.")) {
      return new Response(null, { status: 400 });
    }
    return Response.json({ id: "local-test", polling_url: "https://api.us1.bfl.ai/v1/get_result?id=local-test" });
  }
  if (header === key && request.url === "https://api.us1.bfl.ai/v1/get_result?id=local-test") {
    return Response.json({ status: "Ready", result: { sample: "https://delivery.us1.bfl.ai/fixture" } });
  }
  throw new Error("External traffic disabled in the browser suite");
};
