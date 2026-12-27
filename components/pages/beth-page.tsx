"use client";

import { SubPageShell } from "@/components/pages/sub-page-shell";
import { BethFeature } from "@/components/sections/beth-feature";
import { BethJourney } from "@/components/sections/beth-journey";
import styles from "./beth-page.module.css";

export function BethPage() {
  return (
    <SubPageShell>
      <div className={styles.page}>
        <BethFeature />
        <BethJourney />
      </div>
    </SubPageShell>
  );
}
