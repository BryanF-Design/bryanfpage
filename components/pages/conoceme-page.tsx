"use client";

import { SubPageShell } from "@/components/pages/sub-page-shell";
import { MeetBryan } from "@/components/sections/meet-bryan";
import { WorldPresence } from "@/components/sections/world-presence";
import { ProcessOrbital } from "@/components/sections/process-orbital";
import { StackOrbit } from "@/components/sections/stack-orbit";

export function ConocemePage() {
  return (
    <SubPageShell>
      <MeetBryan />
      <WorldPresence />
      <ProcessOrbital />
      <StackOrbit />
    </SubPageShell>
  );
}
