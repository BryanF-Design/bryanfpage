"use client";

import { useEffect, type RefObject } from "react";
import { Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import { timeLeft } from "@/lib/winter-edition";
import { setWinterOpening, useWinter } from "@/components/sections/winter-state";
import "./winter-orbit.css";

const copy: Record<Locale, [string, string, string]> = {
  es: ["Año nuevo en", "¡Feliz 2027!", "Lanzar destellos alrededor del teléfono"],
  en: ["New year in", "Happy 2027!", "Send sparkles around the phone"],
  pt: ["Ano novo em", "Feliz 2027!", "Lançar brilhos ao redor do celular"],
  fr: ["Nouvel an dans", "Bonne année 2027 !", "Illuminer le téléphone"],
  de: ["Neujahr in", "Frohes Jahr 2027!", "Funken rund ums Handy auslösen"],
  ja: ["年明けまで", "2027年もよろしく！", "スマートフォンの周りを光らせる"],
  zh: ["距离新年", "2027 新年快乐！", "让手机周围闪耀星光"],
};

export function WinterMoment({ locale }: { locale: Locale }) {
  const { season, allowed } = useWinter();
  if (!season?.year) return null;
  const [before, after, action] = copy[locale];
  const soon = season.phase === "countdown";
  const interactive = allowed;
  const left = timeLeft(season.seconds);
  return (
    <span className="bf-moment" data-phase={season.phase}>
      <span className="bf-city">CDMX</span>
      <strong aria-live="polite" aria-atomic="true">{soon ? (interactive ? before : ({es:"Fin de año",en:"Year’s end",pt:"Fim de ano",fr:"Fin d’année",de:"Jahresende",ja:"年末",zh:"岁末"})[locale]) : after}</strong>
      {soon && interactive && (
        <time role="timer" dateTime="2027-01-01T00:00:00-06:00" aria-live="off" dir="ltr">
          {locale === "ja" ? left.replace(" d","日").replace(" h","時間").replace(" min","分").replace(" s","秒")
            : locale === "zh" ? left.replace(" d","天").replace(" h","时").replace(" min","分").replace(" s","秒")
            : locale === "fr" ? left.replace(" d"," j") : left}
        </time>
      )}
      {interactive && <button type="button" className="bf-spark" title={action} aria-label={action}
        onClick={event => {
          window.dispatchEvent(new Event("bfd:winter-burst"));
          // Respuesta junto al control si el teléfono queda bajo el pliegue o tarda su módulo.
          const star = event.currentTarget.querySelector("svg");
          if (star?.animate && !star.getAnimations?.().length) {
            star.animate([
              { transform: "rotate(0deg) scale(1)" },
              { transform: "rotate(22deg) scale(1.32)", color: "#bafb36" },
              { transform: "rotate(0deg) scale(1)" },
            ], { duration: 440, easing: "ease-out" });
          }
        }}>
        <Sparkles size={18} aria-hidden />
      </button>}
    </span>
  );
}

export function WinterOrbit({ stageRef }: { stageRef: RefObject<HTMLDivElement | null> }) {
  const { season, playing, sparkle } = useWinter();
  const active = playing && Boolean(season?.year);
  // El efecto también depende de la fase para no perder la celebración tras una ráfaga manual.
  const celebrate = sparkle || season?.phase === "celebration";
  const enabled = Boolean(season?.year);
  useEffect(() => {
    // El prototipo 3D es opcional. Observar solo su puerta, sin importar su motor.
    const phone = enabled && stageRef.current?.querySelector(".bf3");
    if (!phone) return;
    const update = () => setWinterOpening(phone.hasAttribute("data-open"));
    const watch = new MutationObserver(update);
    watch.observe(phone, { attributes: true, attributeFilter: ["data-open"] });
    update();
    return () => { watch.disconnect(); setWinterOpening(false); };
  }, [enabled, stageRef]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !active || typeof IntersectionObserver === "undefined") return;
    // Lienzo propio. No se modifica el árbol interno del teléfono ni su control.
    const canvas = document.createElement("canvas");
    canvas.className = "bf-winter-orbit";
    canvas.setAttribute("aria-hidden", "true");
    stage.prepend(canvas);
    let mounted = true;
    let stop: (() => void) | undefined;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !stop) {
        void import("./winter-particles").then(({ paintOrbit }) => {
          if (mounted && visible && !stop) stop = paintOrbit(canvas, celebrate);
        }).catch(() => { /* El teléfono y sus controles siguen siendo independientes. */ });
      } else if (!visible) {
        stop?.();
        stop = undefined;
      }
    });
    observer.observe(canvas);
    return () => {
      mounted = false;
      observer.disconnect();
      stop?.();
      canvas.remove();
    };
  }, [active, celebrate, season?.phase, stageRef]);
  return null;
}
