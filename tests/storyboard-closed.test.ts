import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STORYBOARD_CLOSED, storyboardDoor, storyboardHeld, storyboardMount, storyweaveHref } from "../src/app/storyboard/closed.ts";
import { GUIDE_HOME } from "../src/lib/guide/home-copy.ts";
import { LANDING } from "../src/lib/landing/page-copy.ts";

const LANGS = ["en", "fr", "de", "es"] as const;
const load = (lang: string) => JSON.parse(readFileSync(`messages/storyboard/${lang}.json`, "utf8")) as {
  storyboard: { hold: Record<string, string>; entry: Record<string, string> };
  storyweave: { name: string; alpha: string };
};
const studio = (lang: string) => JSON.parse(readFileSync(`messages/${lang}.json`, "utf8")) as {
  chrome: { storyweave: string; alpha: string };
  barre: { attach: { storyboardLine: string } };
};
// What a visitor must not still read on the public Alpha. The closed-gate strings stay in the catalogs
// and are not rendered while STORYBOARD_CLOSED is false.
const SHUT = /\b(coming soon|is coming|arrives soon|see what's coming|voir ce qui arrive|was kommt|ver lo que (viene|llega)|bientôt|bald|pronto|en camino|kommt bald|noch nicht|pas encore|todavía no|not in the studio yet)\b/i;

test("the storyboard gate is open, and sw is never the holding page", () => {
  assert.equal(STORYBOARD_CLOSED, false);
  assert.equal(storyboardHeld(undefined), false);
  assert.equal(storyboardHeld("u11"), false);
  assert.equal(storyboardHeld("legacy"), false);
  assert.equal(storyboardHeld("1"), false);
  assert.equal(storyboardHeld(""), false);
  assert.equal(storyboardHeld("sw"), false);
  assert.equal(storyboardHeld("sw", true), false);
  assert.equal(storyboardHeld("u11", true), true);
  assert.equal(storyboardHeld(undefined, true), true);
  assert.equal(storyboardDoor("/storyboard"), "/storyboard");
  assert.equal(storyboardDoor("/storyboard?storyboard=u11"), "/storyboard?storyboard=u11");
  assert.equal(storyboardDoor("/storyboard", true), "/studio");
  const page = readFileSync("src/app/storyboard/[[...id]]/page.tsx", "utf8");
  const body = page.slice(page.indexOf("export default"));
  const gate = body.indexOf('if (asked === "sw")');
  const held = body.indexOf('if (mount === "holding")');
  assert.ok(gate >= 0 && held > gate, "sw is decided before the closed holding page");
  assert.equal(page.includes("storyboard-u11"), false);
  assert.match(readFileSync("src/app/storyboard/closed.ts", "utf8"), /STORYBOARD_CLOSED = false/);
  assert.match(readFileSync("src/components/storyboard/storyboard-page.tsx", "utf8"), /storyboardMount\(asked\)[\s\S]*mount === "storyweave"/);
});

test("the public address mounts StoryWeave, never the old board by default", () => {
  assert.equal(storyboardMount("sw"), "storyweave");
  assert.equal(storyboardMount(undefined), "storyweave");
  assert.equal(storyboardMount("u11"), "storyweave");
  assert.equal(storyboardMount("1"), "storyweave");
  assert.equal(storyboardMount("legacy"), "legacy");
  assert.equal(storyboardMount(undefined, true), "holding");
  assert.equal(storyboardMount("legacy", true), "holding");
  assert.equal(storyboardMount("sw", true), "storyweave");
  assert.equal(storyboardMount("legacy", false), "legacy");
  assert.equal(storyweaveHref(), "/storyboard");
  assert.equal(storyweaveHref(true), "/storyboard?storyboard=sw");
  assert.match(readFileSync("src/components/landing/home.tsx", "utf8"), /href=\{assetPath\("\/storyboard"\)\}/);
  assert.doesNotMatch(readFileSync("src/components/landing/home.tsx", "utf8"), /soonWord/);
  assert.match(readFileSync("src/components/app/creation-bar.tsx", "utf8"), /'\/storyboard'\)/);
  assert.match(readFileSync("src/components/app/project-chain.tsx", "utf8"), /storyweaveHref\(\)/);
  assert.match(readFileSync("src/components/app/project-chain.tsx", "utf8"), /!STORYBOARD_CLOSED &&/);
});

test("public Alpha copy in EN, FR, DE and ES names the open board and keeps Alpha", () => {
  const banned = /Mira|\$|€|£|\bcr\.|\b20\d{2}\b|gratuit|\bfree\b|kostenlos|gratis/i;
  for (const lang of LANGS) {
    const { storyboard: { hold, entry }, storyweave } = load(lang);
    const main = studio(lang);
    const landing = LANDING[lang];
    const faq = GUIDE_HOME[lang].faq.find(item => item.q.includes("StoryWeave"));
    assert.equal(hold.alpha, "Alpha", lang);
    assert.equal(storyweave.name, "StoryWeave", lang);
    assert.equal(storyweave.alpha, "Alpha", lang);
    assert.equal(main.chrome.storyweave, "StoryWeave", lang);
    assert.equal(main.chrome.alpha, "Alpha", lang);
    assert.equal(GUIDE_HOME[lang].alpha, "Alpha", lang);
    assert.equal(landing.swTitle, "StoryWeave", lang);
    assert.equal(landing.alphaWord, "Alpha", lang);
    assert.ok(entry.lead.trim(), `${lang} open lead`);
    assert.ok(entry.open.trim(), `${lang} open action`);
    assert.doesNotMatch(entry.lead, SHUT, lang);
    assert.doesNotMatch(entry.open, SHUT, lang);
    assert.doesNotMatch(main.barre.attach.storyboardLine, SHUT, lang);
    assert.doesNotMatch(`${landing.swBody} ${landing.swLink}`, SHUT, lang);
    assert.match(landing.swLink, /StoryWeave/, lang);
    assert.ok(faq, `${lang} guide question`);
    assert.match(faq!.a, /\/storyboard/, lang);
    assert.doesNotMatch(faq!.a, SHUT, lang);
    assert.doesNotMatch(`${hold.title} ${entry.lead} ${entry.open} ${landing.swBody} ${faq!.a}`, banned, lang);
  }
});

test("Alpha sits on the board chrome and every heading that names StoryWeave", () => {
  assert.equal(STORYBOARD_CLOSED, false);
  assert.match(readFileSync("src/components/storyboard/storyboard-holding.tsx", "utf8"), /data-sw-alpha/);
  assert.match(readFileSync("src/components/storyweave/storyweave.tsx", "utf8"), /storyweave\.name[\s\S]*data-sw-alpha/);
  assert.match(readFileSync("src/components/landing/home.tsx", "utf8"), /copy\.swTitle[\s\S]*data-sw-alpha/);
  assert.match(readFileSync("src/components/app/project-chain.tsx", "utf8"), /chrome\.storyweave[\s\S]*data-sw-alpha/);
  assert.match(readFileSync("src/components/guide/guide-home.tsx", "utf8"), /StoryWeave[\s\S]*data-sw-alpha/);
  assert.match(readFileSync("src/components/storyboard/storyboard-entry.tsx", "utf8"), /storyweave\.alpha[\s\S]*data-sw-alpha|data-sw-alpha[\s\S]*storyweave\.alpha/);
  assert.match(readFileSync("src/components/app/creation-bar.tsx", "utf8"), /chrome\.alpha/);
  assert.match(readFileSync("src/app/storyboard/[[...id]]/page.tsx", "utf8"), /StoryWeave Alpha · U\*TTU Studio/);
});
