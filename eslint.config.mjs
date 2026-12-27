import { defineConfig } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...next,
  {
    // La simulación 3D y el juego sincronizan objetos mutables. Mantener avisos visibles.
    files: [
      "components/cv/cv-beth.tsx",
      "components/cv/cv-parts.tsx",
      "components/intro/device-intro-canvas.tsx",
      "components/intro/device-intro.tsx",
      "components/three/civic-scene.tsx",
      "lib/three/stage.ts",
    ],
    rules: { "react-hooks/refs": "warn" },
  },
  {
    // Hidratación de preferencias, APIs del navegador y estado de animaciones.
    files: [
      "components/accessibility-panel.tsx",
      "components/beth-chat.tsx",
      "components/cv/cv-beth.tsx",
      "components/cv/cv-game.tsx",
      "components/cv/cv-language-select.tsx",
      "components/cv/cv-preloader.tsx",
      "components/digital-card.tsx",
      "components/floating-dock.tsx",
      "components/language-notice.tsx",
      "components/sections/clients-marquee.tsx",
      "components/sections/configurator.tsx",
      "components/sections/projects-showcase.tsx",
      "components/ui/stat-counter.tsx",
      "lib/i18n/context.tsx",
    ],
    rules: { "react-hooks/set-state-in-effect": "warn" },
  },
  { ignores: [".next/**", "dist/**", "next-env.d.ts"] },
]);
