"use client";

import { SubPageShell } from "@/components/pages/sub-page-shell";
import { LuminaFeature } from "@/components/sections/lumina-feature";
import { LuminaJourney } from "@/components/sections/lumina-journey";
import styles from "./lumina-page.module.css";

export function LuminaPage() {
  return (
    <SubPageShell>
      <div className={styles.page}>
        <LuminaFeature />
        <LuminaJourney />
      </div>
    </SubPageShell>
  );
}
