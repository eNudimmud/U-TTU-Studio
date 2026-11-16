import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";

const read = (path: string) => readFileSync(path, "utf8");

describe("Uttu et le guide, repliés", () => {
  it("the retired conversation dock is not mounted", () => {
    assert.equal(existsSync("src/components/sections/conversation-dock.tsx"), false);
    assert.doesNotMatch(read("src/components/app/shell-row.tsx"), /ConversationDock|data-conversation-dock/);
    assert.doesNotMatch(read("src/components/app/studio-session.tsx"), /ConversationDock/);
  });

  it("one Uttu, and the guide is a studio link rather than a bar slot", () => {
    const chain = read("src/components/app/project-chain.tsx");
    const top = read("src/components/app/top-bar.tsx");
    const tabs = read("src/components/app/studio-nav.tsx");
    const shell = read("src/components/app/shell-row.tsx");
    const bubble = read("src/components/app/creation-bar.tsx");
    assert.doesNotMatch(chain, /data-chain-uttu/);
    assert.match(top, /data-top-uttu/);
    assert.equal(top.match(/data-top-uttu/g)?.length, 1);
    assert.doesNotMatch(top, /data-drawer-assistant/);
    assert.match(top, /data-top-guide/);
    assert.match(tabs, /id: "guide"/);
    assert.match(top, /className="u-guide-link" data-studio-guide="" href=\{assetPath\("\/guide"\)\}/);
    assert.doesNotMatch(shell, /data-studio-guide|u-shell-btn[^>]*guide/);
    assert.doesNotMatch(bubble, /data-barre-mode="agent"/);
  });

  it("Uttu proposes and does not start a render", () => {
    const uttu = read("src/components/app/uttu-free.tsx");
    assert.match(uttu, /never launches/);
    assert.doesNotMatch(uttu, /prepareStep|location\.assign/);
  });
});
