"use client";

import dynamic from "next/dynamic";
import { useCopilot } from "./copilot-context";

const CopilotPanel = dynamic(
  () => import("./CopilotPanel").then((m) => ({ default: m.CopilotPanel })),
  { ssr: false, loading: () => null }
);

export function CopilotDrawer() {
  const { open, setOpen } = useCopilot();

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Fermer CCME Copilot"
        className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-[1px] md:bg-black/25"
        onClick={() => setOpen(false)}
      />
      <aside
        className="fixed inset-y-0 right-0 z-[95] flex w-full max-w-md flex-col border-l border-[var(--ccme-border)] bg-white shadow-2xl"
        role="dialog"
        aria-label="CCME Copilot"
      >
        <CopilotPanel layout="compact" onClose={() => setOpen(false)} />
      </aside>
    </>
  );
}
