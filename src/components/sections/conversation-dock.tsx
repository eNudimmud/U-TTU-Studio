"use client";

// Cinema and Anime used to mount a second composer under the steps. The studio bubble is the one
// send field. This dock keeps the thread in the page flow and does not mount another one.

import { BarreFil, useFil } from "@/components/app/barre-fil";
import { StudioProvider } from "@/components/app/studio-session";
import "@/components/app/app.css";

function Dock() {
  const runner = useFil();
  return <section className="u-conversation-dock" data-conversation-dock="" data-threaded={runner.fil.messages.length ? "" : undefined} aria-label="Conversation">
    <BarreFil runner={runner} />
  </section>;
}

export default function ConversationDock() {
  return <StudioProvider><Dock /></StudioProvider>;
}
