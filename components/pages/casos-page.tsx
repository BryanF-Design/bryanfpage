"use client";

import { CasosIndex } from "@/components/pages/casos-index";
import { SubPageShell } from "@/components/pages/sub-page-shell";

export function CasosPage() {
  return (
    <SubPageShell>
      <CasosIndex />
    </SubPageShell>
  );
}
