"use client";

import { useMemo, useState } from "react";
import { useLocaleSwitch } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import cards from "@/lib/guide/tools.json";
import { TOOL_DE, TOOL_ES, type ToolBlurb } from "@/lib/guide/tools-locale";
import { GuideBar } from "./guide-bar";
import "./guide.css";

type Card = (typeof cards)[number];
const FAMS = ["all", "cast", "decor", "prise", "finish", "sound", "agent"] as const;
const FAM_LABEL: Record<string, Record<string, string>> = {
  en: { all: "All", cast: "Cast", decor: "Set", prise: "Shoot", finish: "Finish", sound: "Sound", agent: "Uttu" },
  fr: { all: "Tout", cast: "CAST", decor: "DÉCOR", prise: "PRISE", finish: "Finaliser", sound: "Son", agent: "Uttu" },
  de: { all: "Alle", cast: "Besetzung", decor: "Kulisse", prise: "Take", finish: "Finalisieren", sound: "Ton", agent: "Uttu" },
  es: { all: "Todo", cast: "Reparto", decor: "Decorado", prise: "Toma", finish: "Finalizar", sound: "Sonido", agent: "Uttu" },
};

const EXCEPTION = {
  en: "The home opens on What do you want to make?: shelves for Image, Edit, Video, Sound, 3D and Montage, Comfy Router and partner nodes, plus scouting. Anime keeps Krea 2 Turbo with a style LoRA, Wan 2.2 with AniSora, LTX-2.5 and Real-ESRGAN anime. Cinema keeps Klein, Qwen, LTX, MiniMax H3 and SeedVR2. Those universes select the models; you do not pick an engine. They need a Comfy Cloud subscription. Credits tools work with credits only. Cloud workflows with no Router path sit under Needs a subscription.",
  fr: "L’accueil ouvre sur « Qu’est-ce que tu veux faire ? » : des étagères Image, Retouche, Vidéo, Son, 3D et Montage, Comfy Router et nœuds partenaires, plus le repérage. Anime garde Krea 2 Turbo avec un LoRA de style, Wan 2.2 avec AniSora, LTX-2.5 et Real-ESRGAN anime. Cinéma garde Klein, Qwen, LTX, MiniMax H3 et SeedVR2. Ces univers choisissent les modèles ; tu ne choisis pas de moteur. Ils demandent un abonnement Comfy Cloud. Les outils à crédits fonctionnent avec des crédits seulement. Les workflows Cloud sans chemin Router sont sous « Besoin d’un abonnement ».",
  de: "Die Startseite öffnet auf „Was willst du machen?“: Regale für Bild, Retusche, Video, Ton, 3D und Montage, Comfy Router und Partnerknoten, plus Erkundung. Anime behält Krea 2 Turbo mit einem Stil-LoRA, Wan 2.2 mit AniSora, LTX-2.5 und Real-ESRGAN anime. Kino behält Klein, Qwen, LTX, MiniMax H3 und SeedVR2. Diese Universen wählen die Modelle; du wählst keinen Motor. Sie brauchen ein Comfy-Cloud-Abo. Credits-Werkzeuge funktionieren nur mit Credits. Cloud-Workflows ohne Router-Pfad stehen unter „Braucht ein Abo“.",
  es: "El inicio abre en «¿Qué quieres hacer?»: estantes de Imagen, Retoque, Vídeo, Sonido, 3D y Montaje, Comfy Router y nodos partner, más la localización. Anime conserva Krea 2 Turbo con un LoRA de estilo, Wan 2.2 con AniSora, LTX-2.5 y Real-ESRGAN anime. Cine conserva Klein, Qwen, LTX, MiniMax H3 y SeedVR2. Esos universos eligen los modelos; tú no eliges un motor. Necesitan una suscripción de Comfy Cloud. Las herramientas de créditos funcionan solo con créditos. Los workflows de Cloud sin ruta Router están bajo « Necesita una suscripción ».",
};
const PAGE: Record<string, { kicker: string; title: string; em: string; lede: string; exception: string; search: string; ph: string; soon: string }> = {
  en: { kicker: "Guide", title: "Know your", em: "tools", lede: "Short notes on every engine: what it does best, where it slips, one tip, and what it costs. Prices read “≈ X credits estimated”.", exception: EXCEPTION.en, search: "Search", ph: "faces, rain, talking, music…", soon: "Studio example coming" },
  fr: { kicker: "Guide", title: "Connais tes", em: "outils", lede: "Des notes courtes sur chaque moteur : ce qu’il fait de mieux, où il dérape, un conseil, et ce que ça coûte. Les prix se lisent « ≈ X crédits estimés ».", exception: EXCEPTION.fr, search: "Chercher", ph: "visages, pluie, parole, musique…", soon: "Exemple du studio à venir" },
  de: { kicker: "Guide", title: "Kenn deine", em: "Werkzeuge", lede: "Kurze Notizen zu jedem Modell: wofür es taugt, wo es abrutscht, ein Tipp, und was es kostet. Preise stehen als „≈ X Credits geschätzt“.", exception: EXCEPTION.de, search: "Suchen", ph: "Gesichter, Regen, Sprache, Musik…", soon: "Studio-Beispiel folgt" },
  es: { kicker: "Guía", title: "Conoce tus", em: "herramientas", lede: "Notas breves de cada motor: en qué destaca, dónde falla, un consejo y cuánto cuesta. Los precios se leen « ≈ X créditos estimados ».", exception: EXCEPTION.es, search: "Buscar", ph: "rostros, lluvia, habla, música…", soon: "Ejemplo del estudio en camino" },
};

function blurb(card: Card, locale: string): ToolBlurb {
  const local = locale === "fr" ? card.fr : locale === "de" ? TOOL_DE[card.id] : locale === "es" ? TOOL_ES[card.id] : undefined;
  return {
    name: local?.name || card.en.name,
    one: local?.one || card.en.one,
    tip: local?.tip || card.en.tip,
    cost: local?.cost || card.en.cost,
  };
}

export function GuideTools() {
  const { locale } = useLocaleSwitch();
  const labels = FAM_LABEL[locale] ?? FAM_LABEL.en;
  const page = PAGE[locale] ?? PAGE.en;
  const [q, setQ] = useState("");
  const [fam, setFam] = useState<(typeof FAMS)[number]>("all");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (cards as Card[]).filter(card => {
      if (fam !== "all" && card.fam !== fam) return false;
      if (!needle) return true;
      const text = blurb(card, locale);
      return `${text.name} ${text.one} ${card.fam}`.toLowerCase().includes(needle);
    });
  }, [q, fam, locale]);
  return <>
    <GuideBar page="tools" />
    <div className="g-wrap">
      <div className="g-hero">
        <div className="eyebrow">{page.kicker}</div>
        <h1>{page.title} <em>{page.em}</em>.</h1>
        <p className="g-lede">{page.lede}</p>
        <p className="g-lede" data-universe-exception="">{page.exception}</p>
      </div>
      <label className="g-search">
        <span className="sr-only">{page.search}</span>
        <input value={q} onChange={event => setQ(event.target.value)} placeholder={page.ph} />
        <span className="g-count" aria-live="polite">{shown.length} / {cards.length}</span>
      </label>
      <div className="g-fams" role="toolbar">
        {FAMS.map(id => <button key={id} type="button" aria-pressed={fam === id} onClick={() => setFam(id)}>{labels[id]}</button>)}
      </div>
      <div className="g-tools">
        {shown.map(card => {
          const text = blurb(card, locale);
          return <article className="g-card" key={card.id} id={card.id}>
            <div className="thumb">
              {card.img ? <img src={assetPath(card.img)} alt="" /> : <span className="g-ph">{page.soon}</span>}
            </div>
            <div className="body">
              <h3>{text.name}</h3>
              <p className="g-muted">{text.one}</p>
              <span className="g-cost">{text.cost}</span>
              <p className="g-muted">{text.tip}</p>
            </div>
          </article>;
        })}
      </div>
    </div>
  </>;
}
