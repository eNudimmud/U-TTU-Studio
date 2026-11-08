import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const read = (path: string) => readFileSync(path, "utf8");

describe("Uttu et le guide, repliés", () => {
  it("the conversation dock does not mount a second composer", () => {
    const dock = read("src/components/sections/conversation-dock.tsx");
    assert.match(dock, /data-conversation-dock/);
    assert.doesNotMatch(dock, /CreationBar|data-barre-input|AssistantPanel|prepareStep|<textarea/);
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
    assert.doesNotMatch(top, /data-top-guide|data-drawer-assistant/);
    assert.doesNotMatch(tabs, /id: "guide"/);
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
