"use client";

import dynamic from "next/dynamic";
import { StudioIntro } from "@/components/intro/studio-intro";
import { Estudio } from "@/components/home/estudio";
import { LuminaWidget } from "@/components/lumina-widget";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { SiteHeader } from "@/components/sections/site-header";
import "./estudio.css";

// Below-the-fold sections: code-split so the initial hydration bundle stays
// small (main lever on mobile TBT). SSR stays on (default) for all of these
// so their text/links are still present in the server HTML for SEO/crawlers
// — only the client JS is deferred into separate chunks.
const LuminaDiagonal = dynamic(() =>
  import("@/components/home/lumina-diagonal").then((m) => m.LuminaDiagonal)
);
const EntryServices = dynamic(() =>
  import("@/components/sections/entry-services").then((m) => m.EntryServices)
);
const Configurator = dynamic(() =>
  import("@/components/sections/configurator").then((m) => m.Configurator)
);
const SiteFooter = dynamic(() =>
  import("@/components/sections/site-footer").then((m) => m.SiteFooter)
);
// Client-only widgets, no SEO content: skip SSR entirely to shave initial payload.
const LegacyHashRedirect = dynamic(
  () => import("@/components/legacy-hash-redirect").then((m) => m.LegacyHashRedirect),
  { ssr: false }
);

export default function HomePage() {
  return (
    <>
      <StudioIntro />
      <ScrollProgress />
      <SiteHeader />
      <Estudio>
        <Configurator />
        <EntryServices />
        <LuminaDiagonal />
      </Estudio>
      <SiteFooter />
      <LuminaWidget />
      <LegacyHashRedirect />
    </>
  );
}
