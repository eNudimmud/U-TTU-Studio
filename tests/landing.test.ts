import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { LANDING } from "../src/lib/landing/page-copy.ts";

const JARGON = /\b(seedance|comfy|fal|lora|flux|blender|night city)\b/i;
const OVERPROMISE = /same face|3D camera|caméra 3D|3D-Kamera|cámara 3D|Higgsfield|Genjutsu|MiniMax|\bAAA\b|triple A|\bMira\b/i;
const LANGS = ["fr", "en", "de", "es"] as const;
const catalog = (lang: string) => JSON.parse(readFileSync(`messages/${lang}.json`, "utf8"));

describe("accueil", () => {
  const home = readFileSync("src/components/landing/home.tsx", "utf8");
  const css = readFileSync("src/components/landing/landing.css", "utf8");
  const page = readFileSync("src/app/page.tsx", "utf8");
  const copySource = readFileSync("src/lib/landing/page-copy.ts", "utf8");

  it("opens on the quay still, one studio door, and the Guide", () => {
    assert.match(home, /<BrandLockup className="hv-lockup" alt="U\*TTU Studio" \/>/);
    assert.match(home, /t\("accueil\.kicker"\)/);
    assert.match(home, /rich\("accueil\.h1"\)/);
    assert.match(home, /copy\.readGuide/);
    assert.match(home, /t\("landing\.enter"\)/);
    assert.match(home, /const studioHref = useStudioHref\(STUDIO\)/);
    assert.match(home, /className="hv-btn hv-gold" href=\{studioHref\} data-enter-studio=""/);
    assert.match(home, /data-read-guide=""/);
    assert.match(home, /assetPath\("\/guide"\)/);
    assert.match(home, /assetPath\("\/studio"\)/);
    assert.match(home, /data-look="cinema"/);
    assert.match(home, /data-look="anime"/);
    assert.match(home, /data-prompt-library=""/);
    assert.match(home, /assetPath\("\/glossary"\)/);
    assert.doesNotMatch(home, /uttu=1/);
    assert.doesNotMatch(home, /accueil\.also|loop-stage|Discover with Uttu/);
    assert.doesNotMatch(home, /vid-h3|Higgsfield|Genjutsu|id="h3"|id="anime"/);
    assert.match(copySource, /#personnage[\s\S]*#scene[\s\S]*#prise[\s\S]*#montage[\s\S]*#finaliser/);
    assert.doesNotMatch(home, /<section id="models">|<section id="costs">/);
    assert.match(home, /<PoweredBy className="hv-badge" \/>/);
    assert.match(home, /LanguageSwitcher/);
    assert.doesNotMatch(`${page}\n${home}`, JARGON);
    assert.match(page, /HomeLanding/);
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(css, /max-height: 520px[\s\S]*\.ln-lead \{ display: block/);
    assert.doesNotMatch(css, /max-height: 520px[\s\S]*\.ln-lead, \.ln-fine \{ display: none/);
    assert.equal(existsSync("public/images/accueil/uttu-quai-1920.webp"), true);
    assert.equal(existsSync("public/look/anime/hero-key.webp"), true);
    assert.equal(existsSync("public/exemples/decor-quai-nuit.webp"), true);
  });

  it("says what the studio is, in every language, without a free tier or a false promise", () => {
    for (const lang of LANGS) {
      const { landing, accueil, meta } = catalog(lang);
      const copy = LANDING[lang];
      const packed = JSON.stringify(copy);
      assert.match(accueil.kicker, /ComfyUI/, lang);
      assert.match(accueil.kicker, /open.source|código abierto/i, lang);
      assert.match(accueil.h1, /<em>.+<\/em>/, lang);
      assert.match(accueil.sub2, /\{n\}/, lang);
      assert.match(meta.description, /\{n\}/, lang);
      assert.doesNotMatch(`${accueil.h1} ${accueil.sub} ${accueil.sub2} ${meta.description}`, /3D staging|mise en scène 3D|3D-Inszenierung|puesta en escena 3D/, lang);
      assert.doesNotMatch(`${accueil.sub} ${copy.heroLead} ${copy.animeBody}`, /Anime.?s material|matière de l.?anime|Materie von Anime|materia del anime|own material and accent|matière et l.?accent|eigene Materie|materia y el acento|\bpipeline\b/i, lang);
      assert.match(copy.heroLead, /five steps|cinq étapes|fünf Schritte|cinco pasos/i, lang);
      assert.match(`${copy.heroLead} ${copy.cinemaBody} ${copy.animeBody}`, /live action|prise de vues réelles|Realfilm|imagen real|animation|Animation|animación/i, lang);
      assert.match(landing.readGuide, /Guide|guide|guía/i, lang);
      assert.doesNotMatch(landing.readGuide, /gratuit|free|kostenlos|gratis|0 cr/i, lang);
      assert.equal(copy.steps.length, 5, lang);
      assert.equal(copy.trust.length, 3, lang);
      assert.match(copy.steps[3]!.body, /browser|navigateur|Browser|navegador/i, lang);
      assert.match(copy.steps[3]!.body, /no render|aucun rendu|kein Rendering|sin render/, lang);
      assert.match(copy.steps[4]!.body, /regenerat|régénéré|neu erzeugt|regenera/i, lang);
      assert.equal(copy.cinemaHref, "/studio?u=cinema", lang);
      assert.equal(copy.animeHref, "/studio?u=anime", lang);
      assert.match(copy.libraryBody, /style|Stil|estilo/i, lang);
      assert.match(copy.libraryBody, /stay|reste|bleibt|se queda/i, lang);
      assert.match(copy.uttuCost, /estim|geschätzt/i, lang);
      assert.equal(copy.swTitle, "StoryWeave", lang);
      assert.equal(copy.alphaWord, "Alpha", lang);
      assert.match(copy.swLink, /StoryWeave/, lang);
      assert.doesNotMatch(`${copy.swBody} ${copy.swLink}`, /coming|soon|bientôt|bald|pronto|en camino|kommt|hidden|pas encore|noch nicht|todavía no/i, lang);
      assert.doesNotMatch(packed, OVERPROMISE, lang);
      assert.equal(/\bfal\b/i.test(packed), false, lang);
      assert.equal(/\b(free|gratuit|kostenlos|gratis)\b/i.test(packed), false, lang);
      for (const step of copy.steps) {
        assert.ok(step.image && existsSync(`public${step.image}`), `${lang} ${step.id} has a real capture`);
        assert.ok(step.alt.trim(), `${lang} ${step.id} alt`);
      }
      assert.equal(existsSync(`public${copy.cinemaImage}`), true, lang);
      assert.equal(existsSync(`public${copy.animeImage}`), true, lang);
    }
    assert.match(catalog("de").accueil.h1, /Dein/);
    assert.match(catalog("es").accueil.h1, /^Tu /);
  });

  it("still opens Uttu when an old link asks with ?uttu=1", () => {
    const app = readFileSync("src/components/app/studio-app.tsx", "utf8");
    assert.match(app, /searchParams\.get\("uttu"\) === "1"/);
    assert.match(app, /toggleAssistant\(true\)/);
  });
});
