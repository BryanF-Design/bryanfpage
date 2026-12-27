"use client";

import dynamic from "next/dynamic";

// Client-only widget, no SEO content: skip SSR entirely to shave initial payload.
export const AccessibilityPanel = dynamic(
  () => import("@/components/accessibility-panel").then((m) => m.AccessibilityPanel),
  { ssr: false }
);
export const LanguageNotice = dynamic(
  () => import("@/components/language-notice").then((m) => m.LanguageNotice),
  { ssr: false }
);
